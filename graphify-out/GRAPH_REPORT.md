# Graph Report - BrewLab  (2026-12-06)

## Corpus Check
- 96 files · ~65,309 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .rules 1)

## Summary
- 653 nodes · 1573 edges · 39 communities (33 shown, 6 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 160 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7a05732d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- escapeHtml
- escapeHtml
- app.js
- knowledge-controller.test.mjs
- FakeDocument
- user-data-repository.js
- createAccountSessionService
- data-export.js
- createKnowledgeController
- catalog-service.mjs
- features.test.mjs
- catalog-controller.js
- ref_node_assert
- architecture.test.mjs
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
- dataManagementController
- createAppShellController
- createCloudEditGuard
- brew-experiment-service.mjs
- brew-record-service.test.mjs
- application-state-coordinator.mjs
- scripts
- demo-data.js
- ref_node_fs
- server.mjs

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 62 edges
2. `createBrewRecordController()` - 38 edges
3. `createCloudSyncService()` - 23 edges
4. `createAccountSessionService()` - 22 edges
5. `createCatalogController()` - 22 edges
6. `createKnowledgeController()` - 20 edges
7. `formatTemperature()` - 19 edges
8. `formatFlavorTag()` - 17 edges
9. `toWeightInput()` - 16 edges
10. `toTemperatureInput()` - 16 edges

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

## Communities (39 total, 6 thin omitted)

### Community 0 - "escapeHtml"
Cohesion: 0.08
Nodes (42): createBrewExperimentService(), save(), EXPERIMENT_VARIABLES, normalizeExperiment(), compareBrews(), formatDuration(), formatValue(), parameterDefinitions (+34 more)

### Community 1 - "escapeHtml"
Cohesion: 0.07
Nodes (78): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), renderBodumGrinderDial(), renderBrewDetail(), durationFields(), renderBrewForm() (+70 more)

### Community 2 - "app.js"
Cohesion: 0.11
Nodes (33): accountSessionService, CloudRevisionConflictError, getSyncRevision(), nextSyncRevision(), firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig() (+25 more)

### Community 3 - "knowledge-controller.test.mjs"
Cohesion: 0.15
Nodes (32): cloneOperation(), createCloudSyncService(), applyPending(), enqueue(), findPendingOperation(), flush(), getState(), hasEphemeralPending() (+24 more)

### Community 4 - "FakeDocument"
Cohesion: 0.20
Nodes (3): FakeDocument, FakeElement, makeController()

### Community 5 - "user-data-repository.js"
Cohesion: 0.14
Nodes (23): clone(), createAccountSessionService(), createVisibleData(), enqueue(), flush(), handleUser(), importLocalData(), importStarterData() (+15 more)

### Community 6 - "createAccountSessionService"
Cohesion: 0.30
Nodes (17): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+9 more)

### Community 7 - "data-export.js"
Cohesion: 0.07
Nodes (22): applicationState, appShellController, backdropClose(), brewExperimentService, brewHistoryController, brewRecordService, catalogController, catalogService (+14 more)

### Community 8 - "createKnowledgeController"
Cohesion: 0.19
Nodes (12): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+4 more)

### Community 9 - "catalog-service.mjs"
Cohesion: 0.13
Nodes (14): BEAN_TEXT_LIMITS, createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord() (+6 more)

### Community 10 - "features.test.mjs"
Cohesion: 0.09
Nodes (31): createAccountStatusController(), bind(), ensureRetryButton(), render(), renderConflicts(), renderConnectivity(), resolveConflict(), BODUM_GRINDER_NAME (+23 more)

### Community 11 - "catalog-controller.js"
Cohesion: 0.24
Nodes (16): readDuration(), roastAge(), beanFields(), createCatalogController(), archiveBean(), bind(), deleteRecipe(), editBean() (+8 more)

### Community 12 - "ref_node_assert"
Cohesion: 0.15
Nodes (4): brews, now, createController(), defaults

### Community 13 - "architecture.test.mjs"
Cohesion: 0.29
Nodes (3): collectSourceFiles(), sourceRoot, visit()

### Community 14 - "createLocalDataRepository"
Cohesion: 0.27
Nodes (13): openBrewSimulation(), openModal(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps() (+5 more)

### Community 15 - "manifest.json"
Cohesion: 0.25
Nodes (9): mergeCuratedRecipes(), COLLECTIONS, createLocalDataRepository(), loadCollections(), loadRecipes(), loadValue(), readSavedLocalData(), saveCollections() (+1 more)

### Community 16 - "package.json"
Cohesion: 0.23
Nodes (9): coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath (+1 more)

### Community 17 - "dashboard.test.mjs"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 18 - "theme-controller.test.mjs"
Cohesion: 0.29
Nodes (6): buildBrewActivitySeries(), dateKeyInTimeZone(), renderBrewActivityChart(), validTimeZone(), createDashboardController(), render()

### Community 19 - "createAccountSessionController"
Cohesion: 0.33
Nodes (6): accountStatusController, dashboardController, describeCloudLoadError(), getAccountContext(), persist(), updateDemoPrompts()

### Community 20 - "createCatalogController"
Cohesion: 0.38
Nodes (8): createThemeController(), normalizeThemePreference(), readThemePreference(), resolveTheme(), THEME_MODES, THEME_STORAGE_KEY, contrastRatio(), hexToRgb()

### Community 21 - "brew-simulator.js"
Cohesion: 0.29
Nodes (5): createAccountSessionController(), handleUser(), initialize(), toggleAuth(), fixture()

### Community 22 - "accessibility.js"
Cohesion: 0.40
Nodes (10): createDataManagementController(), bind(), cancelBackupPreview(), confirmRestoreBackup(), exportBackup(), exportRecordsCsv(), importLocalData(), previewBackup() (+2 more)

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
Nodes (8): dataManagementController, normalizeBrewPreferences(), renderAll(), restoreLocalSnapshot(), settingsController, DEFAULTS, normalizePreferences(), SUPPORTED_TIME_ZONES

### Community 29 - "createAppShellController"
Cohesion: 0.50
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

### Community 30 - "createCloudEditGuard"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 31 - "brew-experiment-service.mjs"
Cohesion: 0.38
Nodes (3): createBrewShareController(), bind(), handleClick()

### Community 32 - "brew-record-service.test.mjs"
Cohesion: 0.29
Nodes (3): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS

### Community 34 - "application-state-coordinator.mjs"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

### Community 35 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, dev:emulators, test, test:e2e, test:rules, test:unit

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `escapeHtml` to `escapeHtml`, `FakeDocument`, `data-export.js`, `features.test.mjs`, `catalog-controller.js`, `createLocalDataRepository`, `package.json`, `theme-controller.test.mjs`, `accessibility.js`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.08490566037735849 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `user-data-repository.js` to `data-export.js`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.06987681970884659 - nodes in this community are weakly interconnected._
- **Why does `createCloudSyncService()` connect `knowledge-controller.test.mjs` to `data-export.js`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._