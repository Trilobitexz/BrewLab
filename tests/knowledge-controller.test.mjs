import assert from 'node:assert/strict';
import test from 'node:test';
import { coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath } from '../src/data/coffee-knowledge.js';
import { createKnowledgeController } from '../src/features/knowledge-controller.js';
import { escapeHtml } from '../src/shared/format.js';

class FakeElement {
  constructor() {
    this.value = '';
    this.innerHTML = '';
    this.textContent = '';
    this.dataset = {};
    this.attributes = {};
    this.classNames = new Set();
    this.hidden = false;
    this.open = false;
    this.classList = {
      toggle: (name, active) => active ? this.classNames.add(name) : this.classNames.delete(name)
    };
  }

  setAttribute(name, value) { this.attributes[name] = value; }
  scrollIntoView() {}
}

class FakeDocument {
  constructor() {
    this.elements = new Map();
    this.listeners = new Map();
    this.panelButtons = ['quick', 'browse', 'learn'].map((name) => {
      const element = new FakeElement();
      element.dataset.knowledgePanel = name;
      return element;
    });
    this.panels = ['quick', 'browse', 'learn'].map((name) => {
      const element = new FakeElement();
      element.id = `knowledge-panel-${name}`;
      return element;
    });
  }

  querySelector(selector) {
    if (!this.elements.has(selector)) this.elements.set(selector, new FakeElement());
    return this.elements.get(selector);
  }

  querySelectorAll(selector) {
    if (selector === '[data-knowledge-panel]') return this.panelButtons;
    if (selector === '.knowledge-panel') return this.panels;
    return [];
  }

  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(listener);
  }

  emit(name, event) {
    for (const listener of this.listeners.get(name) || []) listener(event);
  }
}

function makeController({ beans = [], brews = [], stored = {} } = {}) {
  const document = new FakeDocument();
  const writes = [];
  const controller = createKnowledgeController({
    document,
    articles: coffeeKnowledge,
    comparisons: coffeeComparisons,
    glossary: coffeeGlossary,
    basisByTitle: knowledgeBasisByTitle,
    categories: knowledgeCategories,
    learningPath,
    reviewedDate: knowledgeReviewedDate,
    sources: knowledgeSources,
    getBeans: () => beans,
    getBrews: () => brews,
    getPreferences: () => ({ weightUnit: 'g' }),
    formatWeight: (value, unit) => `${value} ${unit}`,
    escapeHtml,
    readValue: (key, fallback) => stored[key] ?? fallback,
    saveValue: (key, value) => writes.push([key, value])
  });
  return { controller, document, writes };
}

function clickTarget(selector, dataset = {}) {
  const target = {
    closest(candidate) { return candidate === selector ? { dataset } : null; }
  };
  return { target };
}

test('knowledge controller renders library and experience without inline event handlers', () => {
  const { controller, document } = makeController({
    beans: [{ id: 'b1', name: '<img src=x onerror=alert(1)>', process: '水洗', roastLevel: '淺焙' }],
    brews: [{ beanName: '測試豆', dripper: 'V60', dose: 15, water: 240, date: '2026-12-03' }]
  });
  controller.renderLibrary();
  controller.renderExperience();

  assert.match(document.querySelector('#knowledge-grid').innerHTML, /data-knowledge-bookmark=/);
  assert.doesNotMatch(document.querySelector('#knowledge-grid').innerHTML, /onclick=/);
  assert.match(document.querySelector('#knowledge-recommendations').innerHTML, /&lt;img/);
  assert.doesNotMatch(document.querySelector('#knowledge-recommendations').innerHTML, /<img/);
  assert.match(document.querySelector('#troubleshooter-brew-context').textContent, /15 g \/ 240 g/);
  assert.match(document.querySelector('#learning-path').innerHTML, /data-knowledge-article=/);
  assert.match(document.querySelector('#glossary-grid').innerHTML, /data-knowledge-query=/);
  assert.match(document.querySelector('#comparison-tabs').innerHTML, /data-knowledge-comparison=/);
});

test('delegated knowledge actions update categories, bookmarks, learning progress, and comparisons', () => {
  const { controller, document, writes } = makeController();
  controller.bind();
  controller.renderLibrary();

  document.emit('click', clickTarget('[data-knowledge-category]', { knowledgeCategory: '烘焙與處理' }));
  assert.match(document.querySelector('#knowledge-grid').innerHTML, /水洗處理法/);
  assert.doesNotMatch(document.querySelector('#knowledge-grid').innerHTML, /手沖濾杯：以注水控制流速/);

  document.emit('click', clickTarget('[data-knowledge-bookmark]', { knowledgeBookmark: '0' }));
  assert.deepEqual(writes.at(-1), ['knowledgeBookmarks', [0]]);
  document.emit('change', { target: { matches: (selector) => selector === '[data-learning-step]', dataset: { learningStep: '0' } } });
  assert.deepEqual(writes.at(-1), ['knowledgeProgress', [0]]);

  document.emit('click', clickTarget('[data-knowledge-comparison]', { knowledgeComparison: 'process' }));
  assert.match(document.querySelector('#comparison-display').innerHTML, /處理法/);
});

test('stored knowledge state is normalized and searches remain in the knowledge module', () => {
  const { controller, document } = makeController({ stored: { knowledgeBookmarks: [0, 0, -1, '2', 999], knowledgeProgress: [0, 999] } });
  controller.bind();
  controller.renderLibrary();
  assert.match(document.querySelector('#knowledge-grid').innerHTML, /★ 已收藏/);
  assert.match(document.querySelector('#knowledge-result-note').textContent, /篇知識/);

  const search = document.querySelector('#knowledge-search');
  search.value = '不可能出現的搜尋字';
  document.emit('input', { target: { ...search, matches: (selector) => selector === '#knowledge-search', get value() { return search.value; } } });
  assert.match(document.querySelector('#knowledge-grid').innerHTML, /沒有找到相關內容/);
});
