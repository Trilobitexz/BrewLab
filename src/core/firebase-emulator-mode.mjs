const EMULATOR_PROJECT_ID = 'demo-brewlab-rules';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function getFirebaseRuntimeConfig(firebaseConfig, { hostname = '', search = '' } = {}) {
  const params = new URLSearchParams(search);
  const enabled = LOOPBACK_HOSTS.has(String(hostname).toLowerCase())
    && params.get('firebaseEmulator') === '1';

  if (!enabled) return Object.freeze({ emulator: false, config: firebaseConfig });

  return Object.freeze({
    emulator: true,
    config: Object.freeze({
      ...firebaseConfig,
      apiKey: 'demo-api-key',
      authDomain: 'localhost',
      projectId: EMULATOR_PROJECT_ID,
      appId: '1:000000000000:web:brewlab-local-emulator'
    })
  });
}

export const FIREBASE_EMULATOR_ENDPOINTS = Object.freeze({
  auth: Object.freeze({ host: '127.0.0.1', port: 9099 }),
  firestore: Object.freeze({ host: '127.0.0.1', port: 8080 })
});
