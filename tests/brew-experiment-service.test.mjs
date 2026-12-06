import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeExperiment } from '../src/domain/brew-experiment.mjs';
import { createBrewExperimentService } from '../src/application/brew-experiment-service.mjs';

function fixture() {
  let experiments = [];
  const calls = [];
  const brews = [
    { id: 'b1', beanId: 'bean-a' },
    { id: 'b2', beanId: 'bean-a' },
    { id: 'b3', beanId: 'bean-b' }
  ];
  const service = createBrewExperimentService({
    getBrews: () => brews,
    getExperiments: () => experiments,
    setExperiments: (value) => { experiments = value; },
    persistLocal: () => calls.push('persist'),
    syncExperiment: (record) => { calls.push(['sync', record.id]); return Promise.resolve(); },
    deleteExperiment: (id) => { calls.push(['delete', id]); return Promise.resolve(); }
  });
  return { service, calls, getExperiments: () => experiments };
}

test('experiment save validates membership, persists and queues cloud sync', () => {
  const { service, calls, getExperiments } = fixture();
  const result = service.save({ id: 'e1', name: '水溫比較', variable: 'temperature', brewIds: ['b1', 'b2', 'b2'], baselineBrewId: 'b2', notes: '盲測' });
  assert.equal(result.ok, true);
  assert.deepEqual(getExperiments()[0].brewIds, ['b1', 'b2']);
  assert.equal(getExperiments()[0].baselineBrewId, 'b2');
  assert.deepEqual(calls, ['persist', ['sync', 'e1']]);
});

test('experiment save rejects too few records, mixed beans and empty names without mutation', () => {
  const { service, calls, getExperiments } = fixture();
  assert.equal(service.save({ id: 'e1', name: 'x', brewIds: ['b1'] }).reason, 'brew-count');
  assert.equal(service.save({ id: 'e1', name: 'x', brewIds: ['b1', 'b3'] }).reason, 'same-bean-required');
  assert.equal(service.save({ id: 'e1', name: ' ', brewIds: ['b1', 'b2'], baselineBrewId: 'b1' }).reason, 'name-required');
  assert.deepEqual(getExperiments(), []);
  assert.deepEqual(calls, []);
});

test('experiment deletion removes only the group and queues cloud deletion', () => {
  const { service, calls, getExperiments } = fixture();
  service.save({ id: 'e1', name: '水溫比較', brewIds: ['b1', 'b2'], baselineBrewId: 'b1' });
  calls.length = 0;
  assert.equal(service.get('e1').name, '水溫比較');
  assert.equal(service.remove('e1').ok, true);
  assert.deepEqual(getExperiments(), []);
  assert.deepEqual(calls, ['persist', ['delete', 'e1']]);
});

test('legacy experiment records normalize invalid variable and baseline against current brews', () => {
  const brews = [{ id: 'b1' }, { id: 'b2' }];
  assert.deepEqual(normalizeExperiment({ id: 'e1', name: ' x ', variable: 'unknown', brewIds: ['b1', 'missing', 'b2'], baselineBrewId: 'missing' }, brews), {
    id: 'e1', name: 'x', variable: 'other', brewIds: ['b1', 'b2'], baselineBrewId: 'b1', notes: ''
  });
});
