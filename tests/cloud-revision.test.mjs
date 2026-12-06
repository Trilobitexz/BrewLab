import assert from 'node:assert/strict';
import test from 'node:test';
import { CloudRevisionConflictError, getSyncRevision, nextSyncRevision } from '../src/core/cloud-revision.mjs';

test('legacy Firestore records start at revision zero and upgrade on their first write', () => {
  assert.equal(getSyncRevision({ updatedAt: 'legacy' }), 0);
  assert.equal(nextSyncRevision({ exists: true, data: { updatedAt: 'legacy' }, expectedRevision: 0 }), 1);
  assert.equal(nextSyncRevision({ exists: false, data: null, expectedRevision: null }), 1);
});

test('a matching document revision advances exactly once', () => {
  assert.equal(nextSyncRevision({ exists: true, data: { syncRevision: 8 }, expectedRevision: 8 }), 9);
});

test('a stale update or delete receives the latest cloud revision without mutating it', () => {
  assert.throws(
    () => nextSyncRevision({ exists: true, data: { syncRevision: 12 }, expectedRevision: 11 }),
    error => error instanceof CloudRevisionConflictError && error.remoteRevision === 12 && !error.remoteDeleted
  );
  assert.throws(
    () => nextSyncRevision({ exists: false, data: null, expectedRevision: 11 }),
    error => error instanceof CloudRevisionConflictError && error.remoteRevision === null && error.remoteDeleted
  );
});

test('missing and malformed revision values fail closed for existing documents', () => {
  assert.throws(() => nextSyncRevision({ exists: true, data: { syncRevision: '4' }, expectedRevision: 4 }), CloudRevisionConflictError);
  assert.throws(() => nextSyncRevision({ exists: true, data: { syncRevision: 4 }, expectedRevision: undefined }), CloudRevisionConflictError);
});
