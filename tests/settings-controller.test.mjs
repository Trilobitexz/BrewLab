import assert from 'node:assert/strict';
import test from 'node:test';
import { createSettingsController } from '../src/features/settings-controller.js';

const defaults = {
  locale: 'zh-TW',
  sensoryMode: 'simple',
  timezone: 'Asia/Taipei',
  weightUnit: 'g',
  temperatureUnit: 'C',
  dose: 15,
  water: 240,
  temp: 92,
  time: 165,
  dripper: 'Hario V60',
  grinder: 'Bodum Bistro 10903',
  grind: '6/12'
};

function createFixture() {
  const elements = Object.fromEntries([
    'locale', 'sensoryMode', 'timezone', 'weightUnit', 'temperatureUnit', 'dose', 'water', 'temp',
    'timeMinutes', 'timeSeconds', 'dripper', 'grinder', 'grind'
  ].map(name => [name, { name, value: '', min: '', max: '', step: '' }]));
  const listeners = {};
  const documentListeners = {};
  const dialHost = { innerHTML: '' };
  const form = {
    elements,
    dataset: {},
    addEventListener(type, handler) { listeners[type] = handler; },
    querySelector(selector) { return selector === '[data-grinder-dial-host]' ? dialHost : null; }
  };
  const labels = new Map([
    ['settings-dose-unit', { textContent: '' }],
    ['settings-water-unit', { textContent: '' }],
    ['settings-temperature-unit-label', { textContent: '' }]
  ]);
  const privacy = { open: false };
  return {
    form,
    dialHost,
    listeners,
    labels,
    documentListeners,
    privacy,
    document: {
      getElementById: id => id === 'settings-form' ? form : id === 'data-privacy' ? privacy : labels.get(id),
      addEventListener(type, handler) { documentListeners[type] = handler; }
    }
  };
}

function createController(fixture, overrides = {}) {
  let preferences = { ...defaults };
  const saved = [];
  const toasts = [];
  const mounted = [];
  const controller = createSettingsController({
    document: fixture.document,
    getPreferences: () => preferences,
    normalizePreferences: (values, fallback) => ({ ...fallback, ...values }),
    defaultPreferences: defaults,
    readDuration: () => 249,
    writeDuration: (form, totalSeconds) => {
      form.elements.timeMinutes.value = Math.floor(totalSeconds / 60);
      form.elements.timeSeconds.value = totalSeconds % 60;
    },
    savePreferences: value => { preferences = value; saved.push(value); },
    showToast: message => toasts.push(message),
    readFormData: form => new Map(Object.entries(form.elements).map(([name, field]) => [name, field.value])),
    renderGrinderDial: () => '<svg data-settings-dial></svg>',
    mountGrinderDial: (...args) => { mounted.push(args); return () => mounted.push('cleanup'); },
    ...overrides
  });
  return { controller, getPreferences: () => preferences, saved, toasts, mounted };
}

test('settings form renders saved preferences and mounts the grinder dial', () => {
  const fixture = createFixture();
  const state = createController(fixture);

  state.controller.render();

  assert.equal(fixture.form.elements.timeMinutes.value, 2);
  assert.equal(fixture.form.elements.timeSeconds.value, 45);
  assert.equal(fixture.form.elements.dose.value, '15');
  assert.equal(fixture.form.dataset.weightUnit, 'g');
  assert.equal(fixture.dialHost.innerHTML, '<svg data-settings-dial></svg>');
  assert.equal(state.mounted.length, 1);
});

test('changing units converts displayed values and updates field constraints', () => {
  const fixture = createFixture();
  const state = createController(fixture);
  state.controller.render();
  state.controller.bind();

  fixture.form.elements.weightUnit.value = 'oz';
  fixture.form.elements.temperatureUnit.value = 'F';
  fixture.listeners.change({
    target: { matches: selector => selector.includes('weightUnit') || selector.includes('temperatureUnit') }
  });

  assert.equal(fixture.form.elements.dose.value, '0.529');
  assert.equal(fixture.form.elements.water.value, '8.466');
  assert.equal(fixture.form.elements.temp.value, '197.6');
  assert.equal(fixture.labels.get('settings-dose-unit').textContent, 'oz');
  assert.equal(fixture.labels.get('settings-water-unit').textContent, 'oz');
  assert.equal(fixture.labels.get('settings-temperature-unit-label').textContent, '°F');
  assert.equal(fixture.form.elements.dose.min, '0.001');
  assert.equal(fixture.form.dataset.temperatureUnit, 'F');
});

test('submitting settings normalizes values, saves once, and refreshes the view', () => {
  const fixture = createFixture();
  const state = createController(fixture);
  fixture.form.elements.timezone.value = 'UTC';
  fixture.form.elements.sensoryMode.value = 'advanced';
  fixture.form.elements.weightUnit.value = 'g';
  fixture.form.elements.temperatureUnit.value = 'C';
  fixture.form.elements.dose.value = '18';
  fixture.form.elements.water.value = '288';
  fixture.form.elements.temp.value = '94';
  fixture.form.elements.dripper.value = 'Kalita Wave';
  fixture.form.elements.grinder.value = 'Test grinder';
  fixture.form.elements.grind.value = 'Medium';
  let prevented = false;

  state.controller.bind();
  fixture.listeners.submit({ target: fixture.form, preventDefault() { prevented = true; } });

  assert.equal(prevented, true);
  assert.equal(state.saved.length, 1);
  assert.equal(state.getPreferences().timezone, 'UTC');
  assert.equal(state.getPreferences().sensoryMode, 'advanced');
  assert.equal(state.getPreferences().dose, 18);
  assert.equal(state.getPreferences().water, 288);
  assert.equal(state.getPreferences().temp, 94);
  assert.equal(state.getPreferences().time, 249);
  assert.equal(state.getPreferences().dripper, 'Kalita Wave');
  assert.deepEqual(state.toasts, ['基本設定已儲存']);
});

test('about privacy link opens the existing data privacy disclosure', () => {
  const fixture = createFixture();
  const state = createController(fixture);
  state.controller.bind();

  fixture.documentListeners.click({
    target: { closest: selector => selector === '[data-open-data-privacy]' ? {} : null }
  });

  assert.equal(fixture.privacy.open, true);
});
