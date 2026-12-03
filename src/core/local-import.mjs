const SAFE_IMPORT_ID = /^[A-Za-z0-9_-]{1,128}$/;

function fingerprint(record) {
  const stable = Object.fromEntries(
    Object.entries(record)
      .filter(([key, value]) => key !== 'id' && value !== undefined && value !== null && value !== '')
      .sort(([left], [right]) => left.localeCompare(right))
  );
  return JSON.stringify(stable);
}

function generateId(prefix) {
  const token = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-import-${token.replaceAll('-', '')}`;
}

function removeUnchangedSeeds(records = [], seeds = [], retainedIds = new Set()) {
  const seedsById = new Map(seeds.map((record) => [String(record.id), record]));
  return records.filter((record) => {
    const seed = seedsById.get(String(record?.id));
    return !seed || retainedIds.has(String(record.id)) || fingerprint(record) !== fingerprint(seed);
  });
}

function prepareRecords(localRecords, cloudRecords, prefix, transform, createId) {
  const idMap = new Map();
  const cloudByFingerprint = new Map();
  const usedIds = new Set();
  const pending = [];
  const localIds = new Set();
  let duplicates = 0;
  let rekeyed = 0;
  let invalid = 0;

  for (const record of cloudRecords) {
    const id = String(record?.id ?? '');
    if (!id) continue;
    usedIds.add(id);
    cloudByFingerprint.set(fingerprint(record), record);
  }

  for (const source of localRecords) {
    if (!source || typeof source !== 'object' || Array.isArray(source) || !String(source.id ?? '')) {
      invalid += 1;
      continue;
    }
    const sourceId = String(source.id);
    if (localIds.has(sourceId)) {
      invalid += 1;
      continue;
    }
    localIds.add(sourceId);

    const prepared = transform({ ...source });
    if (!prepared || typeof prepared !== 'object' || Array.isArray(prepared)) {
      invalid += 1;
      continue;
    }
    const match = cloudByFingerprint.get(fingerprint(prepared));
    if (match) {
      idMap.set(sourceId, String(match.id));
      duplicates += 1;
      continue;
    }

    let id = sourceId;
    if (!SAFE_IMPORT_ID.test(id) || usedIds.has(id)) {
      do {
        id = createId(prefix);
      } while (usedIds.has(id) || !SAFE_IMPORT_ID.test(String(id)));
      rekeyed += 1;
    }
    const record = { ...prepared, id };
    pending.push(record);
    usedIds.add(id);
    idMap.set(sourceId, id);
    cloudByFingerprint.set(fingerprint(prepared), record);
  }

  return { records: pending, idMap, duplicates, rekeyed, invalid };
}

export function buildLocalImportPlan(localData, cloudData, demoData, options = {}) {
  const createId = options.createId ?? generateId;
  const localGroups = localData ?? {};
  const cloudGroups = cloudData ?? {};
  const seeds = demoData ?? {};
  const sourceRecipes = localGroups.recipes ?? [];
  const sourceBrews = localGroups.brews ?? [];
  const sourceExperiments = localGroups.experiments ?? [];
  const referencedBeanIds = new Set([
    ...sourceRecipes.map((record) => String(record?.beanId ?? '')).filter(Boolean),
    ...sourceBrews.map((record) => String(record?.beanId ?? '')).filter(Boolean)
  ]);
  const referencedRecipeIds = new Set(sourceBrews.map((record) => String(record?.recipeId ?? '')).filter(Boolean));
  const referencedBrewIds = new Set(sourceExperiments.flatMap((record) => Array.isArray(record?.brewIds) ? record.brewIds.map(String) : []));

  const beans = prepareRecords(
    removeUnchangedSeeds(localGroups.beans ?? [], seeds.beans ?? [], referencedBeanIds),
    cloudGroups.beans ?? [],
    'bean',
    (record) => record,
    createId
  );
  const recipes = prepareRecords(
    removeUnchangedSeeds(sourceRecipes, seeds.recipes ?? [], referencedRecipeIds),
    cloudGroups.recipes ?? [],
    'recipe',
    (record) => ({
      ...record,
      beanId: beans.idMap.get(String(record.beanId ?? '')) ?? record.beanId ?? ''
    }),
    createId
  );
  const brews = prepareRecords(
    removeUnchangedSeeds(localGroups.brews ?? [], seeds.brews ?? [], referencedBrewIds),
    cloudGroups.brews ?? [],
    'brew',
    (record) => ({
      ...record,
      beanId: beans.idMap.get(String(record.beanId ?? '')) ?? record.beanId ?? '',
      recipeId: recipes.idMap.get(String(record.recipeId ?? '')) ?? record.recipeId
    }),
    createId
  );
  const experiments = prepareRecords(
    sourceExperiments,
    cloudGroups.experiments ?? [],
    'experiment',
    (record) => {
      if (!Array.isArray(record.brewIds) || !record.brewIds.every((id) => typeof id === 'string' || typeof id === 'number')) return null;
      const brewIds = [...new Set(record.brewIds.map((id) => brews.idMap.get(String(id)) ?? String(id)))];
      const baselineBrewId = brews.idMap.get(String(record.baselineBrewId ?? '')) ?? String(record.baselineBrewId ?? '');
      const availableIds = new Set([...brews.records, ...(cloudGroups.brews ?? [])].map((brew) => String(brew.id)));
      const retainedIds = brewIds.filter((id) => availableIds.has(id));
      if (retainedIds.length < 2 || !retainedIds.includes(baselineBrewId)) return null;
      return {
        ...record,
        baselineBrewId,
        brewIds: retainedIds
      };
    },
    createId
  );

  const cloudHasSettings = (cloudGroups.settings ?? []).length > 0;
  const preferences = localGroups.preferences && !cloudHasSettings
    ? { ...localGroups.preferences }
    : null;
  const duplicateCount = beans.duplicates + recipes.duplicates + brews.duplicates + experiments.duplicates;
  const rekeyedCount = beans.rekeyed + recipes.rekeyed + brews.rekeyed + experiments.rekeyed;
  const invalidCount = beans.invalid + recipes.invalid + brews.invalid + experiments.invalid;
  const counts = {
    beans: beans.records.length,
    recipes: recipes.records.length,
    brews: brews.records.length,
    experiments: experiments.records.length,
    settings: preferences ? 1 : 0,
    duplicates: duplicateCount,
    rekeyed: rekeyedCount,
    invalid: invalidCount,
    settingsSkipped: Boolean(localGroups.preferences && cloudHasSettings)
  };

  return {
    beans: beans.records,
    recipes: recipes.records,
    brews: brews.records,
    experiments: experiments.records,
    preferences,
    counts,
    hasChanges: counts.beans + counts.recipes + counts.brews + counts.experiments + counts.settings > 0
  };
}
