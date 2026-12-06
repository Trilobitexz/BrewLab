import assert from 'node:assert/strict';
import test from 'node:test';
import { renderBeanCards, renderBeanFields, renderRecipeCards, renderRecipeFormFields } from '../src/features/catalog-view.js';

const preferences = { weightUnit: 'g', temperatureUnit: 'C', dose: 15, water: 250, temp: 92, time: 150, grinder: 'Bodum Bistro', grind: '8' };

test('bean cards escape user content and expose the right archive action and brew count', () => {
  const html = renderBeanCards({
    beans: [{ id: 'bean-1"', name: '<script>alert(1)</script>', roastLevel: '中焙', roaster: 'Roaster', origin: 'Huila', roastDate: '2026-11-01' }],
    showArchivedBeans: false,
    brews: [{ beanId: 'bean-1"' }, { beanId: 'bean-1"' }],
    preferences,
    formatDate: value => value,
    getRoastAge: () => ({ tone: 'aging', label: '養豆中' })
  });
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /data-record-id="bean-1&quot;/);
  assert.match(html, /2 次沖煮/);
  assert.match(html, /data-brewlab-action="edit-bean"/);

  const archived = renderBeanCards({ beans: [{ id: 'b2', name: 'Archived', archivedAt: 'today' }], showArchivedBeans: true, brews: [], preferences, formatDate: () => '', getRoastAge: () => ({ tone: '', label: '' }) });
  assert.match(archived, /data-brewlab-action="restore-bean"/);
  assert.match(archived, /已封存/);
});

test('bean form fields escape persisted values', () => {
  const html = renderBeanFields({ id: 'bean-1', name: 'A" onfocus="alert(1)', note: '<unsafe>' });
  assert.doesNotMatch(html, /onfocus="alert/);
  assert.match(html, /&lt;unsafe&gt;/);
});

test('recipe cards render normalized units, safe source links, and operation data attributes', () => {
  const html = renderRecipeCards({
    recipes: [{ id: 'recipe-1', beanId: 'bean-1', name: 'Bright', dripper: 'V60', dose: 15, water: 240, temp: 92, time: 130, grind: '8', sourceTitle: '<source>', sourceUrl: 'https://example.com/recipe', brewSteps: '00:00 Bloom' }],
    beans: [{ id: 'bean-1', name: 'Ethiopia' }],
    preferences
  });
  assert.match(html, /Ethiopia/);
  assert.match(html, /1 : 16/);
  assert.match(html, /2:10/);
  assert.match(html, /&lt;source&gt;/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /data-brewlab-action="simulate-recipe"/);
});

test('recipe form preserves an archived bean selection and displays converted defaults', () => {
  const html = renderRecipeFormFields({ beanId: 'archived', dose: 15, water: 250, temp: 92, time: 150 }, preferences, [{ id: 'archived', name: 'Old bean', archivedAt: 'today' }, { id: 'active', name: 'Fresh bean' }], seconds => `<input name="time" value="${seconds}">`);
  assert.match(html, /Old bean（已封存）/);
  assert.match(html, /Fresh bean/);
  assert.match(html, /name="dose"/);
  assert.match(html, /name="time" value="150"/);
});
