/** Return a whole-gram water target for a dose and target brew ratio. */
export function waterForTargetRatio(doseGrams, targetRatio) {
  const dose = Number(doseGrams);
  const ratio = Number(targetRatio);
  if (!Number.isFinite(dose) || dose <= 0 || !Number.isFinite(ratio) || ratio <= 0) return null;
  return Math.round(dose * ratio);
}
