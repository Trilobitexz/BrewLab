import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBrewActivitySeries, renderBrewActivityChart } from '../src/features/brew-activity-chart.js';

test('counts the trailing seven calendar days in the selected time zone', () => {
  const series = buildBrewActivitySeries([
    { date: '2026-12-01T01:00:00.000Z' },
    { date: '2026-11-30T16:00:00.000Z' },
    { date: '2026-11-30T15:59:59.000Z' },
    { date: '2026-11-25T00:00:00.000Z' },
    { date: '2026-11-24T15:59:59.000Z' },
    { date: '2026-12-04T12:00:00.000Z' },
    { date: 'not-a-date' }
  ], {
    timeZone: 'Asia/Taipei',
    now: new Date('2026-12-01T02:00:00.000Z')
  });

  assert.deepEqual(series.map(day => day.key), [
    '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'
  ]);
  assert.deepEqual(series.map(day => day.count), [1, 0, 0, 0, 0, 1, 2]);
  assert.equal(series.at(-1).isToday, true);
});

test('falls back to UTC when the saved time zone is invalid', () => {
  const series = buildBrewActivitySeries([{ date: '2026-12-01T12:30:00.000Z' }], {
    timeZone: 'Invalid/Zone',
    now: new Date('2026-12-01T12:00:00.000Z')
  });

  assert.equal(series.at(-1).key, '2026-12-01');
  assert.equal(series.at(-1).count, 1);
});

test('renders an accessible seven-column chart and an empty-state hint', () => {
  const html = renderBrewActivityChart([], { now: new Date('2026-12-01T00:00:00.000Z') });

  assert.match(html, /role="img"/);
  assert.equal((html.match(/data-activity-date=/g) || []).length, 7);
  assert.match(html, /近 7 天還沒有沖煮紀錄/);
  assert.match(html, /aria-live="polite"/);
});
