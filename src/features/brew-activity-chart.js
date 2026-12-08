const DEFAULT_TIME_ZONE = 'Asia/Taipei';
const CHART_WIDTH = 420;
const BASELINE = 118;
const MAX_BAR_HEIGHT = 78;

function validTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return timeZone;
  } catch {
    return 'UTC';
  }
}

function dateKeyInTimeZone(value, timeZone) {
  if (value === undefined || value === null || value === '') return null;
  const date = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const part = type => parts.find(item => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function buildBrewActivitySeries(brews, { timeZone = DEFAULT_TIME_ZONE, now = new Date() } = {}) {
  const zone = validTimeZone(timeZone);
  const todayKey = dateKeyInTimeZone(now, zone) || dateKeyInTimeZone(new Date(), zone);
  const [year, month, day] = todayKey.split('-').map(Number);
  const today = new Date(Date.UTC(year, month - 1, day));
  const byDate = new Map();
  const labelFormatter = new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'UTC',
    month: 'numeric',
    day: 'numeric'
  });

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);
    const key = date.toISOString().slice(0, 10);
    byDate.set(key, {
      key,
      label: labelFormatter.format(date),
      count: 0,
      isToday: offset === 0
    });
  }

  for (const brew of Array.isArray(brews) ? brews : []) {
    const key = dateKeyInTimeZone(brew?.date, zone);
    const item = byDate.get(key);
    if (item) item.count += 1;
  }

  return [...byDate.values()];
}

export function renderBrewActivityChart(brews, options = {}) {
  const days = buildBrewActivitySeries(brews, options);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const maxCount = Math.max(1, ...days.map(day => day.count));
  const bars = days.map((day, index) => {
    const center = 30 + index * 60;
    const height = day.count ? Math.max(5, day.count / maxCount * MAX_BAR_HEIGHT) : 2;
    const y = BASELINE - height;
    const todayLabel = day.isToday ? '，今天' : '';
    return `<g class="activity-column${day.isToday ? ' is-today' : ''}" data-activity-date="${day.key}" data-activity-label="${day.label}" data-activity-count="${day.count}" data-activity-today="${day.isToday}" role="button" tabindex="0" aria-label="${day.label}：${day.count} 杯${todayLabel}，選取查看"><title>${day.label}：${day.count} 杯${todayLabel}，選取查看</title><rect class="activity-bar" x="${center - 12}" y="${y.toFixed(1)}" width="24" height="${height.toFixed(1)}" rx="7" style="animation-delay:${index * 45}ms"></rect><text class="activity-count" x="${center}" y="${Math.max(16, y - 8).toFixed(1)}">${day.count}</text><text class="activity-date" x="${center}" y="146">${day.label}</text></g>`;
  }).join('');
  const description = days.map(day => `${day.label} ${day.count} 杯`).join('、');

  const latestDay = days.at(-1);
  return `<div class="activity-chart-summary"><strong>${total}</strong><span>杯・近 7 天</span><span class="activity-chart-hint">選取柱狀圖查看單日</span></div><svg class="activity-chart-svg" viewBox="0 0 ${CHART_WIDTH} 160" role="group" aria-labelledby="brew-activity-svg-title brew-activity-svg-desc"><title id="brew-activity-svg-title">近 7 天每日沖煮杯數</title><desc id="brew-activity-svg-desc">${description}。使用 Tab 移動，Enter 或空白鍵選取單日。</desc><line class="activity-gridline" x1="12" y1="38" x2="408" y2="38"></line><line class="activity-gridline" x1="12" y1="78" x2="408" y2="78"></line><line class="activity-gridline" x1="12" y1="${BASELINE}" x2="408" y2="${BASELINE}"></line>${bars}</svg><p class="activity-chart-detail" data-activity-detail aria-live="polite">${latestDay.label}${latestDay.isToday ? '・今天' : ''}：${latestDay.count} 杯</p>${total ? '' : '<p class="activity-empty">近 7 天還沒有沖煮紀錄。記下下一杯後，這裡會顯示你的沖煮節奏。</p>'}`;
}
