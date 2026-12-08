import { escapeHtml } from '../shared/format.js';

export const sensoryDimensions = [
  ['acidity', '酸度'],
  ['sweetness', '甜度'],
  ['bitterness', '苦度'],
  ['body', '醇厚度']
];

export function hasSensoryRatings(brew) {
  return sensoryDimensions.every(([key]) => {
    const value = Number(brew?.[key]);
    return Number.isFinite(value) && value >= 1 && value <= 5;
  });
}

export function roastAge(bean, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bean?.roastDate ?? '');
  if (!match) return { label: '烘焙日未記錄', tone: 'unknown' };

  const [, year, month, day] = match.map(Number);
  const roasted = new Date(year, month - 1, day);
  if (roasted.getFullYear() !== year || roasted.getMonth() !== month - 1 || roasted.getDate() !== day) {
    return { label: '烘焙日未記錄', tone: 'unknown' };
  }

  const todayOrdinal = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const roastOrdinal = Date.UTC(year, month - 1, day);
  const days = Math.round((todayOrdinal - roastOrdinal) / 86400000);
  if (days < 0) return { label: `距烘焙日 ${Math.abs(days)} 天`, tone: 'future' };
  if (days === 0) return { label: '烘焙當天', tone: 'rest' };
  if (days <= 7) return { label: `養豆中・第 ${days} 天`, tone: 'rest' };
  if (days <= 30) return { label: `賞味期・第 ${days} 天`, tone: 'fresh' };
  if (days <= 60) return { label: `建議優先品飲・第 ${days} 天`, tone: 'priority' };
  return { label: `烘焙後 ${days} 天・留意保存`, tone: 'aged' };
}

export function roastFreshnessGroup(tone) {
  if (tone === 'rest') return 'resting';
  if (tone === 'fresh') return 'fresh';
  if (tone === 'priority' || tone === 'aged') return 'priority';
  return 'unknown';
}

export function brewRadarSvg(current, previous = null) {
  const axes = [[150, 54], [246, 150], [150, 246], [54, 150]];
  const pointList = (brew) => sensoryDimensions.map(([key], index) => {
    const value = Math.min(5, Math.max(0, Number(brew[key]) || 0));
    const radius = value * 19.2;
    const [axisX, axisY] = axes[index];
    return `${(150 + (axisX - 150) * radius / 96).toFixed(1)},${(150 + (axisY - 150) * radius / 96).toFixed(1)}`;
  }).join(' ');

  const rings = [1, 2, 3, 4, 5].map((level) => {
    const points = axes.map(([x, y]) => `${(150 + (x - 150) * level / 5).toFixed(1)},${(150 + (y - 150) * level / 5).toFixed(1)}`).join(' ');
    return `<polygon points="${points}" class="radar-grid"/>`;
  }).join('');
  const spokes = axes.map(([x, y]) => `<line x1="150" y1="150" x2="${x}" y2="${y}" class="radar-axis"/>`).join('');
  const labels = [
    '<text x="150" y="35" text-anchor="middle">酸度</text>',
    '<text x="270" y="154" text-anchor="start">甜度</text>',
    '<text x="150" y="279" text-anchor="middle">苦度</text>',
    '<text x="30" y="154" text-anchor="end">醇厚度</text>'
  ].join('');
  const title = sensoryDimensions.map(([key, label]) => `${label} ${current[key]}/5`).join('，');
  const currentPoints = pointList(current);
  const dots = currentPoints.split(' ').map((point) => {
    const [cx, cy] = point.split(',');
    return `<circle cx="${cx}" cy="${cy}" r="3.5" class="radar-dot"/>`;
  }).join('');

  return `<svg class="flavor-radar" viewBox="0 0 300 300" role="img" aria-label="感官強度雷達圖：${escapeHtml(title)}"><title>感官強度自評：${escapeHtml(title)}</title><g>${rings}${spokes}</g>${previous ? `<polygon points="${pointList(previous)}" class="radar-previous"/>` : ''}<polygon points="${currentPoints}" class="radar-current"/>${dots}${labels}</svg>`;
}
