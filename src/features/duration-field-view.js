import { normalizeDurationSeconds } from '../shared/duration.js';

export function renderDurationFields(totalSeconds, prefix = 'time', label = '總沖煮時間') {
  const seconds = normalizeDurationSeconds(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `<div class="field duration-field"><label>${label}</label><div class="duration-inputs"><label><input name="${prefix}Minutes" type="number" min="0" max="999" value="${minutes}" required aria-label="${label}分鐘"><span>分</span></label><label><input name="${prefix}Seconds" type="number" min="0" max="59" value="${remainder}" required aria-label="${label}秒"><span>秒</span></label></div></div>`;
}
