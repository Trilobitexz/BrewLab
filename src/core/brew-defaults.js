const PARAMETER_FIELDS = ['dose', 'water', 'temp', 'dripper', 'time', 'grinder', 'grind'];

export function latestBrewForBean(brews, beanId) {
  if (!beanId) return null;
  return brews
    .filter((brew) => brew.beanId === beanId)
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))[0] ?? null;
}

export function resolveBrewDefaults({ brews, beanId, preferences, recipe }) {
  if (recipe) return recipe;
  return latestBrewForBean(brews, beanId) ?? preferences;
}

export function brewParameters(source, fallback) {
  return Object.fromEntries(
    PARAMETER_FIELDS.map((field) => [field, source?.[field] ?? fallback?.[field] ?? ''])
  );
}
