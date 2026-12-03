import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const cacheName = source.match(/const SHELL_CACHE = '([^']+)'/)?.[1];
assert.ok(cacheName, 'Service Worker shell cache name is declared');

function createServiceWorker({ fetchRequest, cachedResponse = null }) {
  const handlers = {};
  const calls = [];
  const cache = {
    async match() { calls.push('cache.match'); return cachedResponse; },
    async put() { calls.push('cache.put'); }
  };
  const self = {
    location: { origin: 'https://example.test' },
    registration: { scope: 'https://example.test/BrewLab/' },
    clients: { async claim() {} },
    addEventListener(name, handler) { handlers[name] = handler; },
    async skipWaiting() {}
  };
  runInNewContext(source, {
    URL,
    Set,
    Response,
    self,
    caches: {
      async open(name) { calls.push(`cache.open:${name}`); return cache; },
      async match() { calls.push('caches.match'); return cachedResponse; },
      async keys() { return []; }
    },
    fetch: fetchRequest
  });
  return { handler: handlers.fetch, calls };
}

function request(url, mode = 'cors') {
  return { method: 'GET', url, mode };
}

async function dispatch(handler, requestValue) {
  let responsePromise;
  handler({ request: requestValue, respondWith(value) { responsePromise = Promise.resolve(value); } });
  return responsePromise ? responsePromise : null;
}

test('network-first App Shell returns and caches the current response before using stale cache', async () => {
  const currentResponse = new Response('current app.js', { status: 200 });
  const { handler, calls } = createServiceWorker({
    async fetchRequest() { calls.push('fetch'); return currentResponse; },
    cachedResponse: new Response('stale app.js', { status: 200 })
  });

  const response = await dispatch(handler, request('https://example.test/BrewLab/src/app.js'));
  assert.equal(await response.text(), 'current app.js');
  assert.deepEqual(calls, [`cache.open:${cacheName}`, 'fetch', 'cache.put']);
});

test('offline App Shell requests fall back to the previously cached response', async () => {
  const { handler, calls } = createServiceWorker({
    async fetchRequest() { calls.push('fetch'); throw new Error('offline'); },
    cachedResponse: new Response('cached app.js', { status: 200 })
  });

  const response = await dispatch(handler, request('https://example.test/BrewLab/src/app.js'));
  assert.equal(await response.text(), 'cached app.js');
  assert.deepEqual(calls, [`cache.open:${cacheName}`, 'fetch', 'cache.match']);
});

test('Firebase requests remain outside the service worker App Shell cache', async () => {
  const { handler, calls } = createServiceWorker({
    async fetchRequest() { calls.push('fetch'); return new Response('unexpected'); }
  });

  const response = await dispatch(handler, request('https://identitytoolkit.googleapis.com/v1/accounts:lookup'));
  assert.equal(response, null);
  assert.deepEqual(calls, []);
});
