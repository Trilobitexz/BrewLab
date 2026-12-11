import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const sourceRoot = fileURLToPath(new URL('../src/', import.meta.url));

async function collectSourceFiles(directory = sourceRoot) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(path);
    return /\.(?:js|mjs)$/.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

function moduleSpecifiers(source) {
  const specifiers = new Set();
  for (const match of source.matchAll(/\b(?:import|export)\s+(?:[^'"]*?\sfrom\s*)?['"]([^'"]+)['"]/g)) specifiers.add(match[1]);
  for (const match of source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) specifiers.add(match[1]);
  return [...specifiers];
}

async function resolveSourceImport(fromPath, specifier) {
  if (!specifier.startsWith('.')) return null;
  const target = resolve(dirname(fromPath), specifier);
  const candidates = extname(target) ? [target] : [`${target}.js`, `${target}.mjs`, resolve(target, 'index.js')];
  for (const candidate of candidates) {
    try {
      await readFile(candidate);
      return candidate;
    } catch {}
  }
  return target;
}

test('account application service is independent from Firebase SDK and browser DOM', async () => {
  const source = await readFile(new URL('../src/application/account-session-service.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|https:\/\/www\.gstatic\.com)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('application state coordinator owns mutable domain collections without browser or Firebase dependencies', async () => {
  const coordinator = await readFile(new URL('../src/application/application-state-coordinator.mjs', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(coordinator, /export function createApplicationStateCoordinator/);
  assert.match(coordinator, /captureLocalSnapshot/);
  assert.match(coordinator, /restoreLocalSnapshot/);
  assert.match(coordinator, /mergeLocalImportPlan/);
  assert.doesNotMatch(coordinator, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(coordinator, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
  assert.match(app, /createApplicationStateCoordinator/);
  assert.doesNotMatch(app, /\blet\s+(?:beans|recipes|brews|experiments|preferences|ratingValue|localDemoPreview)\s*=/);
  assert.match(app, /applicationState\.getCollections\(\)/);
  assert.match(app, /applicationState\.installAccountData\(/);
});

test('cloud record coordination stays in application and UI event guards stay in feature modules', async () => {
  const service = await readFile(new URL('../src/application/cloud-record-coordinator.mjs', import.meta.url), 'utf8');
  const editGuard = await readFile(new URL('../src/features/cloud-edit-guard.js', import.meta.url), 'utf8');
  const shareController = await readFile(new URL('../src/features/brew-share-controller.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(service, /export function createCloudRecordCoordinator/);
  assert.match(service, /enqueueUpsert/);
  assert.match(service, /enqueueDelete/);
  assert.doesNotMatch(service, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(service, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
  assert.match(editGuard, /export function createCloudEditGuard/);
  assert.match(editGuard, /addEventListener\('submit'/);
  assert.doesNotMatch(editGuard, /\b(?:window|localStorage|navigator)\b/);
  assert.match(shareController, /export function createBrewShareController/);
  assert.match(shareController, /data-share-brew/);
  assert.doesNotMatch(shareController, /\b(?:window|localStorage|navigator)\b/);
  assert.match(app, /cloudRecordCoordinator\.syncRecord/);
  assert.match(app, /cloudRecordCoordinator\.deleteRecord/);
  assert.match(app, /cloudEditGuard\.bind\(\)/);
  assert.match(app, /createBrewShareController/);
  assert.doesNotMatch(app, /function\s+syncCloudRecord\s*\(|function\s+deleteCloudRecord\s*\(/);
});

test('application, core, shared, and data layers keep browser APIs and Firebase SDK at the composition boundary', async () => {
  const files = await collectSourceFiles();
  const isolatedLayers = new Set(['application', 'core', 'shared', 'data']);
  for (const file of files) {
    const layer = relative(sourceRoot, file).split(/[\\/]/)[0];
    if (!isolatedLayers.has(layer)) continue;
    const sourcePath = relative(sourceRoot, file).replaceAll('\\', '/');
    if (sourcePath.startsWith('data/locales/')) continue;
    const source = await readFile(file, 'utf8');
    assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator|indexedDB)\b/, `${sourcePath} must use injected platform ports`);
    assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|https:\/\/www\.gstatic\.com)['"]/i, `${sourcePath} must not import Firebase SDKs`);
  }
});

test('cloud synchronization and outbox receive storage and connectivity as injected ports', async () => {
  const service = await readFile(new URL('../src/application/cloud-sync-service.mjs', import.meta.url), 'utf8');
  const outbox = await readFile(new URL('../src/core/cloud-outbox.mjs', import.meta.url), 'utf8');
  assert.match(service, /storage,\s*isOnline\s*=\s*\(\)\s*=>\s*true/);
  assert.doesNotMatch(service, /globalThis\.(?:localStorage|navigator)/);
  assert.doesNotMatch(outbox, /globalThis\.(?:localStorage|navigator)/);
});

test('application shell owns navigation and connectivity events through injected browser ports', async () => {
  const shell = await readFile(new URL('../src/features/app-shell-controller.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(shell, /export function createAppShellController/);
  assert.match(shell, /document\.addEventListener\('click'/);
  assert.match(shell, /window\.addEventListener\('online'/);
  assert.match(app, /createAppShellController/);
  assert.match(app, /appShellController\.bind\(\)/);
  assert.doesNotMatch(app, /document\.addEventListener\('click',event=>\{const button=event\.target\.closest\('\[data-page\]/);
  assert.doesNotMatch(app, /window\.addEventListener\('(?:online|offline)'/);
  assert.doesNotMatch(shell, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
});

test('page composition delegates Firebase record access to the application service', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /createAccountSessionService/);
  assert.doesNotMatch(source, /\bcloudRepository\b/);
  assert.doesNotMatch(source, /\.listUserRecords\s*\(/);
  assert.doesNotMatch(source, /\.upsertUserRecord\s*\(/);
  assert.doesNotMatch(source, /\.deleteUserRecord\s*\(/);
});

test('page composition derives account and cloud sync metadata from application services', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /function getAccountContext\(\)\{return accountSessionService\.getSessionContext\(\)\}/);
  assert.match(source, /cloudSyncService\.getState\(session\.user\.uid\)/);
  assert.doesNotMatch(source, /\blet\s+currentUser\b|\bcurrentUser\s*=|\bauthHydratedUid\s*=|\bcloudLoadError\s*=|\bcloudWriteError\s*=|\bcloudPersistenceWarning\s*=/);
  assert.doesNotMatch(source, /setSessionState\s*:|applyCloudSyncState\s*:|resetCloudSyncState\s*:/);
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

test('brew record application use cases delegate pure business rules to the domain layer', async () => {
  const source = await readFile(new URL('../src/application/brew-record-service.mjs', import.meta.url), 'utf8');
  assert.match(source, /from ['"]\.\.\/domain\/brew-record\.mjs['"]/);
  assert.match(source, /validateBrewRecord\(/);
  assert.match(source, /removeBrewRecord\(/);
  assert.match(source, /export function createBrewRecordService/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('domain modules contain pure business rules without platform or infrastructure dependencies', async () => {
  const files = await collectSourceFiles(resolve(sourceRoot, 'domain'));
  assert.ok(files.length > 0);
  const pureDomainDependencies = new Map([
    ['brew-record.mjs', ['./data-contract.mjs']],
    ['brew-experiment.mjs', ['./data-contract.mjs']]
  ]);
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const expectedDependencies = pureDomainDependencies.get(file.split(/[\\/]/).at(-1)) ?? [];
    assert.deepEqual(moduleSpecifiers(source), expectedDependencies, `${relative(sourceRoot, file)} should depend only on the pure shared contract`);
    assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator|indexedDB|fetch)\b/);
  }
});

test('brew record controller owns form and detail interaction while the application service owns persistence', async () => {
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const controller = await readFile(new URL('../src/features/brew-record-controller.js', import.meta.url), 'utf8');
  assert.match(app, /createBrewRecordService/);
  assert.match(app, /createBrewRecordController/);
  assert.match(app, /brewRecordController\.bind\(\)/);
  assert.match(controller, /brewRecordService\.save\(/);
  assert.match(controller, /brewRecordService\.remove\(/);
  assert.match(controller, /addEventListener\('submit'/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(app, /function\s+(?:saveBrew|editBrew|deleteBrew|openBrewDetails)\s*\(/);
  assert.doesNotMatch(controller, /\bpersist\s*\(|syncCloudRecord|deleteCloudRecord/);
});

test('experiment use cases stay independent and experiment UI delegates persistence', async () => {
  const service = await readFile(new URL('../src/application/brew-experiment-service.mjs', import.meta.url), 'utf8');
  const controller = await readFile(new URL('../src/features/brew-experiment-controller.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(service, /export function createBrewExperimentService/);
  assert.match(service, /function save\(/);
  assert.match(service, /function remove\(/);
  assert.doesNotMatch(service, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(service, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
  assert.match(controller, /experimentService\.save\(/);
  assert.match(controller, /experimentService\.remove\(/);
  assert.match(app, /brewExperimentController\.bind\(\)/);
  assert.doesNotMatch(app, /experiments\.unshift\(|experiments=experiments\.filter/);
});

test('Firebase account UI actions live in the account session controller', async () => {
  const controller = await readFile(new URL('../src/features/account-session-controller.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(controller, /service\.initializeAuth/);
  assert.match(controller, /service\.retry\(/);
  assert.match(controller, /service\.signIn\(/);
  assert.match(controller, /service\.signOut\(/);
  assert.match(controller, /service\.importStarterData\(/);
  assert.match(controller, /function applyState\(/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(app, /async function\s+(?:toggleAuth|initializeFirebaseAuth|retryCloudLoad|importDemoData)\s*\(/);
  assert.match(app, /onStateChange:\(state,event\)=>accountSessionController\?\.applyState\(state,event\)/);
});

test('brew form, detail, and experiment modal markup use delegated actions without inline handlers', async () => {
  const sources = await Promise.all([
    readFile(new URL('../src/features/brew-form-view.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/brew-detail-view.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/features/brew-experiment-controller.js', import.meta.url), 'utf8')
  ]);
  for (const source of sources) assert.doesNotMatch(source, /\bon(?:submit|click|change|input)\s*=/i);
  assert.match(sources[0], /data-brew-form/);
  assert.match(sources[1], /data-brewlab-action/);
  assert.match(sources[2], /data-experiment-form/);
});

test('catalog application service stays independent from Firebase and browser APIs', async () => {
  const source = await readFile(new URL('../src/application/catalog-service.mjs', import.meta.url), 'utf8');
  assert.match(source, /export function createCatalogService/);
  assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(source, /\b(?:document|window|HTMLElement|localStorage|navigator)\b/);
});

test('catalog page controller owns bean and recipe views and delegates persistence to the catalog service', async () => {
  const source = await readFile(new URL('../src/features/catalog-controller.js', import.meta.url), 'utf8');
  const beanController = await readFile(new URL('../src/features/bean-catalog-controller.js', import.meta.url), 'utf8');
  const recipeController = await readFile(new URL('../src/features/recipe-catalog-controller.js', import.meta.url), 'utf8');
  const view = await readFile(new URL('../src/features/catalog-view.js', import.meta.url), 'utf8');
  const beanView = await readFile(new URL('../src/features/bean-catalog-view.js', import.meta.url), 'utf8');
  const recipeView = await readFile(new URL('../src/features/recipe-catalog-view.js', import.meta.url), 'utf8');
  assert.match(source, /export function createCatalogController/);
  assert.match(source, /createBeanCatalogController/);
  assert.match(source, /createRecipeCatalogController/);
  assert.match(view, /bean-catalog-view\.js/);
  assert.match(view, /recipe-catalog-view\.js/);
  assert.match(beanView, /export function renderBeanCards/);
  assert.match(recipeView, /export function renderRecipeCards/);
  assert.match(recipeView, /export function renderRecipeFormFields/);
  assert.match(beanController, /catalogService\.createBean\(/);
  assert.match(beanController, /catalogService\.updateBean\(/);
  assert.match(beanController, /catalogService\.archiveBean\(/);
  assert.match(beanController, /catalogService\.restoreBean\(/);
  assert.match(recipeController, /catalogService\.saveRecipe\(/);
  assert.match(recipeController, /catalogService\.removeRecipe\(/);
  for (const controller of [source, beanController, recipeController]) {
    assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
    assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);
  }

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
  const recordController = await readFile(new URL('../src/features/brew-record-controller.js', import.meta.url), 'utf8');
  assert.match(app, /createBrewHistoryController/);
  assert.match(recordController, /brewRecordService\.save/);
  assert.match(recordController, /brewRecordService\.remove/);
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

test('local data repository owns browser storage reads, migrations, and persistence', async () => {
  const source = await readFile(new URL('../src/infrastructure/browser/local-data-repository.js', import.meta.url), 'utf8');
  assert.match(source, /export function createLocalDataRepository/);
  assert.match(source, /curated-recipes-v1/);
  assert.match(source, /readSavedLocalData/);
  assert.doesNotMatch(source, /\b(?:window|document|navigator)\b/);

  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /createLocalDataRepository\(window\.localStorage\)/);
  assert.doesNotMatch(app, /function\s+(?:loadRecipes|readSavedLocalData)\s*\(/);
  assert.doesNotMatch(app, /from\s+['"][^'"]*core\/storage\.js['"]/);
});

test('source imports resolve, respect layer direction, and contain no cycles', async () => {
  const files = await collectSourceFiles();
  const graph = new Map(files.map((file) => [file, []]));

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    for (const specifier of moduleSpecifiers(source)) {
      const target = await resolveSourceImport(file, specifier);
      if (!target) continue;
      assert.ok(graph.has(target), `${relative(sourceRoot, file)} imports missing source module ${specifier}`);
      graph.get(file).push(target);

      const fromLayer = relative(sourceRoot, file).split(/[\\/]/)[0];
      const toLayer = relative(sourceRoot, target).split(/[\\/]/)[0];
      if (fromLayer === 'domain') assert.equal(toLayer, 'domain', `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
      if (fromLayer === 'shared') assert.equal(toLayer, 'shared', `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
      if (fromLayer === 'core') assert.ok(['core', 'shared'].includes(toLayer), `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
      if (fromLayer === 'application') assert.ok(!['features', 'infrastructure', 'data'].includes(toLayer), `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
      if (fromLayer === 'infrastructure') assert.ok(!['application', 'features', 'data'].includes(toLayer), `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
      if (fromLayer === 'features') assert.notEqual(toLayer, 'infrastructure', `${relative(sourceRoot, file)} must receive infrastructure ports through composition`);
      if (fromLayer === 'data') assert.ok(!['application', 'features', 'infrastructure'].includes(toLayer), `${relative(sourceRoot, file)} must not depend on ${toLayer}`);
    }
  }

  const visited = new Set();
  const active = [];
  function visit(file) {
    assert.ok(!active.includes(file), `cyclic source dependency: ${[...active.slice(active.indexOf(file)), file].map((path) => relative(sourceRoot, path)).join(' -> ')}`);
    if (visited.has(file)) return;
    active.push(file);
    for (const dependency of graph.get(file)) visit(dependency);
    active.pop();
    visited.add(file);
  }
  for (const file of files) if (!visited.has(file)) visit(file);
});

test('modal lifecycle and mounted-control cleanup are isolated in a feature controller', async () => {
  const controller = await readFile(new URL('../src/features/modal-controller.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(controller, /export function createModalController/);
  assert.match(controller, /setTimerCleanup/);
  assert.match(controller, /setSimulationCleanup/);
  assert.match(controller, /setGrinderDialCleanup/);
  assert.doesNotMatch(controller, /from\s+['"][^'"]*(?:firebase|\.\.\/app\.js)['"]/i);
  assert.doesNotMatch(controller, /\b(?:window|localStorage|navigator)\b/);
  assert.match(app, /createModalController/);
  assert.doesNotMatch(app, /function\s+(?:openModal|closeModal|backdropClose)\s*\(/);
  assert.doesNotMatch(app, /let\s+(?:timerCleanup|simulationCleanup|grinderDialCleanup)/);
});
