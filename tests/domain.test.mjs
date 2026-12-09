import assert from 'node:assert/strict';
import test from 'node:test';
import { removeBrewRecord, upsertBrewRecord, validateBrewRecord } from '../src/domain/brew-record.mjs';
import { normalizeExperiment, validateBrewExperiment } from '../src/domain/brew-experiment.mjs';

test('brew record domain rules validate bean availability and bounded flavor tags', () => {
  const record = { tags: ['citrus'] };
  assert.deepEqual(validateBrewRecord({ record, bean: null }), { valid: false, reason: 'bean-unavailable' });
  assert.deepEqual(validateBrewRecord({ record, bean: { archivedAt: 'yesterday' } }), { valid: false, reason: 'bean-unavailable' });
  assert.deepEqual(validateBrewRecord({ record: { tags: Array(11).fill('tag') }, bean: {} }), { valid: false, reason: 'flavor-tags-limit' });
  const legacyTags = Array.from({ length: 100 }, (_, index) => `tag-${index}`);
  assert.deepEqual(validateBrewRecord({ record: { tags: legacyTags }, bean: {}, existing: { tags: legacyTags } }), { valid: true, reason: '' });
  assert.deepEqual(validateBrewRecord({ record: { tags: legacyTags.slice(1) }, bean: {}, existing: { tags: legacyTags } }), { valid: false, reason: 'flavor-tags-limit' });
  assert.deepEqual(validateBrewRecord({ record, bean: { archivedAt: 'yesterday' }, existing: { tags: record.tags } }), { valid: true, reason: '' });
});

test('brew collection transitions upsert records and repair affected experiments when removing a brew', () => {
  const original = [{ id: 'b1', note: 'old' }];
  assert.deepEqual(upsertBrewRecord(original, { id: 'b2' }), [{ id: 'b2' }, original[0]]);
  assert.deepEqual(upsertBrewRecord(original, { id: 'b1', note: 'new' }), [{ id: 'b1', note: 'new' }]);

  const result = removeBrewRecord({
    brews: [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }, { id: 'b4' }],
    experiments: [
      { id: 'keep', brewIds: ['b1', 'b2', 'b4'], baselineBrewId: 'b1' },
      { id: 'remove', brewIds: ['b1', 'b3'], baselineBrewId: 'b3' },
      { id: 'unrelated', brewIds: ['b2', 'b3'], baselineBrewId: 'b2' }
    ],
    brewId: 'b1'
  });
  assert.deepEqual(result.brews.map(({ id }) => id), ['b2', 'b3', 'b4']);
  assert.deepEqual(result.experiments.map(({ id }) => id), ['keep', 'unrelated']);
  assert.equal(result.experiments[0].baselineBrewId, 'b2');
  assert.deepEqual(result.updatedExperiments.map(({ id }) => id), ['keep']);
  assert.deepEqual(result.removedExperimentIds, ['remove']);
});

test('experiment validation requires 2–20 existing brews from one bean and a valid baseline', () => {
  const brews = [{ id: 'b1', beanId: 'bean-a' }, { id: 'b2', beanId: 'bean-a' }, { id: 'b3', beanId: 'bean-b' }];
  assert.equal(validateBrewExperiment({ brewIds: ['b1'] }, brews).reason, 'brew-count');
  assert.equal(validateBrewExperiment({ brewIds: ['b1', 'missing'] }, brews).reason, 'same-bean-required');
  assert.equal(validateBrewExperiment({ brewIds: ['b1', 'b3'] }, brews).reason, 'same-bean-required');
  assert.equal(validateBrewExperiment({ name: 'test', brewIds: ['b1', 'b2'], baselineBrewId: 'missing' }, brews).reason, 'baseline-required');
  assert.deepEqual(validateBrewExperiment({ id: 'e1', name: '  水溫  ', variable: 'temperature', brewIds: ['b1', 'b2', 'b2'], baselineBrewId: 'b2' }, brews), {
    ok: true,
    record: { id: 'e1', name: '水溫', variable: 'temperature', brewIds: ['b1', 'b2'], baselineBrewId: 'b2', notes: '' }
  });
  const oversized = Array.from({ length: 21 }, (_, index) => ({ id: `many-${index}`, beanId: 'same-bean' }));
  assert.equal(validateBrewExperiment({ name: 'too many', brewIds: oversized.map(({ id }) => id), baselineBrewId: oversized[0].id }, oversized).reason, 'brew-count');
});

test('legacy experiment normalization filters unavailable brews and defaults unsupported variables', () => {
  const result = normalizeExperiment({ id: 'e1', name: ' x ', variable: 'unsupported', brewIds: ['b1', 'missing', 'b2'], baselineBrewId: 'missing' }, [{ id: 'b1' }, { id: 'b2' }]);
  assert.deepEqual(result, { id: 'e1', name: 'x', variable: 'other', brewIds: ['b1', 'b2'], baselineBrewId: 'b1', notes: '' });
});
