import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBrews } from '../src/features/brew-comparison.js';
import { buildBackup, buildBrewsCsv, parseBackupText } from '../src/features/data-export.js';
import { summarizeExperiment, renderExperimentCards } from '../src/features/brew-experiments.js';
import { analyzeFlavor, renderFlavorAnalysis } from '../src/features/flavor-analysis.js';
import { parseBrewSteps } from '../src/features/brew-timer.js';
import { resolveBrewDefaults } from '../src/core/brew-defaults.js';
import { roastAge, roastFreshnessGroup } from '../src/features/brew-insights.js';
import { isBodumGrinder, parseBodumGrindLevel, renderBodumGrinderDial } from '../src/features/bodum-grinder-dial.js';
import { resolveTemplateGrinder } from '../src/features/grinder-adaptation.js';
import { createAccountStatusController } from '../src/features/account-status-controller.js';
import { collectFlavorTags, formatFlavorTag, renderSavedSensoryDescriptors, renderSensoryDescriptorPicker, summarizeFlavorDescriptors } from '../src/features/sensory-descriptor-picker.js';

test('brew comparison highlights parameter, rating, and flavor differences', () => {
  const rows = compareBrews({ beanName: 'A', dose: 15, water: 240, temp: 92, time: 150, rating: 4, tags: ['莓果'] }, { beanName: 'A', dose: 15, water: 250, temp: 90, time: 165, rating: 5, tags: ['柑橘'] });
  assert.equal(rows.find(row => row.key === 'dose').different, false);
  assert.equal(rows.find(row => row.key === 'water').different, true);
  assert.equal(rows.find(row => row.key === 'time').left, '2:30');
  assert.equal(rows.find(row => row.key === 'tags').right, '柑橘');
});

test('roast date guidance uses calendar-day groups and keeps uncertain dates separate', () => {
  const now = new Date(2026, 11, 9, 12);
  assert.deepEqual(roastAge({ roastDate: '2026-12-08' }, now), { label: '養豆中・第 1 天', tone: 'rest' });
  assert.equal(roastFreshnessGroup(roastAge({ roastDate: '2026-12-05' }, now).tone), 'resting');
  assert.equal(roastFreshnessGroup(roastAge({ roastDate: '2026-11-20' }, now).tone), 'fresh');
  assert.equal(roastFreshnessGroup(roastAge({ roastDate: '2026-10-01' }, now).tone), 'priority');
  assert.equal(roastFreshnessGroup(roastAge({ roastDate: '' }, now).tone), 'unknown');
});

test('account status announces cloud hydration instead of hiding the status banner', () => {
  const banner = { hidden: true, textContent: '' };
  const controller = createAccountStatusController({
    document: {
      getElementById: id => id === 'offline-banner' ? banner : null,
      querySelector: () => null,
      addEventListener: () => {}
    },
    getState: () => ({ user: { uid: 'test-user' }, cloudLoadState: 'loading', online: true }),
    retryCloudLoad: async () => {},
    flushCloudOutbox: async () => {},
    formatDate: () => '',
    formatTime: () => ''
  });

  controller.renderConnectivity();

  assert.equal(banner.hidden, false);
  assert.match(banner.textContent, /正在安全載入帳號資料/);
});

test('account status offers explicit conflict choices and escapes record labels', async () => {
  const authLabel = { textContent: '' };
  const authButton = {
    textContent: '',
    disabled: false,
    attributes: {},
    querySelector(selector) { return selector === '.auth-button-label' ? authLabel : null; },
    setAttribute(name, value) { this.attributes[name] = value; }
  };
  const elements = new Map([
    ['auth-button', authButton],
    ['auth-avatar', { textContent: '', title: '' }],
    ['data-mode-title', { textContent: '' }],
    ['data-mode-description', { textContent: '', setAttribute() {} }],
    ['sync-conflicts', { hidden: true, innerHTML: '' }],
    ['offline-banner', { hidden: true, textContent: '' }]
  ]);
  const card = { appended: [], append(value) { this.appended.push(value); retryButton = value; } };
  let retryButton = null;
  let clickHandler;
  let resolved;
  const confirmations = [];
  const notices = [];
  const conflictButton = { disabled: false, dataset: { cloudConflictAction: 'keep-local', cloudConflictCollection: 'beans', cloudConflictId: 'bean-1' } };
  const document = {
    getElementById: id => elements.get(id) ?? null,
    querySelector(selector) {
      if (selector === '[data-retry-cloud]') return retryButton;
      if (selector === '.data-mode-card') return card;
      return null;
    },
    createElement: () => ({ dataset: {}, className: '', textContent: '', hidden: false }),
    addEventListener(_type, handler) { clickHandler = handler; }
  };
  const controller = createAccountStatusController({
    document,
    getState: () => ({
      user: { uid: 'alice' }, cloudLoadState: 'ready', online: true, pendingCount: 1,
      cloudConflictCount: 1, cloudWriteError: '雲端資料已更新',
      cloudConflicts: [{ collection: 'beans', recordId: 'bean-1', operationType: 'upsert', label: '<img src=x onerror=alert(1)>' }]
    }),
    retryCloudLoad: async () => {},
    flushCloudOutbox: async () => {},
    resolveCloudConflict: async (...args) => { resolved = args; return true; },
    confirmDialog: message => { confirmations.push(message); return true; },
    showToast: message => notices.push(message),
    formatDate: () => '',
    formatTime: () => ''
  });

  controller.render();
  assert.equal(authLabel.textContent, '登出同步');
  assert.equal(authButton.attributes['aria-label'], '登出同步');
  assert.equal(elements.get('data-mode-title').textContent, '需要處理同步衝突');
  assert.match(elements.get('sync-conflicts').innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(elements.get('sync-conflicts').innerHTML, /<img src=x/);
  controller.bind();
  clickHandler({ target: { closest: selector => selector === '[data-retry-cloud]' ? null : selector === '[data-cloud-conflict-action]' ? conflictButton : null } });
  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(resolved, ['beans', 'bean-1', 'keep-local']);
  assert.match(confirmations[0], /更新雲端版本/);
  assert.equal(notices[0], '已保留此裝置版本並重試同步');
});

test('JSON backup packages BrewLab data without adding account identifiers', () => {
  const data = { beans: [{ id: 'bean1' }], recipes: [], brews: [{ id: 'brew1' }], experiments: [{ id: 'experiment1' }], preferences: { timezone: 'Asia/Taipei' } };
  const backup = buildBackup(data, '2026-11-30T00:00:00.000Z');
  assert.deepEqual(backup.data, data);
  assert.equal(backup.app, 'BrewLab');
  assert.equal(backup.schemaVersion, 2);
  assert.equal(backup.exportedAt, '2026-11-30T00:00:00.000Z');
  assert.equal('uid' in backup, false);
});

test('backup parser accepts schema v1 and v2, validates shape, and includes v1 with no experiments', () => {
  const legacy = parseBackupText(JSON.stringify({ app: 'BrewLab', schemaVersion: 1, data: { beans: [], recipes: [], brews: [], preferences: {} } }));
  assert.deepEqual(legacy.data.experiments, []);
  const current = parseBackupText(JSON.stringify(buildBackup({ beans: [], recipes: [], brews: [], experiments: [], preferences: {} })));
  assert.equal(current.schemaVersion, 2);
  assert.throws(() => parseBackupText('{'), /有效的 JSON/);
  assert.throws(() => parseBackupText(JSON.stringify({ app: 'Other', schemaVersion: 1, data: {} })), /支援的 BrewLab/);
});

test('backup preferences preserve advanced sensory mode and reject unsupported values', () => {
  const valid = buildBackup({ beans: [], recipes: [], brews: [], experiments: [], preferences: { sensoryMode: 'advanced' } });
  assert.equal(parseBackupText(JSON.stringify(valid)).data.preferences.sensoryMode, 'advanced');
  const invalid = buildBackup({ beans: [], recipes: [], brews: [], experiments: [], preferences: { sensoryMode: 'official-cva' } });
  assert.throws(() => parseBackupText(JSON.stringify(invalid)), /偏好欄位「sensoryMode」格式不正確/);
});

test('hierarchical flavor descriptors remain separate from free tags and summarize liking independently', () => {
  const lemon = 'sensory:fruit/citrus/lemon';
  const orange = 'sensory:fruit/citrus/orange';
  const tags = collectFlavorTags({ customText: '橘皮，茉莉', descriptors: [lemon, lemon] });
  assert.deepEqual(tags, [lemon, '橘皮', '茉莉']);
  assert.equal(formatFlavorTag(lemon), '檸檬');
  const picker = renderSensoryDescriptorPicker([lemon]);
  assert.match(picker, /果香/);
  assert.match(picker, /柑橘/);
  assert.match(picker, new RegExp(`value="${lemon}" checked`));
  const savedSimple = renderSavedSensoryDescriptors([lemon]);
  assert.match(savedSimple, /已記錄的分類描述/);
  assert.match(savedSimple, new RegExp(`name="sensoryDescriptors" value="${lemon}"`));

  const summary = summarizeFlavorDescriptors([
    { rating: 5, tags: [lemon, lemon, '橘皮'] },
    { rating: 3, tags: [lemon, orange] },
    { rating: 0, tags: [lemon] }
  ]);
  const lemonSummary = summary.find((item) => item.tag === lemon);
  assert.equal(lemonSummary.count, 3);
  assert.equal(lemonSummary.averagePreference, 4);
  assert.equal(lemonSummary.preferenceCount, 2);
});

test('backup parser validates every record field and preserves actual demo backup data', async () => {
  const { initialBeans, initialRecipes, initialBrews } = await import('../src/data/demo-data.js');
  const backup = buildBackup({ beans: initialBeans, recipes: initialRecipes, brews: initialBrews, experiments: [], preferences: { locale: 'zh-TW', timezone: 'Asia/Taipei', weightUnit: 'g', temperatureUnit: 'C', dose: 15, water: 240, temp: 92, time: 165, dripper: 'Hario V60', grinder: 'Bodum Bistro 10903', grind: '6/12' } });
  const parsed = parseBackupText(JSON.stringify(backup));
  assert.equal(parsed.data.recipes.length, initialRecipes.length);
  assert.equal(parsed.data.brews[0].tags[0], initialBrews[0].tags[0]);
  const legacyTagsBackup = buildBackup({ beans: [], recipes: [], brews: [{ ...initialBrews[0], tags: Array.from({ length: 10 }, (_, index) => `legacy-${index}`) }], preferences: {} });
  assert.equal(parseBackupText(JSON.stringify(legacyTagsBackup)).data.brews[0].tags.length, 10);
  const ratioBackup = buildBackup({ beans: [], recipes: [], brews: [{ ...initialBrews[0], ratio: 500 }], preferences: {} });
  assert.equal(parseBackupText(JSON.stringify(ratioBackup)).data.brews[0].ratio, 500);
  for (const ratio of [0, 501, '16']) {
    const invalidRatioBackup = buildBackup({ beans: [], recipes: [], brews: [{ ...initialBrews[0], ratio }], preferences: {} });
    assert.throws(() => parseBackupText(JSON.stringify(invalidRatioBackup)), /欄位「ratio」格式不正確/);
  }
  const overLimitBackup = buildBackup({ beans: [], recipes: [], brews: [{ ...initialBrews[0], tags: Array.from({ length: 11 }, (_, index) => `legacy-${index}`) }], preferences: {} });
  assert.throws(() => parseBackupText(JSON.stringify(overLimitBackup)), /欄位「tags」格式不正確/);

  const malformed = buildBackup({ beans: [{ id: 'bean-1', name: '惡意', note: 42 }], recipes: [], brews: [], preferences: {} });
  assert.throws(() => parseBackupText(JSON.stringify(malformed)), /note.*格式不正確/);
  const invalidCalendarDate = buildBackup({ beans: [{ id: 'bean-1', name: '無效日期', roastDate: '2026-02-30' }], recipes: [], brews: [], preferences: {} });
  assert.throws(() => parseBackupText(JSON.stringify(invalidCalendarDate)), /roastDate.*格式不正確/);
  const polluted = buildBackup({ beans: [{ id: 'bean-1', name: '咖啡', executable: '<img src=x onerror=alert(1)>' }], recipes: [], brews: [], preferences: {} });
  assert.throws(() => parseBackupText(JSON.stringify(polluted)), /不支援的欄位/);
  assert.throws(() => parseBackupText(JSON.stringify(buildBackup({ beans: [], recipes: [], brews: [], experiments: [{ id: 'e1', name: '錯誤基準', variable: 'temperature', baselineBrewId: 'missing', brewIds: ['b1', 'b2'], notes: '' }], preferences: {} }))), /基準紀錄不在實驗清單/);
});

test('new brew defaults prefer a selected recipe, then latest same-bean brew, then preferences', () => {
  const brews = [
    { beanId: 'bean-a', date: '2026-12-01T10:00:00.000Z', dose: 18, water: 288 },
    { beanId: 'bean-a', date: '2026-12-03T10:00:00.000Z', dose: 20, water: 320 },
    { beanId: 'bean-b', date: '2026-12-04T10:00:00.000Z', dose: 22, water: 352 }
  ];
  const preferences = { dose: 15, water: 240 };
  const recipe = { dose: 16, water: 256 };
  assert.equal(resolveBrewDefaults({ brews, beanId: 'bean-a', preferences, recipe }), recipe);
  assert.deepEqual(resolveBrewDefaults({ brews, beanId: 'bean-a', preferences }), brews[1]);
  assert.equal(resolveBrewDefaults({ brews, beanId: 'bean-missing', preferences }), preferences);
});

test('experiment compares personal ratings, sensory changes, parameters, and flavor tags to its baseline', () => {
  const brews = [
    { id: 'base', beanName: '同款豆', date: '2026-01-01', dose: 15, water: 240, temp: 92, time: 150, rating: 3, acidity: 2, sweetness: 3, bitterness: 3, body: 3, tags: ['可可'] },
    { id: 'test', beanName: '同款豆', date: '2026-01-02', dose: 15, water: 240, temp: 90, time: 165, rating: 4, acidity: 3, sweetness: 4, bitterness: 2, body: 3, tags: ['莓果'] }
  ];
  const result = summarizeExperiment({ baselineBrewId: 'base', brewIds: ['base', 'test'] }, brews);
  assert.equal(result.baseline.id, 'base');
  assert.equal(result.outcomes[1].ratingDelta, 1);
  assert.equal(result.outcomes[1].temperatureDelta, -2);
  assert.equal(result.outcomes[1].sensoryDeltas.sweetness, 1);
  assert.deepEqual(result.outcomes[1].addedTags, ['莓果']);
  assert.match(renderExperimentCards([{ id: 'e', name: '只改水溫', variable: 'temperature', baselineBrewId: 'base', brewIds: ['base', 'test'] }], brews), /不代表因果結論/);
});

test('flavor analysis counts samples and keeps sensory trend and parameter-rating associations separate', () => {
  const brews = [
    { id: '1', beanId: 'a', date: '2026-01-01', rating: 3, acidity: 2, sweetness: 3, bitterness: 4, body: 2, temp: 90, dose: 15, water: 240, time: 150, tags: ['sensory:fruit/citrus/lemon'] },
    { id: '2', beanId: 'a', date: '2026-01-02', rating: 5, acidity: 4, sweetness: 5, bitterness: 2, body: 4, temp: 94, dose: 15, water: 255, time: 180, tags: ['sensory:fruit/citrus/lemon'] },
    { id: '3', beanId: 'b', date: '2026-01-03', rating: 1, temp: 88, dose: 15, water: 225, time: 120 }
  ];
  const result = analyzeFlavor(brews, 'a');
  assert.equal(result.n, 2);
  assert.deepEqual(result.sensory.find((item) => item.key === 'sweetness').values, [3, 5]);
  assert.equal(result.parameters.find((item) => item.key === 'temp').n, 2);
  assert.equal(result.descriptors[0].label, '檸檬');
  assert.equal(result.descriptors[0].averagePreference, 4);
  const markup = renderFlavorAnalysis(brews, [{ id: 'a', name: 'A 豆' }], 'a');
  assert.match(markup, /樣本 n=2/);
  assert.match(markup, /不是因果結論/);
  assert.match(markup, /<polyline class="analysis-series-0"/);
  assert.match(markup, /<circle class="analysis-series-0"/);
  assert.match(markup, /<span class="analysis-series-0"><i><\/i>/);
  assert.match(markup, /風味描述分布/);
  assert.match(markup, /喜好均值 4.0 \/ 5/);
});

test('template timer parses target water and explicit/estimated step times', () => {
  const steps = parseBrewSteps('00:00｜注水至 40 g。\n00:40｜注水至累計 120 g。\n01:20｜注水至累計 280 g。\n01:50｜開閥放流。', 160);
  assert.deepEqual(steps.map((step) => step.at), [0, 40, 80, 110]);
  assert.deepEqual(steps.map((step) => step.water), [40, 120, 280, null]);
  const estimated = parseBrewSteps('悶蒸｜注水 50 g，等待約 20 秒。\n第二段｜再注水 100 g。\n最後注水至累計 250 g。', 120);
  assert.equal(estimated[0].water, 50);
  assert.equal(estimated[1].at, 60);
  assert.equal(estimated[1].estimated, true);
  assert.equal(estimated[2].water, 250);
});

test('Bodum Bistro dial recognizes its 12 settings and exposes an accessible rotary control', () => {
  assert.equal(isBodumGrinder('Bodum Bistro 10903'), true);
  assert.equal(isBodumGrinder('Bodum Bistro'), true);
  assert.equal(isBodumGrinder('Comandante C40'), false);
  assert.equal(parseBodumGrindLevel('6/12'), 6);
  assert.equal(parseBodumGrindLevel('第 12 格'), 12);
  assert.equal(parseBodumGrindLevel('24 clicks'), null);
  assert.equal(parseBodumGrindLevel('13/12'), null);
  assert.match(renderBodumGrinderDial(), /role="slider"[^>]+aria-valuemin="1"[^>]+aria-valuemax="12"/);
  assert.match(renderBodumGrinderDial(), /data-dial-tick="12"/);
  assert.match(renderBodumGrinderDial(), /class="grinder-dial-center"/);
  assert.match(renderBodumGrinderDial(), /class="grinder-machine-body"/);
  assert.match(renderBodumGrinderDial(), /data-dial-scale/);
  assert.equal((renderBodumGrinderDial().match(/class="grinder-dial-tick"/g) || []).length, 12);
  assert.doesNotMatch(renderBodumGrinderDial(), /grinder-hopper|grinder-timer-dial/);
  assert.match(renderBodumGrinderDial(), /12 格只用來記錄個人研磨設定/);
  assert.match(renderBodumGrinderDial(), /10903 系列說明書/);
});

test('template grinder adaptation uses personal settings without cross-model scale conversion', () => {
  const preferences = { grinder: 'Bodum Bistro 10903', grind: '6/12' };
  const adapted = resolveTemplateGrinder({ grinder: '1Zpresso K-Ultra', grind: '8.5（原廠刻度）' }, preferences);
  assert.deepEqual({ grinder: adapted.grinder, grind: adapted.grind, adapted: adapted.adapted }, { grinder: preferences.grinder, grind: preferences.grind, adapted: true });
  assert.match(adapted.notice, /K-Ultra · 8.5/);
  assert.match(adapted.notice, /不做數值換算/);

  const sameModel = resolveTemplateGrinder({ grinder: 'Bodum Bistro', grind: '8/12' }, preferences);
  assert.equal(sameModel.adapted, false);
  const unspecified = resolveTemplateGrinder({ grinder: '', grind: '粗研磨參考' }, preferences);
  assert.equal(unspecified.grind, preferences.grind);
  assert.match(unspecified.notice, /未指定磨豆機 · 粗研磨參考/);
});

test('CSV export quotes values and neutralizes spreadsheet formulas', () => {
  const csv = buildBrewsCsv([{ beanName: '=IMPORTXML("x")', note: '很甜, 帶有 "莓果"', tags: ['莓果', '花香'] }]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /"'=IMPORTXML\(""x""\)"/);
  assert.match(csv, /"很甜, 帶有 ""莓果"""/);
  assert.match(csv, /"莓果、花香"/);
});
