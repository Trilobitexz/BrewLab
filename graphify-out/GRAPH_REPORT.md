# Graph Report - BrewLab  (2026-12-06)

## Corpus Check
- 89 files · ~59,876 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .rules 1)

## Summary
- 650 nodes · 1503 edges · 29 communities (25 shown, 4 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 146 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48ea1d16`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- features.test.mjs
- brew-record-controller.js
- app.js
- with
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
- ref_node_assert
- manifest.json
- package.json
- dashboard.test.mjs
- theme-controller.test.mjs
- createAccountSessionController
- createCatalogController
- brew-simulator.js
- accessibility.js
- ref_node_fs
- scripts
- allowBuilds
- sw.js
- server.mjs

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 59 edges
2. `createBrewRecordController()` - 38 edges
3. `createCatalogController()` - 22 edges
4. `createAccountSessionService()` - 21 edges
5. `createKnowledgeController()` - 20 edges
6. `formatTemperature()` - 19 edges
7. `createCloudSyncService()` - 18 edges
8. `formatFlavorTag()` - 17 edges
9. `toWeightInput()` - 16 edges
10. `toTemperatureInput()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `makeController()` --indirect_call--> `escapeHtml()`  [INFERRED]
  tests/knowledge-controller.test.mjs → src/shared/format.js
- `makeService()` --calls--> `createAccountSessionService()`  [EXTRACTED]
  tests/account-session-service.test.mjs → src/application/account-session-service.mjs
- `fixture()` --calls--> `createBrewExperimentService()`  [EXTRACTED]
  tests/brew-experiment-service.test.mjs → src/application/brew-experiment-service.mjs
- `createHarness()` --calls--> `createCatalogService()`  [EXTRACTED]
  tests/catalog-service.test.mjs → src/application/catalog-service.mjs
- `fixture()` --calls--> `createAccountSessionController()`  [EXTRACTED]
  tests/account-session-controller.test.mjs → src/features/account-session-controller.js

## Import Cycles
- None detected.

## Communities (29 total, 4 thin omitted)

### Community 0 - "features.test.mjs"
Cohesion: 0.08
Nodes (53): createBrewExperimentService(), save(), EXPERIMENT_VARIABLES, normalizeExperiment(), compareBrews(), formatDuration(), formatValue(), parameterDefinitions (+45 more)

### Community 1 - "brew-record-controller.js"
Cohesion: 0.09
Nodes (50): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+42 more)

### Community 2 - "app.js"
Cohesion: 0.05
Nodes (49): accountStatusController, applicationState, appShellController, backdropClose(), blockEditsUntilCloudIsReady(), brewExperimentService, brewHistoryController, brewRecordService (+41 more)

### Community 3 - "with"
Cohesion: 0.05
Nodes (46): concurrency, cancel-in-progress, group, environment, if, needs, permissions, runs-on (+38 more)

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
Cohesion: 0.29
Nodes (3): collectSourceFiles(), sourceRoot, visit()

### Community 11 - "catalog-controller.js"
Cohesion: 0.14
Nodes (30): renderBodumGrinderDial(), durationFields(), renderBrewForm(), timerMarkup(), readRecipeForm(), recipeBeanOptions(), recipeDurationFields(), recipeFormFields() (+22 more)

### Community 13 - "createDataManagementController"
Cohesion: 0.40
Nodes (10): createDataManagementController(), bind(), cancelBackupPreview(), confirmRestoreBackup(), exportBackup(), exportRecordsCsv(), importLocalData(), previewBackup() (+2 more)

### Community 14 - "ref_node_assert"
Cohesion: 0.06
Nodes (28): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS, createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord() (+20 more)

### Community 15 - "manifest.json"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 16 - "package.json"
Cohesion: 0.21
Nodes (11): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, name, packageManager, private, type (+3 more)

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

### Community 23 - "ref_node_fs"
Cohesion: 0.33
Nodes (3): @playwright/test@^1.65.1, port, @playwright/test

### Community 24 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, dev:emulators, test, test:e2e, test:rules, test:unit

### Community 26 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `features.test.mjs` to `brew-record-controller.js`, `app.js`, `data-export.js`, `createKnowledgeController`, `catalog-controller.js`, `createDataManagementController`, `dashboard.test.mjs`, `createCatalogController`, `brew-simulator.js`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `features.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.07638279192273925 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `createAccountSessionService` to `app.js`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `brew-record-controller.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08870056497175141 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createKnowledgeController` to `app.js`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._