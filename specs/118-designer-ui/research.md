# Phase 0 Research: Designer UI Mockup — Steam Shell Reproduction

**Feature**: 118 designer-ui | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

The spec is FINAL with decisions D1–D8 approved; no NEEDS CLARIFICATION remained. Research
grounded the plan in the live source (`main` @ be236af lineage, branch tip e9f920a) and in the
read-only mockup. Each finding below is a decision the plan can build on.

## R1 — Current tab rail and where it changes

**Decision**: reorder + rename `SCREEN_TABS` in `src/ui/screens/SteamMvpScreen.tsx:27-34`;
keep the roving-focus ARIA handler (`SteamMvpScreen.tsx:1682-1716`) untouched.

- Current order: Overview, Forest, Mine, Workshop, Power, Tower. Design order: Forest, Mine,
  Workshop, Power, Tower, Inventory (renamed Overview, moved last, FR-001).
- `ScreenTab = SteamTabId | "overview"` becomes `SteamTabId | "inventory"`; default tab state
  changes from `"overview"` to `"forest"` (D5). Home/End keep working off `SCREEN_TABS`, so
  they land on Forest / Inventory for free.
- `baseTab` mapping (`tab === "overview" ? "workshop" : tab`, line 274) carries over as
  `"inventory" ? "workshop" : tab` — `selectSteamView`'s `stockRows` come from
  `content.resources` (`src/state/steam-selectors.ts:826`), tab-independent, so the Inventory
  tab's ledger needs no selector change.

**Alternatives considered**: renaming the tab id to keep DOM ids stable (`#tab-overview`) —
rejected: FR-010 only requires preserved semantics, and a stale id invites confusion; the
panel id becomes `#inventory`.

## R2 — Current layout vs the 65/35 design split

**Decision**: change `.steam-screen main` desktop grid from `7fr/3fr` to `65fr/35fr` and
re-home the right column from "summary aside (quest + stock + goals + settings)" to "scene
column (caption + scene + quest book + goals)".

- Current desktop CSS (`src/ui/styles.css:1126-1130`): `.work` in column 1, sticky `.summary`
  aside in column 2. DOM order in `SteamMvpScreen.tsx:1737-1749` puts the aside first on
  desktop, second in the narrow branch.
- Settings leaves the aside for the header bar chip (D4); Stockpile leaves the aside for the
  Inventory tab (FR-002); Quest Book + Quest goals move under the scene in the right column
  (FR-008, D2).
- The `narrow` JSX branch (`SteamMvpScreen.tsx:1719-1749`, `useNarrowLayout` lines 93-104)
  exists only to reorder panels. The existing CSS already does mobile stacking via
  `display: contents` + `order` (styles.css:1131-1141). Collapse to a single JSX tree and let
  CSS order rules (work first → scene column → goals surfaces) handle ≤959px; `useNarrowLayout`
  and the branch get deleted.

**Alternatives considered**: keeping the JS width branch — rejected as redundant with the CSS
order mechanism already in place (ponytail rung 4: the platform feature covers it).

## R3 — Scene components move, art untouched

**Decision**: `ForestScene` and `VeinField` move from inside the Forest/Mine panels into the
scene column; canvases, art modules, and behavior stay frozen (FR-005, D7).

- `ForestScene` (400×250, `forestSceneArt.ts:1-2`) renders at
  `SteamMvpScreen.tsx:1546` inside the Forest panel; `VeinField` (400×250 from
  `mine-ore-palettes.json` layout) at line 1572 inside the Mine panel.
- Both already scale via CSS (`#forest-scene` / `.vein-field`: `width: 100%; height: auto;
  image-rendering: pixelated`, styles.css:1163, 1269) — the rules move to the scene-column
  wrapper. Frozen art contract (115/116): sprites, palettes, walk interpolation, focus ring,
  reduced-motion, hidden-document pause — all untouched.
- `forestSceneRef.fell()` (tree-fall trigger, lines 641, 835) keeps working: the ref stays on
  the screen component, mounted only while the Forest tab is active, same as today.

## R4 — Outpost map port mechanics

**Decision**: new code-drawn `OutpostMap` (192×192 native, CSS-scaled) ported from the
mockup's `drawScene`/terrain code (mockup lines ~1363-1500, 2085-2110), following the
`ForestScene`/`forestSceneArt` and `VeinField`/`veinFieldArt` conventions: baked static
terrain, one rAF loop, `document.hidden` + `prefers-reduced-motion` settling.

- Inputs (all read-only existing state): installed equipment flags
  (`state.machines[id].installed` — workbench, furnace, steam-boiler, steam-processor) drive
  buildings; Steam running (`view.utilityRows[0].allocated > 0`) drives lit windows + smoke;
  `view.proof.won` feeds the caption, not the map.
- NOT ported (mockup-only chrome, excluded by D2/FR-006 "single status line"): the Grid
  checkbox, the `outpost-stats` dl (water/steam/ingots), `outpost-feedback` jump button, and
  per-tab map headings ("Cedar crossing"/"Slate veins"). The status caption lives above the
  scene in the scene column.
- Smoke runs only while Steam actually runs (edge case: spec "smoke runs only while Steam is
  actually running"); reduced motion settles it like existing scenes (FR-018).

## R5 — Chrome port: pixel icons and forged plates

**Decision**: port both mockup mechanisms verbatim as code-drawn modules; no external image
assets (FR-012/FR-013).

- **Pixel icons**: mockup `pixelMasks` (13 masks, 12×12 rows of 12-char strings) +
  `pixelPalette` (13 colors) + `pixelIcon()` drawing a 10×10 canvas (mockup lines ~884-928).
  Game aliases per FR-013/D8: flint → stone mask, iron → ore-family/ingot, wood → wood,
  Cu/Fe ingots → ingot. Placement: header mark (replaces `⚒`), wallet tokens (replace
  `◆ ◇ ⬢ ⬡`), tab buttons (~20px), action-row names (~26px), tool stamps inside action
  buttons, quest title.
- **Forged plates**: mockup `forgePlate()` draws a 96×24 plate per state (timber primary /
  slate secondary × ready/hover/pressed/locked/complete/selected + brass focus ring, mockup
  lines ~2113-2143), `mountForgedControls()` converts each to a data-URL CSS custom property
  applied as pixelated border/background images. Port the same mechanism: one mount at module
  load, CSS applies per button variant/state. No layout shift between states (FR-011/US3 AS1).
- Palette: replace the `.steam-screen` custom-property block (styles.css:992-1004) with the
  design's dark teal set — exact values are in the spec Background section and the mockup
  (`--bg:#13191c`, `--panel:#1b2227`, `--tile:#242e33`, `--border:#414e54`, `--text:#efe8d8`,
  `--muted:#aebbc1`, `--amber:#e5b472`, `--green:#a4bc87`, `--blue:#b5d5df`, wood `#ae784b`,
  brass `#dcad68`). Panels go square-cornered with inset bevel highlights.

## R6 — Quick-stock strip retirement is a clean deletion

**Decision**: delete the strip and all its machinery; nothing else reads it (D3, FR-007).

- Removes: `QuickEntry` type, `quickEntries` memo (lines 357-415), `quickChanges` state +
  change-flash effect (417-437), `prevQuickRef`/`lastActionRef` usage in it, the
  `#quick-stock` section (1422-1432), and CSS `.quick-stock`, `#quick-stats`, `.quick-stat`,
  `data-change` rules (styles.css:1210-1217, 1234-1242, 1256-1259).
- `lastActionRef` is still used by action/legacy/fuel/reserve handlers — keep the ref, drop
  only its quick-stat coupling.

## R7 — Overview tab becomes Inventory; production lanes delete

**Decision**: rename the `#overview` tabpanel to `#inventory`, strip the lane markup, keep
action-lookup fallbacks that other code paths need.

- DELETE: `OVERVIEW_GATHER_IDS`/`OVERVIEW_WORKSHOP_IDS`/`OVERVIEW_PROCESSING_IDS`,
  `PROCESSING_ROW_IDS`, `POWER_TOWER_ROW_IDS`, `AWAITING_WITHOUT_PICK`, `awaitingIds`,
  `gatherRows`/`workshopRows`/`processingRows`/`powerRowList`/`towerRowList`,
  `overview-heading`/`production-head`/`lane-label` markup, `phaseText`, `steamRateText`,
  `manualLaneText`, the `inOverview` conditionals, and `#overview`-scoped CSS
  (styles.css:1218-1233, 1251, 1264-1266). Every action these lanes rendered already lives
  in its worksite tab (FR-002 verified row-by-row against `rowHomePanel`).
- KEEP: `overviewViews` renamed (e.g. `allTabViews`) solely for the `runAction`/`repeatAction`/
  `toggleProcessorAction`/`stopAction`/`toggleBoilerAction` fallback lookups (lines 589-604) —
  announcements and blockers must resolve from any tab. `rowPanelNow`/`jumpNearby` lose their
  overview branch; jump semantics unchanged.
- `!inOverview` guards on `boilerControlsBlock`/`boilerStatusBlock`/`utilityKv`/
  `processorBody`/`legacyBlock` collapse to unconditional renders in the worksite tabs.
- The Stockpile `<details>` becomes the Inventory tab's always-visible ledger;
  `handleStockJump` becomes "select the Inventory tab and focus the ledger" (US1 AS5).
- `handleNewProfile` focus target `tab-overview` → `tab-forest` (D5 entry point).

## R8 — Wallet already matches the game; only glyphs change

**Decision**: keep the four tokens and their ids (`bar-wood`, `bar-flint`, `bar-copper-ingot`,
`bar-iron-ingot`, values from `veinRuntime.state.stock`, lines 451-454, 1651-1680); swap
glyph `<i>` elements for pixel icons (wood / stone / ingot / ingot per D8). FR-009 satisfied
without data changes; era chip (`eraText`, line 623) untouched.

## R9 — Breakpoints remap to the design's set

**Decision**: keep 959 (single column) and 470 (compact), add 365 (minimal bar); retire the
legacy 900/688 blocks that predate the current shell.

- Existing: 900/688 blocks (styles.css:1062-1079) are stale pre-115 rules; 959/470 blocks are
  current. FR-019/FR-020: ≤470 tab buttons stack icon over label with compact type; ≤365 bar
  fits brand/wallet/Settings; ≥44px touch targets already enforced (styles.css:1158, 1177-1179)
  — keep.
- `html:has(.steam-screen) scroll-padding-top: 122px` (line 1006) needs a re-check when header
  height changes (Settings chip in bar).

## R10 — Tests to update at implement time (CI is the counting authority)

**Decision**: two test files reference removed/renamed surfaces and must be updated with the
implementation; no engine/save test is touched.

- `tests/unit/ui/SteamMvpScreen.test.tsx` — "overview composition" describe (lines 98-121):
  production-lane and quick-stat assertions become Inventory-tab / Forest-default assertions;
  vein-loop tests (stock snapshots, lines ~226-255) and `tab-mine` focus assertions stay.
- `tests/smoke/steam-mvp.test.tsx` — asserts the "70/30 desktop grid" CSS string and the
  `#overview` work-first order rule (lines 92-103) — becomes 65/35 + new order rules; the
  keyboard Forest→Workshop routing test stays green (jump behavior unchanged).
- The combat-word smoke gate must stay green: no combat vocabulary in any new UI text.

## R11 — No-comments rule vs ponytail comment convention

**Decision**: FR-023 (owner rule) wins over the `ponytail:` comment convention — shipped UI
code carries zero comments. Deliberate simplifications are resolved immediately rather than
deferred, so no `ponytail:` debt can accumulate; `/ponytail-debt` still runs post-implementation
and finds nothing (SC-006). Contracts written during planning carry no comments either.