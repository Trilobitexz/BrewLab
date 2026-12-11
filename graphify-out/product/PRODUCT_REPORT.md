# BrewLab Product Code Graph

- Source snapshot commit: `b6e27e1edf14a7f67778616ded3f961822d957a0`
- Scope: runtime shell and production modules under `src/`; tests, docs and tooling are excluded.
- 81 represented files · 566 nodes · 1538 edges
- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.

## Nodes by layer

| Layer | Nodes |
| Runtime Shell | 3 |
| Composition Root | 36 |
| Domain | 13 |
| Application | 74 |
| Features | 294 |
| Infrastructure | 37 |
| Core | 41 |
| Shared | 43 |
| Data | 25 |

## Most connected nodes in this view

| Node | Edges |
| app.js | 126 |
| escapeHtml() | 63 |
| brew-record-controller.js | 52 |
| createBrewRecordController() | 42 |
| translateText() | 28 |
| format.js | 27 |
| i18n.js | 27 |
| data-export.js | 26 |
| user-data-repository.js | 25 |
| brew-experiments.js | 24 |

## Reading limits

- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.
- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.
- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.
