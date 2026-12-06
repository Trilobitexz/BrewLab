import assert from 'node:assert/strict';
import test from 'node:test';
import { createBrewShareController } from '../src/features/brew-share-controller.js';

function makeDocument() {
  let clickHandler = null;
  return {
    addEventListener(type, handler) { if (type === 'click') clickHandler = handler; },
    removeEventListener(type, handler) { if (clickHandler === handler) clickHandler = null; },
    click(event) { clickHandler?.(event); }
  };
}

function makeButton(id = 'brew-1') {
  return {
    dataset: { shareBrew: id },
    disabled: false,
    closest(selector) { return selector === '[data-share-brew]' ? this : null; }
  };
}

test('brew share controller passes the selected brew and user units to the share service', async () => {
  const document = makeDocument();
  const button = makeButton();
  const brew = { id: 'brew-1' };
  const calls = [];
  const controller = createBrewShareController({
    document,
    getBrews: () => [brew],
    getPreferences: () => ({ weightUnit: 'oz', temperatureUnit: 'F' }),
    shareCard: async (...args) => { calls.push(args); return 'downloaded'; },
    notify: (message) => calls.push(['notify', message])
  });
  const unbind = controller.bind();
  await document.click({ target: { closest: () => button } });

  assert.deepEqual(calls, [
    [brew, { weightUnit: 'oz', temperatureUnit: 'F' }],
    ['notify', '風味分享卡 PNG 已下載']
  ]);
  assert.equal(button.disabled, false);
  unbind();
});

test('brew share controller reports failures and always re-enables the action', async () => {
  const document = makeDocument();
  const button = makeButton();
  const error = new Error('share failed');
  const calls = [];
  const controller = createBrewShareController({
    document,
    getBrews: () => [{ id: 'brew-1' }],
    getPreferences: () => ({ weightUnit: 'g', temperatureUnit: 'C' }),
    shareCard: async () => { throw error; },
    notify: (message) => calls.push(['notify', message]),
    logError: (received) => calls.push(['error', received])
  });
  controller.bind();
  await document.click({ target: { closest: () => button } });

  assert.deepEqual(calls, [
    ['error', error],
    ['notify', '分享卡產生失敗；請確認瀏覽器支援圖片分享或下載']
  ]);
  assert.equal(button.disabled, false);
});
