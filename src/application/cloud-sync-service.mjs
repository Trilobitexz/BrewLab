import {
  applyCloudOutbox,
  completeCloudOperation,
  createCloudOperation,
  removeCloudOperationsForRecord,
  persistCloudOperation,
  readCloudOutbox,
  replaceCloudOperation
} from '../core/cloud-outbox.mjs';
import { CLOUD_REVISION_CONFLICT } from '../core/cloud-revision.mjs';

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
    if (!accountStates.has(userId)) accountStates.set(userId, { writes: 0, error: '', persistenceWarning: '', lastWriteAt: '', conflicts: new Map() });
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
    const state = userId ? stateFor(userId) : { writes: 0, error: '', persistenceWarning: '', lastWriteAt: '', conflicts: new Map() };
    const durableByKey = new Map(readCloudOutbox(userId, storage).map(operation => [operationKey(operation), operation]));
    return {
      pendingCount: readPending(userId).length,
      volatilePendingCount: volatileQueue(userId).size,
      volatileOnlyPendingCount: [...volatileQueue(userId)].filter(([key, operation]) => durableByKey.get(key)?.token !== operation.token).length,
      pendingWrites: state.writes,
      error: state.error,
      persistenceWarning: state.persistenceWarning,
      lastWriteAt: state.lastWriteAt,
      conflicts: [...state.conflicts.values()].map(({ operation, remoteRevision, remoteDeleted }) => ({
        collection: operation.collection,
        recordId: operation.recordId,
        operationType: operation.type,
        label: operation.record?.name || operation.record?.beanName || operation.record?.beanNameSnapshot || operation.recordId,
        remoteRevision,
        remoteDeleted
      })),
      conflictCount: state.conflicts.size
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
    const conflict = stateFor(userId).conflicts.get(key);
    if (conflict) conflict.operation = operation;
    stateFor(userId).error = stateFor(userId).conflicts.size
      ? '雲端資料已在其他裝置更新；本機修改已保留，請選擇要採用的版本。'
      : '';
    publish(userId);
    return { operation, durable: !queue.has(key) };
  }

  function pendingCount(userId) {
    return readPending(userId).length;
  }

  function hasEphemeralPending() {
    return [...volatileQueues.keys()].some(userId => getState(userId).volatileOnlyPendingCount > 0);
  }

  function findPendingOperation(userId, key) {
    const volatile = volatileQueue(userId).get(key);
    if (volatile) return volatile;
    return readCloudOutbox(userId, storage).find(operation => operationKey(operation) === key) ?? null;
  }

  function updatePendingOperation(userId, key, current, next) {
    const state = stateFor(userId);
    if (volatileQueue(userId).get(key)?.token === current.token) {
      volatileQueue(userId).set(key, next);
      return;
    }
    try {
      if (!replaceCloudOperation(userId, next, storage)) volatileQueue(userId).set(key, next);
    } catch {
      volatileQueue(userId).set(key, next);
      state.persistenceWarning = '同步版本已在此分頁更新，但無法寫入本機佇列；請保持頁面開啟並重試。';
    }
  }

  function resolveConflict(userId, collection, recordId, resolution) {
    const state = stateFor(userId);
    const key = `${collection}/${recordId}`;
    const conflict = state.conflicts.get(key);
    const operation = findPendingOperation(userId, key);
    if (!conflict || !operation) return false;

    if (resolution === 'keep-local') {
      const rebased = { ...operation, baseRevision: conflict.remoteRevision };
      updatePendingOperation(userId, key, operation, rebased);
      state.conflicts.delete(key);
    } else if (resolution === 'use-cloud') {
      try {
        removeCloudOperationsForRecord(userId, collection, recordId, storage);
      } catch {
        state.persistenceWarning = '無法清除這筆待同步修改；本機版本仍已保留。請重試。';
        publish(userId);
        return false;
      }
      volatileQueue(userId).delete(key);
      state.conflicts.delete(key);
    } else {
      return false;
    }

    if (!state.conflicts.size && !pendingCount(userId)) state.error = '';
    publish(userId);
    return true;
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
          const operation = readPending(userId).find(item => !state.conflicts.has(operationKey(item)));
          if (!operation) break;
          let writeResult;
          try {
            if (operation.type === 'upsert') {
              writeResult = await repository.upsertUserRecord(userId, operation.collection, operation.recordId, operation.record, operation.baseRevision);
            } else {
              writeResult = await repository.deleteUserRecord(userId, operation.collection, operation.recordId, operation.baseRevision);
            }
          } catch (error) {
            if (error?.code !== CLOUD_REVISION_CONFLICT) throw error;
            state.conflicts.set(operationKey(operation), {
              operation: cloneOperation(operation),
              remoteRevision: Number.isSafeInteger(error.remoteRevision) ? error.remoteRevision : null,
              remoteDeleted: Boolean(error.remoteDeleted)
            });
            state.error = '雲端資料已在其他裝置更新；本機修改已保留，請選擇要採用的版本。';
            continue;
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
          const acknowledgedRevision = writeResult?.revision;
          if (Number.isSafeInteger(acknowledgedRevision) || acknowledgedRevision === null) {
            const nextOperation = findPendingOperation(userId, key);
            if (nextOperation && nextOperation.token !== operation.token) {
              updatePendingOperation(userId, key, nextOperation, { ...nextOperation, baseRevision: acknowledgedRevision });
            }
          }
          state.conflicts.delete(key);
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

  return Object.freeze({ enqueue, flush, getState, pendingCount, hasEphemeralPending, applyPending, resolveConflict });
}
