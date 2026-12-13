import { translateText } from './i18n.js';

const BUILT_IN_RECIPE_IDS = new Set(['r1', 'r2', 'r3']);

export function isBuiltInRecipe(recipe) {
  const id = String(recipe?.id ?? '');
  return BUILT_IN_RECIPE_IDS.has(id) || id.startsWith('curated-');
}

export function localizeRecipeText(value, recipe) {
  const source = String(value ?? '');
  if (!isBuiltInRecipe(recipe)) return source;

  const exact = translateText(source);
  if (exact !== source) return exact;

  const numberedPour = source.match(/^第\s*(\d+)\s*次注水｜(.+)$/);
  if (numberedPour) return `Pour ${numberedPour[1]}: ${localizeRecipeText(numberedPour[2], recipe)}`;

  const topUp = source.match(/^補足至模板總水量\s*([\d.]+)\s*g（示意）$/);
  if (topUp) return `Top up to ${topUp[1]} g total (illustrative)`;

  const estimatedPour = source.match(/^(第一|第二|最後一)段示意注水\s*([\d.]+)\s*g$/);
  if (estimatedPour) {
    const ordinal = { 第一: 'First', 第二: 'Second', 最後一: 'Final' }[estimatedPour[1]];
    return `${ordinal} illustrative pour · ${estimatedPour[2]} g`;
  }

  return source;
}

export function localizeRecipeForDisplay(recipe) {
  if (!isBuiltInRecipe(recipe)) return recipe;
  return {
    ...recipe,
    name: localizeRecipeText(recipe.name, recipe),
    grind: localizeRecipeText(recipe.grind, recipe),
    dripper: localizeRecipeText(recipe.dripper, recipe),
    brewSteps: translateText(recipe.brewSteps || ''),
    sourceTitle: localizeRecipeText(recipe.sourceTitle, recipe),
    relatedSourceTitle: localizeRecipeText(recipe.relatedSourceTitle, recipe),
    sourceNote: translateText(recipe.sourceNote || '')
  };
}
