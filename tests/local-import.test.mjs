import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLocalImportPlan } from '../src/core/local-import.mjs';

const demoData = {
  beans: [{ id: 'seed-bean', name: '示範豆' }],
  recipes: [{ id: 'seed-recipe', name: '示範配方', beanId: 'seed-bean' }],
  brews: []
};

function deterministicIds() {
  let index = 0;
  return (prefix) => `${prefix}-new-${++index}`;
}

test('omits untouched demo rows and deduplicates matching cloud records', () => {
  const plan = buildLocalImportPlan({
    beans: [
      { id: 'seed-bean', name: '示範豆' },
      { id: 'local-bean', name: '已記錄的豆子', origin: '衣索比亞' }
    ],
    recipes: [{ id: 'local-recipe', name: '同一配方', beanId: 'local-bean', dose: 15 }],
    brews: [],
    preferences: { dose: 18 }
  }, {
    beans: [{ id: 'cloud-bean', name: '已記錄的豆子', origin: '衣索比亞' }],
    recipes: [],
    brews: [],
    settings: [{ id: 'preferences', dose: 20 }]
  }, demoData, { createId: deterministicIds() });

  assert.deepEqual(plan.beans, []);
  assert.deepEqual(plan.recipes, [{ id: 'local-recipe', name: '同一配方', beanId: 'cloud-bean', dose: 15 }]);
  assert.equal(plan.preferences, null);
  assert.equal(plan.counts.duplicates, 1);
  assert.equal(plan.counts.settingsSkipped, true);
  assert.equal(plan.hasChanges, true);
});

test('rekeys conflicting IDs and preserves bean and recipe references', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'same-bean', name: '本機版咖啡豆' }],
    recipes: [{ id: 'same-recipe', name: '本機配方', beanId: 'same-bean' }],
    brews: [{ id: 'local-brew', beanId: 'same-bean', recipeId: 'same-recipe', beanName: '本機版咖啡豆' }],
    preferences: { dose: 16 }
  }, {
    beans: [{ id: 'same-bean', name: '雲端版咖啡豆' }],
    recipes: [{ id: 'same-recipe', name: '另一組配方', beanId: 'same-bean' }],
    brews: [],
    settings: []
  }, demoData, { createId: deterministicIds() });

  assert.equal(plan.beans[0].id, 'bean-new-1');
  assert.equal(plan.recipes[0].id, 'recipe-new-2');
  assert.equal(plan.recipes[0].beanId, 'bean-new-1');
  assert.equal(plan.brews[0].beanId, 'bean-new-1');
  assert.equal(plan.brews[0].recipeId, 'recipe-new-2');
  assert.deepEqual(plan.preferences, { dose: 16 });
  assert.equal(plan.counts.rekeyed, 2);
  assert.equal(plan.hasChanges, true);
});

test('does not suppress a demo row that the user has edited', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'seed-bean', name: '示範豆', origin: '自行補上的產區' }],
    recipes: [],
    brews: [],
    preferences: null
  }, { beans: [], recipes: [], brews: [], settings: [] }, demoData, { createId: deterministicIds() });

  assert.deepEqual(plan.beans, [{ id: 'seed-bean', name: '示範豆', origin: '自行補上的產區' }]);
  assert.equal(plan.counts.beans, 1);
});

test('keeps unchanged demo beans and recipes when local brews reference them', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'seed-bean', name: '示範豆' }],
    recipes: [{ id: 'seed-recipe', name: '示範配方', beanId: 'seed-bean' }],
    brews: [{ id: 'my-brew', beanId: 'seed-bean', recipeId: 'seed-recipe', beanName: '示範豆', dose: 15 }],
    preferences: null
  }, { beans: [], recipes: [], brews: [], settings: [] }, demoData, { createId: deterministicIds() });

  assert.deepEqual(plan.beans, [{ id: 'seed-bean', name: '示範豆' }]);
  assert.deepEqual(plan.recipes, [{ id: 'seed-recipe', name: '示範配方', beanId: 'seed-bean' }]);
  assert.equal(plan.brews[0].beanId, 'seed-bean');
  assert.equal(plan.brews[0].recipeId, 'seed-recipe');
});

test('rekeys imported IDs that could break Firestore paths or inline actions', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'bad/bean', name: '斜線識別碼' }, { id: "x');alert(1);//", name: '注入識別碼' }, { id: 'unsafe"id', name: '引號識別碼' }],
    recipes: [],
    brews: [],
    preferences: null
  }, { beans: [], recipes: [], brews: [], settings: [] }, demoData);

  assert.equal(plan.beans.length, 3);
  assert.equal(plan.counts.invalid, 0);
  assert.equal(plan.counts.rekeyed, 3);
  assert.ok(plan.beans.every(bean => /^[A-Za-z0-9_-]{1,128}$/.test(bean.id)));
  assert.equal(plan.hasChanges, true);
});

test('rekeys restored experiments and keeps their baseline and brew references aligned', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'bean-a', name: '衣索比亞' }],
    recipes: [],
    brews: [
      { id: 'brew-a', beanId: 'bean-a', beanName: '衣索比亞', rating: 4 },
      { id: 'brew-b', beanId: 'bean-a', beanName: '衣索比亞', rating: 5 }
    ],
    experiments: [{ id: 'experiment-a', name: '水溫測試', variable: 'temperature', baselineBrewId: 'brew-a', brewIds: ['brew-a', 'brew-b'], notes: '' }],
    preferences: null
  }, {
    beans: [{ id: 'bean-a', name: '另一款豆' }],
    recipes: [],
    brews: [{ id: 'brew-a', beanId: 'bean-a', beanName: '雲端紀錄' }, { id: 'brew-b', beanId: 'bean-a', beanName: '既有紀錄' }],
    experiments: [],
    settings: []
  }, {}, { createId: deterministicIds() });
  assert.equal(plan.experiments[0].id, 'experiment-a');
  assert.notEqual(plan.brews[0].id, 'brew-a');
  assert.notEqual(plan.brews[1].id, 'brew-b');
  assert.equal(plan.experiments[0].baselineBrewId, plan.brews[0].id);
  assert.deepEqual(plan.experiments[0].brewIds, plan.brews.map((brew) => brew.id));
});

test('retains unchanged demo brews when a user experiment references them for cloud import', () => {
  const plan = buildLocalImportPlan({
    beans: [{ id: 'seed-bean', name: '示範豆' }],
    recipes: [],
    brews: [
      { id: 'demo-brew-a', beanId: 'seed-bean', beanName: '示範豆', time: 155, rating: 4 },
      { id: 'demo-brew-b', beanId: 'seed-bean', beanName: '示範豆', time: 172, rating: 5 }
    ],
    experiments: [{ id: 'experiment-a', name: '自己的實驗', baselineBrewId: 'demo-brew-a', brewIds: ['demo-brew-a', 'demo-brew-b'] }],
    preferences: null
  }, { beans: [], recipes: [], brews: [], experiments: [], settings: [] }, {
    beans: [{ id: 'seed-bean', name: '示範豆' }], recipes: [],
    brews: [
      { id: 'demo-brew-a', beanId: 'seed-bean', beanName: '示範豆', time: 155, rating: 4 },
      { id: 'demo-brew-b', beanId: 'seed-bean', beanName: '示範豆', time: 172, rating: 5 }
    ]
  }, { createId: deterministicIds() });
  assert.deepEqual(plan.brews.map((brew) => brew.id), ['demo-brew-a', 'demo-brew-b']);
  assert.deepEqual(plan.experiments[0].brewIds, ['demo-brew-a', 'demo-brew-b']);
});
