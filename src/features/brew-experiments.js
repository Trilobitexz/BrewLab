import { escapeHtml, fmtDate, fmtTime, ratio } from '../shared/format.js';
import { formatTemperature } from '../shared/units.js';

export const EXPERIMENT_VARIABLES = [
  ['temperature', '水溫'], ['ratio', '粉水比'], ['time', '總沖煮時間'],
  ['grind', '研磨度'], ['pour', '注水方式'], ['other', '其他']
];

function formatDuration(seconds) { const value = Math.max(0, Math.floor(Number(seconds) || 0)); return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`; }

export function summarizeExperiment(experiment, brews = []) {
  const selected = new Set((experiment?.brewIds || []).map(String));
  const records = brews.filter((brew) => selected.has(String(brew.id))).sort((a, b) => new Date(a.date) - new Date(b.date));
  const baseline = records.find((brew) => String(brew.id) === String(experiment?.baselineBrewId)) || records[0] || null;
  return {
    records,
    baseline,
    outcomes: records.map((brew) => ({
      brew,
      ratingDelta: baseline && Number.isFinite(Number(brew.rating)) && Number.isFinite(Number(baseline.rating)) ? Number(brew.rating) - Number(baseline.rating) : null,
      temperatureDelta: baseline ? Number(brew.temp) - Number(baseline.temp) : null,
      ratioDelta: baseline ? Number(brew.water) / Number(brew.dose) - Number(baseline.water) / Number(baseline.dose) : null,
      timeDelta: baseline ? Number(brew.time) - Number(baseline.time) : null,
      sensoryDeltas: Object.fromEntries(['acidity', 'sweetness', 'bitterness', 'body'].map((key) => [key, baseline && Number.isFinite(Number(brew[key])) && Number.isFinite(Number(baseline[key])) ? Number(brew[key]) - Number(baseline[key]) : null])),
      addedTags: (brew.tags || []).filter((tag) => !(baseline?.tags || []).includes(tag)),
      removedTags: (baseline?.tags || []).filter((tag) => !(brew.tags || []).includes(tag))
    }))
  };
}

function delta(value, suffix, digits = 0) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const amount = digits ? value.toFixed(digits) : Math.round(value);
  return `${value > 0 ? '+' : ''}${amount}${suffix}`;
}

export function renderExperimentCards(experiments = [], brews = [], { timeZone = 'Asia/Taipei', temperatureUnit = 'C' } = {}) {
  if (!experiments.length) return '<div class="empty experiment-empty">建立第一組沖煮實驗，把同一款豆的幾杯紀錄放在一起觀察。</div>';
  return experiments.map((experiment) => {
    const summary = summarizeExperiment(experiment, brews);
    const variable = EXPERIMENT_VARIABLES.find(([key]) => key === experiment.variable)?.[1] || '單一變因';
    const rows = summary.outcomes.map(({ brew, ratingDelta, temperatureDelta, ratioDelta, timeDelta, sensoryDeltas, addedTags, removedTags }) => {
      const tags = [...addedTags.map((tag) => `＋${tag}`), ...removedTags.map((tag) => `−${tag}`)].join('、') || '風味標籤無變化';
      const sensory = [['acidity','酸'],['sweetness','甜'],['bitterness','苦'],['body','醇厚']].filter(([key])=>sensoryDeltas[key]!=null).map(([key,label])=>`${label} ${delta(sensoryDeltas[key],'',0)}`).join(' · ') || '感官評分未完整';
      const temperatureDeltaDisplay = temperatureDelta == null ? '—' : delta(temperatureUnit === 'F' ? temperatureDelta * 1.8 : temperatureDelta, temperatureUnit === 'F' ? '°F' : '°C', 1);
      return `<tr class="${brew.id === summary.baseline?.id ? 'experiment-baseline' : ''}"><th>${brew.id === summary.baseline?.id ? '基準杯' : '比較杯'}<small>${escapeHtml(fmtDate(brew.date, timeZone))} ${escapeHtml(fmtTime(brew.date, timeZone))}</small></th><td>${escapeHtml(brew.beanName || '')}<small>${escapeHtml(formatTemperature(brew.temp, temperatureUnit))} · 1:${escapeHtml(ratio(brew.dose, brew.water))} · ${escapeHtml(formatDuration(brew.time))}</small></td><td>${brew.rating ? `★ ${Number(brew.rating).toFixed(1)}` : '未評分'}<small>相對喜好 ${brew.id === summary.baseline?.id ? '基準' : delta(ratingDelta, ' 分', 1)}</small></td><td>${escapeHtml(tags)}<small>感官變化 ${brew.id === summary.baseline?.id ? '基準杯' : escapeHtml(sensory)} · 水溫 ${brew.id === summary.baseline?.id ? '基準' : temperatureDeltaDisplay} · 粉水比 ${brew.id === summary.baseline?.id ? '基準' : delta(ratioDelta, '', 1)} · 時間 ${brew.id === summary.baseline?.id ? '基準' : delta(timeDelta, ' 秒')}</small></td></tr>`;
    }).join('');
    return `<article class="card experiment-card"><div class="experiment-card-head"><div><span class="pill">${escapeHtml(variable)}實驗 · ${summary.records.length} 杯</span><h3>${escapeHtml(experiment.name)}</h3><p>${escapeHtml(experiment.notes || '觀察同一款豆的沖煮差異')}</p></div><button type="button" class="btn btn-quiet btn-small" data-delete-experiment="${escapeHtml(experiment.id)}" aria-label="刪除實驗 ${escapeHtml(experiment.name)}">刪除</button></div><p class="experiment-caveat">相對基準杯的個人紀錄變化；樣本少且同時受多項條件影響，僅供觀察，不代表因果結論。</p><div class="compare-table-wrap"><table class="brew-compare-table experiment-table"><thead><tr><th>紀錄</th><th>沖煮條件</th><th>個人喜好</th><th>感官與風味變化</th></tr></thead><tbody>${rows || '<tr><td colspan="4">關聯紀錄目前不存在</td></tr>'}</tbody></table></div></article>`;
  }).join('');
}

export function normalizeExperiment(experiment, brews = []) {
  const brewIds = [...new Set((experiment.brewIds || []).map(String).filter((id) => brews.some((brew) => String(brew.id) === id)))];
  const baselineBrewId = brewIds.includes(String(experiment.baselineBrewId)) ? String(experiment.baselineBrewId) : brewIds[0] || '';
  return { ...experiment, name: String(experiment.name || '').trim(), variable: EXPERIMENT_VARIABLES.some(([key]) => key === experiment.variable) ? experiment.variable : 'other', baselineBrewId, brewIds, notes: String(experiment.notes || '').trim() };
}
