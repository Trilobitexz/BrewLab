import { escapeHtml } from '../shared/format.js';
import { formatFlavorTag } from './sensory-descriptor-picker.js';
import { formatTemperature, formatWeight } from '../shared/units.js';
import { formatDuration } from '../shared/duration.js';
import { translateText } from './i18n.js';

const parameterDefinitions = [
  ['dose', '粉量', (value, weightUnit) => formatWeight(value, weightUnit)],
  ['water', '水量', (value, weightUnit) => formatWeight(value, weightUnit)],
  ['temp', '水溫', (value, _weightUnit, temperatureUnit) => formatTemperature(value, temperatureUnit)],
  ['time', '沖煮時間', value => formatDuration(value)],
  ['dripper', '濾杯', value => value],
  ['grinder', '磨豆機', value => value],
  ['grind', '研磨設定', value => value]
];

function ratio(brew) {
  const dose = Number(brew.dose);
  const water = Number(brew.water);
  return dose > 0 && water > 0 ? `1 : ${(water / dose).toFixed(1)}` : '';
}

function formatValue(key, value, weightUnit, temperatureUnit) {
  if (value === undefined || value === null || value === '') return '';
  const definition = parameterDefinitions.find(([field]) => field === key);
  return definition ? definition[2](value, weightUnit, temperatureUnit) : String(value);
}

export function compareBrews(first, second, weightUnit = 'g', temperatureUnit = 'C') {
  if (!first || !second) return [];
  const fields = [['beanName', '咖啡豆'], ...parameterDefinitions.map(([key, label]) => [key, label]), ['ratio', '粉水比'], ['rating', '喜好評分'], ['acidity', '酸度'], ['sweetness', '甜度'], ['bitterness', '苦度'], ['body', '醇厚度'], ['tags', '風味標籤']];
  return fields.map(([key, label]) => {
    const get = brew => key === 'ratio' ? ratio(brew) : key === 'tags' ? (brew.tags || []).map(formatFlavorTag).join('、') : formatValue(key, brew[key], weightUnit, temperatureUnit);
    const left = get(first);
    const right = get(second);
    return { key, label, left, right, different: left !== right };
  }).filter(row => row.left || row.right);
}

export function renderBrewComparison(brews, selectedIds, weightUnit = 'g', temperatureUnit = 'C') {
  const selected = selectedIds.map(id => brews.find(brew => String(brew.id) === String(id))).filter(Boolean).slice(0, 2);
  if (selected.length < 2) return `<section class="brew-compare-panel" id="brew-compare-panel" aria-live="polite"><div class="compare-heading"><div><strong>雙杯對比</strong><p>勾選兩筆紀錄，查看參數與風味差異。</p></div><span class="compare-count">${selected.length} / 2 已選</span></div></section>`;
  const rows = compareBrews(selected[0], selected[1], weightUnit, temperatureUnit);
  const changedCount = rows.filter(row => row.different).length;
  return `<section class="brew-compare-panel" id="brew-compare-panel" aria-live="polite"><div class="compare-heading"><div><strong>雙杯對比</strong><p>高亮欄位代表兩杯紀錄有差異。</p></div><span class="compare-count">${changedCount} 項不同</span></div><div class="compare-table-wrap"><table class="brew-compare-table"><thead><tr><th>比較項目</th><th><span data-user-content>${escapeHtml(selected[0].beanName)}</span><small>${escapeHtml(formatDuration(selected[0].time))}・<span data-user-content>${escapeHtml(selected[0].dripper || '')}</span></small></th><th><span data-user-content>${escapeHtml(selected[1].beanName)}</span><small>${escapeHtml(formatDuration(selected[1].time))}・<span data-user-content>${escapeHtml(selected[1].dripper || '')}</span></small></th></tr></thead><tbody>${rows.map(row => `<tr class="${row.different ? 'is-different' : ''}"><th>${escapeHtml(row.label)}</th><td data-user-content>${escapeHtml(row.left || translateText('未記錄'))}</td><td data-user-content>${escapeHtml(row.right || translateText('未記錄'))}</td></tr>`).join('')}</tbody></table></div></section>`;
}
