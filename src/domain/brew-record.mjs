import { DATA_CONTRACT } from './data-contract.mjs';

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
  const tagsWithinLimits = tags.length <= DATA_CONTRACT.flavorTags.maxEditable
    && tags.every((tag) => [...String(tag)].length <= DATA_CONTRACT.flavorTags.maxLength);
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
