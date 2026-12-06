# Graph Report - BrewLab  (2026-12-06)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 632 nodes · 1476 edges · 29 communities (25 shown, 4 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 138 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `58fa9610`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- escapeHtml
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
- createCatalogController
- service-worker.test.mjs
- brew-simulator.js
- createLocalDataRepository
- manifest.json
- package.json
- dashboard.test.mjs
- theme-controller.test.mjs
- createAccountSessionController
- local-import.mjs
- brew-record-service.test.mjs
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
- `createController()` --calls--> `createSettingsController()`  [EXTRACTED]
  tests/settings-controller.test.mjs → src/features/settings-controller.js
- `makeController()` --indirect_call--> `escapeHtml()`  [INFERRED]
  tests/knowledge-controller.test.mjs → src/shared/format.js
- `makeService()` --calls--> `createAccountSessionService()`  [EXTRACTED]
  tests/account-session-service.test.mjs → src/application/account-session-service.mjs
- `fixture()` --calls--> `createBrewExperimentService()`  [EXTRACTED]
  tests/brew-experiment-service.test.mjs → src/application/brew-experiment-service.mjs
- `createHarness()` --calls--> `createCatalogService()`  [EXTRACTED]
  tests/catalog-service.test.mjs → src/application/catalog-service.mjs

## Import Cycles
- None detected.

## Communities (29 total, 4 thin omitted)

### Community 0 - "escapeHtml"
Cohesion: 0.07
Nodes (63): createBrewExperimentService(), save(), EXPERIMENT_VARIABLES, normalizeExperiment(), compareBrews(), formatDuration(), formatValue(), parameterDefinitions (+55 more)

### Community 1 - "brew-record-controller.js"
Cohesion: 0.08
Nodes (64): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+56 more)

### Community 2 - "app.js"
Cohesion: 0.06
Nodes (49): accountStatusController, backdropClose(), blockEditsUntilCloudIsReady(), brewExperimentService, brewHistoryController, brewRecordService, catalogController, catalogService (+41 more)

### Community 3 - "with"
Cohesion: 0.05
Nodes (45): concurrency, cancel-in-progress, group, environment, if, needs, permissions, runs-on (+37 more)

### Community 4 - "ref_node_assert"
Cohesion: 0.11
Nodes (28): cloneOperation(), createCloudSyncService(), applyPending(), enqueue(), flush(), getState(), hasEphemeralPending(), pendingCount() (+20 more)

### Community 5 - "user-data-repository.js"
Cohesion: 0.11
Nodes (24): accountSessionService, firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig(), LOOPBACK_HOSTS, createAuthController(), observeAuthState() (+16 more)

### Community 6 - "createAccountSessionService"
Cohesion: 0.14
Nodes (22): clone(), createAccountSessionService(), createVisibleData(), enqueue(), flush(), handleUser(), importLocalData(), importStarterData() (+14 more)

### Community 7 - "data-export.js"
Cohesion: 0.13
Nodes (26): buildBackup(), buildBrewsCsv(), downloadExport(), exportBrewsCsv(), exportJsonBackup(), isDate(), matchesType(), parseBackupText() (+18 more)

### Community 8 - "createKnowledgeController"
Cohesion: 0.14
Nodes (20): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+12 more)

### Community 9 - "catalog-service.mjs"
Cohesion: 0.13
Nodes (14): BEAN_TEXT_LIMITS, createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord() (+6 more)

### Community 10 - "architecture.test.mjs"
Cohesion: 0.29
Nodes (3): collectSourceFiles(), sourceRoot, visit()

### Community 11 - "createCatalogController"
Cohesion: 0.18
Nodes (20): readDuration(), beanFields(), createCatalogController(), archiveBean(), beanLabel(), bind(), deleteRecipe(), editBean() (+12 more)

### Community 13 - "brew-simulator.js"
Cohesion: 0.27
Nodes (13): openBrewSimulation(), openModal(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps() (+5 more)

### Community 14 - "createLocalDataRepository"
Cohesion: 0.25
Nodes (9): mergeCuratedRecipes(), COLLECTIONS, createLocalDataRepository(), loadCollections(), loadRecipes(), loadValue(), readSavedLocalData(), saveCollections() (+1 more)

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

### Community 20 - "local-import.mjs"
Cohesion: 0.36
Nodes (5): buildLocalImportPlan(), fingerprint(), prepareRecords(), removeUnchangedSeeds(), demoData

### Community 21 - "brew-record-service.test.mjs"
Cohesion: 0.50
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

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

- **Why does `escapeHtml()` connect `escapeHtml` to `brew-record-controller.js`, `app.js`, `data-export.js`, `createKnowledgeController`, `createCatalogController`, `brew-simulator.js`, `dashboard.test.mjs`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.07106293285155074 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `createAccountSessionService` to `app.js`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `brew-record-controller.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0818018018018018 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createKnowledgeController` to `app.js`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._