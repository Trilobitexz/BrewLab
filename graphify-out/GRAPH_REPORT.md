# Graph Report - BrewLab-Graphify-v0.15.0  (2026-12-06)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 601 nodes · 1377 edges · 26 communities (25 shown, 1 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `67acdb54`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 55 edges
2. `createBrewRecordController()` - 35 edges
3. `createCatalogController()` - 22 edges
4. `createAccountSessionService()` - 21 edges
5. `createKnowledgeController()` - 20 edges
6. `formatTemperature()` - 19 edges
7. `createCloudSyncService()` - 18 edges
8. `toTemperatureInput()` - 16 edges
9. `toWeightInput()` - 16 edges
10. `createSettingsController()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `createController()` --calls--> `createSettingsController()`  [EXTRACTED]
  tests/settings-controller.test.mjs → src/features/settings-controller.js
- `makeController()` --indirect_call--> `escapeHtml()`  [INFERRED]
  tests/knowledge-controller.test.mjs → src/shared/format.js
- `createHarness()` --calls--> `createCatalogService()`  [EXTRACTED]
  tests/catalog-service.test.mjs → src/application/catalog-service.mjs
- `fixture()` --calls--> `createAccountSessionController()`  [EXTRACTED]
  tests/account-session-controller.test.mjs → src/features/account-session-controller.js
- `fixture()` --calls--> `createBrewExperimentService()`  [EXTRACTED]
  tests/brew-experiment-service.test.mjs → src/application/brew-experiment-service.mjs

## Import Cycles
- None detected.

## Communities (26 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (78): brewParameters(), latestBrewForBean(), PARAMETER_FIELDS, resolveBrewDefaults(), renderBodumGrinderDial(), renderBrewDetail(), createBrewExperimentController(), bind() (+70 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (53): accountSessionService, accountStatusController, backdropClose(), beans, blockEditsUntilCloudIsReady(), brewExperimentService, brewHistoryController, brewRecordService (+45 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (43): concurrency, cancel-in-progress, group, environment, if, needs, permissions, runs-on (+35 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (28): createBrewExperimentService(), save(), EXPERIMENT_VARIABLES, normalizeExperiment(), compareBrews(), formatDuration(), formatValue(), parameterDefinitions (+20 more)

### Community 4 - "Community 4"
Cohesion: 0.16
Nodes (24): cloneOperation(), createCloudSyncService(), applyPending(), enqueue(), flush(), getState(), hasEphemeralPending(), pendingCount() (+16 more)

### Community 5 - "Community 5"
Cohesion: 0.14
Nodes (23): firebaseConfig, isFirebaseConfigured(), FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig(), LOOPBACK_HOSTS, createAuthController(), observeAuthState(), signInWithGoogle() (+15 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (20): devDependencies, firebase@13.4.0, @firebase/rules-unit-testing@6.0.0, firebase-tools@15.37.0, @playwright/test@^1.65.1, name, packageManager, private (+12 more)

### Community 7 - "Community 7"
Cohesion: 0.14
Nodes (22): clone(), createAccountSessionService(), createVisibleData(), enqueue(), flush(), handleUser(), importLocalData(), importStarterData() (+14 more)

### Community 8 - "Community 8"
Cohesion: 0.13
Nodes (26): buildBackup(), buildBrewsCsv(), downloadExport(), exportBrewsCsv(), exportJsonBackup(), isDate(), matchesType(), parseBackupText() (+18 more)

### Community 9 - "Community 9"
Cohesion: 0.14
Nodes (20): createKnowledgeController(), bind(), openArticle(), renderComparisons(), renderExperience(), renderGlossary(), renderLearningPath(), renderLibrary() (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.15
Nodes (15): createAccountStatusController(), ensureRetryButton(), render(), renderConnectivity(), BODUM_GRINDER_NAME, clampLevel(), DEFAULT_BODUM_GRIND_LEVEL, isBodumGrinder() (+7 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (14): BEAN_TEXT_LIMITS, createCatalogService(), createBean(), saveRecipe(), normalizeBeanRecord(), RECIPE_TEXT_LIMITS, upsertRecord(), validateBeanRecord() (+6 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (4): contentTypes, root, projectRoot, shellFiles

### Community 13 - "Community 13"
Cohesion: 0.26
Nodes (15): readDuration(), createCatalogController(), archiveBean(), bind(), deleteRecipe(), editBean(), editRecipe(), handleAction() (+7 more)

### Community 14 - "Community 14"
Cohesion: 0.19
Nodes (4): mergeCuratedRecipes(), demoData, createController(), defaults

### Community 15 - "Community 15"
Cohesion: 0.27
Nodes (13): openBrewSimulation(), openModal(), amountInGrams(), flowStyleForStep(), formatTime(), inferProfile(), mountBrewSimulation(), parseRecipeSteps() (+5 more)

### Community 16 - "Community 16"
Cohesion: 0.17
Nodes (11): background_color, categories, description, display, icons, id, name, scope (+3 more)

### Community 17 - "Community 17"
Cohesion: 0.29
Nodes (6): buildBrewActivitySeries(), dateKeyInTimeZone(), renderBrewActivityChart(), validTimeZone(), createDashboardController(), render()

### Community 18 - "Community 18"
Cohesion: 0.38
Nodes (8): createThemeController(), normalizeThemePreference(), readThemePreference(), resolveTheme(), THEME_MODES, THEME_STORAGE_KEY, contrastRatio(), hexToRgb()

### Community 19 - "Community 19"
Cohesion: 0.29
Nodes (5): createAccountSessionController(), handleUser(), initialize(), toggleAuth(), fixture()

### Community 20 - "Community 20"
Cohesion: 0.50
Nodes (6): createBrewRecordService(), remove(), save(), removeBrewRecord(), upsertBrewRecord(), validateBrewRecord()

### Community 21 - "Community 21"
Cohesion: 0.33
Nodes (5): app, backdrop, isOpen(), modal, syncDialogState()

### Community 22 - "Community 22"
Cohesion: 0.60
Nodes (4): buildLocalImportPlan(), fingerprint(), prepareRecords(), removeUnchangedSeeds()

### Community 23 - "Community 23"
Cohesion: 0.47
Nodes (4): DEFAULTS, normalizePreferences(), SUPPORTED_TIME_ZONES, defaults

### Community 24 - "Community 24"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, re2

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `escapeHtml()` connect `Community 0` to `Community 1`, `Community 3`, `Community 8`, `Community 9`, `Community 10`, `Community 13`, `Community 15`, `Community 17`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `escapeHtml()` (e.g. with `app.js` and `makeController()`) actually correct?**
  _`escapeHtml()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07715355805243446 - nodes in this community are weakly interconnected._
- **Why does `createAccountSessionService()` connect `Community 7` to `Community 1`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `createBrewRecordController()` (e.g. with `applyRecipe()` and `bind()`) actually correct?**
  _`createBrewRecordController()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05698778833107191 - nodes in this community are weakly interconnected._
- **Why does `createKnowledgeController()` connect `Community 9` to `Community 1`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._