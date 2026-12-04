import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudSyncService } from '../src/application/cloud-sync-service.mjs';
import { readCloudOutbox } from '../src/core/cloud-outbox.mjs';

function createStorage() {
  const entries = new Map();
  return {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, String(value)); }
  };
}

test('application service queues and synchronizes a durable cloud operation', async () => {
  const storage = createStorage();
  const writes = [];
  const service = createCloudSyncService({ storage });
  const queued = service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '測試豆' } });
  assert.equal(queued.durable, true);
  assert.equal(service.pendingCount('alice'), 1);
  const state = await service.flush('alice', { async upsertUserRecord(...args) { writes.push(args); }, async deleteUserRecord() {} });
  assert.equal(state.pendingCount, 0);
  assert.equal(writes.length, 1);
  assert.deepEqual(readCloudOutbox('alice', storage), []);
});

test('storage failures retain an in-memory operation, warn before unload, and allow retry', async () => {
  let online = true;
  let writes = 0;
  const storage = { getItem() { return null; }, setItem() { throw new Error('quota exceeded'); } };
  const service = createCloudSyncService({ storage, isOnline: () => online });
  const queued = service.enqueue('alice', { type: 'upsert', collection: 'brews', recordId: 'brew-1', record: { id: 'brew-1', beanName: '豆子' } });
  assert.equal(queued.durable, false);
  assert.equal(service.getState('alice').volatilePendingCount, 1);
  assert.equal(service.getState('alice').volatileOnlyPendingCount, 1);
  assert.equal(service.hasEphemeralPending(), true);
  assert.match(service.getState('alice').persistenceWarning, /暫存在目前分頁/);

  const unavailable = { async upsertUserRecord() { throw new Error('offline'); }, async deleteUserRecord() {} };
  let failed = await service.flush('alice', unavailable);
  assert.equal(failed.pendingCount, 1);
  assert.match(failed.error, /待同步修改仍保留/);
  assert.equal(failed.volatilePendingCount, 1);

  online = false;
  assert.equal((await service.flush('alice', unavailable)).pendingCount, 1);
  online = true;
  const available = { async upsertUserRecord() { writes += 1; }, async deleteUserRecord() {} };
  const recovered = await service.flush('alice', available);
  assert.equal(writes, 1);
  assert.equal(recovered.pendingCount, 0);
  assert.equal(recovered.volatilePendingCount, 0);
  assert.equal(recovered.volatileOnlyPendingCount, 0);
  assert.equal(recovered.persistenceWarning, '');
  assert.equal(service.hasEphemeralPending(), false);
});

test('a confirmed cloud write with failed outbox cleanup remains safely retryable', async () => {
  const entries = new Map();
  let writesBeforeStorageFailure = 1;
  const storage = {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) {
      if (writesBeforeStorageFailure-- <= 0) throw new Error('quota exceeded');
      entries.set(key, String(value));
    }
  };
  let writes = 0;
  const service = createCloudSyncService({ storage });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '回復豆' } });
  const repository = { async upsertUserRecord() { writes += 1; }, async deleteUserRecord() {} };
  const first = await service.flush('alice', repository);
  assert.equal(first.pendingCount, 1);
  assert.equal(first.volatileOnlyPendingCount, 0);
  assert.match(first.persistenceWarning, /雲端已寫入/);
  assert.equal(service.hasEphemeralPending(), false);

  writesBeforeStorageFailure = 1;
  const retried = await service.flush('alice', repository);
  assert.equal(writes, 2);
  assert.equal(retried.pendingCount, 0);
  assert.equal(retried.persistenceWarning, '');
});

test('a newer in-memory write remains marked ephemeral when an older durable entry cannot be removed', async () => {
  const entries = new Map();
  let setCalls = 0;
  const storage = {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) {
      setCalls += 1;
      if (setCalls === 2 || setCalls === 3) throw new Error('quota exceeded');
      entries.set(key, String(value));
    }
  };
  const writes = [];
  const service = createCloudSyncService({ storage });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '舊值' } });
  const newest = service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '新值' } });
  assert.equal(newest.durable, false);
  assert.equal(service.getState('alice').volatileOnlyPendingCount, 1);
  const repository = { async upsertUserRecord(_uid, _collection, _id, record) { writes.push(record.name); }, async deleteUserRecord() {} };
  const first = await service.flush('alice', repository);
  assert.deepEqual(writes, ['新值']);
  assert.equal(first.volatileOnlyPendingCount, 1);
  assert.equal(service.hasEphemeralPending(), true);

  const retried = await service.flush('alice', repository);
  assert.equal(retried.pendingCount, 0);
  assert.equal(retried.volatileOnlyPendingCount, 0);
  assert.equal(service.hasEphemeralPending(), false);
});
