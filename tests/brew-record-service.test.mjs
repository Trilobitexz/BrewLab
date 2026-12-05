import assert from 'node:assert/strict';
import test from 'node:test';
import { removeBrewRecord, upsertBrewRecord } from '../src/application/brew-record-service.mjs';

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
