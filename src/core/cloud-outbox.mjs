const PREFIX = 'brewlab-cloud-outbox-v1-';
const COLLECTIONS = new Set(['beans', 'recipes', 'brews', 'experiments', 'settings']);

function storageKey(userId) {
  if (!userId) throw new Error('雲端待同步資料需要帳號識別碼。');
  return `${PREFIX}${encodeURIComponent(String(userId))}`;
}

function isOperation(value) {
  return value && typeof value === 'object'
    && ['upsert', 'delete'].includes(value.type)
    && COLLECTIONS.has(value.collection)
    && typeof value.recordId === 'string' && value.recordId.length > 0 && !value.recordId.includes('/')
    && typeof value.token === 'string' && value.token.length > 0
    && (!Object.hasOwn(value, 'baseRevision') || value.baseRevision === null
      || (Number.isSafeInteger(value.baseRevision) && value.baseRevision >= 0))
    && (value.type === 'delete' || (value.record && typeof value.record === 'object' && !Array.isArray(value.record)));
}

export function readCloudOutbox(userId, storage) {
  if (!userId || !storage) return [];
  try {
    const saved = storage.getItem(storageKey(userId));
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return parsed?.version === 1 && Array.isArray(parsed.operations)
      ? parsed.operations.filter(isOperation)
      : [];
  } catch {
    return [];
  }
}

function readCloudOutboxForMutation(userId, storage) {
  if (!userId || !storage) return [];
  let saved;
  try {
    saved = storage.getItem(storageKey(userId));
  } catch {
    throw new Error('無法讀取本機待同步佇列，已保留目前修改。');
  }
  if (!saved) return [];

  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error('本機待同步佇列格式無效，已停止修改以避免遺失資料。');
  }
  if (parsed?.version !== 1 || !Array.isArray(parsed.operations)) {
    throw new Error('本機待同步佇列格式無效，已停止修改以避免遺失資料。');
  }
  return parsed.operations.filter(isOperation);
}

function writeCloudOutbox(userId, operations, storage) {
  if (!storage) throw new Error('此瀏覽器無法使用本機儲存空間。');
  storage.setItem(storageKey(userId), JSON.stringify({ version: 1, operations }));
}

function createToken() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createCloudOperation({ type, collection, recordId, record, baseRevision }) {
  const operation = {
    type,
    collection,
    recordId: String(recordId ?? ''),
    token: createToken(),
    ...(baseRevision !== undefined ? { baseRevision } : {}),
    ...(type === 'upsert' ? { record: JSON.parse(JSON.stringify(record)) } : {})
  };
  if (!isOperation(operation)) throw new Error('雲端待同步操作格式不正確。');
  return operation;
}

export function persistCloudOperation(userId, operation, storage) {
  if (!isOperation(operation)) throw new Error('雲端待同步操作格式不正確。');
  const operations = readCloudOutboxForMutation(userId, storage);
  const next = operations.filter((item) => `${item.collection}/${item.recordId}` !== `${operation.collection}/${operation.recordId}`);
  next.push(operation);
  writeCloudOutbox(userId, next, storage);
  return operation;
}

export function enqueueCloudOperation(userId, values, storage) {
  return persistCloudOperation(userId, createCloudOperation(values), storage);
}

export function completeCloudOperation(userId, operation, storage) {
  const operations = readCloudOutboxForMutation(userId, storage);
  const next = operations.filter((item) => item.token !== operation.token);
  writeCloudOutbox(userId, next, storage);
  return next.length;
}

export function replaceCloudOperation(userId, operation, storage) {
  if (!isOperation(operation)) throw new Error('雲端待同步操作格式不正確。');
  const operations = readCloudOutboxForMutation(userId, storage);
  const index = operations.findIndex((item) => item.token === operation.token);
  if (index < 0) return false;
  const next = [...operations];
  next[index] = operation;
  writeCloudOutbox(userId, next, storage);
  return true;
}

export function removeCloudOperationsForRecord(userId, collection, recordId, storage) {
  const operations = readCloudOutboxForMutation(userId, storage);
  const key = `${collection}/${recordId}`;
  const next = operations.filter((item) => `${item.collection}/${item.recordId}` !== key);
  if (next.length !== operations.length) writeCloudOutbox(userId, next, storage);
  return operations.length - next.length;
}

export function applyCloudOutbox(groups, operations) {
  const result = Object.fromEntries(
    ['beans', 'recipes', 'brews', 'experiments', 'settings']
      .map((collection) => [collection, [...(groups?.[collection] ?? [])]])
  );
  for (const operation of operations.filter(isOperation)) {
    const collection = operation.collection;
    const records = result[collection];
    const index = records.findIndex((record) => String(record.id) === operation.recordId);
    if (operation.type === 'delete') {
      if (index >= 0) records.splice(index, 1);
    } else if (index >= 0) {
      records[index] = operation.record;
    } else {
      records.push(operation.record);
    }
  }
  return result;
}
