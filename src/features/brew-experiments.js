import { escapeHtml, fmtDate, fmtTime, ratio } from '../shared/format.js';
import { formatTemperature } from '../shared/units.js';
import { formatDuration } from '../shared/duration.js';
import { formatFlavorTag } from './sensory-descriptor-picker.js';
import { normalizeExperiment } from '../domain/brew-experiment.mjs';
import { EXPERIMENT_VARIABLE_OPTIONS } from './experiment-variable-options.js';
import { getLocale, translateText } from './i18n.js';

export { EXPERIMENT_VARIABLE_OPTIONS, normalizeExperiment };

export function summarizeExperiment(experiment, brews = []) {
  const selected = new Set((experiment?.brewIds || []).map(String));
  const records = brews.filter((brew) => selected.has(String(brew.id))).sort((a, b) => new Date(a.date) - new Date(b.date));
  const baseline = records.find((brew) => String(brew.id) === String(experiment?.baselineBrewId)) || records[0] || null;
  return {
    records,
    baseline,
    outcomes: records.map((brew) => ({
      brew,
      ratingDelta: baseline && brew.rating != null && brew.rating !== '' && baseline.rating != null && baseline.rating !== '' && Number.isFinite(Number(brew.rating)) && Number.isFinite(Number(baseline.rating)) ? Number(brew.rating) - Number(baseline.rating) : null,
      temperatureDelta: baseline ? Number(brew.temp) - Number(baseline.temp) : null,
      ratioDelta: baseline ? Number(brew.water) / Number(brew.dose) - Number(baseline.water) / Number(baseline.dose) : null,
      timeDelta: baseline ? Number(brew.time) - Number(baseline.time) : null,
      sensoryDeltas: Object.fromEntries(['acidity', 'sweetness', 'bitterness', 'body'].map((key) => [key, baseline && Number.isFinite(Number(brew[key])) && Number.isFinite(Number(baseline[key])) ? Number(brew[key]) - Number(baseline[key]) : null])),
      addedTags: (brew.tags || []).filter((tag) => !(baseline?.tags || []).includes(tag)),
      removedTags: (baseline?.tags || []).filter((tag) => !(brew.tags || []).includes(tag))
    }))
  };
}

function conditionSummary(variable, records, temperatureUnit) {
  const values = records.map((brew) => {
    if (variable === 'temperature') return Number.isFinite(Number(brew.temp)) && brew.temp !== '' && brew.temp != null ? formatTemperature(Number(brew.temp), temperatureUnit) : '';
    if (variable === 'ratio') return Number(brew.dose) > 0 && Number(brew.water) > 0 ? `1:${ratio(brew.dose, brew.water)}` : '';
    if (variable === 'time') return Number.isFinite(Number(brew.time)) && brew.time !== '' && brew.time != null ? formatDuration(Number(brew.time)) : '';
    if (variable === 'grind') return String(brew.grind || '').trim();
    return '';
  }).filter(Boolean);
  return [...new Set(values)];
}

const KNOWLEDGE_ARTICLE_BY_VARIABLE = Object.freeze({
  temperature: '水溫與萃取',
  ratio: '粉水比：咖啡有多濃的起點',
  time: '研磨粗細與時間',
  grind: '研磨粗細與時間',
  pour: '手沖濾杯：以注水控制流速',
  other: '如何有系統地調整一杯咖啡'
});

function delta(value, suffix, digits = 0) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const amount = digits ? value.toFixed(digits) : Math.round(value);
  return `${value > 0 ? '+' : ''}${amount}${suffix}`;
}

export function renderExperimentCards(experiments = [], brews = [], { timeZone = 'Asia/Taipei', temperatureUnit = 'C', getKnowledgeArticleIndex = () => -1 } = {}) {
  if (!experiments.length) return '<div class="empty experiment-empty">建立第一組沖煮實驗，把同一款豆的幾杯紀錄放在一起觀察。</div>';
  return experiments.map((experiment) => {
    const summary = summarizeExperiment(experiment, brews);
    const baselineMissing = summary.records.length > 0 && !summary.records.some((brew) => String(brew.id) === String(experiment.baselineBrewId));
    const variable = EXPERIMENT_VARIABLE_OPTIONS.find(([key]) => key === experiment.variable)?.[1] || '單一變因';
    const comparisonOutcomes = summary.outcomes.filter(({ brew }) => String(brew.id) !== String(summary.baseline?.id));
    const ratedOutcomes = comparisonOutcomes.filter(({ ratingDelta }) => ratingDelta != null);
    const averageRatingDelta = ratedOutcomes.length
      ? ratedOutcomes.reduce((sum, outcome) => sum + outcome.ratingDelta, 0) / ratedOutcomes.length
      : null;
    const ratingSummary = averageRatingDelta == null
      ? '比較杯尚無可用評分'
      : `比較杯平均相較基準 ${averageRatingDelta > 0 ? '+' : ''}${averageRatingDelta.toFixed(1)} 分`;
    const conditions = conditionSummary(experiment.variable, summary.records, temperatureUnit);
    const conditionTitle = KNOWLEDGE_ARTICLE_BY_VARIABLE[experiment.variable] || KNOWLEDGE_ARTICLE_BY_VARIABLE.other;
    const articleIndex = getKnowledgeArticleIndex(conditionTitle);
    const conditionMarkup = conditions.length
      ? `<div class="experiment-review-metric"><span>已記錄的${escapeHtml(variable)}值</span><strong data-user-content>${conditions.map((value) => escapeHtml(value)).join('、')}</strong></div>`
      : `<div class="experiment-review-metric"><span>主要變因</span><strong>依備註和逐杯資料檢視</strong></div>`;
    const rows = summary.outcomes.map(({ brew, ratingDelta, temperatureDelta, ratioDelta, timeDelta, sensoryDeltas, addedTags, removedTags }) => {
      const tags = [...addedTags.map((tag) => `＋${formatFlavorTag(tag)}`), ...removedTags.map((tag) => `−${formatFlavorTag(tag)}`)].join('、') || '風味標籤無變化';
      const sensory = [['acidity','酸'],['sweetness','甜'],['bitterness','苦'],['body','醇厚']].filter(([key])=>sensoryDeltas[key]!=null).map(([key,label])=>`${label} ${delta(sensoryDeltas[key],'',0)}`).join(' · ') || '感官評分未完整';
      const temperatureDeltaDisplay = temperatureDelta == null ? '—' : delta(temperatureUnit === 'F' ? temperatureDelta * 1.8 : temperatureDelta, temperatureUnit === 'F' ? '°F' : '°C', 1);
      return `<tr class="${brew.id === summary.baseline?.id ? 'experiment-baseline' : ''}"><th>${brew.id === summary.baseline?.id ? '基準杯' : '比較杯'}<small>${escapeHtml(fmtDate(brew.date, timeZone))} ${escapeHtml(fmtTime(brew.date, timeZone))}</small></th><td><span data-user-content>${escapeHtml(brew.beanName || '')}</span><small>${escapeHtml(formatTemperature(brew.temp, temperatureUnit))} · 1:${escapeHtml(ratio(brew.dose, brew.water))} · ${escapeHtml(formatDuration(brew.time))}</small></td><td>${brew.rating ? `★ ${Number(brew.rating).toFixed(1)}` : '未評分'}<small>相對喜好 ${brew.id === summary.baseline?.id ? '基準' : delta(ratingDelta, ' 分', 1)}</small></td><td><span data-user-content>${escapeHtml(tags)}</span><small>感官變化 ${brew.id === summary.baseline?.id ? '基準杯' : escapeHtml(sensory)} · 水溫 ${brew.id === summary.baseline?.id ? '基準' : temperatureDeltaDisplay} · 粉水比 ${brew.id === summary.baseline?.id ? '基準' : delta(ratioDelta, '', 1)} · 時間 ${brew.id === summary.baseline?.id ? '基準' : delta(timeDelta, ' 秒')}</small></td></tr>`;
    }).join('');
    const experimentDescription = experiment.notes ? `<p data-user-content>${escapeHtml(experiment.notes)}</p>` : `<p>${translateText('觀察同一款豆的沖煮差異')}</p>`;
    return `<article class="card experiment-card"><div class="experiment-card-head"><div><span class="pill">${escapeHtml(variable)}${translateText('沖煮實驗')} · ${summary.records.length} ${translateText('杯')}</span><h3 data-user-content>${escapeHtml(experiment.name)}</h3>${experimentDescription}</div><button type="button" class="btn btn-quiet btn-small" data-delete-experiment="${escapeHtml(experiment.id)}" aria-label="刪除實驗 ${escapeHtml(experiment.name)}">${translateText('刪除')}</button></div>${baselineMissing ? `<p class="experiment-baseline-note">${translateText('原基準杯已不存在；目前以最早的現存紀錄作為暫時比較基準。')}</p>` : ''}<section class="experiment-review-summary" aria-label="實驗回顧摘要"><div class="experiment-review-metric"><span>${translateText('樣本')}</span><strong>${summary.records.length} ${translateText('杯參與')} · ${ratedOutcomes.length} ${translateText('杯比較評分')}</strong></div><div class="experiment-review-metric"><span>${translateText('個人喜好觀察')}</span><strong>${escapeHtml(ratingSummary)}</strong></div>${conditionMarkup}</section>${articleIndex >= 0 ? `<button type="button" class="experiment-knowledge-link" data-open-knowledge-article="${articleIndex}">${translateText('相關知識：')}${escapeHtml(conditionTitle)}　→</button>` : ''}<p class="experiment-caveat">${translateText('相對基準杯的個人紀錄變化；樣本少且同時受多項條件影響，僅供觀察，不代表因果結論。')}</p><div class="compare-table-wrap"><table class="brew-compare-table experiment-table"><thead><tr><th>${translateText('紀錄')}</th><th>${translateText('沖煮條件')}</th><th>${translateText('個人喜好')}</th><th>${translateText('感官與風味變化')}</th></tr></thead><tbody>${rows || `<tr><td colspan="4">${translateText('關聯紀錄目前不存在')}</td></tr>`}</tbody></table></div></article>`;
  }).join('');
}
