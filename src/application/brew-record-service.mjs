import { removeBrewRecord, upsertBrewRecord, validateBrewRecord } from '../domain/brew-record.mjs';

/**
 * Application use cases for brew record changes.
 * Collection transitions are pure; state persistence and cloud operations are
 * coordinated through injected ports, while UI feedback stays with the caller.
 */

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
