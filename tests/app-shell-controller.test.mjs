import assert from 'node:assert/strict';
import test from 'node:test';
import { createAppShellController } from '../src/features/app-shell-controller.js';

function makeTarget(dataset = {}) {
  const listeners = new Map();
  const classes = new Set();
  return {
    dataset,
    id: '',
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
      contains: name => classes.has(name)
    },
    addEventListener(name, handler) { listeners.set(name, handler); },
    removeEventListener(name) { listeners.delete(name); },
    dispatch(name, event = {}) { listeners.get(name)?.(event); },
    closest(selector) { return selector.includes('data-page') && (dataset.page || dataset.navigatePage) ? this : null; }
  };
}

function setup() {
  const pages = ['home', 'history', 'settings'].map(page => {
    const target = makeTarget();
    target.id = `page-${page}`;
    return target;
  });
  const navigation = ['home', 'history', 'settings'].map(page => makeTarget({ page }));
  const documentListeners = new Map();
  const windowListeners = new Map();
  const todayLabel = { textContent: '' };
  const brand = makeTarget();
  const calls = [];
  let scrollCalls = 0;
  const document = {
    querySelectorAll(selector) { return selector === '.page' ? pages : navigation; },
    querySelector(selector) { return selector === '.brand' ? brand : null; },
    getElementById(id) { return id === 'today-label' ? todayLabel : null; },
    addEventListener(name, handler) { documentListeners.set(name, handler); },
    removeEventListener(name) { documentListeners.delete(name); }
  };
  const window = {
    addEventListener(name, handler) { windowListeners.set(name, handler); },
    removeEventListener(name) { windowListeners.delete(name); },
    scrollTo() { scrollCalls += 1; }
  };
  const controller = createAppShellController({
    document, window,
    renderDashboard: () => calls.push('dashboard'),
    renderHistory: () => calls.push('history'),
    renderBeans: () => calls.push('beans'),
    renderRecipes: () => calls.push('recipes'),
    renderKnowledge: () => calls.push('knowledge'),
    renderSettings: () => calls.push('settings'),
    renderConnectivity: () => calls.push('connectivity'),
    flushCloudOutbox: () => calls.push('flush'),
    getTimezone: () => 'Asia/Taipei'
  });
  return { controller, pages, navigation, documentListeners, windowListeners, todayLabel, brand, calls, getScrollCalls: () => scrollCalls };
}

test('navigation activates the requested page and invokes its page renderer', () => {
  const { controller, pages, navigation, calls, getScrollCalls } = setup();
  assert.equal(controller.navigate('settings'), true);
  assert.equal(pages[2].classList.contains('active'), true);
  assert.equal(pages[0].classList.contains('active'), false);
  assert.equal(navigation[2].classList.contains('active'), true);
  assert.deepEqual(calls, ['settings']);
  assert.equal(getScrollCalls(), 1);
});

test('shell binding handles navigation, brand return, connectivity and cleanup', () => {
  const { controller, documentListeners, windowListeners, brand, calls } = setup();
  const cleanup = controller.bind();
  documentListeners.get('click')({ target: makeTarget({ navigatePage: 'history' }) });
  assert.deepEqual(calls, ['history']);
  let prevented = false;
  brand.dispatch('click', { preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  windowListeners.get('online')();
  windowListeners.get('offline')();
  assert.deepEqual(calls, ['history', 'connectivity', 'flush', 'connectivity']);
  cleanup();
  assert.equal(documentListeners.size, 0);
  assert.equal(windowListeners.size, 0);
});

test('render all refreshes feature views and the dashboard date', () => {
  const { controller, calls, todayLabel } = setup();
  controller.renderAll();
  assert.deepEqual(calls, ['dashboard', 'history', 'beans', 'recipes', 'knowledge']);
  assert.match(todayLabel.textContent, /\w/);
});
