# Graph Report - BrewLab  (2026-12-06)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 626 nodes · 1477 edges · 37 communities (33 shown, 4 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 157 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `951d39b9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- escapeHtml
- createBrewRecordController
- app.js
- knowledge-controller.test.mjs
- ref_node_assert
- user-data-repository.js
- createAccountSessionService
- data-export.js
- createKnowledgeController
- catalog-service.mjs
- architecture.test.mjs
- catalog-controller.js
- service-worker.test.mjs
- createDataManagementController
- createLocalDataRepository
- manifest.json
- package.json
- dashboard.test.mjs
- theme-controller.test.mjs
- createAccountSessionController
- createCatalogController
- brew-simulator.js
- accessibility.js
- dataManagementController
- cloud-record-coordinator.test.mjs
- ref_node_assert
- allowBuilds
- sw.js
- local-import.mjs
- createAppShellController
- createCloudEditGuard
- brew-experiment-service.mjs
- brew-record-service.test.mjs
- brew-share-controller.test.mjs
- application-state-coordinator.mjs
- createAccountStatusController
- demo-data.js

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 59 edges
2. `createBrewRecordController()` - 38 edges
3. `createCatalogController()` - 22 edges
4. `createAccountSessionService()` - 21 edges
5. `createKnowledgeController()` - 20 edges
6. `formatTemperature()` - 19 edges
7. `createCloudSyncService()` - 18 edges
8. `formatFlavorTag()` - 17 edges
9. `toTemperatureInput()` - 16 edges
10. `toWeightInput()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `makeController()` --indirect_call--> `escapeHtml()`  [INFERRED]
  tests/knowledge-controller.test.mjs → src/shared/format.js
- `createController()` --calls--> `createSettingsController()`  [EXTRACTED]
  tests/settings-controller.test.mjs → src/features/settings-controller.js
- `fixture()` --calls--> `createAccountSessionController()`  [EXTRACTED]
  tests/account-session-controller.test.mjs → src/features/account-session-controller.js
- `fixture()` --calls--> `createBrewExperimentService()`  [EXTRACTED]
  tests/brew-experiment-service.test.mjs → src/application/brew-experiment-service.mjs
- `makeService()` --calls--> `createAccountSessionService()`  [EXTRACTED]
  tests/account-session-service.test.mjs → src/application/account-session-service.mjs

## Import Cycles
- None detected.

## Communities (37 total, 4 thin omitted)

### Community 0 - "escapeHtml"
Cohesion: 0.08
Nodes (66): EXPERIMENT_VARIABLES, compareBrews(), formatDuration(), formatValue(), parameterDefinitions, ratio(), renderBrewComparison(), renderBrewDetail() (+58 more)

### Community 1 - "createBrewRecordController"
Cohesion: 0.14
Nodes (27): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+19 more)

### Community 2 - "app.js"
Cohesion: 0.08
Nodes (19): applicationState, appShellController, backdropClose(), brewExperimentService, brewHistoryController, brewRecordService, catalogController, catalogService (+11 more)

### Community 3 - "knowledge-controller.test.mjs"
Cohesion: 0.23
Nodes (9): coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath (+1 more)

### Community 4 - "ref_node_assert"
Cohesion: 0.16
Nodes (24): cloneOperation(), createCloudSyncService(), applyPending(), enqueue(), flush(), getState(), hasEphemeralPending(), pendingCount() (+16 more)

### Community 5 - "user-data-repository.js"
Cohesion: 0.11
Nodes (24): accountSessionService, firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig(), LOOPBACK_HOSTS, createAuthController(), observeAuthState() (+16 more)

### Community 6 - "createAccountSessionService"
Cohesion: 0.14
Nodes (22): clone(), createAccountSessionService(), createVisibleData(), enqueue(), flush(), handleUser(), importLocalData(), importStarterData() (+14 more)

### Community 7 - "data-export.js"
Cohesion: 0.20
Nodes (16): buildBackup(), buildBrewsCsv(), downloadExport(), exportBrewsCsv(), exportJsonBackup(), isDate(), matchesType(), parseBackupText() (+8 more)

### Community 8 - "createKnowledgeController"
Cohesion: 0.14
Nodes (20): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+12 more)

### Community 9 - "catalog-service.mjs"
Cohesion: 0.13
Nodes (14): BEAN_TEXT_LIMITS, createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord() (+6 more)

### Community 10 - "architecture.test.mjs"
Cohesion: 0.15
Nodes (5): collectSourceFiles(), sourceRoot, visit(), contentTypes, root

### Community 11 - "catalog-controller.js"
Cohesion: 0.12
Nodes (35): renderBodumGrinderDial(), durationFields(), renderBrewForm(), timerMarkup(), save(), durationFields(), durationValue(), renderEditForm() (+27 more)

### Community 13 - "createDataManagementController"
Cohesion: 0.40
Nodes (10): createDataManagementController(), bind(), cancelBackupPreview(), confirmRestoreBackup(), exportBackup(), exportRecordsCsv(), importLocalData(), previewBackup() (+2 more)

### Community 14 - "createLocalDataRepository"
Cohesion: 0.25
Nodes (9): mergeCuratedRecipes(), COLLECTIONS, createLocalDataRepository(), loadCollections(), loadRecipes(), loadValue(), readSavedLocalData(), saveCollections() (+1 more)

### Community 15 - "manifest.json"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 16 - "package.json"
Cohesion: 0.11
Nodes (20): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+12 more)

### Community 17 - "dashboard.test.mjs"
Cohesion: 0.29
Nodes (6): buildBrewActivitySeries(), dateKeyInTimeZone(), renderBrewActivityChart(), validTimeZone(), createDashboardController(), render()

### Community 18 - "theme-controller.test.mjs"
Cohesion: 0.38
Nodes (8): createThemeController(), normalizeThemePreference(), readThemePreference(), resolveTheme(), THEME_MODES, THEME_STORAGE_KEY, contrastRatio(), hexToRgb()

### Community 19 - "createAccountSessionController"
Cohesion: 0.29
Nodes (5): createAccountSessionController(), handleUser(), initialize(), toggleAuth(), fixture()

### Community 20 - "createCatalogController"
Cohesion: 0.23
Nodes (17): readDuration(), roastAge(), beanFields(), createCatalogController(), archiveBean(), bind(), deleteRecipe(), editBean() (+9 more)

### Community 21 - "brew-simulator.js"
Cohesion: 0.27
Nodes (13): openBrewSimulation(), openModal(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps() (+5 more)

### Community 22 - "accessibility.js"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 23 - "dataManagementController"
Cohesion: 0.22
Nodes (11): accountStatusController, dashboardController, dataManagementController, describeCloudLoadError(), getAccountContext(), normalizeBrewPreferences(), persist(), renderAll() (+3 more)

### Community 26 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

### Community 28 - "local-import.mjs"
Cohesion: 0.36
Nodes (5): buildLocalImportPlan(), fingerprint(), prepareRecords(), removeUnchangedSeeds(), demoData

### Community 29 - "createAppShellController"
Cohesion: 0.33
Nodes (5): createAppShellController(), bind(), navigate(), makeTarget(), setup()

### Community 30 - "createCloudEditGuard"
Cohesion: 0.33
Nodes (5): createCloudEditGuard(), bind(), block(), handleClick(), MUTATION_ACTIONS

### Community 31 - "brew-experiment-service.mjs"
Cohesion: 0.39
Nodes (4): createBrewExperimentService(), save(), normalizeExperiment(), fixture()

### Community 32 - "brew-record-service.test.mjs"
Cohesion: 0.50
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

### Community 33 - "brew-share-controller.test.mjs"
Cohesion: 0.38
Nodes (3): createBrewShareController(), bind(), handleClick()

### Community 34 - "application-state-coordinator.mjs"
Cohesion: 0.33
Nodes (3): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS

### Community 35 - "createAccountStatusController"
Cohesion: 0.47
Nodes (4): createAccountStatusController(), ensureRetryButton(), render(), renderConnectivity()

### Community 36 - "demo-data.js"
Cohesion: 0.40
Nodes (3): initialBeans, initialBrews, initialRecipes

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `escapeHtml` to `createBrewRecordController`, `app.js`, `knowledge-controller.test.mjs`, `data-export.js`, `createKnowledgeController`, `catalog-controller.js`, `createDataManagementController`, `dashboard.test.mjs`, `createCatalogController`, `brew-simulator.js`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.07669703203056127 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `createAccountSessionService` to `app.js`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `createBrewRecordController` be split into smaller, more focused modules?**
  _Cohesion score 0.14022988505747128 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createKnowledgeController` to `app.js`, `knowledge-controller.test.mjs`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._