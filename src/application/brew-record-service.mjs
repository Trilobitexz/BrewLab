/**
 * Application use cases for brew record changes.
 * Collection transitions are pure; state persistence and cloud operations are
 * coordinated through injected ports, while UI feedback stays with the caller.
 */
export function upsertBrewRecord(brews, record) {
  const exists = brews.some((brew) => String(brew.id) === String(record.id));
  return exists
    ? brews.map((brew) => String(brew.id) === String(record.id) ? record : brew)
    : [record, ...brews];
}

export function validateBrewRecord({ record, bean, existing }) {
  if (!bean || (!existing && bean.archivedAt)) return { valid: false, reason: 'bean-unavailable' };

  const tags = Array.isArray(record?.tags) ? record.tags : [];
  const previousTags = Array.isArray(existing?.tags) ? existing.tags : null;
  const tagsUnchanged = previousTags
    && tags.length === previousTags.length
    && tags.every((tag, index) => tag === String(previousTags[index] ?? '').trim());
  const tagsWithinLimits = tags.length <= 10 && tags.every((tag) => [...String(tag)].length <= 80);
  if (!tagsWithinLimits && !tagsUnchanged) return { valid: false, reason: 'flavor-tags-limit' };

  return { valid: true, reason: '' };
}

export function removeBrewRecord({ brews, experiments, brewId }) {
  const targetId = String(brewId);
  const nextExperiments = [];
  const updatedExperiments = [];
  const removedExperimentIds = [];

  for (const experiment of experiments) {
    const brewIds = Array.isArray(experiment.brewIds) ? experiment.brewIds : [];
    if (!brewIds.some((id) => String(id) === targetId)) {
      nextExperiments.push(experiment);
      continue;
    }

    const remainingBrewIds = brewIds.filter((id) => String(id) !== targetId);
    if (remainingBrewIds.length < 2) {
      removedExperimentIds.push(experiment.id);
      continue;
    }

    const updated = {
      ...experiment,
      brewIds: remainingBrewIds,
      baselineBrewId: String(experiment.baselineBrewId) === targetId
        ? remainingBrewIds[0]
        : experiment.baselineBrewId
    };
    nextExperiments.push(updated);
    updatedExperiments.push(updated);
  }

  return {
    brews: brews.filter((brew) => String(brew.id) !== targetId),
    experiments: nextExperiments,
    updatedExperiments,
    removedExperimentIds
  };
}

export function createBrewRecordService({
  getBrews,
  setBrews,
  getExperiments,
  setExperiments,
  persistLocal,
  syncBrew,
  deleteBrew,
  syncExperiment,
  deleteExperiment
}) {
  function save(record, { bean, existing = null } = {}) {
    const validation = validateBrewRecord({ record, bean, existing });
    if (!validation.valid) return { ok: false, reason: validation.reason };

    setBrews(upsertBrewRecord(getBrews(), record));
    persistLocal();
    return { ok: true, syncPromise: syncBrew(record) };
  }

  function remove(brewId) {
    const brews = getBrews();
    if (!brews.some((brew) => String(brew.id) === String(brewId))) return { ok: false, reason: 'brew-not-found' };

    const result = removeBrewRecord({ brews, experiments: getExperiments(), brewId });
    setBrews(result.brews);
    setExperiments(result.experiments);
    persistLocal();

    const syncPromises = [
      ...result.removedExperimentIds.map((experimentId) => deleteExperiment(experimentId)),
      ...result.updatedExperiments.map((experiment) => syncExperiment(experiment)),
      deleteBrew(brewId)
    ];
    return { ok: true, result, syncPromises };
  }

  return Object.freeze({ save, remove });
}
