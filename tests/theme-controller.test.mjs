import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  createThemeController,
  normalizeThemePreference,
  readThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY
} from '../src/features/theme-controller.js';

function fixture({ preference = null, systemDark = false } = {}) {
  const values = new Map(preference ? [[THEME_STORAGE_KEY, preference]] : []);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  const radios = ['system', 'light', 'dark'].map(value => ({ name: 'theme-mode', value, checked: false }));
  const listeners = {};
  const mediaListeners = {};
  const windowListeners = {};
  const status = { textContent: '' };
  const themeColor = { content: '' };
  const root = { dataset: {}, style: {} };
  const document = {
    documentElement: root,
    querySelectorAll: selector => selector === 'input[name="theme-mode"]' ? radios : [],
    querySelector: selector => selector === 'meta[name="theme-color"]' ? themeColor : null,
    getElementById: id => id === 'theme-mode-status' ? status : null,
    addEventListener: (type, handler) => { listeners[type] = handler; },
    removeEventListener: type => { delete listeners[type]; }
  };
  const mediaQuery = {
    matches: systemDark,
    addEventListener: (type, handler) => { mediaListeners[type] = handler; },
    removeEventListener: type => { delete mediaListeners[type]; }
  };
  const window = {
    matchMedia: () => mediaQuery,
    addEventListener: (type, handler) => { windowListeners[type] = handler; },
    removeEventListener: type => { delete windowListeners[type]; }
  };
  return { storage, values, radios, listeners, mediaListeners, windowListeners, status, themeColor, root, document, window, mediaQuery };
}

test('theme preference validates persisted values and follows system on first visit', () => {
  const storage = { getItem: () => 'not-a-theme' };
  assert.equal(normalizeThemePreference('dark'), 'dark');
  assert.equal(normalizeThemePreference('unknown'), 'system');
  assert.equal(readThemePreference(storage), 'system');
  assert.equal(readThemePreference({ getItem: () => 'light' }), 'light');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});

test('theme controller follows system, persists manual changes, and responds to system changes only in system mode', () => {
  const state = fixture({ systemDark: true });
  const cleanup = createThemeController(state);

  assert.equal(state.root.dataset.theme, 'dark');
  assert.equal(state.radios[0].checked, true);
  assert.equal(state.status.textContent, '目前外觀：跟隨裝置（深色）');
  assert.equal(state.themeColor.content, '#201e1a');

  state.mediaQuery.matches = false;
  state.mediaListeners.change();
  assert.equal(state.root.dataset.theme, 'light');

  state.radios[2].checked = true;
  state.listeners.change({ target: state.radios[2] });
  assert.equal(state.values.get(THEME_STORAGE_KEY), 'dark');
  assert.equal(state.root.dataset.theme, 'dark');
  assert.equal(state.radios[2].checked, true);
  assert.equal(state.status.textContent, '目前外觀：深焙炭黑');

  state.mediaQuery.matches = false;
  state.mediaListeners.change();
  assert.equal(state.root.dataset.theme, 'dark');

  state.windowListeners.storage({ key: THEME_STORAGE_KEY, newValue: 'system' });
  assert.equal(state.radios[0].checked, true);
  assert.equal(state.root.dataset.theme, 'light');
  cleanup();
  assert.deepEqual(Object.keys(state.listeners), []);
});

function hexToRgb(value) {
  const hex = value.slice(1);
  return [0, 2, 4].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
}

function contrastRatio(foreground, background) {
  const luminance = color => {
    const [red, green, blue] = hexToRgb(color);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('light and dark theme text/action tokens meet WCAG 2.1 AA contrast for normal text', async () => {
  const css = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  for (const mode of ['light', 'dark']) {
    const block = css.match(new RegExp(`:root\\[data-theme="${mode}"\\]\\s*\\{([^}]+)\\}`))?.[1];
    assert.ok(block, `${mode} palette exists`);
    const palette = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map((match) => [match[1], match[2]]));
    const pairs = [
      ['ink', 'paper'],
      ['muted', 'paper'],
      ['green', 'white'],
      ['green2', 'paper'],
      ['action-text', 'action-bg']
    ];
    for (const [foreground, background] of pairs) {
      const ratio = contrastRatio(palette[foreground], palette[background]);
      assert.ok(ratio >= 4.5, `${mode} ${foreground} on ${background} has ${ratio.toFixed(2)}:1 contrast`);
    }
    for (let index = 1; index <= 4; index += 1) {
      const ratio = contrastRatio(palette[`chart-series-${index}`], palette.white);
      assert.ok(ratio >= 3, `${mode} chart series ${index} on chart surface has ${ratio.toFixed(2)}:1 contrast`);
    }
  }
  for (let index = 0; index < 4; index += 1) {
    assert.ok(css.includes(`.analysis-svg polyline.analysis-series-${index}`));
    assert.ok(css.includes(`.analysis-svg circle.analysis-series-${index}`));
    assert.ok(css.includes(`.analysis-legend .analysis-series-${index} i`));
  }
});
