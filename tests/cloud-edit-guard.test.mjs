import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudEditGuard } from '../src/features/cloud-edit-guard.js';

function makeDocument() {
  const listeners = new Map();
  return {
    addEventListener(type, listener, capture) { listeners.set(`${type}:${capture}`, listener); },
    removeEventListener(type, listener, capture) { if (listeners.get(`${type}:${capture}`) === listener) listeners.delete(`${type}:${capture}`); },
    dispatch(type, event, capture = true) { listeners.get(`${type}:${capture}`)?.(event); }
  };
}

function event(target) {
  const calls = [];
  return { target, calls, preventDefault() { calls.push('preventDefault'); }, stopImmediatePropagation() { calls.push('stopImmediatePropagation'); } };
}

test('cloud edit guard blocks form mutation until the current account data is hydrated', () => {
  const document = makeDocument();
  const notices = [];
  let session = { user: { uid: 'user-1' }, hydratedUid: null };
  const guard = createCloudEditGuard({ document, getAccountContext: () => session, onBlocked: () => notices.push('blocked') });
  guard.bind();
  const submit = event({});

  document.dispatch('submit', submit);
  assert.deepEqual(submit.calls, ['preventDefault', 'stopImmediatePropagation']);
  assert.deepEqual(notices, ['blocked']);

  session = { user: { uid: 'user-1' }, hydratedUid: 'user-1' };
  const readySubmit = event({});
  document.dispatch('submit', readySubmit);
  assert.deepEqual(readySubmit.calls, []);
});

test('cloud edit guard intercepts destructive actions and leaves non-mutating clicks alone', () => {
  const document = makeDocument();
  const notices = [];
  const guard = createCloudEditGuard({
    document,
    getAccountContext: () => ({ user: { uid: 'user-1' }, hydratedUid: null }),
    onBlocked: () => notices.push('blocked')
  });
  guard.bind();
  const deleteButton = { dataset: { brewlabAction: 'delete-brew' }, getAttribute: () => '', hasAttribute: () => false };
  const deleteClick = event({ closest: () => deleteButton });
  document.dispatch('click', deleteClick);
  const ordinaryClick = event({ closest: () => ({ dataset: { brewlabAction: 'open-details' }, getAttribute: () => '', hasAttribute: () => false }) });
  document.dispatch('click', ordinaryClick);

  assert.deepEqual(deleteClick.calls, ['preventDefault', 'stopImmediatePropagation']);
  assert.deepEqual(ordinaryClick.calls, []);
  assert.deepEqual(notices, ['blocked']);
});

test('cloud edit guard binding can be removed cleanly', () => {
  const document = makeDocument();
  const guard = createCloudEditGuard({ document, getAccountContext: () => ({ user: null, hydratedUid: null }) });
  const unbind = guard.bind();
  unbind();
  const submit = event({});
  document.dispatch('submit', submit);
  assert.deepEqual(submit.calls, []);
});
