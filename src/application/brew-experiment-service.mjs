import { validateBrewExperiment } from '../domain/brew-experiment.mjs';

export function createBrewExperimentService({ getBrews, getExperiments, setExperiments, persistLocal, syncExperiment, deleteExperiment }) {
  function save(input) {
    const validation = validateBrewExperiment(input, getBrews());
    if (!validation.ok) return validation;
    const record = validation.record;
    setExperiments([record, ...getExperiments()]);
    persistLocal();
    return { ok: true, record, syncPromise: syncExperiment(record) };
  }

  function remove(id) {
    const experiment = getExperiments().find((item) => String(item.id) === String(id));
    if (!experiment) return { ok: false, reason: 'experiment-not-found' };
    setExperiments(getExperiments().filter((item) => String(item.id) !== String(id)));
    persistLocal();
    return { ok: true, syncPromise: deleteExperiment(id) };
  }

  function get(id) {
    return getExperiments().find((item) => String(item.id) === String(id)) || null;
  }

  return Object.freeze({ save, remove, get });
}
