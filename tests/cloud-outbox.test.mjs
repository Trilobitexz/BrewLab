import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCloudOutbox,
  completeCloudOperation,
  enqueueCloudOperation,
  readCloudOutbox,
  removeCloudOperationsForRecord,
  replaceCloudOperation
} from '../src/core/cloud-outbox.mjs';

function createStorage() {
  const entries = new Map();
  return {
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, String(value)); }
  };
}

test('cloud outbox is isolated per account and coalesces writes to one document', () => {
  const storage = createStorage();
  const first = enqueueCloudOperation('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '舊名稱' } }, storage);
  const second = enqueueCloudOperation('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '新名稱' } }, storage);

  assert.notEqual(first.token, second.token);
  assert.deepEqual(readCloudOutbox('alice', storage).map((operation) => operation.record.name), ['新名稱']);
  assert.equal(readCloudOutbox('alice', storage)[0].baseRevision, undefined);
  assert.deepEqual(readCloudOutbox('bob', storage), []);
});

test('outbox persists document base revisions and supports explicit conflict replacement', async () => {
  const storage = createStorage();
  const queued = enqueueCloudOperation('alice', {
    type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '本機版本' }, baseRevision: 0
  }, storage);
  const rebased = { ...queued, baseRevision: 3 };

  assert.equal(replaceCloudOperation('alice', rebased, storage), true);
  assert.equal(readCloudOutbox('alice', storage)[0].token, queued.token);
  assert.equal(readCloudOutbox('alice', storage)[0].baseRevision, 3);
  assert.throws(() => enqueueCloudOperation('alice', {
    type: 'delete', collection: 'beans', recordId: 'bean-2', baseRevision: -1
  }, storage));
});

test('outbox mutations fail closed when local queue storage cannot be read', () => {
  const storage = createStorage();
  const operation = enqueueCloudOperation('alice', {
    type: 'upsert', collection: 'beans', recordId: 'bean-1', record: { id: 'bean-1', name: '本機版本' }
  }, storage);
  storage.getItem = () => { throw new Error('storage unavailable'); };

  assert.throws(() => replaceCloudOperation('alice', { ...operation, baseRevision: 2 }, storage), /無法讀取/);
  assert.throws(() => removeCloudOperationsForRecord('alice', 'beans', 'bean-1', storage), /無法讀取/);
});

test('outbox completion does not remove a newer replacement operation', () => {
  const storage = createStorage();
  const first = enqueueCloudOperation('alice', { type: 'upsert', collection: 'recipes', recordId: 'recipe-1', record: { id: 'recipe-1', name: '第一版' } }, storage);
  const second = enqueueCloudOperation('alice', { type: 'upsert', collection: 'recipes', recordId: 'recipe-1', record: { id: 'recipe-1', name: '第二版' } }, storage);

  completeCloudOperation('alice', first, storage);
  assert.deepEqual(readCloudOutbox('alice', storage), [second]);
  completeCloudOperation('alice', second, storage);
  assert.deepEqual(readCloudOutbox('alice', storage), []);
});

test('pending upserts and deletes overlay cloud data for offline continuity', () => {
  const storage = createStorage();
  enqueueCloudOperation('alice', { type: 'upsert', collection: 'beans', recordId: 'bean-2', record: { id: 'bean-2', name: '待同步豆' } }, storage);
  enqueueCloudOperation('alice', { type: 'delete', collection: 'recipes', recordId: 'recipe-1' }, storage);
  enqueueCloudOperation('alice', { type: 'upsert', collection: 'settings', recordId: 'preferences', record: { id: 'preferences', timezone: 'Asia/Taipei' } }, storage);

  const result = applyCloudOutbox({ beans: [], recipes: [{ id: 'recipe-1' }], settings: [] }, readCloudOutbox('alice', storage));
  assert.deepEqual(result.beans, [{ id: 'bean-2', name: '待同步豆' }]);
  assert.deepEqual(result.recipes, []);
  assert.deepEqual(result.settings, [{ id: 'preferences', timezone: 'Asia/Taipei' }]);
});

test('outbox rejects unsupported or malformed operations', () => {
  const storage = createStorage();
  assert.throws(() => enqueueCloudOperation('alice', { type: 'upsert', collection: 'users', recordId: 'x', record: {} }, storage));
  assert.throws(() => enqueueCloudOperation('alice', { type: 'delete', collection: 'beans', recordId: 'bad/id' }, storage));
});
