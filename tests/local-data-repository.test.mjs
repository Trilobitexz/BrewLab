import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalDataRepository } from '../src/infrastructure/browser/local-data-repository.js';

function createStorage(entries = []) {
  const values = new Map(entries);
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test('loads existing brewlab keys and preserves collection data during persistence', () => {
  const storage = createStorage([
    ['brewlab-beans', JSON.stringify([{ id: 'bean-1' }])],
    ['brewlab-recipes', JSON.stringify([{ id: 'custom' }])],
    ['brewlab-brews', JSON.stringify([{ id: 'brew-1' }])],
    ['brewlab-experiments', JSON.stringify([{ id: 'experiment-1' }])]
  ]);
  const repository = createLocalDataRepository(storage);
  const defaults = { initialBeans: [], initialRecipes: [], initialBrews: [] };

  assert.equal(repository.hasSavedData(), true);
  assert.deepEqual(repository.loadCollections(defaults), {
    beans: [{ id: 'bean-1' }], recipes: [{ id: 'custom' }], brews: [{ id: 'brew-1' }], experiments: [{ id: 'experiment-1' }]
  });
  repository.saveCollections({ beans: [], recipes: [], brews: [], experiments: [] });
  assert.equal(storage.getItem('brewlab-beans'), '[]');
  assert.equal(storage.getItem('brewlab-experiments'), '[]');
});

test('migrates missing curated recipes once without overwriting a saved recipe', () => {
  const storage = createStorage([['brewlab-recipes', JSON.stringify([{ id: 'custom', name: '個人模板' }])]]);
  const repository = createLocalDataRepository(storage);
  const initialRecipes = [
    { id: 'curated', name: '內建模板', sourceUrl: 'https://example.test/recipe' },
    { id: 'not-curated', name: '沒有來源' }
  ];

  const migrated = repository.loadCollections({ initialBeans: [], initialRecipes, initialBrews: [] }).recipes;
  assert.deepEqual(migrated, [{ id: 'custom', name: '個人模板' }, initialRecipes[0]]);
  assert.equal(storage.getItem('brewlab-curated-recipes-v1'), 'complete');
  assert.deepEqual(repository.loadCollections({ initialBeans: [], initialRecipes: [], initialBrews: [] }).recipes, migrated);
});

test('ignores malformed saved collections when preparing local import data', () => {
  const storage = createStorage([
    ['brewlab-beans', '{invalid'],
    ['brewlab-recipes', JSON.stringify({ id: 'not-an-array' })],
    ['brewlab-settings', JSON.stringify(['not-preferences'])]
  ]);
  const repository = createLocalDataRepository(storage);

  assert.deepEqual(repository.readSavedLocalData(), {
    beans: [], recipes: [], brews: [], experiments: [], preferences: null
  });
  assert.equal(repository.hasValue('settings'), true);
});

test('requires a storage adapter instead of reading browser globals', () => {
  assert.throws(() => createLocalDataRepository(), /storage adapter/);
  assert.equal(createLocalDataRepository(createStorage()).hasSavedData(), false);
});
