import assert from 'node:assert/strict';
import test from 'node:test';
import { createCatalogService } from '../src/application/catalog-service.mjs';

function createHarness({ beans = [], recipes = [], now = () => '2026-12-05T12:00:00.000Z' } = {}) {
  const calls = [];
  const state = { beans, recipes };
  const service = createCatalogService({
    getBeans: () => state.beans,
    setBeans: value => { state.beans = value; calls.push(['set-beans']); },
    getRecipes: () => state.recipes,
    setRecipes: value => { state.recipes = value; calls.push(['set-recipes']); },
    persistLocal: () => calls.push(['persist']),
    syncBean: bean => { calls.push(['sync-bean', bean.id]); return Promise.resolve(); },
    syncRecipe: recipe => { calls.push(['sync-recipe', recipe.id]); return Promise.resolve(); },
    deleteRecipe: id => { calls.push(['delete-recipe', id]); return Promise.resolve(); },
    now
  });
  return { calls, service, state };
}

const validRecipe = overrides => ({
  id: 'recipe-1',
  name: '  Daily pour  ',
  beanId: '',
  dose: 15,
  water: 240,
  temp: 92,
  grinder: '',
  grind: 'medium fine',
  dripper: '  Hario V60  ',
  time: 165,
  ...overrides
});

test('catalog service creates and normalizes a bean before local persistence and cloud sync', async () => {
  const { calls, service, state } = createHarness({ beans: [{ id: 'bean-old', name: 'Old' }] });
  const outcome = service.createBean({ id: 'bean-new', name: '  Ethiopia  ', origin: '  Guji  ', note: '' });

  assert.equal(outcome.ok, true);
  assert.deepEqual(state.beans.map(bean => bean.name), ['Ethiopia', 'Old']);
  assert.equal(state.beans[0].origin, 'Guji');
  assert.deepEqual(calls, [['set-beans'], ['persist'], ['sync-bean', 'bean-new']]);
  await outcome.syncPromise;
});

test('bean creation rejects invalid names, oversized fields, and duplicate IDs without side effects', () => {
  const { calls, service, state } = createHarness({ beans: [{ id: 'bean-1', name: 'Existing' }] });

  assert.equal(service.createBean({ id: 'bean-2', name: '   ' }).reason, 'bean-name-required');
  assert.equal(service.createBean({ id: 'bean-2', name: 'Valid', origin: 'x'.repeat(161) }).reason, 'bean-field-invalid');
  assert.equal(service.createBean({ id: 'bean-2', name: 'Valid', roastLevel: 'x'.repeat(31) }).reason, 'bean-field-invalid');
  assert.equal(service.createBean({ id: 'bean-2', name: 'Valid', roastDate: '2026-02-30' }).reason, 'bean-roast-date-invalid');
  assert.equal(service.createBean({ id: 'bean-1', name: 'Duplicate' }).reason, 'bean-id-exists');
  assert.deepEqual(state.beans.map(bean => bean.name), ['Existing']);
  assert.deepEqual(calls, []);
});

test('bean updates delegate domain validation and persist the replacement without changing unrelated records', async () => {
  const bean = { id: 'bean-1', name: 'Old name', origin: 'Guji' };
  const { calls, service, state } = createHarness({ beans: [bean, { id: 'bean-2', name: 'Other' }] });

  const outcome = service.updateBean('bean-1', { name: '  New name  ', origin: '  Sidama  ' });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.renamed, true);
  assert.equal(state.beans[0].name, 'New name');
  assert.equal(state.beans[0].origin, 'Sidama');
  assert.equal(bean.name, 'Old name', 'the prior state object is not mutated');
  assert.deepEqual(calls, [['set-beans'], ['persist'], ['sync-bean', 'bean-1']]);
  await outcome.syncPromise;
});

test('bean archive and restore clone state and preserve the record identity', async () => {
  const bean = { id: 'bean-1', name: 'Ethiopia', archivedAt: null };
  const { calls, service, state } = createHarness({ beans: [bean] });

  const archived = service.archiveBean('bean-1');
  assert.equal(archived.ok, true);
  assert.equal(archived.bean.archivedAt, '2026-12-05T12:00:00.000Z');
  assert.equal(bean.archivedAt, null);
  assert.equal(service.archiveBean('bean-1').reason, 'bean-already-archived');

  const restored = service.restoreBean('bean-1');
  assert.equal(restored.ok, true);
  assert.equal(restored.bean.id, 'bean-1');
  assert.equal(restored.bean.archivedAt, null);
  assert.equal(service.restoreBean('missing').reason, 'bean-not-found');
  assert.deepEqual(calls.filter(([name]) => name === 'persist'), [['persist'], ['persist']]);
  assert.equal(state.beans[0].archivedAt, null);
  await Promise.all([archived.syncPromise, restored.syncPromise]);
});

test('recipe creation and update validate associated beans, keep immutable transitions, and sync', async () => {
  const { calls, service, state } = createHarness({
    beans: [{ id: 'bean-1', name: 'Coffee' }],
    recipes: [validRecipe({ id: 'existing', name: 'Starter' })]
  });
  const original = state.recipes[0];
  const created = service.saveRecipe(validRecipe({ id: 'new', beanId: 'bean-1' }));
  const updated = service.saveRecipe({ ...original, name: 'Updated' });

  assert.equal(created.ok, true);
  assert.equal(created.recipe.name, 'Daily pour');
  assert.equal(created.recipe.dripper, 'Hario V60');
  assert.equal(updated.ok, true);
  assert.equal(state.recipes.find(recipe => recipe.id === 'existing').name, 'Updated');
  assert.equal(original.name, 'Starter', 'updating a recipe does not mutate the prior state object');
  assert.deepEqual(calls.filter(([name]) => name === 'persist'), [['persist'], ['persist']]);
  await Promise.all([created.syncPromise, updated.syncPromise]);
});

test('recipe validation rejects bad bounds, unsafe source URLs, and unavailable bean links', () => {
  const { calls, service } = createHarness({ beans: [{ id: 'bean-1', name: 'Coffee', archivedAt: 'archived' }] });

  assert.equal(service.saveRecipe(validRecipe({ id: 'bad-dose', dose: 101 })).reason, 'recipe-dose-invalid');
  assert.equal(service.saveRecipe(validRecipe({ id: 'bad-url', sourceUrl: 'http://example.test' })).reason, 'recipe-source-url-invalid');
  assert.equal(service.saveRecipe(validRecipe({ id: 'bad-bean', beanId: 'bean-1' })).reason, 'recipe-bean-archived');
  assert.deepEqual(calls, []);
});

test('an unchanged archived or missing bean link remains editable for legacy recipes', () => {
  const prior = validRecipe({ id: 'old', beanId: 'removed-bean' });
  const { service, state } = createHarness({ recipes: [prior] });

  const result = service.saveRecipe({ ...prior, name: 'Updated legacy recipe' });

  assert.equal(result.ok, true);
  assert.equal(state.recipes[0].name, 'Updated legacy recipe');
});

test('recipe deletion removes locally and queues cloud deletion only when the recipe exists', async () => {
  const { calls, service, state } = createHarness({ recipes: [validRecipe({ id: 'recipe-1' })] });

  assert.equal(service.removeRecipe('missing').reason, 'recipe-not-found');
  const result = service.removeRecipe('recipe-1');

  assert.equal(result.ok, true);
  assert.deepEqual(state.recipes, []);
  assert.deepEqual(calls, [['set-recipes'], ['persist'], ['delete-recipe', 'recipe-1']]);
  await result.syncPromise;
});

test('failed catalog validation leaves collections and persistence untouched', () => {
  const { calls, service, state } = createHarness({ recipes: [validRecipe({ id: 'recipe-1' })] });

  assert.equal(service.saveRecipe(validRecipe({ id: 'recipe-1', water: 0 })).ok, false);
  assert.equal(service.updateBean('missing', { name: 'No bean' }).ok, false);
  assert.equal(state.recipes.length, 1);
  assert.deepEqual(calls, []);
});
