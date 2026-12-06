import {
  applyCloudOutbox,
  completeCloudOperation,
  createCloudOperation,
  persistCloudOperation,
  readCloudOutbox
} from '../core/cloud-outbox.mjs';

function operationKey(operation) {
  return `${operation.collection}/${operation.recordId}`;
}

function cloneOperation(operation) {
  return JSON.parse(JSON.stringify(operation));
}

export function createCloudSyncService({
  storage,
  isOnline = () => true,
  onStateChange = () => {},
  now = () => new Date().toISOString()
} = {}) {
  const volatileQueues = new Map();
  const accountStates = new Map();
  const flushes = new Map();

  function stateFor(userId) {
    if (!accountStates.has(userId)) accountStates.set(userId, { writes: 0, error: '', persistenceWarning: '', lastWriteAt: '' });
    return accountStates.get(userId);
  }

  function volatileQueue(userId) {
    if (!volatileQueues.has(userId)) volatileQueues.set(userId, new Map());
    return volatileQueues.get(userId);
  }

  function readPending(userId) {
    if (!userId) return [];
    const operations = new Map(readCloudOutbox(userId, storage).map(operation => [operationKey(operation), operation]));
    for (const [key, operation] of volatileQueue(userId)) operations.set(key, operation);
    return [...operations.values()];
  }

  function getState(userId) {
    const state = userId ? stateFor(userId) : { writes: 0, error: '', persistenceWarning: '', lastWriteAt: '' };
    const durableByKey = new Map(readCloudOutbox(userId, storage).map(operation => [operationKey(operation), operation]));
    return {
      pendingCount: readPending(userId).length,
      volatilePendingCount: volatileQueue(userId).size,
      volatileOnlyPendingCount: [...volatileQueue(userId)].filter(([key, operation]) => durableByKey.get(key)?.token !== operation.token).length,
      pendingWrites: state.writes,
      error: state.error,
      persistenceWarning: state.persistenceWarning,
      lastWriteAt: state.lastWriteAt
    };
  }

  function publish(userId) {
    onStateChange(userId, getState(userId));
  }

  function enqueue(userId, values) {
    if (!userId) throw new Error('雲端待同步資料需要帳號識別碼。');
    const operation = createCloudOperation(values);
    const key = operationKey(operation);
    const queue = volatileQueue(userId);
    try {
      persistCloudOperation(userId, operation, storage);
      queue.delete(key);
      if (queue.size === 0) stateFor(userId).persistenceWarning = '';
    } catch {
      queue.set(key, operation);
      stateFor(userId).persistenceWarning = '瀏覽器無法保存待同步佇列；資料暫存在目前分頁，請保持頁面開啟並匯出備份。';
    }
    stateFor(userId).error = '';
    publish(userId);
    return { operation, durable: !queue.has(key) };
  }

  function pendingCount(userId) {
    return readPending(userId).length;
  }

  function hasEphemeralPending() {
    return [...volatileQueues.keys()].some(userId => getState(userId).volatileOnlyPendingCount > 0);
  }

  function applyPending(userId, groups) {
    return applyCloudOutbox(groups, readPending(userId));
  }

  async function flush(userId, repository, isActive = () => true) {
    if (!userId || !repository || !isActive() || !isOnline()) return getState(userId);
    if (flushes.has(userId)) return flushes.get(userId);

    const task = (async () => {
      const state = stateFor(userId);
      state.writes += 1;
      state.error = '';
      publish(userId);
      try {
        while (isActive() && isOnline()) {
          const operation = readPending(userId)[0];
          if (!operation) break;
          if (operation.type === 'upsert') {
            await repository.upsertUserRecord(userId, operation.collection, operation.recordId, operation.record);
          } else {
            await repository.deleteUserRecord(userId, operation.collection, operation.recordId);
          }

          const key = operationKey(operation);
          const durableForKey = readCloudOutbox(userId, storage).filter(item => operationKey(item) === key);
          const queued = volatileQueue(userId).get(key);
          const latest = queued ?? durableForKey.at(-1);
          const durableToComplete = latest?.token === operation.token
            ? durableForKey
            : durableForKey.filter(item => item.token === operation.token);
          if (durableToComplete.length) {
            try {
              for (const persisted of durableToComplete) completeCloudOperation(userId, persisted, storage);
            } catch {
              if (latest?.token === operation.token) volatileQueue(userId).set(key, cloneOperation(operation));
              state.persistenceWarning = '雲端已寫入，但瀏覽器無法清除本機同步項目；可安全重試。';
              break;
            }
          }
          const queuedAfterCleanup = volatileQueue(userId).get(key);
          if (queuedAfterCleanup?.token === operation.token) volatileQueue(userId).delete(key);
          state.lastWriteAt = now();
        }
        if (!pendingCount(userId)) {
          state.error = '';
          if (volatileQueue(userId).size === 0) state.persistenceWarning = '';
        }
      } catch {
        state.error = '雲端寫入失敗；待同步修改仍保留，可檢查連線後重試。';
      } finally {
        state.writes = Math.max(0, state.writes - 1);
        publish(userId);
      }
      return getState(userId);
    })();

    flushes.set(userId, task);
    try {
      return await task;
    } finally {
      if (flushes.get(userId) === task) flushes.delete(userId);
    }
  }

  return Object.freeze({ enqueue, flush, getState, pendingCount, hasEphemeralPending, applyPending });
}
