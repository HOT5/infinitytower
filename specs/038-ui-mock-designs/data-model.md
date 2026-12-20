# Data Model: 038 UI Mock Redesign

Entities of the deliverable (static artifacts, no persistence, no game-state coupling).

## Design Direction

One of exactly three; the top-level deliverable unit.

| Field | Type | Rules |
| ----- | ---- | ----- |
| slug | kebab-case string | Directory name under `docs/mocks/038/`; derived from the direction's identity |
| name | display string | Unslop-passed; sentence case unless the brand concept requires otherwise |
| token plan | structured note | 4-6 named hex colours; type roles (display, body, utility); one-sentence layout concept; one signature element. Written and self-critiqued BEFORE the HTML build (FR-009) |
| independence | check | Shares no defining element (palette family, typeface role, layout skeleton, brand) with the other two directions (FR-001, SC-001) |
| game-concept fit | check | Presents the incremental mining/clicker loop: mine, smelt, sell, research, tier-grouped shafts, upgrades/prestige progression (FR-002); zero combat content (FR-003) |
| surfaces | list | All 11 in-scope surfaces rendered (FR-004) |
| effects note | short text | Pixelfx-informed treatment per key moment: swing hit, smelt completion, sale payoff, mine level-up (FR-007) |

## Mock Surface

One app screen or surface inside one direction.

| Field | Type | Rules |
| ----- | ---- | ----- |
| id | hash fragment | Navigation target inside the direction's `index.html` |
| kind | enum | player-screen (mine, inventory, equipment, shop, market, furnace, research) or app-shell (top-bar, settings-overlay, dialogs, admin) |
| mock data | static strings | Real game shapes per FR-011: ore types, bars, pickaxe tiers, shafts with richness tiers, research nodes, credits/research points in compact notation |
| copy | strings | Unslop-passed (FR-008): no AI vocabulary, no em dashes, sentence case, plain active verbs, no decorative emoji |
| motion | optional | Light CSS keyframes only where the direction's effects note calls for them; respects reduced-motion expectations |

Validation: renders without errors; shows the surface's real game shape; present for every direction (SC-003).

## Brand Concept

One logo per direction (FR-006).

| Field | Type | Rules |
| ----- | ---- | ----- |
| symbol | SVG file | `brand/symbol.svg`, `viewBox="0 0 256 256"`, no live `<text>`, no rasters/filters |
| lockup | SVG file | `brand/lockup.svg`, horizontal symbol + wordmark |
| small-size test | check | Legible at true 16 px and 32 px, in one colour (SC-004) |
| distinction | check | Distinct from the other two marks and from the current brand mark (SC-004) |
| palette tie | colour | Coloured from the direction's token plan, 1-2 colours ideally |

## Render

PNG side deliverable per surface per direction (FR-005).

| Field | Type | Rules |
| ----- | ---- | ----- |
| file | PNG | `<direction>/renders/<surface-id>.png`, 1280×720 viewport |
| source | tool | Playwright (already installed), run against the local file; no new dependency |

## Relationships

- A Design Direction owns exactly one Brand Concept, one token plan, one effects note, and 11 Mock Surfaces.
- Each Mock Surface may own several Renders.
- Directions relate to each other only through comparison: no shared files, no shared assets, no shared CSS.