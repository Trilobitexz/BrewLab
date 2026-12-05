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
  const deleteBody = source.match(/function\s+deleteBrew\([\s\S]*?(?=\nlet toastTimer)/)?.[0] || '';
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

test('catalog page controller owns bean and recipe views and delegates persistence to the catalog service', async () => {
  const source = await readFile(new URL('../src/features/catalog-controller.js', import.meta.url), 'utf8');
  assert.match(source, /export function createCatalogController/);
  assert.match(source, /catalogService\.createBean\(/);
  assert.match(source, /catalogService\.updateBean\(/);
  assert.match(source, /catalogService\.archiveBean\(/);
  assert.match(source, /catalogService\.restoreBean\(/);
  assert.match(source, /catalogService\.saveRecipe\(/);
  assert.match(source, /catalogService\.removeRecipe\(/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createCatalogController/);
  assert.match(app, /catalogController\.bind\(\)/);
  assert.match(app, /catalogController\.renderBeans\(\)/);
  assert.match(app, /catalogController\.renderRecipes\(\)/);
  for (const viewFunction of ['renderBeans', 'renderRecipes', 'editBeanDetails', 'editRecipeDetails', 'saveBeanEdits', 'saveRecipeEdits']) {
    assert.doesNotMatch(app, new RegExp(`function\\s+${viewFunction}\\s*\\(`));
  }
});

test('bean and recipe catalog controls do not use inline event handlers', async () => {
  const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['bean-search', 'show-archived-beans']) {
    const control = source.match(new RegExp(`<[^>]+\\bid="${id}"[^>]*>`))?.[0] || '';
    assert.ok(control, `expected #${id} to exist`);
    assert.doesNotMatch(control, /\bon(?:input|change|click)\s*=/i, `#${id} should use controller-bound events`);
  }
  assert.doesNotMatch(source, /data-catalog-action="open-(?:bean|recipe)"[^>]*\bonclick=/i);
});

test('catalog form handlers remain outside page composition', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const handler of ['saveBean', 'saveRecipe', 'saveBeanEdits', 'saveRecipeEdits', 'editBeanDetails', 'editRecipeDetails']) {
    assert.doesNotMatch(source, new RegExp(`function\\s+${handler}\\s*\\(`));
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

test('dashboard controller owns home rendering and recent-brew interactions', async () => {
  const controller = await readFile(new URL('../src/features/dashboard-controller.js', import.meta.url), 'utf8');
  assert.match(controller, /export function createDashboardController/);
  assert.match(controller, /getBrews/);
  assert.match(controller, /getRecipes/);
  assert.match(controller, /openBrewDetails/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createDashboardController/);
  assert.match(app, /dashboardController\.bind\(\)/);
  assert.match(app, /dashboardController\.render\(\)/);
  assert.doesNotMatch(app, /function\s+renderHome\s*\(/);
  assert.doesNotMatch(app, /recent-list'\)\.addEventListener\(/);
});

test('settings controller owns preference form rendering, unit changes, and submission', async () => {
  const controller = await readFile(new URL('../src/features/settings-controller.js', import.meta.url), 'utf8');
  assert.match(controller, /export function createSettingsController/);
  assert.match(controller, /savePreferences\(/);
  assert.match(controller, /form\.addEventListener\('submit'/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createSettingsController/);
  assert.match(app, /settingsController\.bind\(\)/);
  assert.match(app, /settingsController\.render\(\)/);
  assert.doesNotMatch(app, /function\s+(?:renderSettings|updateSettingsUnits|saveSettings)\s*\(/);

  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const form = html.match(/<form id="settings-form"[^>]*>/)?.[0] || '';
  assert.ok(form, 'expected #settings-form to exist');
  assert.doesNotMatch(form, /\bonsubmit\s*=/i);
  for (const id of ['settings-weight-unit', 'settings-temperature-unit']) {
    const control = html.match(new RegExp(`<select[^>]*id="${id}"[^>]*>`))?.[0] || '';
    assert.ok(control, `expected #${id} to exist`);
    assert.doesNotMatch(control, /\bonchange\s*=/i);
  }
});

test('account status controller owns sign-in and cloud status presentation', async () => {
  const controller = await readFile(new URL('../src/features/account-status-controller.js', import.meta.url), 'utf8');
  assert.match(controller, /export function createAccountStatusController/);
  assert.match(controller, /renderConnectivity/);
  assert.match(controller, /retryCloudLoad/);
  assert.match(controller, /flushCloudOutbox/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createAccountStatusController/);
  assert.match(app, /accountStatusController\.bind\(\)/);
  assert.match(app, /function updateAuthUI\(\)\{accountStatusController\.render\(\)\}/);
  assert.doesNotMatch(app, /function\s+updateConnectivityStatus\s*\(/);
});

test('data management controller owns backup and local import interactions', async () => {
  const controller = await readFile(new URL('../src/features/data-management-controller.js', import.meta.url), 'utf8');
  assert.match(controller, /export function createDataManagementController/);
  assert.match(controller, /previewBackup/);
  assert.match(controller, /confirmRestoreBackup/);
  assert.match(controller, /importLocalData/);
  assert.match(controller, /buildImportPlan/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createDataManagementController/);
  assert.match(app, /dataManagementController\.bind\(\)/);
  assert.match(app, /restoreBackup:async/);
  for (const handler of ['exportBackup', 'exportRecordsCsv', 'previewBackup', 'confirmRestoreBackup', 'cancelBackupPreview', 'importLocalData']) {
    assert.doesNotMatch(app, new RegExp(`function\\s+${handler}\\s*\\(`));
  }

  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['data-export-json', 'backup-file-select', 'data-export-csv', 'backup-file']) {
    const control = html.match(new RegExp(`<[^>]+\\bid="${id}"[^>]*>`))?.[0] || '';
    assert.ok(control, `expected #${id} to exist`);
    assert.doesNotMatch(control, /\bon(?:input|change|click)\s*=/i, `#${id} should use controller-bound events`);
  }
  const localImport = html.match(/<button[^>]*\bdata-local-import[^>]*>/)?.[0] || '';
  assert.ok(localImport, 'expected local import action to be controller-bound');
  assert.doesNotMatch(localImport, /\bonclick\s*=/i);
});
