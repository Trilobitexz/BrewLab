# BrewLab Product Code Graph

- Source snapshot commit: `7a355ef58fd702001d591c30ff4dca8839404879`
- Scope: runtime shell and production modules under `src/`; tests, docs and tooling are excluded.
- 63 represented files · 506 nodes · 1269 edges
- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.

## Nodes by layer

| Layer | Nodes |
| Runtime Shell | 3 |
| Composition Root | 40 |
| Domain | 8 |
| Application | 76 |
| Features | 268 |
| Infrastructure | 36 |
| Core | 41 |
| Shared | 20 |
| Data | 14 |

## Most connected nodes in this view

| Node | Edges |
| app.js | 121 |
| escapeHtml() | 60 |
| brew-record-controller.js | 48 |
| createBrewRecordController() | 38 |
| catalog-view.js | 25 |
| user-data-repository.js | 25 |
| format.js | 24 |
| createCatalogController() | 22 |
| createCloudSyncService() | 22 |
| createAccountSessionService() | 20 |

## Reading limits

- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.
- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.
- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.
