import assert from 'node:assert/strict';
import test from 'node:test';
import { createBrewRecordService } from '../src/application/brew-record-service.mjs';
import { removeBrewRecord, upsertBrewRecord, validateBrewRecord } from '../src/domain/brew-record.mjs';

test('upsert adds a new brew at the beginning and replaces an existing brew by ID', () => {
  const original = [{ id: 'b1', note: 'old' }];
  const created = { id: 'b2', note: 'new' };
  assert.deepEqual(upsertBrewRecord(original, created), [created, original[0]]);

  const updated = { id: 'b1', note: 'updated' };
  assert.deepEqual(upsertBrewRecord(original, updated), [updated]);
  assert.equal(original[0].note, 'old', 'upsert does not mutate input records');
});

test('remove keeps experiment with two remaining brews and replaces a removed baseline', () => {
  const experiment = { id: 'e1', brewIds: ['b1', 'b2', 'b3'], baselineBrewId: 'b1' };
  const result = removeBrewRecord({
    brews: [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }],
    experiments: [experiment],
    brewId: 'b1'
  });

  assert.deepEqual(result.brews, [{ id: 'b2' }, { id: 'b3' }]);
  assert.deepEqual(result.experiments[0], { id: 'e1', brewIds: ['b2', 'b3'], baselineBrewId: 'b2' });
  assert.deepEqual(result.updatedExperiments, result.experiments);
  assert.deepEqual(result.removedExperimentIds, []);
  assert.deepEqual(experiment.brewIds, ['b1', 'b2', 'b3'], 'input experiment is not mutated');
});

test('remove drops experiments with fewer than two brews and leaves unrelated experiments intact', () => {
  const untouched = { id: 'e2', brewIds: ['b4', 'b5'], baselineBrewId: 'b4' };
  const result = removeBrewRecord({
    brews: [{ id: 'b1' }, { id: 'b2' }, { id: 'b4' }, { id: 'b5' }],
    experiments: [
      { id: 'e1', brewIds: ['b1', 'b2'], baselineBrewId: 'b2' },
      untouched
    ],
    brewId: 'b1'
  });

  assert.deepEqual(result.experiments, [untouched]);
  assert.deepEqual(result.updatedExperiments, []);
  assert.deepEqual(result.removedExperimentIds, ['e1']);
  assert.deepEqual(result.brews.map((brew) => brew.id), ['b2', 'b4', 'b5']);
});

test('record validation rejects unavailable beans and oversized changed flavor tags but preserves unchanged legacy tags', () => {
  const record = { id: 'b1', tags: ['a'.repeat(81)] };
  assert.deepEqual(validateBrewRecord({ record, bean: null }), { valid: false, reason: 'bean-unavailable' });
  assert.deepEqual(validateBrewRecord({ record, bean: { id: 'bean-1', archivedAt: '2026-01-01' } }), { valid: false, reason: 'bean-unavailable' });
  assert.deepEqual(validateBrewRecord({ record, bean: { id: 'bean-1' }, existing: { tags: [] } }), { valid: false, reason: 'flavor-tags-limit' });
  assert.deepEqual(validateBrewRecord({ record, bean: { id: 'bean-1', archivedAt: '2026-01-01' }, existing: { tags: record.tags } }), { valid: true, reason: '' });
});

test('application save updates state, persists locally, and delegates cloud sync through ports', async () => {
  const calls = [];
  let brews = [{ id: 'b1', note: 'old' }];
  const service = createBrewRecordService({
    getBrews: () => brews,
    setBrews: (value) => { brews = value; calls.push(['set-brews', value]); },
    getExperiments: () => [],
    setExperiments: () => assert.fail('save should not change experiments'),
    persistLocal: () => calls.push(['persist', brews[0].note]),
    syncBrew: (record) => { calls.push(['sync-brew', record.id]); return Promise.resolve('queued'); },
    deleteBrew: () => assert.fail('save should not delete a brew'),
    syncExperiment: () => assert.fail('save should not sync an experiment'),
    deleteExperiment: () => assert.fail('save should not delete an experiment')
  });
  const record = { id: 'b1', tags: ['果香'], note: 'updated' };

  const outcome = service.save(record, { bean: { id: 'bean-1' }, existing: brews[0] });

  assert.equal(outcome.ok, true);
  assert.equal(await outcome.syncPromise, 'queued');
  assert.equal(brews[0], record);
  assert.deepEqual(calls.map(([name]) => name), ['set-brews', 'persist', 'sync-brew']);
});

test('application deletion persists adjusted state and schedules affected cloud operations', async () => {
  const calls = [];
  let brews = [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }, { id: 'b4' }];
  let experiments = [
    { id: 'e1', brewIds: ['b1', 'b2'], baselineBrewId: 'b1' },
    { id: 'e2', brewIds: ['b1', 'b2', 'b3'], baselineBrewId: 'b1' }
  ];
  const service = createBrewRecordService({
    getBrews: () => brews,
    setBrews: (value) => { brews = value; calls.push(['set-brews']); },
    getExperiments: () => experiments,
    setExperiments: (value) => { experiments = value; calls.push(['set-experiments']); },
    persistLocal: () => calls.push(['persist', brews.map((brew) => brew.id).join(',')]),
    syncBrew: () => assert.fail('delete uses deleteBrew'),
    deleteBrew: (id) => { calls.push(['delete-brew', id]); return Promise.resolve(); },
    syncExperiment: (record) => { calls.push(['sync-experiment', record.id, record.baselineBrewId]); return Promise.resolve(); },
    deleteExperiment: (id) => { calls.push(['delete-experiment', id]); return Promise.resolve(); }
  });

  const outcome = service.remove('b1');

  assert.equal(outcome.ok, true);
  assert.deepEqual(brews.map((brew) => brew.id), ['b2', 'b3', 'b4']);
  assert.deepEqual(experiments.map((experiment) => [experiment.id, experiment.baselineBrewId]), [['e2', 'b2']]);
  assert.deepEqual(calls.map(([name]) => name), ['set-brews', 'set-experiments', 'persist', 'delete-experiment', 'sync-experiment', 'delete-brew']);
  await Promise.all(outcome.syncPromises);
});

test('application record service leaves state and persistence untouched on validation failure or missing delete target', () => {
  let brews = [{ id: 'b1', note: 'old' }];
  let persisted = 0;
  const service = createBrewRecordService({
    getBrews: () => brews,
    setBrews: (value) => { brews = value; },
    getExperiments: () => [],
    setExperiments: () => {},
    persistLocal: () => { persisted += 1; },
    syncBrew: () => Promise.resolve(),
    deleteBrew: () => Promise.resolve(),
    syncExperiment: () => Promise.resolve(),
    deleteExperiment: () => Promise.resolve()
  });

  assert.deepEqual(service.save({ id: 'b1', tags: ['a'.repeat(81)] }, { bean: { id: 'bean-1' }, existing: { tags: [] } }), { ok: false, reason: 'flavor-tags-limit' });
  assert.deepEqual(service.remove('missing'), { ok: false, reason: 'brew-not-found' });
  assert.equal(brews[0].note, 'old');
  assert.equal(persisted, 0);
});

test('a failed cloud operation does not roll back the locally saved brew state', async () => {
  let brews = [];
  let persistedSnapshot = null;
  const service = createBrewRecordService({
    getBrews: () => brews,
    setBrews: (value) => { brews = value; },
    getExperiments: () => [],
    setExperiments: () => {},
    persistLocal: () => { persistedSnapshot = structuredClone(brews); },
    syncBrew: async () => { throw new Error('offline'); },
    deleteBrew: async () => {},
    syncExperiment: async () => {},
    deleteExperiment: async () => {}
  });
  const record = { id: 'b1', tags: [], note: 'Saved locally first' };

  const outcome = service.save(record, { bean: { id: 'bean-1' } });

  assert.equal(outcome.ok, true);
  await assert.rejects(outcome.syncPromise, /offline/);
  assert.deepEqual(brews, [record]);
  assert.deepEqual(persistedSnapshot, [record]);
});
