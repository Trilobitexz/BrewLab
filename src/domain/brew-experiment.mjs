export const EXPERIMENT_VARIABLE_KEYS = Object.freeze([
  'temperature', 'ratio', 'time', 'grind', 'pour', 'other'
]);

export function normalizeExperiment(experiment = {}, brews = []) {
  const input = experiment ?? {};
  const candidates = Array.isArray(input.brewIds) ? input.brewIds : [];
  const brewIds = [...new Set(candidates.map(String).filter((id) => brews.some((brew) => String(brew.id) === id)))];
  const baselineBrewId = brewIds.includes(String(input.baselineBrewId)) ? String(input.baselineBrewId) : brewIds[0] || '';
  return {
    ...input,
    name: String(input.name || '').trim(),
    variable: EXPERIMENT_VARIABLE_KEYS.includes(input.variable) ? input.variable : 'other',
    baselineBrewId,
    brewIds,
    notes: String(input.notes || '').trim()
  };
}

export function validateBrewExperiment(input = {}, brews = []) {
  const candidates = Array.isArray(input?.brewIds) ? input.brewIds : [];
  const brewIds = [...new Set(candidates.map(String))];
  if (brewIds.length < 2 || brewIds.length > 20) return { ok: false, reason: 'brew-count' };

  const selected = brews.filter((brew) => brewIds.includes(String(brew.id)));
  const beanKeys = new Set(selected.map((brew) => String(brew.beanId || brew.beanName)));
  if (selected.length !== brewIds.length || beanKeys.size !== 1) return { ok: false, reason: 'same-bean-required' };
  if (!brewIds.includes(String(input.baselineBrewId || ''))) return { ok: false, reason: 'baseline-required' };

  const record = normalizeExperiment({ ...input, brewIds }, brews);
  if (!record.name) return { ok: false, reason: 'name-required' };
  if (!record.brewIds.includes(record.baselineBrewId)) return { ok: false, reason: 'baseline-required' };
  return { ok: true, record };
}
