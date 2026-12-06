import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccountSessionService } from '../src/application/account-session-service.mjs';

const collectionNames = ['beans', 'recipes', 'brews', 'experiments', 'settings'];

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function makeService({ repository, loadRepository, dataProvider, events = [], localData = null } = {}) {
  const syncCalls = [];
  const syncService = {
    applyPending(_userId, groups) { return groups; },
    async flush(userId, targetRepository, isActive) {
      syncCalls.push({ userId, targetRepository, active: isActive() });
      return { pendingCount: 0 };
    },
    enqueue(userId, operation) { syncCalls.push({ userId, operation }); return { durable: true }; }
  };
  const service = createAccountSessionService({
    loadRepository: loadRepository ?? (async () => repository),
    syncService,
    buildImportPlan(local, cloud) {
      return { hasChanges: Boolean(local?.beans?.length), counts: { beans: local?.beans?.length ?? 0 }, source: cloud.beans.length };
    },
    getLocalImportData: () => localData,
    getInitialData: () => ({ beans: [], recipes: [{ id: 'curated', name: '精選配方' }], brews: [] }),
    onStateChange(state, event) { events.push({ status: state.status, uid: state.user?.uid ?? null, type: event.type }); }
  });
  return { service, syncCalls, events, dataProvider };
}

function makeRepository(data = {}) {
  const reads = [];
  const imports = [];
  return {
    reads,
    imports,
    async listUserRecords(userId, name) {
      reads.push([userId, name]);
      return structuredClone(data[name] ?? []);
    },
    async importLocalData(userId, plan) { imports.push({ userId, plan }); },
    async importStarterData() {},
    async upsertUserRecord() {},
    async deleteUserRecord() {}
  };
}

test('loads a complete account snapshot, overlays curated recipes, and exposes an import plan', async () => {
  const repository = makeRepository({ beans: [{ id: 'bean-1' }], recipes: [], brews: [], experiments: [], settings: [{ id: 'preferences' }] });
  const { service, events } = makeService({ repository, localData: { beans: [{ id: 'local-1' }] } });

  const state = await service.handleUser({ uid: 'alice' });

  assert.equal(state.status, 'ready');
  assert.equal(state.hydratedUid, 'alice');
  assert.equal(state.data.beans[0].id, 'bean-1');
  assert.equal(state.data.recipes[0].id, 'curated');
  assert.equal(state.canImportLocalData, true);
  assert.equal(state.canImportDemoData, false);
  assert.deepEqual(repository.reads.map(([, name]) => name), collectionNames);
  assert.deepEqual(events.map(({ type }) => type), ['loading', 'ready']);
});

test('session context exposes account metadata without copying the data collections', async () => {
  const repository = makeRepository({ beans: [{ id: 'bean-1' }], recipes: [], brews: [], experiments: [], settings: [] });
  const { service } = makeService({ repository });
  await service.handleUser({ uid: 'alice' });

  const context = service.getSessionContext();

  assert.equal(context.user.uid, 'alice');
  assert.equal(context.status, 'ready');
  assert.equal(context.hydratedUid, 'alice');
  assert.equal(context.canImportLocalData, false);
  assert.equal(Object.hasOwn(context, 'data'), false);
  assert.deepEqual(service.getState().data.beans, [{ id: 'bean-1' }]);
});

test('cloud queue captures the hydrated document revision for upserts and deletes', async () => {
  const repository = makeRepository({ beans: [{ id: 'bean-1' }], recipes: [], brews: [], experiments: [], settings: [] });
  repository.getUserRecordRevision = (_uid, collection, id) => collection === 'beans' && id === 'bean-1' ? 7 : null;
  const { service, syncCalls } = makeService({ repository });
  await service.handleUser({ uid: 'alice' });

  await service.enqueueUpsert('beans', { id: 'bean-1', name: '更新豆款' });
  await service.enqueueDelete('beans', 'bean-1');

  const operations = syncCalls.filter(call => call.operation).map(call => call.operation);
  assert.deepEqual(operations.map(operation => operation.baseRevision), [7, 7]);
  assert.deepEqual(operations.map(operation => operation.type), ['upsert', 'delete']);
});

test('ignores an older account load after an account switch', async () => {
  const pendingByUser = new Map();
  const repository = {
    listUserRecords(userId, name) {
      const requests = pendingByUser.get(userId) ?? {};
      const request = deferred();
      requests[name] = request;
      pendingByUser.set(userId, requests);
      return request.promise;
    }
  };
  const { service } = makeService({ repository });
  const firstLoad = service.handleUser({ uid: 'alice' });
  await Promise.resolve();
  assert.equal(service.getState().status, 'loading');
  const secondLoad = service.handleUser({ uid: 'bob' });
  assert.deepEqual(service.getState().data.beans, [], 'old account data is cleared during a user switch');
  await Promise.resolve();
  for (const request of Object.values(pendingByUser.get('bob'))) request.resolve([{ id: 'bob-record' }]);
  await secondLoad;
  for (const request of Object.values(pendingByUser.get('alice'))) request.resolve([{ id: 'alice-record' }]);
  await firstLoad;

  const state = service.getState();
  assert.equal(state.user.uid, 'bob');
  assert.equal(state.status, 'ready');
  assert.equal(state.data.beans[0].id, 'bob-record');
});

test('reports failed collections and a retry can hydrate the account', async () => {
  let shouldFail = true;
  const repository = makeRepository();
  const originalList = repository.listUserRecords;
  repository.listUserRecords = async (uid, name) => {
    if (shouldFail && name === 'recipes') throw Object.assign(new Error('offline'), { code: 'unavailable' });
    return originalList(uid, name);
  };
  const { service, events } = makeService({ repository });

  const first = await service.handleUser({ uid: 'alice' });
  assert.equal(first.status, 'error');
  assert.deepEqual(first.error.failedCollections, ['recipes']);
  shouldFail = false;
  const retried = await service.retry();
  assert.equal(retried.status, 'ready');
  assert.equal(retried.hydratedUid, 'alice');
  assert.equal(events.at(-1).type, 'ready');
});

test('imports local records through the repository and refreshes the visible snapshot', async () => {
  const repository = makeRepository({ beans: [], recipes: [], brews: [], experiments: [], settings: [] });
  const { service } = makeService({ repository });
  await service.handleUser({ uid: 'alice' });
  const plan = { beans: [{ id: 'local-bean' }], recipes: [], brews: [], experiments: [], preferences: null };

  await service.importLocalData(plan);

  assert.equal(repository.imports.length, 1);
  assert.equal(repository.imports[0].userId, 'alice');
  assert.equal(repository.imports[0].plan, plan);
  assert.equal(repository.reads.length, collectionNames.length * 2);
  assert.equal(service.getState().status, 'ready');
});

test('reconciles the cloud snapshot when an import fails after a partial write', async () => {
  const repository = makeRepository({ beans: [{ id: 'partially-imported' }], recipes: [], brews: [], experiments: [], settings: [] });
  repository.importLocalData = async () => { throw new Error('connection interrupted'); };
  const { service } = makeService({ repository });
  await service.handleUser({ uid: 'alice' });

  await assert.rejects(service.importLocalData({ beans: [{ id: 'planned' }] }), /connection interrupted/);

  assert.equal(service.getState().data.beans[0].id, 'partially-imported');
  assert.equal(service.getState().status, 'ready');
});

test('queued writes use only the active account repository', async () => {
  const repository = makeRepository();
  const { service, syncCalls } = makeService({ repository });
  await service.handleUser({ uid: 'alice' });

  await service.enqueueUpsert('settings', { id: 'preferences', timezone: 'Asia/Taipei' });

  assert.equal(syncCalls[0].operation.recordId, 'preferences');
  assert.equal(syncCalls[0].operation.record.timezone, 'Asia/Taipei');
  assert.deepEqual(syncCalls[1], { userId: 'alice', targetRepository: repository, active: true });
});
