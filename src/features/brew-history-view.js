import { escapeHtml, fmtLong, fmtTime } from '../shared/format.js';
import { formatTemperature, formatWeight } from '../shared/units.js';
import { formatDuration } from '../shared/duration.js';

export function renderBrewHistoryRows(rows, selectedIds, timezone, weightUnit = 'g', temperatureUnit = 'C') {
  if (!rows.length) return '<tr><td colspan="5"><div class="empty">找不到符合條件的紀錄</div></td></tr>';
  return rows.map(brew => `<tr class="history-row" data-brew-id="${escapeHtml(brew.id)}"><td class="compare-check-cell"><input class="brew-compare-select" type="checkbox" value="${escapeHtml(brew.id)}" ${selectedIds.includes(String(brew.id)) ? 'checked' : ''} aria-label="選擇 ${escapeHtml(brew.beanName)} 進行雙杯對比"></td><td>${fmtLong(brew.date, timezone)}<button class="history-open" type="button" data-brew-id="${escapeHtml(brew.id)}" aria-label="查看 ${escapeHtml(brew.beanName)} 沖煮詳情">查看詳情 →</button><div class="brew-meta">${fmtTime(brew.date, timezone)}</div></td><td><div class="bean-cell"><span class="small-bean">☕</span><span data-user-content>${escapeHtml(brew.beanName)}</span></div></td><td><span data-user-content>${escapeHtml(brew.dripper || '')}</span><div class="brew-meta">${formatWeight(brew.dose, weightUnit)} 粉　${formatWeight(brew.water, weightUnit)} 水　${formatTemperature(brew.temp, temperatureUnit)}　${formatDuration(brew.time)}</div></td><td class="rating">★ ${Number(brew.rating || 0).toFixed(1)}</td></tr>`).join('');
}
