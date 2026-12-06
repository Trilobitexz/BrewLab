import { mergeCuratedRecipes } from '../../core/recipe-library.mjs';

const PREFIX = 'brewlab-';
const COLLECTIONS = Object.freeze(['beans', 'recipes', 'brews', 'experiments']);

export function createLocalDataRepository(storage) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    throw new TypeError('Local data repository requires a storage adapter.');
  }

  function loadValue(key, fallback) {
    try {
      const saved = storage.getItem(PREFIX + key);
      return saved === null ? fallback : JSON.parse(saved);
    } catch {
      return fallback;
    }
  }

  function saveValue(key, value) {
    storage.setItem(PREFIX + key, JSON.stringify(value));
  }

  function hasSavedData() {
    try {
      return COLLECTIONS.some((key) => storage.getItem(PREFIX + key) !== null);
    } catch {
      return true;
    }
  }

  function loadRecipes(initialRecipes) {
    const saved = loadValue('recipes', initialRecipes);
    try {
      const migrationKey = `${PREFIX}curated-recipes-v1`;
      if (storage.getItem(migrationKey) === 'complete') return Array.isArray(saved) ? saved : initialRecipes;
      const migrated = mergeCuratedRecipes(saved, initialRecipes.filter((recipe) => recipe.sourceUrl));
      if (!Array.isArray(saved) || migrated.length !== saved.length) saveValue('recipes', migrated);
      storage.setItem(migrationKey, 'complete');
      return migrated;
    } catch {
      return Array.isArray(saved) ? saved : initialRecipes;
    }
  }

  function readSavedLocalData() {
    const readCollection = (key) => {
      const value = loadValue(key, []);
      return Array.isArray(value) ? value : [];
    };
    const preferences = loadValue('settings', null);
    return {
      beans: readCollection('beans'),
      recipes: readCollection('recipes'),
      brews: readCollection('brews'),
      experiments: readCollection('experiments'),
      preferences: preferences && typeof preferences === 'object' && !Array.isArray(preferences) ? preferences : null
    };
  }

  function loadCollections({ initialBeans, initialRecipes, initialBrews }) {
    return {
      beans: loadValue('beans', initialBeans),
      recipes: loadRecipes(initialRecipes),
      brews: loadValue('brews', initialBrews),
      experiments: loadValue('experiments', [])
    };
  }

  function saveCollections({ beans, recipes, brews, experiments }) {
    saveValue('beans', beans);
    saveValue('recipes', recipes);
    saveValue('brews', brews);
    saveValue('experiments', experiments);
  }

  function hasValue(key) {
    try {
      return storage.getItem(PREFIX + key) !== null;
    } catch {
      return false;
    }
  }

  return Object.freeze({
    hasSavedData,
    hasValue,
    loadCollections,
    loadValue,
    readSavedLocalData,
    saveCollections,
    saveValue
  });
}
