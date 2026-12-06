export const CLOUD_REVISION_CONFLICT = 'brewlab/cloud-revision-conflict';

export class CloudRevisionConflictError extends Error {
  constructor({ remoteRevision = null, remoteDeleted = false } = {}) {
    super('Cloud data changed after this device loaded it.');
    this.name = 'CloudRevisionConflictError';
    this.code = CLOUD_REVISION_CONFLICT;
    this.remoteRevision = remoteRevision;
    this.remoteDeleted = Boolean(remoteDeleted);
  }
}

export function getSyncRevision(data) {
  if (!data || !Object.hasOwn(data, 'syncRevision')) return 0;
  return Number.isSafeInteger(data.syncRevision) && data.syncRevision >= 0
    ? data.syncRevision
    : null;
}

export function nextSyncRevision({ exists, data, expectedRevision }) {
  if (!exists) {
    if (Number.isInteger(expectedRevision) && expectedRevision >= 0) {
      throw new CloudRevisionConflictError({ remoteDeleted: true });
    }
    return 1;
  }

  const remoteRevision = getSyncRevision(data);
  const remoteDeleted = Boolean(data?.deletedAt);
  if (remoteRevision === null || !Number.isInteger(expectedRevision) || expectedRevision !== remoteRevision) {
    throw new CloudRevisionConflictError({ remoteRevision, remoteDeleted });
  }
  return remoteRevision + 1;
}
