export function mergeCuratedRecipes(savedRecipes, curatedRecipes) {
  const saved = Array.isArray(savedRecipes) ? savedRecipes : [];
  const existingIds = new Set(saved.filter((recipe) => recipe && recipe.id != null).map((recipe) => String(recipe.id)));
  const additions = (Array.isArray(curatedRecipes) ? curatedRecipes : []).filter((recipe) => {
    if (!recipe || recipe.id == null || existingIds.has(String(recipe.id))) return false;
    existingIds.add(String(recipe.id));
    return true;
  });
  return [...saved, ...additions];
}
