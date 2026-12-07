# Graph Report - BrewLab  (2026-12-07)

## Corpus Check
- 111 files · ~70,591 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .rules 1)

## Summary
- 713 nodes · 1708 edges · 38 communities (34 shown, 4 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 170 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f6a31e82`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- escapeHtml
- escapeHtml
- app.js
- knowledge-controller.test.mjs
- build-graphify-product-view.mjs
- user-data-repository.js
- createAccountSessionService
- data-export.js
- createKnowledgeController
- catalog-service.mjs
- features.test.mjs
- FakeDocument
- ref_node_assert
- architecture.test.mjs
- createLocalDataRepository
- manifest.json
- package.json
- dashboard.test.mjs
- theme-controller.test.mjs
- createBrewExperimentService
- createCatalogController
- brew-simulator.js
- createModalController
- dataManagementController
- cloud-record-coordinator.test.mjs
- ref_node_assert
- allowBuilds
- sw.js
- dataManagementController
- domain.test.mjs
- createCloudEditGuard
- brew-experiment-service.mjs
- escapeHtml
- ref_node_fs
- application-state-coordinator.mjs
- dataManagementController
- demo-data.js
- auth-controller.test.mjs

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 62 edges
2. `createBrewRecordController()` - 41 edges
3. `createCloudSyncService()` - 23 edges
4. `createAccountSessionService()` - 22 edges
5. `createCatalogController()` - 22 edges
6. `createKnowledgeController()` - 21 edges
7. `formatTemperature()` - 18 edges
8. `formatFlavorTag()` - 17 edges
9. `createSettingsController()` - 16 edges
10. `toWeightInput()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `upsertUserRecord()` --calls--> `CloudRevisionConflictError`  [EXTRACTED]
  tests/cloud-sync-service.test.mjs → src/core/cloud-revision.mjs
- `createController()` --calls--> `createSettingsController()`  [EXTRACTED]
  tests/settings-controller.test.mjs → src/features/settings-controller.js
- `makeController()` --indirect_call--> `escapeHtml()`  [INFERRED]
  tests/knowledge-controller.test.mjs → src/shared/format.js
- `makeService()` --calls--> `createAccountSessionService()`  [EXTRACTED]
  tests/account-session-service.test.mjs → src/application/account-session-service.mjs
- `fixture()` --calls--> `createBrewExperimentService()`  [EXTRACTED]
  tests/brew-experiment-service.test.mjs → src/application/brew-experiment-service.mjs

## Import Cycles
- None detected.

## Communities (38 total, 4 thin omitted)

### Community 0 - "escapeHtml"
Cohesion: 0.10
Nodes (37): compareBrews(), formatValue(), parameterDefinitions, ratio(), renderBrewComparison(), renderBrewDetail(), createBrewExperimentController(), bind() (+29 more)

### Community 1 - "escapeHtml"
Cohesion: 0.09
Nodes (65): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+57 more)

### Community 2 - "app.js"
Cohesion: 0.11
Nodes (33): accountSessionService, CLOUD_REVISION_CONFLICT, CloudRevisionConflictError, getSyncRevision(), nextSyncRevision(), firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS (+25 more)

### Community 3 - "knowledge-controller.test.mjs"
Cohesion: 0.16
Nodes (31): cloneOperation(), createCloudSyncService(), applyPending(), enqueue(), findPendingOperation(), flush(), getState(), hasEphemeralPending() (+23 more)

### Community 4 - "build-graphify-product-view.mjs"
Cohesion: 0.08
Nodes (24): counts, degree, exportResult, htmlPath, includedEdges, includedFiles, includedIds, includedNodes (+16 more)

### Community 5 - "user-data-repository.js"
Cohesion: 0.14
Nodes (23): clone(), createAccountSessionService(), createVisibleData(), enqueue(), flush(), handleUser(), importLocalData(), importStarterData() (+15 more)

### Community 6 - "createAccountSessionService"
Cohesion: 0.15
Nodes (19): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+11 more)

### Community 7 - "data-export.js"
Cohesion: 0.08
Nodes (21): applicationState, appShellController, brewExperimentService, brewHistoryController, brewRecordService, catalogController, catalogService, cloudEditGuard (+13 more)

### Community 8 - "createKnowledgeController"
Cohesion: 0.08
Nodes (21): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+13 more)

### Community 9 - "catalog-service.mjs"
Cohesion: 0.13
Nodes (14): BEAN_TEXT_LIMITS, createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord() (+6 more)

### Community 10 - "features.test.mjs"
Cohesion: 0.10
Nodes (25): formatTimer(), mountBrewTimer(), parseBrewSteps(), buildBackup(), buildBrewsCsv(), downloadExport(), exportBrewsCsv(), exportJsonBackup() (+17 more)

### Community 11 - "FakeDocument"
Cohesion: 0.20
Nodes (3): FakeDocument, FakeElement, makeController()

### Community 12 - "ref_node_assert"
Cohesion: 0.14
Nodes (5): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS, createController(), defaults

### Community 13 - "architecture.test.mjs"
Cohesion: 0.29
Nodes (3): collectSourceFiles(), sourceRoot, visit()

### Community 14 - "createLocalDataRepository"
Cohesion: 0.31
Nodes (12): openBrewSimulation(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps(), renderBrewSimulation() (+4 more)

### Community 15 - "manifest.json"
Cohesion: 0.25
Nodes (9): mergeCuratedRecipes(), COLLECTIONS, createLocalDataRepository(), loadCollections(), loadRecipes(), loadValue(), readSavedLocalData(), saveCollections() (+1 more)

### Community 16 - "package.json"
Cohesion: 0.29
Nodes (8): coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath

### Community 17 - "dashboard.test.mjs"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 18 - "theme-controller.test.mjs"
Cohesion: 0.14
Nodes (8): buildBrewActivitySeries(), dateKeyInTimeZone(), renderBrewActivityChart(), validTimeZone(), createDashboardController(), render(), activateScrollReveal(), FakeIntersectionObserver

### Community 19 - "createBrewExperimentService"
Cohesion: 0.33
Nodes (6): createBrewExperimentService(), save(), EXPERIMENT_VARIABLE_KEYS, normalizeExperiment(), validateBrewExperiment(), fixture()

### Community 20 - "createCatalogController"
Cohesion: 0.38
Nodes (8): createThemeController(), normalizeThemePreference(), readThemePreference(), resolveTheme(), THEME_MODES, THEME_STORAGE_KEY, contrastRatio(), hexToRgb()

### Community 21 - "brew-simulator.js"
Cohesion: 0.29
Nodes (5): createAccountSessionController(), handleUser(), initialize(), toggleAuth(), fixture()

### Community 22 - "createModalController"
Cohesion: 0.33
Nodes (7): createModalController(), backdropClose(), clearMountedFeatures(), close(), open(), makeClassList(), setup()

### Community 23 - "dataManagementController"
Cohesion: 0.20
Nodes (3): appVersion, projectRoot, shellFiles

### Community 25 - "ref_node_assert"
Cohesion: 0.36
Nodes (5): buildLocalImportPlan(), fingerprint(), prepareRecords(), removeUnchangedSeeds(), demoData

### Community 26 - "allowBuilds"
Cohesion: 0.33
Nodes (5): createAppShellController(), bind(), navigate(), makeTarget(), setup()

### Community 27 - "sw.js"
Cohesion: 0.33
Nodes (5): createCloudEditGuard(), bind(), block(), handleClick(), MUTATION_ACTIONS

### Community 28 - "dataManagementController"
Cohesion: 0.25
Nodes (7): normalizeBrewPreferences(), renderAll(), restoreLocalSnapshot(), settingsController, DEFAULTS, normalizePreferences(), SUPPORTED_TIME_ZONES

### Community 29 - "domain.test.mjs"
Cohesion: 0.58
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

### Community 30 - "createCloudEditGuard"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 31 - "brew-experiment-service.mjs"
Cohesion: 0.38
Nodes (3): createBrewShareController(), bind(), handleClick()

### Community 32 - "escapeHtml"
Cohesion: 0.09
Nodes (47): createAccountStatusController(), bind(), ensureRetryButton(), render(), renderConflicts(), renderConnectivity(), resolveConflict(), roastAge() (+39 more)

### Community 34 - "application-state-coordinator.mjs"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

### Community 35 - "dataManagementController"
Cohesion: 0.33
Nodes (7): accountStatusController, dashboardController, dataManagementController, describeCloudLoadError(), getAccountContext(), persist(), updateDemoPrompts()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `escapeHtml` to `escapeHtml`, `escapeHtml`, `data-export.js`, `features.test.mjs`, `FakeDocument`, `createLocalDataRepository`, `package.json`, `theme-controller.test.mjs`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.10453283996299723 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createAccountSessionService` to `package.json`, `FakeDocument`, `data-export.js`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.08736842105263158 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `user-data-repository.js` to `data-export.js`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._