import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationStateCoordinator } from '../src/application/application-state-coordinator.mjs';

const normalizePreferences = (value) => value ?? { timezone: 'Asia/Taipei' };

test('application state exposes collections and preferences as a single read model', () => {
  const state = createApplicationStateCoordinator({ beans: [{ id: 'bean-1' }], preferences: { timezone: 'Asia/Tokyo' } });

  assert.deepEqual(state.getCollections(), {
    beans: [{ id: 'bean-1' }], recipes: [], brews: [], experiments: []
  });
  assert.deepEqual(state.getData(), {
    beans: [{ id: 'bean-1' }], recipes: [], brews: [], experiments: [], preferences: { timezone: 'Asia/Tokyo' }
  });
  state.brews = [{ id: 'brew-1' }];
  assert.equal(state.getData().brews[0].id, 'brew-1');
});

test('local account snapshot restores application data and is consumed once', () => {
  const state = createApplicationStateCoordinator({
    beans: [{ id: 'local-bean' }],
    brews: [{ id: 'local-brew' }],
    preferences: { timezone: 'Asia/Taipei' },
    localDemoPreview: true
  });
  const localImportData = { beans: [{ id: 'saved-bean' }] };
  state.captureLocalSnapshot(localImportData);
  state.beans = [{ id: 'cloud-bean' }];
  state.preferences = { timezone: 'Europe/London' };
  localImportData.beans[0].id = 'mutated-after-capture';

  assert.deepEqual(state.getLocalImportData(null), { beans: [{ id: 'saved-bean' }] });
  assert.equal(state.restoreLocalSnapshot(normalizePreferences), true);
  assert.deepEqual(state.beans, [{ id: 'local-bean' }]);
  assert.deepEqual(state.preferences, { timezone: 'Asia/Taipei' });
  assert.equal(state.localDemoPreview, true);
  assert.equal(state.restoreLocalSnapshot(normalizePreferences), false);
});

test('account data replacement and local backup merge preserve the established collection contract', () => {
  const state = createApplicationStateCoordinator({ beans: [{ id: 'existing' }] });
  state.installAccountData({
    beans: [{ id: 'cloud-bean' }], recipes: [{ id: 'cloud-recipe' }], brews: [], experiments: [],
    settings: [{ timezone: 'Asia/Tokyo' }]
  }, normalizePreferences);
  assert.deepEqual(state.getCollections(), {
    beans: [{ id: 'cloud-bean' }], recipes: [{ id: 'cloud-recipe' }], brews: [], experiments: []
  });
  assert.deepEqual(state.preferences, { timezone: 'Asia/Tokyo' });

  state.mergeLocalImportPlan({ beans: [{ id: 'imported' }], recipes: [], brews: [], experiments: [], preferences: { timezone: 'UTC' } }, normalizePreferences);
  assert.deepEqual(state.beans.map(({ id }) => id), ['cloud-bean', 'imported']);
  assert.deepEqual(state.preferences, { timezone: 'UTC' });

  state.clearAccountData(normalizePreferences);
  assert.deepEqual(state.getCollections(), { beans: [], recipes: [], brews: [], experiments: [] });
  assert.deepEqual(state.preferences, { timezone: 'Asia/Taipei' });
});
