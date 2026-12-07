export function normalizeDurationSeconds(value) {
  return Math.max(0, Math.floor(Number(value) || 0));
}

export function formatDuration(totalSeconds) {
  const seconds = normalizeDurationSeconds(totalSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function readDuration(form, prefix = 'time') {
  const minutes = Number(form?.elements?.[`${prefix}Minutes`]?.value || 0);
  const seconds = Number(form?.elements?.[`${prefix}Seconds`]?.value || 0);
  return minutes * 60 + seconds;
}

export function writeDuration(form, totalSeconds, prefix = 'time') {
  if (!form) return;

  const seconds = normalizeDurationSeconds(totalSeconds);
  if (form.elements[`${prefix}Minutes`]) form.elements[`${prefix}Minutes`].value = Math.floor(seconds / 60);
  if (form.elements[`${prefix}Seconds`]) form.elements[`${prefix}Seconds`].value = seconds % 60;
}
