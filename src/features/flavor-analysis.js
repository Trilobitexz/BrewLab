import { escapeHtml } from '../shared/format.js';
import { summarizeFlavorDescriptors } from './sensory-descriptor-picker.js';

export function analyzeFlavor(brews = [], beanId = '') {
  const filtered = brews.filter((brew) => (!beanId || String(brew.beanId) === String(beanId)) && Number.isFinite(Number(brew.rating)));
  const chronological = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
  const dimensions = [['acidity', '酸度'], ['sweetness', '甜度'], ['bitterness', '苦度'], ['body', '醇厚度']];
  const sensory = dimensions.map(([key, label]) => {
    const values = chronological.map((brew) => Number(brew[key])).filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);
    return { key, label, values, average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null, n: values.length };
  });
  const parameters = [
    { key: 'temp', label: '水溫（°C）', value: (brew) => Number(brew.temp) },
    { key: 'ratio', label: '粉水比', value: (brew) => Number(brew.water) / Number(brew.dose) },
    { key: 'time', label: '總時間（秒）', value: (brew) => Number(brew.time) }
  ].map((parameter) => {
    const points = filtered.map((brew) => ({ x: parameter.value(brew), y: Number(brew.rating), date: brew.date, bean: brew.beanName })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    return { ...parameter, points, n: points.length };
  });
  return { sensory, parameters, descriptors: summarizeFlavorDescriptors(filtered), n: filtered.length };
}

function renderDescriptorDistribution(items) {
  const visible = items.slice(0, 8);
  if (!visible.length) return '<p class="analysis-empty">目前沒有風味描述標籤。新增沖煮時可用自由文字或進階分類記錄。</p>';
  const maxCount = Math.max(...visible.map((item) => item.count));
  return `<div class="descriptor-frequency-list">${visible.map((item) => {
    const width = Math.max(8, Math.round(item.count / maxCount * 100));
    const preference = item.averagePreference == null ? '尚無喜好評分' : `喜好均值 ${item.averagePreference.toFixed(1)} / 5 · n=${item.preferenceCount}`;
    return `<div class="descriptor-frequency-row"><div class="descriptor-frequency-heading"><strong title="${escapeHtml(item.path)}">${escapeHtml(item.label)}</strong><span>${item.count} 杯</span></div><div class="descriptor-frequency-track" role="img" aria-label="${escapeHtml(item.label)} 出現 ${item.count} 杯"><span style="width:${width}%"></span></div><small>${preference}</small></div>`;
  }).join('')}</div>`;
}

function renderSensoryTrend(items) {
  const width = 440, height = 165, left = 35, right = 12, top = 16, bottom = 30;
  const series = items.filter((item) => item.values.length);
  if (!series.length) return '<p class="analysis-empty">目前沒有完整感官自評可繪圖。新增沖煮時填寫酸、甜、苦、醇厚分數後，趨勢會顯示於此。</p>';
  const count = Math.max(...series.map((item) => item.values.length));
  const x = (index) => left + (count <= 1 ? (width - left - right) / 2 : index * (width - left - right) / (count - 1));
  const y = (value) => top + (5 - value) * (height - top - bottom) / 4;
  const lines = series.map((item, seriesIndex) => {
    const seriesClass = `analysis-series-${seriesIndex % 4}`;
    const points = item.values.map((value, index) => `${x(index)},${y(value)}`).join(' ');
    const dots = item.values.map((value, index) => `<circle class="${seriesClass}" cx="${x(index)}" cy="${y(value)}" r="3.5"><title>${item.label} ${value}/5，第 ${index + 1} 筆</title></circle>`).join('');
    return `<polyline class="${seriesClass}" points="${points}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
  }).join('');
  const grid = [1, 2, 3, 4, 5].map((value) => `<line x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}" class="analysis-gridline"/><text x="${left - 8}" y="${y(value) + 3}" class="analysis-axis-label">${value}</text>`).join('');
  return `<svg class="analysis-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="感官評分趨勢折線圖，依沖煮順序展示酸甜苦醇厚自評">${grid}${lines}<text x="${left}" y="${height - 8}" class="analysis-axis-label">較早</text><text x="${width - right}" y="${height - 8}" text-anchor="end" class="analysis-axis-label">較新</text></svg><div class="analysis-legend">${series.map((item, index) => `<span class="analysis-series-${index % 4}"><i></i>${item.label}（n=${item.n}）${item.average == null ? '' : `· 平均 ${item.average.toFixed(1)}`} </span>`).join('')}</div>`;
}

function renderScatter(parameter) {
  if (!parameter.points.length) return `<section class="analysis-chart"><h3>${escapeHtml(parameter.label)} × 個人喜好</h3><p class="analysis-sample">樣本 n=0</p><p class="analysis-empty">尚無可比較資料</p></section>`;
  const width = 320, height = 170, left = 38, right = 12, top = 16, bottom = 32;
  const values = parameter.points.map((point) => point.x), min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const px = (value) => left + (value - min) / span * (width - left - right);
  const py = (value) => top + (5 - value) / 4 * (height - top - bottom);
  const grid = [1, 3, 5].map((value) => `<line x1="${left}" y1="${py(value)}" x2="${width - right}" y2="${py(value)}" class="analysis-gridline"/>`).join('');
  const points = parameter.points.map((point) => `<circle cx="${px(point.x)}" cy="${py(point.y)}" r="5" class="analysis-point"><title>${escapeHtml(point.bean)} · ${escapeHtml(parameter.label)} ${point.x.toFixed(1)} · 喜好 ${point.y}/5</title></circle>`).join('');
  return `<section class="analysis-chart"><div class="analysis-chart-head"><h3>${escapeHtml(parameter.label)} × 個人喜好</h3><span class="analysis-sample">n=${parameter.n}</span></div><svg class="analysis-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(parameter.label)}與個人喜好評分散佈圖，${parameter.n} 筆">${grid}<text x="${left - 8}" y="${py(5) + 3}" class="analysis-axis-label">5</text><text x="${left - 8}" y="${py(1) + 3}" class="analysis-axis-label">1</text>${points}<text x="${left}" y="${height - 8}" class="analysis-axis-label">${min.toFixed(1)}</text><text x="${width - right}" y="${height - 8}" text-anchor="end" class="analysis-axis-label">${max.toFixed(1)}</text></svg><p class="analysis-caption">每點代表一杯；以你的紀錄觀察關聯，不代表參數造成評分變化。</p></section>`;
}

export function renderFlavorAnalysis(brews = [], beans = [], selectedBeanId = '') {
  if (selectedBeanId && !beans.some((bean) => String(bean.id) === String(selectedBeanId))) selectedBeanId = '';
  const selectedBean = beans.find((bean) => String(bean.id) === String(selectedBeanId));
  const analysis = analyzeFlavor(brews, selectedBeanId);
  return `<section class="card flavor-analysis-card" aria-labelledby="flavor-analysis-title"><div class="card-head"><div><h2 id="flavor-analysis-title">風味與參數分析</h2><p>觀察同款豆的感受強度、風味描述，以及沖煮參數和個人喜好的紀錄關聯。</p></div><label class="analysis-filter-label"><span class="sr-only">篩選咖啡豆</span><select class="control" id="analysis-bean-filter" aria-label="選擇分析咖啡豆"><option value="">所有豆款</option>${beans.map((bean) => `<option value="${escapeHtml(bean.id)}" ${bean.id === selectedBean?.id ? 'selected' : ''}>${escapeHtml(bean.name)}</option>`).join('')}</select></label></div><div class="analysis-body"><div class="analysis-section-title"><h3>${selectedBean ? `${escapeHtml(selectedBean.name)}的感官趨勢` : '感受強度趨勢'}</h3><span>樣本 n=${analysis.n}</span></div><div class="analysis-trend">${renderSensoryTrend(analysis.sensory)}</div><section class="descriptor-analysis" aria-labelledby="descriptor-analysis-title"><div class="analysis-section-title"><div><h3 id="descriptor-analysis-title">風味描述分布</h3><p>標籤出現次數與該標籤紀錄的個人喜好均值</p></div><span>最多顯示 8 項</span></div>${renderDescriptorDistribution(analysis.descriptors)}<p class="analysis-caption">喜好均值是個人紀錄的描述統計，不代表風味詞或沖煮參數造成喜好變化。</p></section><div class="analysis-scatter-grid">${analysis.parameters.map(renderScatter).join('')}</div><p class="analysis-disclaimer">圖表只反映目前已載入的個人沖煮紀錄。樣本數會隨條件篩選改變；相關線索不是因果結論或沖煮品質評定。</p></div></section>`;
}
