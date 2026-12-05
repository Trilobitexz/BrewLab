import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig } from '../src/core/firebase-emulator-mode.mjs';

const productionConfig = Object.freeze({
  apiKey: 'production-browser-key',
  authDomain: 'brewlab.example',
  projectId: 'brewlab-production',
  appId: 'production-app'
});

test('Firebase Emulator mode requires an explicit flag on a loopback hostname', () => {
  for (const hostname of ['localhost', '127.0.0.1', '::1', '[::1]']) {
    const result = getFirebaseRuntimeConfig(productionConfig, { hostname, search: '?firebaseEmulator=1' });
    assert.equal(result.emulator, true, hostname);
    assert.equal(result.config.projectId, 'demo-brewlab-rules');
    assert.equal(result.config.apiKey, 'demo-api-key');
  }
});

test('Firebase Emulator mode never activates on a deployed or lookalike hostname', () => {
  for (const hostname of ['trilobitexz.github.io', 'brewlab-trilobitexz-2026.firebaseapp.com', 'localhost.example.com']) {
    const result = getFirebaseRuntimeConfig(productionConfig, { hostname, search: '?firebaseEmulator=1' });
    assert.equal(result.emulator, false, hostname);
    assert.equal(result.config, productionConfig);
  }
});

test('Firebase Emulator mode requires the exact query value and fixed local endpoints', () => {
  for (const search of ['', '?firebaseEmulator=true', '?firebaseEmulator=0', '?other=1']) {
    assert.equal(getFirebaseRuntimeConfig(productionConfig, { hostname: 'localhost', search }).emulator, false, search);
  }
  assert.deepEqual(FIREBASE_EMULATOR_ENDPOINTS, {
    auth: { host: '127.0.0.1', port: 9099 },
    firestore: { host: '127.0.0.1', port: 8080 }
  });
});

test('Firebase client wires Emulator connectors only behind the guarded runtime mode', async () => {
  const client = await readFile(new URL('../src/infrastructure/firebase/client.js', import.meta.url), 'utf8');
  assert.match(client, /if\s*\(runtime\.emulator\)\s*\{/);
  assert.match(client, /connectAuthEmulator\(auth/);
  assert.match(client, /connectFirestoreEmulator\(db/);
  assert.match(client, /existingApp\.options\.projectId\s*!==\s*runtime\.config\.projectId/);
});
