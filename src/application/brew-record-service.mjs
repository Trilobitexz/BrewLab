/**
 * Application use cases for brew record changes.
 * This module owns collection transitions only; persistence and UI feedback
 * stay with the caller.
 */
export function upsertBrewRecord(brews, record) {
  const exists = brews.some((brew) => String(brew.id) === String(record.id));
  return exists
    ? brews.map((brew) => String(brew.id) === String(record.id) ? record : brew)
    : [record, ...brews];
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
