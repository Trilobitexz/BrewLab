# BrewLab Product Code Graph

- Source snapshot commit: `b3dc47460ba0e8055ad3f37748c6c071693e6d18`
- Scope: runtime shell and production modules under `src/`; tests, docs and tooling are excluded.
- 70 represented files · 524 nodes · 1389 edges
- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.

## Nodes by layer

| Layer | Nodes |
| Runtime Shell | 3 |
| Composition Root | 36 |
| Domain | 13 |
| Application | 74 |
| Features | 269 |
| Infrastructure | 36 |
| Core | 41 |
| Shared | 38 |
| Data | 14 |

## Most connected nodes in this view

| Node | Edges |
| app.js | 123 |
| escapeHtml() | 60 |
| brew-record-controller.js | 52 |
| createBrewRecordController() | 42 |
| catalog-view.js | 25 |
| createCatalogController() | 25 |
| format.js | 25 |
| user-data-repository.js | 25 |
| data-export.js | 24 |
| createCloudSyncService() | 22 |

## Reading limits

- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.
- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.
- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.
