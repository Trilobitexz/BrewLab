# Graph Report - BrewLab  (2026-12-12)

## Corpus Check
- 131 files · ~98,733 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .rules 1)

## Summary
- 792 nodes · 2003 edges · 41 communities (38 shown, 3 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 175 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b6e27e1e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dataManagementController
- brew-record-controller.js
- app.js
- knowledge-controller.test.mjs
- build-graphify-product-view.mjs
- user-data-repository.js
- createAccountSessionService
- data-export.js
- createKnowledgeController
- date-time.js
- data-export.js
- FakeDocument
- escapeHtml
- brew-experiments.js
- createLocalDataRepository
- createLocalDataRepository
- package.json
- dashboard.test.mjs
- i18n.js
- catalog-service.mjs
- createCatalogController
- brew-simulator.js
- createModalController
- service-worker.test.mjs
- ref_node_assert
- ref_node_assert
- update-bean.mjs
- sw.js
- en-US.js
- translateText
- createCloudEditGuard
- brew-experiment.mjs
- domain.test.mjs
- getLocale
- application-state-coordinator.mjs
- locale.js
- demo-data.js
- createKnowledgeView
- cloud-record-coordinator.test.mjs
- application-state-coordinator.mjs
- createBrewShareController

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 65 edges
2. `createBrewRecordController()` - 42 edges
3. `translateText()` - 29 edges
4. `getLocale()` - 25 edges
5. `createCloudSyncService()` - 23 edges
6. `createAccountSessionService()` - 22 edges
7. `createKnowledgeController()` - 21 edges
8. `createBeanCatalogController()` - 19 edges
9. `fmtTime()` - 19 edges
10. `formatTemperature()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `upsertUserRecord()` --calls--> `CloudRevisionConflictError`  [EXTRACTED]
  tests/cloud-sync-service.test.mjs → src/core/cloud-revision.mjs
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

## Communities (41 total, 3 thin omitted)

### Community 0 - "dataManagementController"
Cohesion: 0.23
Nodes (12): accountStatusController, dashboardController, dataManagementController, describeCloudLoadError(), getAccountContext(), normalizeBrewPreferences(), persist(), renderAll() (+4 more)

### Community 1 - "brew-record-controller.js"
Cohesion: 0.07
Nodes (63): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+55 more)

### Community 2 - "app.js"
Cohesion: 0.09
Nodes (35): accountSessionService, CLOUD_REVISION_CONFLICT, CloudRevisionConflictError, getSyncRevision(), nextSyncRevision(), firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS (+27 more)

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
Cohesion: 0.30
Nodes (17): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+9 more)

### Community 7 - "data-export.js"
Cohesion: 0.08
Nodes (21): applicationState, appShellController, brewExperimentService, brewHistoryController, brewRecordService, catalogController, catalogService, cloudEditGuard (+13 more)

### Community 8 - "createKnowledgeController"
Cohesion: 0.07
Nodes (28): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+20 more)

### Community 9 - "date-time.js"
Cohesion: 0.10
Nodes (27): buildBrewActivitySeries(), renderBrewActivityChart(), createBrewExperimentController(), bind(), open(), remove(), renderBrewChoices(), save() (+19 more)

### Community 10 - "data-export.js"
Cohesion: 0.19
Nodes (17): buildBackup(), buildBrewsCsv(), downloadExport(), exportBrewsCsv(), exportJsonBackup(), isDate(), matchesType(), parseBackupText() (+9 more)

### Community 11 - "FakeDocument"
Cohesion: 0.20
Nodes (3): FakeDocument, FakeElement, makeController()

### Community 12 - "escapeHtml"
Cohesion: 0.08
Nodes (47): createAccountStatusController(), bind(), ensureRetryButton(), render(), renderConflicts(), renderConnectivity(), resolveConflict(), createBeanCatalogController() (+39 more)

### Community 13 - "brew-experiments.js"
Cohesion: 0.10
Nodes (38): compareBrews(), formatValue(), parameterDefinitions, ratio(), renderBrewComparison(), renderBrewDetail(), conditionSummary(), delta() (+30 more)

### Community 14 - "createLocalDataRepository"
Cohesion: 0.31
Nodes (12): openBrewSimulation(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps(), renderBrewSimulation() (+4 more)

### Community 15 - "createLocalDataRepository"
Cohesion: 0.25
Nodes (9): mergeCuratedRecipes(), COLLECTIONS, createLocalDataRepository(), loadCollections(), loadRecipes(), loadValue(), readSavedLocalData(), saveCollections() (+1 more)

### Community 16 - "package.json"
Cohesion: 0.29
Nodes (8): coffeeComparisons, coffeeGlossary, coffeeKnowledge, knowledgeBasisByTitle, knowledgeCategories, knowledgeReviewedDate, knowledgeSources, learningPath

### Community 17 - "dashboard.test.mjs"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 18 - "i18n.js"
Cohesion: 0.19
Nodes (9): attributeState, DYNAMIC_PATTERNS, isTranslatableText(), LOCALIZED_ATTRIBUTES, localizeDocument(), observeLocaleChanges(), textState, translateAttributes() (+1 more)

### Community 19 - "catalog-service.mjs"
Cohesion: 0.18
Nodes (10): createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord(), validateRecipeRecord() (+2 more)

### Community 20 - "createCatalogController"
Cohesion: 0.38
Nodes (8): createThemeController(), normalizeThemePreference(), readThemePreference(), resolveTheme(), THEME_MODES, THEME_STORAGE_KEY, contrastRatio(), hexToRgb()

### Community 21 - "brew-simulator.js"
Cohesion: 0.29
Nodes (5): createAccountSessionController(), handleUser(), initialize(), toggleAuth(), fixture()

### Community 22 - "createModalController"
Cohesion: 0.33
Nodes (7): createModalController(), backdropClose(), clearMountedFeatures(), close(), open(), makeClassList(), setup()

### Community 23 - "service-worker.test.mjs"
Cohesion: 0.09
Nodes (8): collectSourceFiles(), sourceRoot, visit(), contentTypes, root, appVersion, projectRoot, shellFiles

### Community 25 - "ref_node_assert"
Cohesion: 0.36
Nodes (5): buildLocalImportPlan(), fingerprint(), prepareRecords(), removeUnchangedSeeds(), demoData

### Community 26 - "update-bean.mjs"
Cohesion: 0.29
Nodes (5): updateBean(), DATA_CONTRACT, EXPERIMENT_VARIABLE_KEYS, DomainError, beans

### Community 27 - "sw.js"
Cohesion: 0.33
Nodes (5): createCloudEditGuard(), bind(), block(), handleClick(), MUTATION_ACTIONS

### Community 28 - "en-US.js"
Cohesion: 0.25
Nodes (6): EN_MESSAGES, EN_UI_MESSAGES, EN_GUIDANCE_MESSAGES, EN_RECIPE_MESSAGES, EN_RUNTIME_MESSAGES, EN_KNOWLEDGE_MESSAGES

### Community 29 - "translateText"
Cohesion: 0.42
Nodes (11): createDataManagementController(), bind(), cancelBackupPreview(), confirmRestoreBackup(), exportBackup(), exportRecordsCsv(), importLocalData(), previewBackup() (+3 more)

### Community 30 - "createCloudEditGuard"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 31 - "brew-experiment.mjs"
Cohesion: 0.38
Nodes (5): createBrewExperimentService(), save(), normalizeExperiment(), validateBrewExperiment(), fixture()

### Community 32 - "domain.test.mjs"
Cohesion: 0.58
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

### Community 33 - "getLocale"
Cohesion: 0.33
Nodes (7): createAppShellController(), bind(), navigate(), renderAll(), getLocale(), makeTarget(), setup()

### Community 34 - "application-state-coordinator.mjs"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

### Community 35 - "locale.js"
Cohesion: 0.43
Nodes (5): normalizeLocale(), setActiveLocale(), DEFAULTS, normalizePreferences(), SUPPORTED_TIME_ZONES

### Community 37 - "createKnowledgeView"
Cohesion: 0.22
Nodes (3): createKnowledgeView(), renderRecommendations(), TROUBLESHOOTING_ADVICE

### Community 39 - "application-state-coordinator.mjs"
Cohesion: 0.29
Nodes (3): COLLECTIONS, createApplicationStateCoordinator(), SNAPSHOT_FIELDS

### Community 40 - "createBrewShareController"
Cohesion: 0.38
Nodes (3): createBrewShareController(), bind(), handleClick()

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `escapeHtml` to `brew-record-controller.js`, `data-export.js`, `date-time.js`, `data-export.js`, `FakeDocument`, `brew-experiments.js`, `createLocalDataRepository`, `package.json`, `translateText`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `brew-record-controller.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07401032702237521 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `user-data-repository.js` to `data-export.js`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08979591836734693 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `createAccountSessionService` to `package.json`, `FakeDocument`, `createKnowledgeView`, `data-export.js`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._