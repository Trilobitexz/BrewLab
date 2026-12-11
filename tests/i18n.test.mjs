import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as knowledge from '../src/data/coffee-knowledge.js';
import { getLocale, localizeDocument, normalizeLocale, observeLocaleChanges, setLocale, translateText } from '../src/features/i18n.js';

function createDocument(textNodes = []) {
  const rootElement = {
    nodeType: 1,
    ownerDocument: null,
    lang: '',
    querySelectorAll: () => [],
    closest: () => null,
    hasAttribute: () => false
  };
  const document = {
    nodeType: 9,
    documentElement: rootElement,
    createTreeWalker: () => {
      let index = 0;
      return { nextNode: () => textNodes[index++] ?? null };
    },
    querySelectorAll: () => []
  };
  rootElement.ownerDocument = document;
  return document;
}

function makeTextNode(value, userContent = false) {
  return {
    nodeType: 3,
    nodeValue: value,
    parentElement: {
      closest: selector => userContent && selector.includes('[data-user-content]') ? {} : null
    }
  };
}

test('normalizes supported locales and falls back for unknown values', () => {
  assert.equal(normalizeLocale('en-US'), 'en-US');
  assert.equal(normalizeLocale('fr-FR'), 'zh-TW');
  assert.equal(normalizeLocale('fr-FR', 'en-US'), 'en-US');
});

test('translates exact UI copy and dynamic labels while preserving unknown text', () => {
  assert.equal(translateText('設定', 'en-US'), 'Settings');
  assert.equal(translateText('2 分', 'en-US'), '2 min');
  assert.equal(translateText('選擇 Uraga 進行雙杯對比', 'en-US'), 'Select Uraga for a two-brew comparison');
  assert.equal(translateText(' 設定 ', 'en-US'), ' Settings ');
  assert.equal(translateText('4 筆紀錄', 'en-US'), '4 records');
  assert.equal(translateText('賞味期・第 30 天', 'en-US'), 'Freshness window · day 30');
  assert.equal(translateText('目前外觀：跟隨裝置（深色）', 'en-US'), 'Appearance: Follow device (dark)');
  assert.equal(translateText('Coffee name stays as entered', 'en-US'), 'Coffee name stays as entered');
  assert.equal(translateText('設定', 'zh-TW'), '設定');
});

test('localizes a document, restores the source language, and skips user content', () => {
  const uiText = makeTextNode('設定');
  const savedText = makeTextNode('設定', true);
  const document = createDocument([uiText, savedText]);
  setLocale('en-US', document);
  assert.equal(uiText.nodeValue, 'Settings');
  assert.equal(savedText.nodeValue, '設定');
  assert.equal(document.documentElement.lang, 'en');
  setLocale('zh-TW', document);
  assert.equal(uiText.nodeValue, '設定');
  assert.equal(document.documentElement.lang, 'zh-Hant');
  assert.equal(getLocale(), 'zh-TW');
});

test('translates text inserted after locale activation', () => {
  const document = createDocument();
  setLocale('en-US', document);
  const previous = globalThis.MutationObserver;
  let callback;
  globalThis.MutationObserver = class {
    constructor(onChange) { callback = onChange; }
    observe() {}
    disconnect() {}
  };
  try {
    const stop = observeLocaleChanges(document);
    const addedText = makeTextNode('咖啡豆');
    callback([{ type: 'characterData', target: addedText, addedNodes: [] }]);
    assert.equal(addedText.nodeValue, 'Coffee beans');
    stop();
  } finally {
    if (previous === undefined) delete globalThis.MutationObserver;
    else globalThis.MutationObserver = previous;
    setLocale('zh-TW', document);
  }
});

test('every built-in coffee knowledge string has an English translation', () => {
  const values = new Set();
  const visit = value => {
    if (typeof value === 'string') values.add(value);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  };
  visit(knowledge);
  const untranslated = [...values].filter(value => /[\u4e00-\u9fff]/.test(value) && translateText(value, 'en-US') === value);
  assert.deepEqual(untranslated, []);
});

test('all static HTML text and accessible labels have an English translation', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const values = new Set([...html.matchAll(/>([^<>]+)</g)].map(match => match[1].trim()).filter(value => /[\u4e00-\u9fff]/.test(value)));
  for (const match of html.matchAll(/(?:aria-label|placeholder|title|alt)="([^"]+)"/g)) {
    if (/[\u4e00-\u9fff]/.test(match[1])) values.add(match[1]);
  }
  const untranslated = [...values].filter(value => translateText(value, 'en-US') === value);
  assert.deepEqual(untranslated, []);
});

test('whole-application locale remains within supported values', () => {
  assert.equal(normalizeLocale(getLocale()), getLocale());
});

test('localizeDocument can be called again after a rerender', () => {
  const text = makeTextNode('設定');
  const document = createDocument([text]);
  setLocale('en-US', document);
  localizeDocument(document);
  assert.equal(text.nodeValue, 'Settings');
  setLocale('zh-TW', document);
});
