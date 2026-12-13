# BrewLab Product Code Graph

- Source snapshot commit: `3d9d80d15292a3db918b50ad903782906cea732e`
- Scope: runtime shell and production modules under `src/`; tests, docs and tooling are excluded.
- 83 represented files · 573 nodes · 1578 edges
- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.

## Nodes by layer

| Layer | Nodes |
| Runtime Shell | 3 |
| Composition Root | 36 |
| Domain | 13 |
| Application | 74 |
| Features | 299 |
| Infrastructure | 37 |
| Core | 41 |
| Shared | 43 |
| Data | 27 |

## Most connected nodes in this view

| Node | Edges |
| app.js | 126 |
| escapeHtml() | 63 |
| brew-record-controller.js | 52 |
| createBrewRecordController() | 42 |
| translateText() | 37 |
| i18n.js | 30 |
| format.js | 27 |
| data-export.js | 26 |
| user-data-repository.js | 25 |
| brew-experiments.js | 24 |

## Reading limits

- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.
- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.
- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.
