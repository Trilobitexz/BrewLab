# BrewLab Product Code Graph

- Source snapshot commit: `ef6a502f3595732ffb979f0ecc15c524b868cda8`
- Scope: runtime shell and production modules under `src/`; tests, docs and tooling are excluded.
- 76 represented files · 553 nodes · 1508 edges
- Node colors are assigned by source layer for navigation; they describe file placement, not inferred runtime ownership.

## Nodes by layer

| Layer | Nodes |
| Runtime Shell | 3 |
| Composition Root | 36 |
| Domain | 13 |
| Application | 74 |
| Features | 283 |
| Infrastructure | 37 |
| Core | 41 |
| Shared | 43 |
| Data | 23 |

## Most connected nodes in this view

| Node | Edges |
| app.js | 126 |
| escapeHtml() | 60 |
| brew-record-controller.js | 52 |
| createBrewRecordController() | 42 |
| translateText() | 28 |
| i18n.js | 27 |
| data-export.js | 26 |
| catalog-view.js | 25 |
| createCatalogController() | 25 |
| format.js | 25 |

## Reading limits

- This is a filtered view of the full Graphify snapshot. Edges are retained only when both endpoints belong to the included product scope.
- Dependency injection, browser events and other runtime wiring may not be fully represented by static extraction.
- Use the full graph and source code when investigating tests, deployment, Firestore rules or files outside the product scope.
