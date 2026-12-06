import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudRecordCoordinator } from '../src/application/cloud-record-coordinator.mjs';

function sessionContext(overrides = {}) {
  return { user: { uid: 'user-1' }, hydratedUid: 'user-1', ...overrides };
}

test('cloud record coordinator queues writes only for a hydrated account and publishes sync state', async () => {
  const calls = [];
  const coordinator = createCloudRecordCoordinator({
    accountSessionService: {
      getSessionContext: () => sessionContext(),
      async enqueueUpsert(...args) { calls.push(['upsert', ...args]); return { queued: { durable: true }, state: { error: '' } }; },
      async enqueueDelete(...args) { calls.push(['delete', ...args]); return { queued: { durable: true }, state: { error: '' } }; },
      async flush() { calls.push(['flush']); return { pendingCount: 0 }; }
    },
    onStateChange: () => calls.push(['state-change'])
  });
  const record = { id: 'brew-1' };

  await coordinator.syncRecord('brews', record);
  await coordinator.deleteRecord('brews', record.id);
  assert.deepEqual(await coordinator.flush(), { pendingCount: 0 });
  assert.deepEqual(calls, [
    ['upsert', 'brews', record], ['state-change'],
    ['delete', 'brews', 'brew-1'], ['state-change'], ['flush']
  ]);
});

test('cloud record coordinator skips unloaded accounts and reports queued write failures', async () => {
  const notifications = [];
  const calls = [];
  const coordinator = createCloudRecordCoordinator({
    accountSessionService: {
      getSessionContext: () => sessionContext({ hydratedUid: null }),
      async enqueueUpsert(...args) { calls.push(args); return { queued: { durable: false }, state: { error: 'offline' } }; },
      async enqueueDelete(...args) { calls.push(args); return { state: { error: 'offline', volatilePendingCount: 1 } }; },
      async flush() { return null; }
    },
    notify: (message) => notifications.push(message)
  });

  assert.equal(await coordinator.syncRecord('brews', { id: 'not-hydrated' }), null);
  assert.equal(await coordinator.deleteRecord('brews', 'not-hydrated'), null);
  assert.deepEqual(calls, []);

  const loadedCoordinator = createCloudRecordCoordinator({
    accountSessionService: {
      getSessionContext: () => sessionContext(),
      async enqueueUpsert() { return { queued: { durable: false }, state: { error: 'offline' } }; },
      async enqueueDelete() { return { state: { error: 'offline', volatilePendingCount: 1 } }; },
      async flush() { return null; }
    },
    notify: (message) => notifications.push(message)
  });
  await loadedCoordinator.syncRecord('brews', { id: 'brew-2' });
  await loadedCoordinator.deleteRecord('brews', 'brew-2');
  assert.deepEqual(notifications, [
    '儲存空間不可用；資料暫存在此分頁，請保持頁面並匯出備份',
    '刪除暫存在此分頁；請保持頁面並匯出備份'
  ]);
});
