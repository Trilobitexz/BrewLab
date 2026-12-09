import { updateBean as applyBeanUpdate } from './update-bean.mjs';
import { DATA_CONTRACT } from '../domain/data-contract.mjs';
import { isValidDateOnly } from '../shared/date-time.js';

const BEAN_TEXT_LIMITS = DATA_CONTRACT.bean;
const RECIPE_TEXT_LIMITS = Object.freeze({
  name: DATA_CONTRACT.recipe.name,
  beanId: DATA_CONTRACT.recipe.beanId,
  grinder: DATA_CONTRACT.recipe.grinder,
  grind: DATA_CONTRACT.recipe.grind,
  dripper: DATA_CONTRACT.recipe.dripper,
  brewSteps: DATA_CONTRACT.recipe.brewSteps,
  sourceTitle: DATA_CONTRACT.recipe.sourceTitle,
  sourceUrl: DATA_CONTRACT.recipe.sourceUrl,
  relatedSourceTitle: DATA_CONTRACT.recipe.relatedSourceTitle,
  relatedSourceUrl: DATA_CONTRACT.recipe.relatedSourceUrl,
  sourceNote: DATA_CONTRACT.recipe.sourceNote
});

function validateBeanRecord(bean) {
  if (!bean || typeof bean !== 'object' || Array.isArray(bean)) return 'bean-invalid';
  if (!String(bean.id ?? '').trim() || String(bean.id).length > 1500 || String(bean.id).includes('/')) return 'bean-id-invalid';
  if (!String(bean.name ?? '').trim()) return 'bean-name-required';

  for (const [field, limit] of Object.entries(BEAN_TEXT_LIMITS)) {
    const value = bean[field];
    if (value == null) continue;
    if (typeof value !== 'string' || value.length > limit) return 'bean-field-invalid';
  }
  if (bean.roastDate && !isValidDateOnly(bean.roastDate)) return 'bean-roast-date-invalid';

  return '';
}

function normalizeBeanRecord(bean) {
  return Object.fromEntries(Object.entries(bean).map(([field, value]) => [
    field,
    typeof value === 'string' ? value.trim() : value
  ]));
}

function validHttpsUrl(value) {
  if (!value) return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function validateRecipeRecord({ recipe, beans, existing }) {
  if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe)) return 'recipe-invalid';
  if (!String(recipe.id ?? '').trim() || String(recipe.id).length > 1500 || String(recipe.id).includes('/')) return 'recipe-id-invalid';
  if (!String(recipe.name ?? '').trim()) return 'recipe-name-required';
  if (!String(recipe.dripper ?? '').trim()) return 'recipe-dripper-required';

  for (const [field, limit] of Object.entries(RECIPE_TEXT_LIMITS)) {
    const value = recipe[field];
    if (value == null) continue;
    if (typeof value !== 'string' || value.length > limit) return 'recipe-field-invalid';
  }

  const dose = Number(recipe.dose);
  const water = Number(recipe.water);
  const temperature = Number(recipe.temp);
  const time = Number(recipe.time);
  if (!Number.isFinite(dose) || dose <= DATA_CONTRACT.recipe.doseMinExclusive || dose > DATA_CONTRACT.recipe.doseMax) return 'recipe-dose-invalid';
  if (!Number.isFinite(water) || water <= DATA_CONTRACT.recipe.waterMinExclusive || water > DATA_CONTRACT.recipe.waterMax) return 'recipe-water-invalid';
  if (!Number.isFinite(temperature) || temperature < DATA_CONTRACT.recipe.temperatureMin || temperature > DATA_CONTRACT.recipe.temperatureMax) return 'recipe-temperature-invalid';
  if (!Number.isInteger(time) || time < DATA_CONTRACT.recipe.timeMin || time > DATA_CONTRACT.recipe.timeMax) return 'recipe-time-invalid';

  for (const field of ['sourceUrl', 'relatedSourceUrl']) {
    const value = String(recipe[field] ?? '').trim();
    const previousValue = String(existing?.[field] ?? '').trim();
    if (value !== previousValue && !validHttpsUrl(value)) return 'recipe-source-url-invalid';
  }

  const beanId = String(recipe.beanId ?? '').trim();
  if (beanId) {
    const bean = beans.find(item => String(item.id) === beanId);
    const unchangedArchivedLink = existing && String(existing.beanId ?? '') === beanId;
    if (!bean && !unchangedArchivedLink) return 'recipe-bean-not-found';
    if (bean?.archivedAt && !unchangedArchivedLink) return 'recipe-bean-archived';
  }

  return '';
}

function upsertRecord(records, record) {
  const exists = records.some(item => String(item.id) === String(record.id));
  return exists
    ? records.map(item => String(item.id) === String(record.id) ? record : item)
    : [record, ...records];
}

export function createCatalogService({
  getBeans,
  setBeans,
  getRecipes,
  setRecipes,
  persistLocal,
  syncBean,
  syncRecipe,
  deleteRecipe,
  now = () => new Date().toISOString()
}) {
  function createBean(bean) {
    const normalized = bean && typeof bean === 'object' && !Array.isArray(bean)
      ? normalizeBeanRecord(bean)
      : bean;
    const validation = validateBeanRecord(normalized);
    if (validation) return { ok: false, reason: validation };
    if (getBeans().some(item => String(item.id) === String(normalized.id))) return { ok: false, reason: 'bean-id-exists' };

    const nextBeans = [normalized, ...getBeans()];
    setBeans(nextBeans);
    persistLocal();
    return { ok: true, bean: normalized, syncPromise: syncBean(normalized) };
  }

  function updateBean(beanId, changes) {
    let result;
    try {
      result = applyBeanUpdate({ beans: getBeans(), beanId, changes });
    } catch (error) {
      return { ok: false, reason: error?.code || 'bean-update-invalid' };
    }

    setBeans(result.beans);
    persistLocal();
    return { ok: true, ...result, syncPromise: syncBean(result.bean) };
  }

  function setArchived(beanId, archived) {
    const beans = getBeans();
    const current = beans.find(item => String(item.id) === String(beanId));
    if (!current) return { ok: false, reason: 'bean-not-found' };
    if (Boolean(current.archivedAt) === archived) return { ok: false, reason: archived ? 'bean-already-archived' : 'bean-already-active' };

    const bean = { ...current, archivedAt: archived ? now() : null };
    setBeans(beans.map(item => item === current ? bean : item));
    persistLocal();
    return { ok: true, bean, syncPromise: syncBean(bean) };
  }

  function saveRecipe(recipe) {
    const recipes = getRecipes();
    const existing = recipes.find(item => String(item.id) === String(recipe?.id)) ?? null;
    const normalized = recipe && typeof recipe === 'object' && !Array.isArray(recipe)
      ? Object.fromEntries(Object.entries(recipe).map(([field, value]) => [
        field,
        typeof value === 'string' ? value.trim() : value
      ]))
      : recipe;
    const validation = validateRecipeRecord({ recipe: normalized, beans: getBeans(), existing });
    if (validation) return { ok: false, reason: validation };

    setRecipes(upsertRecord(recipes, normalized));
    persistLocal();
    return { ok: true, recipe: normalized, syncPromise: syncRecipe(normalized) };
  }

  function removeRecipe(recipeId) {
    const recipes = getRecipes();
    if (!recipes.some(recipe => String(recipe.id) === String(recipeId))) return { ok: false, reason: 'recipe-not-found' };

    setRecipes(recipes.filter(recipe => String(recipe.id) !== String(recipeId)));
    persistLocal();
    return { ok: true, syncPromise: deleteRecipe(recipeId) };
  }

  return Object.freeze({
    createBean,
    updateBean,
    archiveBean: beanId => setArchived(beanId, true),
    restoreBean: beanId => setArchived(beanId, false),
    saveRecipe,
    removeRecipe
  });
}
