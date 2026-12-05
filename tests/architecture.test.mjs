import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('account application service is independent from Firebase SDK and browser DOM', async () => {
  const source = await readFile(new URL('../src/application/account-session-service.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|https:\/\/www\.gstatic\.com)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('page composition delegates Firebase record access to the application service', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createAccountSessionService/);
  assert.doesNotMatch(source, /\bcloudRepository\b/);
  assert.doesNotMatch(source, /\.listUserRecords\s*\(/);
  assert.doesNotMatch(source, /\.upsertUserRecord\s*\(/);
  assert.doesNotMatch(source, /\.deleteUserRecord\s*\(/);
});

test('knowledge feature controller receives current state and storage through injected ports', async () => {
  const source = await readFile(new URL('../src/features/knowledge-controller.js', import.meta.url), 'utf8');
  assert.match(source, /export function createKnowledgeController/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:window|localStorage|navigator)\b/);
});

test('page composition delegates knowledge rendering and interactions to its feature controller', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createKnowledgeController/);
  assert.match(source, /knowledgeController\.bind\(\)/);
  assert.doesNotMatch(source, /function\s+renderKnowledge\s*\(/);
  assert.doesNotMatch(source, /function\s+renderTroubleshooter\s*\(/);
});

test('brew record application use cases stay independent from Firebase and browser APIs', async () => {
  const source = await readFile(new URL('../src/application/brew-record-service.mjs', import.meta.url), 'utf8');
  assert.match(source, /export function upsertBrewRecord/);
  assert.match(source, /export function removeBrewRecord/);
  assert.match(source, /export function validateBrewRecord/);
  assert.match(source, /export function createBrewRecordService/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('brew record submission and persistence coordination live in the application service', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createBrewRecordService/);
  assert.match(source, /brewRecordService\.save\(/);
  assert.match(source, /brewRecordService\.remove\(/);
  const saveBody = source.match(/function\s+saveBrew\([\s\S]*?(?=\nfunction\s+editBrew\()/)?.[0] || '';
  const deleteBody = source.match(/function\s+deleteBrew\([\s\S]*?(?=\nfunction\s+openBean\()/)?.[0] || '';
  assert.ok(saveBody, 'saveBrew should remain the form adapter');
  assert.ok(deleteBody, 'deleteBrew should remain the confirmation and view adapter');
  assert.doesNotMatch(saveBody, /\bpersist\s*\(|syncCloudRecord|deleteCloudRecord/);
  assert.doesNotMatch(deleteBody, /\bpersist\s*\(|syncCloudRecord|deleteCloudRecord/);
});

test('catalog application service stays independent from Firebase and browser APIs', async () => {
  const source = await readFile(new URL('../src/application/catalog-service.mjs', import.meta.url), 'utf8');
  assert.match(source, /export function createCatalogService/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('bean and recipe form adapters delegate persistence and cloud work to the catalog service', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createCatalogService/);
  for (const method of ['createBean', 'updateBean', 'archiveBean', 'restoreBean', 'saveRecipe', 'removeRecipe']) {
    assert.match(source, new RegExp(`catalogService\\.${method}\\(`));
  }

  const adapters = [
    source.match(/function\s+saveBean\([\s\S]*?(?=\nfunction\s+editBean\()/)?.[0],
    source.match(/function\s+deleteBean\([\s\S]*?(?=\nfunction\s+restoreBean\()/)?.[0],
    source.match(/function\s+restoreBean\([\s\S]*?(?=\nfunction\s+openRecipe\()/)?.[0],
    source.match(/function\s+saveRecipe\([\s\S]*?(?=\nfunction\s+editRecipe\()/)?.[0],
    source.match(/function\s+deleteRecipe\([\s\S]*?(?=\nfunction\s+updateSettingsUnits\()/)?.[0],
    source.match(/function\s+saveBeanEdits\([\s\S]*?(?=\nfunction\s+editRecipeDetails\()/)?.[0],
    source.match(/function\s+saveRecipeEdits\([\s\S]*?(?=\nwindow\.BrewLab=)/)?.[0]
  ];
  assert.ok(adapters.every(Boolean), 'expected all catalog form adapters to be present');
  for (const adapter of adapters) {
    assert.doesNotMatch(adapter, /\bpersist\s*\(|syncCloudRecord|deleteCloudRecord/);
  }
});

test('brew history controller owns history interactions and receives state through ports', async () => {
  const source = await readFile(new URL('../src/features/brew-history-controller.js', import.meta.url), 'utf8');
  assert.match(source, /export function createBrewHistoryController/);
  assert.match(source, /getBrews/);
  assert.match(source, /getExperiments/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createBrewHistoryController/);
  assert.match(app, /brewRecordService\.save/);
  assert.match(app, /brewRecordService\.remove/);
  assert.doesNotMatch(app, /function\s+renderHistory\s*\(\)\s*\{\s*selectedBrewIds/);
});

test('history filter controls do not use inline event handlers', async () => {
  const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['history-search', 'filter-dripper', 'filter-time']) {
    const control = source.match(new RegExp(`<[^>]+\\bid="${id}"[^>]*>`))?.[0] || '';
    assert.ok(control, `expected #${id} to exist`);
    assert.doesNotMatch(control, /\bon(?:input|change)\s*=/i, `#${id} should use controller-bound events`);
  }
});
