import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudSyncService } from '../src/application/cloud-sync-service.mjs';
import { readCloudOutbox } from '../src/core/cloud-outbox.mjs';
import { CloudRevisionConflictError } from '../src/core/cloud-revision.mjs';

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

test('a newer durable update queued during an in-flight write is flushed after the older write', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  const writes = [];
  let signalFirstWrite;
  let releaseFirstWrite;
  const firstWriteStarted = new Promise((resolve) => { signalFirstWrite = resolve; });
  const firstWriteGate = new Promise((resolve) => { releaseFirstWrite = resolve; });
  const repository = {
    async upsertUserRecord(_userId, _collection, _recordId, record) {
      writes.push(record.name);
      if (record.name === '舊值') {
        signalFirstWrite();
        await firstWriteGate;
      }
    },
    async deleteUserRecord() {}
  };

  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '舊值' } });
  const flushing = service.flush('alice', repository);
  await firstWriteStarted;
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '新值' } });
  releaseFirstWrite();

  const state = await flushing;
  assert.deepEqual(writes, ['舊值', '新值']);
  assert.equal(state.pendingCount, 0);
  assert.deepEqual(readCloudOutbox('alice', storage), []);
});

test('a newer in-memory update queued during an in-flight write replaces the old durable operation', async () => {
  const entries = new Map();
  let storageWrites = 0;
  const storage = {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) {
      storageWrites += 1;
      if (storageWrites === 2) throw new Error('quota exceeded');
      entries.set(key, String(value));
    }
  };
  const service = createCloudSyncService({ storage });
  const writes = [];
  let signalFirstWrite;
  let releaseFirstWrite;
  const firstWriteStarted = new Promise((resolve) => { signalFirstWrite = resolve; });
  const firstWriteGate = new Promise((resolve) => { releaseFirstWrite = resolve; });
  const repository = {
    async upsertUserRecord(_userId, _collection, _recordId, record) {
      writes.push(record.name);
      if (record.name === '舊值') {
        signalFirstWrite();
        await firstWriteGate;
      }
    },
    async deleteUserRecord() {}
  };

  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '舊值' } });
  const flushing = service.flush('alice', repository);
  await firstWriteStarted;
  const newer = service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '新值' } });
  assert.equal(newer.durable, false);
  releaseFirstWrite();

  const state = await flushing;
  assert.deepEqual(writes, ['舊值', '新值']);
  assert.equal(state.pendingCount, 0);
  assert.equal(state.volatilePendingCount, 0);
  assert.deepEqual(readCloudOutbox('alice', storage), []);
});

test('a new upsert queued during an in-flight delete is not removed with the delete', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  const writes = [];
  let signalDelete;
  let releaseDelete;
  const deleteStarted = new Promise((resolve) => { signalDelete = resolve; });
  const deleteGate = new Promise((resolve) => { releaseDelete = resolve; });
  const repository = {
    async upsertUserRecord(_userId, _collection, _recordId, record) { writes.push(`upsert:${record.name}`); },
    async deleteUserRecord() { writes.push('delete'); signalDelete(); await deleteGate; }
  };

  service.enqueue('alice', { type: 'delete', collection: 'beans', recordId: 'bean-1' });
  const flushing = service.flush('alice', repository);
  await deleteStarted;
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '恢復豆' } });
  releaseDelete();

  const state = await flushing;
  assert.deepEqual(writes, ['delete', 'upsert:恢復豆']);
  assert.equal(state.pendingCount, 0);
  assert.deepEqual(readCloudOutbox('alice', storage), []);
});

test('a remote revision conflict is retained and blocks only that document', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  const writes = [];
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 2, record: { id: 'bean-1', name: '舊豆名' } });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-2', baseRevision: 1, record: { id: 'bean-2', name: '其他豆' } });
  const repository = {
    async upsertUserRecord(_userId, _collection, id, record, baseRevision) {
      writes.push({ id, name: record.name, baseRevision });
      if (id === 'bean-1') throw new CloudRevisionConflictError({ remoteRevision: 3 });
      return { revision: 2 };
    },
    async deleteUserRecord() {}
  };

  const state = await service.flush('alice', repository);

  assert.deepEqual(writes, [
    { id: 'bean-1', name: '舊豆名', baseRevision: 2 },
    { id: 'bean-2', name: '其他豆', baseRevision: 1 }
  ]);
  assert.equal(state.pendingCount, 1);
  assert.equal(state.conflictCount, 1);
  assert.equal(state.conflicts[0].remoteRevision, 3);
  assert.match(state.error, /其他裝置更新/);
  assert.equal(readCloudOutbox('alice', storage)[0].record.name, '舊豆名');

  await service.flush('alice', repository);
  assert.equal(writes.length, 2, 'a blocked conflict must not auto-retry in a loop');
});

test('keeping a local conflict rebases the queued operation only after explicit resolution', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  const revisions = [];
  service.enqueue('alice', { type: 'upsert', collection: 'recipes', recordId: 'recipe-1', baseRevision: 4, record: { id: 'recipe-1', name: '本機模板' } });
  const repository = {
    async upsertUserRecord(_userId, _collection, _id, _record, baseRevision) {
      revisions.push(baseRevision);
      if (baseRevision === 4) throw new CloudRevisionConflictError({ remoteRevision: 5 });
      return { revision: 6 };
    },
    async deleteUserRecord() {}
  };

  await service.flush('alice', repository);
  assert.equal(service.resolveConflict('alice', 'recipes', 'recipe-1', 'keep-local'), true);
  assert.equal(readCloudOutbox('alice', storage)[0].baseRevision, 5);
  const state = await service.flush('alice', repository);

  assert.deepEqual(revisions, [4, 5]);
  assert.equal(state.conflictCount, 0);
  assert.equal(state.pendingCount, 0);
});

test('using the cloud version discards only the selected durable operation', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 0, record: { id: 'bean-1', name: '本機版本' } });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-2', baseRevision: 0, record: { id: 'bean-2', name: '保留版本' } });
  const repository = {
    async upsertUserRecord(_userId, _collection, id) {
      throw new CloudRevisionConflictError({ remoteRevision: 1 });
    },
    async deleteUserRecord() {}
  };

  await service.flush('alice', repository);
  assert.equal(service.resolveConflict('alice', 'beans', 'bean-1', 'use-cloud'), true);
  assert.deepEqual(readCloudOutbox('alice', storage).map(operation => operation.recordId), ['bean-2']);
  assert.equal(service.getState('alice').conflictCount, 1);
});

test('cloud conflict is not resolved when local storage cannot confirm removal of a durable operation', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 0, record: { id: 'bean-1', name: '先前本機版本' } });
  const readItem = storage.getItem.bind(storage);
  const writeItem = storage.setItem.bind(storage);
  storage.setItem = () => { throw new Error('quota exceeded'); };
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 0, record: { id: 'bean-1', name: '最新本機版本' } });
  storage.setItem = writeItem;
  const repository = {
    async upsertUserRecord() { throw new CloudRevisionConflictError({ remoteRevision: 1 }); },
    async deleteUserRecord() {}
  };

  await service.flush('alice', repository);
  storage.getItem = () => { throw new Error('storage unavailable'); };
  assert.equal(service.resolveConflict('alice', 'beans', 'bean-1', 'use-cloud'), false);
  const state = service.getState('alice');
  assert.equal(state.conflictCount, 1);
  assert.equal(state.volatilePendingCount, 1);
  assert.match(state.persistenceWarning, /無法清除這筆待同步修改/);

  storage.getItem = readItem;
  assert.equal(readCloudOutbox('alice', storage)[0].record.name, '先前本機版本');
});

test('a newer local operation queued during a write uses the acknowledged revision next', async () => {
  const storage = createStorage();
  const service = createCloudSyncService({ storage });
  const calls = [];
  let signalFirstWrite;
  let releaseFirstWrite;
  const firstWriteStarted = new Promise((resolve) => { signalFirstWrite = resolve; });
  const firstWriteGate = new Promise((resolve) => { releaseFirstWrite = resolve; });
  const repository = {
    async upsertUserRecord(_userId, _collection, _id, record, baseRevision) {
      calls.push({ name: record.name, baseRevision });
      if (record.name === '第一版') {
        signalFirstWrite();
        await firstWriteGate;
        return { revision: 2 };
      }
      return { revision: 3 };
    },
    async deleteUserRecord() {}
  };

  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 1, record: { id: 'bean-1', name: '第一版' } });
  const flushing = service.flush('alice', repository);
  await firstWriteStarted;
  service.enqueue('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', baseRevision: 1, record: { id: 'bean-1', name: '第二版' } });
  releaseFirstWrite();
  await flushing;

  assert.deepEqual(calls, [
    { name: '第一版', baseRevision: 1 },
    { name: '第二版', baseRevision: 2 }
  ]);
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
