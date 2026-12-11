# Graph Report - BrewLab  (2026-12-11)

## Corpus Check
- 119 files · ~81,667 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .rules 1)

## Summary
- 744 nodes · 1838 edges · 31 communities (28 shown, 3 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 169 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b3dc4746`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- escapeHtml
- app.js
- knowledge-controller.test.mjs
- build-graphify-product-view.mjs
- user-data-repository.js
- createAccountSessionService
- data-export.js
- createKnowledgeController
- date-time.js
- features.test.mjs
- FakeDocument
- application-state-coordinator.mjs
- architecture.test.mjs
- createLocalDataRepository
- ref_node_assert
- package.json
- dashboard.test.mjs
- createDataManagementController
- createCatalogController
- brew-simulator.js
- createModalController
- dataManagementController
- cloud-record-coordinator.test.mjs
- ref_node_assert
- sw.js
- createCloudEditGuard
- escapeHtml
- ref_node_fs
- application-state-coordinator.mjs
- dataManagementController
- demo-data.js

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 62 edges
2. `createBrewRecordController()` - 42 edges
3. `createCatalogController()` - 25 edges
4. `createCloudSyncService()` - 23 edges
5. `createAccountSessionService()` - 22 edges
6. `createKnowledgeController()` - 21 edges
7. `fmtTime()` - 18 edges
8. `formatTemperature()` - 18 edges
9. `formatFlavorTag()` - 17 edges
10. `createSettingsController()` - 16 edges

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

## Communities (31 total, 3 thin omitted)

### Community 1 - "escapeHtml"
Cohesion: 0.08
Nodes (64): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+56 more)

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
Cohesion: 0.06
Nodes (28): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+20 more)

### Community 9 - "date-time.js"
Cohesion: 0.07
Nodes (31): createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord(), validateRecipeRecord() (+23 more)

### Community 10 - "features.test.mjs"
Cohesion: 0.06
Nodes (60): compareBrews(), formatValue(), parameterDefinitions, ratio(), renderBrewComparison(), createBrewExperimentController(), bind(), open() (+52 more)

### Community 11 - "FakeDocument"
Cohesion: 0.20
Nodes (3): FakeDocument, FakeElement, makeController()

### Community 12 - "application-state-coordinator.mjs"
Cohesion: 0.29
Nodes (3): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS

### Community 13 - "architecture.test.mjs"
Cohesion: 0.29
Nodes (3): collectSourceFiles(), sourceRoot, visit()

### Community 14 - "createLocalDataRepository"
Cohesion: 0.31
Nodes (12): openBrewSimulation(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps(), renderBrewSimulation() (+4 more)

### Community 15 - "ref_node_assert"
Cohesion: 0.05
Nodes (35): createBrewExperimentService(), save(), createBrewRecordService(), remove(), save(), mergeCuratedRecipes(), normalizeExperiment(), validateBrewExperiment() (+27 more)

### Community 16 - "package.json"
Cohesion: 0.29
Nodes (8): coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath

### Community 17 - "dashboard.test.mjs"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 18 - "createDataManagementController"
Cohesion: 0.40
Nodes (10): createDataManagementController(), bind(), cancelBackupPreview(), confirmRestoreBackup(), exportBackup(), exportRecordsCsv(), importLocalData(), previewBackup() (+2 more)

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

### Community 27 - "sw.js"
Cohesion: 0.33
Nodes (5): createCloudEditGuard(), bind(), block(), handleClick(), MUTATION_ACTIONS

### Community 30 - "createCloudEditGuard"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 32 - "escapeHtml"
Cohesion: 0.12
Nodes (38): createAccountStatusController(), bind(), ensureRetryButton(), render(), renderConflicts(), renderConnectivity(), resolveConflict(), roastFreshnessGroup() (+30 more)

### Community 34 - "application-state-coordinator.mjs"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

### Community 35 - "dataManagementController"
Cohesion: 0.15
Nodes (14): accountStatusController, dashboardController, dataManagementController, describeCloudLoadError(), getAccountContext(), normalizeBrewPreferences(), persist(), renderAll() (+6 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `escapeHtml` to `escapeHtml`, `data-export.js`, `date-time.js`, `features.test.mjs`, `FakeDocument`, `createLocalDataRepository`, `package.json`, `createDataManagementController`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `escapeHtml` be split into smaller, more focused modules?**
  _Cohesion score 0.08358308358308358 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createAccountSessionService` to `package.json`, `FakeDocument`, `data-export.js`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11184939091915837 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `user-data-repository.js` to `data-export.js`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._