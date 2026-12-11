import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBrewActivitySeries, renderBrewActivityChart } from '../src/features/brew-activity-chart.js';
import { createDashboardController } from '../src/features/dashboard-controller.js';
import { activateScrollReveal } from '../src/features/scroll-reveal.js';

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

test('renders a static accessible seven-column chart and an empty-state hint', () => {
  const html = renderBrewActivityChart([], { now: new Date('2026-12-01T00:00:00.000Z') });

  assert.match(html, /role="img"/);
  assert.doesNotMatch(html, /role="button"|tabindex=|data-activity-detail|data-activity-date/);
  assert.match(html, /<desc id="brew-activity-svg-desc">/);
  assert.equal((html.match(/class="activity-column/g) || []).length, 7);
  assert.match(html, /近 7 天還沒有沖煮紀錄/);
});

test('dashboard controller renders current metrics, recent brews, and recipe shortcuts', () => {
  const elements = new Map(['brew-activity-chart', 'stats', 'recent-list', 'mini-recipes'].map(id => [id, {
    innerHTML: '',
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; }
  }]));
  const opened = [];
  let afterRenderCount = 0;
  const brews = [
    { id: 'older', beanName: '舊豆', date: '2026-12-01T00:00:00Z', dripper: 'V60', dose: 15, water: 240, time: 120, rating: 3 },
    { id: 'newer', beanName: '<新豆>', date: '2026-12-02T00:00:00Z', dripper: 'Kalita', dose: 16, water: 250, time: 150, rating: 5 }
  ];
  const controller = createDashboardController({
    document: { getElementById: id => elements.get(id) },
    getBrews: () => brews,
    getBeans: () => [{ id: 'active' }, { id: 'archived', archivedAt: '2026-12-01' }],
    getRecipes: () => [{ id: 'recipe-1', name: '晨間配方', dose: 15, water: 240, temp: 92, dripper: 'V60' }],
    getPreferences: () => ({ timezone: 'Asia/Taipei', weightUnit: 'g', temperatureUnit: 'C' }),
    formatWeight: (value, unit) => `${value} ${unit}`,
    formatTemperature: (value, unit) => `${value}°${unit}`,
    formatDuration: value => `${value}s`,
    formatDate: value => value.slice(0, 10),
    openBrewDetails: id => opened.push(id),
    afterRender: () => { afterRenderCount += 1; },
    renderActivityChart: () => '<svg data-chart="dashboard"></svg>'
  });

  controller.bind();
  controller.render();

  assert.match(elements.get('brew-activity-chart').innerHTML, /data-chart="dashboard"/);
  assert.match(elements.get('stats').innerHTML, />2<small[^>]*> 杯/);
  assert.match(elements.get('stats').innerHTML, /4\.0/);
  assert.match(elements.get('stats').innerHTML, /目前豆款，1 款/);
  assert.match(elements.get('recent-list').innerHTML, /&lt;新豆&gt;/);
  assert.ok(elements.get('recent-list').innerHTML.indexOf('newer') < elements.get('recent-list').innerHTML.indexOf('older'));
  assert.match(elements.get('mini-recipes').innerHTML, /晨間配方/);
  for (const element of elements.values()) assert.equal(element.attributes['aria-busy'], 'false');
  assert.equal(afterRenderCount, 1);

  const item = { dataset: { brewId: 'newer' } };
  const event = { target: { closest: () => item }, key: 'Enter', preventDefault() {} };
  elements.get('recent-list').listeners.click(event);
  elements.get('recent-list').listeners.keydown(event);
  assert.deepEqual(opened, ['newer', 'newer']);
});

test('dashboard shows cloud-loading placeholders instead of empty account totals', () => {
  const elements = new Map(['brew-activity-chart', 'stats', 'recent-list', 'mini-recipes'].map(id => [id, {
    innerHTML: '',
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; }
  }]));
  const controller = createDashboardController({
    document: { getElementById: id => elements.get(id) },
    getBrews: () => [],
    getBeans: () => [],
    getRecipes: () => [],
    getPreferences: () => ({ timezone: 'Asia/Taipei', weightUnit: 'g', temperatureUnit: 'C' }),
    formatWeight: value => String(value),
    formatTemperature: value => String(value),
    formatDuration: value => String(value),
    formatDate: value => String(value),
    openBrewDetails: () => {},
    isCloudLoading: () => true,
    renderActivityChart: () => assert.fail('chart should not render as an empty-data chart during loading')
  });

  controller.render();

  assert.match(elements.get('stats').innerHTML, /正在安全載入帳號資料/);
  assert.doesNotMatch(elements.get('stats').innerHTML, /0<small[^>]*> 杯/);
  assert.match(elements.get('brew-activity-chart').innerHTML, /正在載入雲端沖煮紀錄/);
  assert.match(elements.get('recent-list').innerHTML, /正在載入沖煮紀錄/);
  assert.match(elements.get('mini-recipes').innerHTML, /正在載入沖煮模板/);
  for (const element of elements.values()) assert.equal(element.attributes['aria-busy'], 'true');
  assert.match(elements.get('stats').innerHTML, /role="status" aria-live="polite"/);
  assert.match(elements.get('stats').innerHTML, /dashboard-loading-indicator/);
});

test('scroll reveal observes dashboard sections and reveals them once visible', () => {
  const classes = new Set();
  const target = {
    classList: {
      add: name => classes.add(name),
      remove: (...names) => names.forEach(name => classes.delete(name))
    }
  };
  let observerCallback;
  const observed = [];
  const unobserved = [];
  class FakeIntersectionObserver {
    constructor(callback) { observerCallback = callback; }
    observe(element) { observed.push(element); }
    unobserve(element) { unobserved.push(element); }
    disconnect() {}
  }
  const motionPreference = { matches: false, addEventListener() {}, removeEventListener() {} };
  const cleanup = activateScrollReveal({
    document: { querySelectorAll: () => [target] },
    window: { IntersectionObserver: FakeIntersectionObserver, matchMedia: () => motionPreference }
  });

  assert.deepEqual(observed, [target]);
  assert.ok(classes.has('reveal-pending'));
  observerCallback([{ target, isIntersecting: true }]);
  assert.ok(classes.has('reveal-visible'));
  assert.ok(!classes.has('reveal-pending'));
  assert.deepEqual(unobserved, [target]);
  cleanup();
  assert.equal(classes.size, 0);
});

test('scroll reveal stays off when reduced motion is requested or IntersectionObserver is unavailable', () => {
  const classes = new Set();
  const target = { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } };
  const document = { querySelectorAll: () => [target] };

  activateScrollReveal({
    document,
    window: {
      IntersectionObserver: class { constructor() { assert.fail('observer should not be created'); } },
      matchMedia: () => ({ matches: true })
    }
  });
  activateScrollReveal({ document, window: { matchMedia: () => ({ matches: false }) } });

  assert.equal(classes.size, 0);
});
