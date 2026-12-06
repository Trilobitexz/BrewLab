import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../src/features/auth/auth-controller.js';

test('auth controller reports an unavailable provider without touching Firebase', () => {
  assert.deepEqual(createAuthController(() => {}, { configured: false }), { configured: false });
  assert.deepEqual(createAuthController(() => {}, null), { configured: false });
});

test('auth controller delegates auth state and actions through its injected port', () => {
  const calls = [];
  const callback = () => {};
  const stopObserving = () => calls.push('unsubscribe');
  const authService = {
    configured: true,
    observeAuthState(listener) { calls.push(['observe', listener]); return stopObserving; },
    signInWithGoogle() { calls.push('sign-in'); },
    signOutUser() { calls.push('sign-out'); }
  };

  const controller = createAuthController(callback, authService);
  assert.equal(controller.configured, true);
  assert.equal(calls[0][0], 'observe');
  assert.equal(calls[0][1] instanceof Function, true);
  controller.signIn();
  controller.signOut();
  controller.unsubscribe();
  assert.deepEqual(calls.slice(1), ['sign-in', 'sign-out', 'unsubscribe']);
});
