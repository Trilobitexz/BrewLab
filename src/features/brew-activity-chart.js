import { addCalendarDays, dateKeyInTimeZone, formatDateKey, normalizeTimeZone } from '../shared/date-time.js';
import { translateText } from './i18n.js';

const DEFAULT_TIME_ZONE = 'Asia/Taipei';
const CHART_WIDTH = 420;
const BASELINE = 118;
const MAX_BAR_HEIGHT = 78;

export function buildBrewActivitySeries(brews, { timeZone = DEFAULT_TIME_ZONE, now = new Date() } = {}) {
  const zone = normalizeTimeZone(timeZone);
  const todayKey = dateKeyInTimeZone(now, zone) || dateKeyInTimeZone(new Date(), zone);
  const byDate = new Map();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = addCalendarDays(todayKey, -offset);
    byDate.set(key, {
      key,
      label: formatDateKey(key, { month: 'numeric', day: 'numeric' }),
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
    const todayLabel = day.isToday ? ` · ${translateText('今天')}` : '';
    return `<g class="activity-column${day.isToday ? ' is-today' : ''}"><title>${day.label}: ${day.count} ${translateText('杯')}${todayLabel}</title><rect class="activity-bar" x="${center - 12}" y="${y.toFixed(1)}" width="24" height="${height.toFixed(1)}" rx="7" style="animation-delay:${index * 45}ms"></rect><text class="activity-count" x="${center}" y="${Math.max(16, y - 8).toFixed(1)}">${day.count}</text><text class="activity-date" x="${center}" y="146">${day.label}</text></g>`;
  }).join('');
  const description = days.map(day => `${day.label} ${day.count} ${translateText('杯')}`).join(', ');

  return `<div class="activity-chart-summary"><strong>${total}</strong><span>${translateText('杯・近 7 天')}</span></div><svg class="activity-chart-svg" viewBox="0 0 ${CHART_WIDTH} 160" role="img" aria-labelledby="brew-activity-svg-title brew-activity-svg-desc"><title id="brew-activity-svg-title">${translateText('近 7 天每日沖煮杯數')}</title><desc id="brew-activity-svg-desc">${description}</desc><line class="activity-gridline" x1="12" y1="38" x2="408" y2="38"></line><line class="activity-gridline" x1="12" y1="78" x2="408" y2="78"></line><line class="activity-gridline" x1="12" y1="${BASELINE}" x2="408" y2="${BASELINE}"></line>${bars}</svg>${total ? '' : `<p class="activity-empty">${translateText('近 7 天還沒有沖煮紀錄。記下下一杯後，這裡會顯示你的沖煮節奏。')}</p>`}`;
}
