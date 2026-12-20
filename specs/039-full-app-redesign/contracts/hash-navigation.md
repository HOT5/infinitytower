# Contract: Hash Navigation

Consumers: `index.html` (router + markup), `walk.mjs` (assertions).
Source of truth for FR-001/FR-012/SC-001 coverage.

## Rules

1. Every hash maps to exactly one `[data-surface]` section (game screens) or
   one overlay layer (settings/dialogs). Unknown hashes fall back to `#mine`
   (router default; no error state).
2. Overlays (`settings`, `dialog-*`) render **over** `lastGameSection` — the
   game surface that was active when the overlay opened. Closing an overlay
   restores `lastGameSection`. Opening a dialog from settings replaces the
   settings layer (single depth, data-model §5).
3. Shell chrome (strip + nav + logo) is visible over every state including
   overlays (dimmed under the overlay scrim, still present).
4. Default landing: `#mine` (the mock index — SC-001 counts the shell as
   visible at depth 0; every other surface is ≤ 2 interactions away).
5. Hash changes are the only navigation mechanism; no pushState/history API
   beyond the browser default anchor behavior.

## Hash table

| # | Surface (spec) | Hash | Section selector | Overlay? | Depth from index | Signature elements (walk asserts) |
|---|---|---|---|---|---|---|
| 1 | Mine | `#mine` | `[data-surface="mine"]` | no | 0 (default) | swing button, ring gauge svg, vein % readout, ≥3 shaft rows |
| 2 | Inventory | `#inventory` | `[data-surface="inventory"]` | no | 1 (tab) | backpack capacity row, ≥4 ore rows |
| 3 | Equipment | `#equipment` | `[data-surface="equipment"]` | no | 1 (tab) | sub-tab group (Tools/Materials/Automation), durability row |
| 4 | Shop | `#shop` | `[data-surface="shop"]` | no | 1 (tab) | ≥4 miner rows, ≥1 cost chip |
| 5 | Market | `#market` | `[data-surface="market"]` | no | 1 (tab) | sub-tabs (Prices/Bars), ≥4 price rows, sell-all row |
| 6 | Furnace | `#furnace` | `[data-surface="furnace"]` | no | 1 (tab) | sub-tabs (Recipes/Queue/Rungs), ≥1 progress bar |
| 7 | Research | `#research` | `[data-surface="research"]` | no | 1 (tab) | 5 node rows, RP chip value |
| 8 | Shell / top bar | — (chrome) | `.strip`, `.nav` | always | 0 (always visible) | credits chip, RP chip, level+XP bar, shaft chip, logo, 7 nav slots |
| 9 | Settings overlay | `#settings` | `[data-overlay="settings"]` | yes | 1 (gear button) | UI size row, cloud-save row, export/import/reset rows, admin entry |
| 10a | Dialogs — reset confirm | `#dialog-reset` | `[data-overlay="dialog-reset"]` | yes | 2 (gear → settings → reset) | confirm copy, Cancel + Reset buttons, preview-honesty line |
| 10b | Dialogs — save export | `#dialog-export` | `[data-overlay="dialog-export"]` | yes | 2 | read-only JSON textarea, Copy button |
| 10c | Dialogs — save import | `#dialog-import` | `[data-overlay="dialog-import"]` | yes | 2 | paste textarea, Import button |
| 11 | Dev admin | `#admin` | `[data-overlay="admin"]`* | yes | 2 (gear → settings → admin) | developer-only banner, ≥3 grant rows |

\* Admin is reached through settings but is a full-surface mock, not a small
dialog; markup may render it as a section layered like an overlay. Walk
asserts the same visibility contract either way.

## Interaction depth proof (SC-001)

- Tabs: 1 click from any surface (thumb bar / rail always visible).
- Settings: 1 click (gear). Dialogs: 2 clicks (gear → row). Admin: 2 clicks
  (gear → admin entry). Shell: 0 (always visible).
- Max depth across all 11 surfaces: **2** ✓.

## Walk assertions (per hash, from walk.mjs)

1. Navigate to `file://…/index.html#<hash>`; wait for router settle.
2. Target section/overlay is visible (`offsetParent !== null` / computed
   opacity); chrome (`.strip`, `.nav`) visible.
3. Signature elements for that row exist and are visible.
4. No `console.error`, no page errors since navigation.
5. No request whose URL is not `file://` (SC-003).
6. At 360×800: `document.scrollWidth <= document.documentElement.clientWidth`
   on `body` (SC-004); every visible `button, a, [role="button"], .tap`
   bounding box ≥ 44×44 px (nav slots and swing button included; dense
   non-action rows exempt — only interactive elements are measured).
7. Rendered text of the visible section does not match the combat regex
   (FR-017): `/\b(enem(y|ies)|\bHP\b|attack|defen[cs]e|fight\w*|combat)\b/i`.
8. Settings/dialog rows: clicking the gear opens `#settings`; clicking Reset
   row lands on `#dialog-reset` (spot-check of depth-2 path, not full matrix).