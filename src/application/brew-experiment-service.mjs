export const EXPERIMENT_VARIABLES = Object.freeze([
  ['temperature', '水溫'], ['ratio', '粉水比'], ['time', '總沖煮時間'],
  ['grind', '研磨度'], ['pour', '注水方式'], ['other', '其他']
]);

export function normalizeExperiment(experiment, brews = []) {
  const brewIds = [...new Set((experiment.brewIds || []).map(String).filter((id) => brews.some((brew) => String(brew.id) === id)))];
  const baselineBrewId = brewIds.includes(String(experiment.baselineBrewId)) ? String(experiment.baselineBrewId) : brewIds[0] || '';
  return {
    ...experiment,
    name: String(experiment.name || '').trim(),
    variable: EXPERIMENT_VARIABLES.some(([key]) => key === experiment.variable) ? experiment.variable : 'other',
    baselineBrewId,
    brewIds,
    notes: String(experiment.notes || '').trim()
  };
}

export function createBrewExperimentService({ getBrews, getExperiments, setExperiments, persistLocal, syncExperiment, deleteExperiment }) {
  function save(input) {
    const brewIds = [...new Set((input.brewIds || []).map(String))];
    if (brewIds.length < 2 || brewIds.length > 20) return { ok: false, reason: 'brew-count' };
    const selected = getBrews().filter((brew) => brewIds.includes(String(brew.id)));
    if (selected.length !== brewIds.length || new Set(selected.map((brew) => String(brew.beanId || brew.beanName))).size !== 1) {
      return { ok: false, reason: 'same-bean-required' };
    }
    if (!brewIds.includes(String(input.baselineBrewId || ''))) return { ok: false, reason: 'baseline-required' };
    const record = normalizeExperiment({ ...input, brewIds }, getBrews());
    if (!record.name) return { ok: false, reason: 'name-required' };
    if (!record.brewIds.includes(record.baselineBrewId)) return { ok: false, reason: 'baseline-required' };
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
