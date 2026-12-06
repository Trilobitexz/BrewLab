import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const htmlSource = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const appVersion = (await readFile(new URL('../VERSION', import.meta.url), 'utf8')).trim();
const cacheName = source.match(/const SHELL_CACHE = '([^']+)'/)?.[1];
assert.ok(cacheName, 'Service Worker shell cache name is declared');
assert.equal(cacheName, `brewlab-shell-v${appVersion}`, 'offline cache version matches the app version');
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const shellDeclaration = source.match(/const SHELL_FILES = \[([\s\S]*?)\];/)?.[1] ?? '';
const shellFiles = new Set([...shellDeclaration.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]));

async function appModuleDependencies() {
  const visited = new Set();
  const pending = ['src/app.js'];
  while (pending.length) {
    const relativePath = pending.pop();
    if (visited.has(relativePath)) continue;
    visited.add(relativePath);
    const content = await readFile(resolve(projectRoot, relativePath), 'utf8');
    for (const match of content.matchAll(/(?:from\s*|import\s*)['"](\.\.?\/[^'"]+)['"]/g)) {
      const importedPath = resolve(dirname(resolve(projectRoot, relativePath)), match[1]);
      const importedRelativePath = relative(projectRoot, importedPath).split(sep).join('/');
      if (importedRelativePath.startsWith('..')) continue;
      pending.push(importedRelativePath);
    }
  }
  return visited;
}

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

test('every local module imported by the app is included in the offline shell', async () => {
  const dependencies = await appModuleDependencies();
  const missing = [...dependencies].filter((file) => !shellFiles.has(file));
  assert.deepEqual(missing, []);
});

test('theme controller and theme stylesheet are loaded from the offline shell', () => {
  assert.match(htmlSource, /src="\.\/src\/features\/theme-controller\.js"/);
  assert.match(htmlSource, /href="\.\/src\/theme\.css"/);
  assert.ok(shellFiles.has('src/features/theme-controller.js'));
  assert.ok(shellFiles.has('src/theme.css'));
});

test('feature stylesheets load after shared styles and are available offline', () => {
  const sharedIndex = htmlSource.indexOf('href="./src/styles.css"');
  const labIndex = htmlSource.indexOf('href="./src/features/brew-lab.css"');
  const dashboardIndex = htmlSource.indexOf('href="./src/features/dashboard.css"');
  const themeIndex = htmlSource.indexOf('href="./src/theme.css"');
  assert.ok(sharedIndex >= 0 && sharedIndex < labIndex && labIndex < dashboardIndex && dashboardIndex < themeIndex);
  assert.ok(shellFiles.has('src/features/brew-lab.css'));
  assert.ok(shellFiles.has('src/features/dashboard.css'));
});

test('scroll reveal enhancement is loaded and available in the offline shell', () => {
  assert.match(htmlSource, /src="\.\/src\/features\/scroll-reveal\.js"/);
  assert.ok(shellFiles.has('src/features/scroll-reveal.js'));
});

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
