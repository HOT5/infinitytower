# Feature Specification: Mine — Ore List Scroll

**Feature Branch**: `HOT5/149-mine-ore-scroll`

**Created**: 2026-12-27

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner request (Orca item 151, coordinator's translation of the owner's words): "Look at the mine screen: I want that when a new ore is added, if there are already more than three [rows] there, it should scroll." — On the Mine tab, when the ore/vein action list grows beyond three rows, the list becomes scrollable instead of pushing the layout or overflowing.

## Background — what exists today (frozen inventory)

### Structural correction to the task brief (verified at origin/main `0581fb2`, post-#108)

The task brief described `#mine-actions` as containing "vein/action rows (including the always-available `mine-stone` Dig stone row from #107 and ore rows)" styled with `.action-row`. The actual code differs in three ways; this spec binds to the verified reality:

- `#mine-actions` (`SteamMvpScreen.tsx:1601-1603`) renders `mineStoneVeinRows` (`:950-960`) — **exactly one hard-coded row** ("Dig stone", 145). No content or engine path adds rows there; it never grows.
- The ore/vein rows render in **`#vein-list`** (`:1628-1630`) from `discoveredVeinRows` (`:1091-1117`) — **below** `#mine-controls` (`:1604-1627`), not inside `#mine-actions`. This is the list that grows when new ores are added; the owner's "more than three rows there" maps to it.
- Mine rows are `.compact-row` (`CompactAction` `:251-265`; `styles.css:1492-1513`), not `.action-row` (the older row class used by the Power/Tower rows and the Inventory lane).

### How the list grows (content/engine source of rows)

- One row per **identified** vein cell: `discoveredVeinRows` loops `veinState.cells` and skips `!cell.identified` (`:1092-1094`); row ids are `mine-vein-<index>` (`:1100`).
- A cell becomes `identified` when `discoveredProgress >= content.tuning.identificationThreshold` (engine `src/engine/vein.ts:175,185`) via Prospect a new vein + Mine block presses. `identified` never resets, so the list **grows monotonically**.
- Worst case: `veinContent.tuning.gridCells` = **120 rows** (the smoke test asserts "prospected veins: N of max (120)").
- Rows render through `renderVeinRow` (`:828-856`): atlas sprite icon + noun + detail ("Layer N, X blocks left") + measure + labeled Mine button + reason line ("Too hard for your pickaxe." when tier-gated).

### Today's overflow behavior with many rows

- `#vein-list` has **zero CSS rules today** (grep-verified against `styles.css`): rows stack in normal flow and make `section#mine` arbitrarily tall.
- The page scrolls as a whole: `body:has(.steam-screen) { overflow: auto; }` (`styles.css:1031`). Ten identified veins already push the Mine section past a 720px-tall viewport; the growth lengthens the page scroll and pushes the `#feedback` live region (non-compact tabs, `:1708`) far below the fold. The controls are **above** the list in the DOM, so they are not displaced — they are buried under page scroll on long lists.
- Existing bounded-scroll precedent in the codebase: the desktop scene aside `.steam-screen .summary` is sticky with `max-height: calc(100dvh - 132px); overflow: auto; scrollbar-width: thin` (`styles.css:1140`) — pure-CSS bounded scroll, no tabindex, no JS.
- Row metrics for the bound derivation: `.compact-row` is `padding-block: 7px` + `border-top` + content-driven height (`styles.css:1492-1500`); at ≥660px `.compact-copy` is a two-column grid (`:1509-1513`), stacked at narrow widths — row height varies with viewport, so the bound must be derived from the rendered row height, not guessed.
- Touch targets: the global `.button` rule carries `min-height: 44px` (`styles.css:1363-1366`); rows use `grid-template-columns: minmax(0,1fr) clamp(96px,32%,131px)` (`:1494`) with `overflow-wrap: anywhere` copy — no horizontal overflow today at 320/390/1440 (#108 validated profiles).

### Tests encoding the Mine tab (sweep sites — recurring CI-breakage class)

- `tests/unit/ui/SteamMvpScreen.test.tsx`:
  - `:42-53` — arrow-key routing onto the Mine tab + intro-copy assertion.
  - `:219-228` — scene swap per tab (Mine → `canvas.vein-field`).
  - `:339-373` — bare-hand prospect lock, reason text, 0/10 identification readout.
  - `:376-464` — the 145 dig-stone describe: `:411-413` asserts `#mine-actions` holds **exactly one button**; `:433-441` scene display-only (its `[tabindex]` count is scoped to `.scene-surface`, so attributes on `#vein-list` are outside that scope); `:443-463` Forest/Inventory/Mine neighbor invariance.
  - `:115` — Inventory gather lane `#gather-mine-stone` stays non-null.
- `tests/smoke/steam-mvp.test.tsx`:
  - `:77-110` — Mine flow: `#vein-counter` text, `#discover-vein`, `#mine-block`, `mine-vein-<n>` row button, save round-trip.
  - `:113-134` — layout reflow contracts: `steamStyles` raw-text `toContain` assertions (additive CSS survives) and **id uniqueness** (`:131-132`) → prefer adding no new ids.
  - `:163-174` — reduced motion: no inline `animation`/`transition` styles → prefer stylesheet rules over inline styles.
  - Seeding precedent for multi-row states: `store.reinitVein(0)` + the discover/mine-block loop at `:79-93` (or direct state seeding — a tasks-step decision).
- Grep-verified: **no test asserts `#vein-list` itself today** — the sweep is additive; the tasks step must re-verify exhaustively.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The ore list stays bounded as ores accumulate (Priority: P1)

The player prospects and identifies veins over time; every identification adds a row to the Mine tab's ore/vein list. Once that list holds more than three rows, it becomes a scrollable region about three rows tall, and the player scrolls inside the list to reach older veins — the Mine panel stops growing the page without bound. At three rows or fewer the tab looks and behaves exactly as it does today.

**Why this priority**: This is the owner's ask verbatim — the growing list must scroll past three rows instead of pushing the layout. Without it, nothing else in this feature matters.

**Independent Test**: Seed four or more identified veins, open the Mine tab, and the list region is scrollable (content taller than the region) with every row reachable by scrolling; drop back to three or fewer rows and the region renders unbounded with no scrollbar. Fully DOM-measurable with zero gameplay prerequisites beyond seeding vein state.

**Acceptance Scenarios**:

1. **Given** a fresh profile with zero identified veins, **When** the Mine tab renders, **Then** `#vein-list` renders exactly as today — empty, no scrollbar, no reserved space, no visible chrome (Dig stone row and controls unchanged).
2. **Given** exactly three identified veins, **When** the Mine tab renders, **Then** all three rows are fully visible without scrolling, no scrollbar appears, and the layout metrics match the pre-change render (the trigger is "more than three", not "three or more").
3. **Given** four identified veins, **When** the Mine tab renders, **Then** the list region is scrollable — the region's height stays within the three-row bound and the fourth row is reachable by scrolling inside the region.
4. **Given** ten or more identified veins (up to the 120-row worst case), **When** the Mine tab renders, **Then** the region stays bounded (about three rows' worth plus tolerance), rows beyond the bound are reachable by scrolling, and the Mine section's height no longer grows proportionally with the row count.
5. **Given** a save from before this feature, **When** the game loads, **Then** vein state, rows, and counters are intact and the bound applies from the restored state (no save change; steam v22 / coal v21).

---

### User Story 2 - Controls and the always-available action stay visible and reachable (Priority: P1)

With the list bounded, the Mine tab's primary controls — "Prospect a new vein", "Mine block", and the always-available "Dig stone" row — stay in normal flow, visible and operable without hunting through a long page; every ore row's Mine button stays keyboard- and touch-reachable with 44px targets and no horizontal overflow at reference widths.

**Why this priority**: The owner's stated goal is that the growing list stops pushing the layout; keeping the controls and the dig row reachable is the value that makes the bound useful. It rides on US1 but is separately testable.

**Independent Test**: With ten or more seeded veins at the reference viewports (320/390/1440), `#mine-controls` and `#mine-actions` are outside the scroll region in normal flow and their buttons are visible and operable; Tab reaches every row button in the existing order; no horizontal overflow; 44px targets intact.

**Acceptance Scenarios**:

1. **Given** ten or more identified veins, **When** the Mine tab renders at the reference viewports, **Then** `#mine-controls` and `#mine-actions` sit outside the scroll region in normal flow, visible and operable (their buttons hit-test and click).
2. **Given** a scrollable list, **When** the user tabs through the rows, **Then** every row's Mine button receives focus in the existing order and a row scrolled out of the visible bound is brought into view on focus (or the region itself is keyboard-focusable and arrow-scrollable — the floor is the outcome: every row reachable and the region scrollable by keyboard, with no focus trap).
3. **Given** a narrow viewport (320/390), **When** the Mine tab renders with a scrollable list, **Then** there is no horizontal overflow, row buttons keep 44px touch targets, and at three rows or fewer the bound still shows three full rows without scrolling.
4. **Given** reduced motion enabled, **When** the user scrolls, **Then** scrolling is native/instant (no smooth-scroll animation is introduced) and no animation or inline motion styles are added.

---

### User Story 3 - Nothing else moves: contracts, neighbors, and the test suite stay green (Priority: P2)

The change is presentation-only. The vein engine, economy, gather mechanics, quest book, canvas contracts, tab order, dig-stone row semantics, and every other tab's lists keep their exact current behavior; tests encoding the Mine tab are swept or extended in the same change instead of left broken.

**Why this priority**: Contract preservation and the test sweep are the quality half of the feature; US1/US2 deliver the value on their own.

**Independent Test**: DOM-diff the Forest/Workshop/Power/Tower/Inventory surfaces and the vein-flow assertions; run the quality gates; the CI suite passes.

**Acceptance Scenarios**:

1. **Given** the Mine tab's vein flow, **When** prospect/mine-block/vein-row actions run, **Then** their gating, reason texts, counters, dispatches, and announcements are unchanged (116/145 behavior frozen).
2. **Given** the Dig stone row, **When** any number of veins are identified, **Then** `#mine-actions` still holds exactly one always-enabled button, never scrolled away and never hidden (145 contract; the unit assertion at `:411-413` passes unchanged).
3. **Given** the other tabs, **When** they render after this feature, **Then** the Forest six buttons, Workshop categories/rows, Power/Tower rows, the Inventory lane, the quest book (144), the six-tab order (118), and the scene column (116/136/137) are unchanged — including lists that could grow (e.g. Workshop smelting groups): out of scope, today's behavior kept.
4. **Given** the change, **When** the quality gates run, **Then** typecheck, lint, and build are green, the swept/added test files pass in CI, zero code comments are introduced, no new dependencies are added, `designs/` keeps zero diff, and saves load identically (steam v22 / coal v21, no migration, no version bump).

---

### Edge Cases

- **Exactly three rows (boundary)**: no scrollbar, no bound, render identical to today — the trigger is "more than three", not "three or more".
- **Four rows (trigger)**: the scroll appears; the fourth row is reachable by scrolling; the region height is about three rows' worth.
- **Zero rows (fresh profile)**: `#vein-list` is an empty div — it must render as today; the bound must not reserve space or add visible chrome when empty (height comes from content).
- **120 rows (`gridCells` worst case)**: the region stays bounded and the page does not stretch; all rows still render (no virtualization — this is a height bound, not a performance feature).
- **Narrow widths (320/390/470)**: rows wrap taller — the bound derivation must still show three full rows at the reference widths or adapt per breakpoint (a plan-step decision); `overflow-y: auto` computes `overflow-x` to auto, so rows must not overflow horizontally (grid uses `minmax(0,…)` + `overflow-wrap: anywhere` — verified no horizontal overflow today).
- **Gated rows ("Too hard for your pickaxe.")**: gated rows still render in the list (today's behavior) — they count toward the row threshold and stay reachable by scrolling; gating semantics unchanged.
- **Vein field exhausted / Steam Age complete**: `identified` never resets, so rows persist; the bound still applies.
- **Reload/persistence**: rows rebuild from the restored vein state; the bound is CSS, so there is no state to persist; the save round-trip is unchanged.
- **Quest book open over the Mine tab**: the overlay is independent; no interaction is introduced.
- **Legacy save**: no legacy-specific mine-list path exists; behavior unchanged.
- **Scene aside interplay**: the desktop sticky aside (`.summary`) keeps its own scroll; the mine-list bound is independent — no coupling is introduced.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine tab's ore/vein row list (`#vein-list`) MUST become a scrollable region when its rows exceed three: a bounded height of about three rows' worth of the current compact-row metrics plus vertical overflow, with rows beyond the bound reachable by scrolling (wheel, touch, keyboard). The threshold counts rows in the ore/vein list only — the static Dig stone row (`#mine-actions`, 145) never counts toward it and never sits inside the region.
- **FR-002**: At three rows or fewer (including the fresh profile's zero rows) the Mine tab MUST render visually and structurally identical to today: no scrollbar, no reserved space, no added visible chrome, no reflow of surrounding elements.
- **FR-003**: The bound MUST be derived from the current compact-row height such that exactly three full rows are visible without scrolling at the reference viewports (320, 390, 1440 — the #108 validation profiles; the established contract widths 959/470/365 also respected). The exact mechanism (single measured bound vs per-breakpoint bound; px vs custom property) is a plan-step decision; verification re-measures at the reference widths so row-metric drift is caught.
- **FR-004**: The bound lives in CSS on the existing container (`#vein-list`; house-style id selector alongside the `#mine-controls`/`#vein-counter` rules), minimal diff preferred (ponytail ladder: native CSS overflow before JS). At most a tiny structural touch if keyboard reachability requires it (e.g. focusable-region attributes on `#vein-list`); no new components, no new dependencies, no inline-style hacks (the reduced-motion smoke rule prefers stylesheet rules), and no new ids (the smoke id-uniqueness assertion).
- **FR-005**: The Dig stone row (`#mine-actions`) and the controls (`#mine-controls`) MUST stay outside the scroll region — normal flow, always visible, never gated, never hidden (145 contract), with their relative positions unchanged.
- **FR-006**: Accessibility: every row control MUST stay keyboard-reachable and operable exactly as today (native buttons, unchanged tab order, no focus trap); when the region can scroll, a keyboard user MUST be able to reach every row and scroll the region — via focus auto-scroll onto the inner buttons or a focusable named region (the floor is the outcome; the mechanism is a plan-step decision). If a focusable region is chosen, its accessible name reuses existing on-screen copy (e.g. the vein counter's "prospected veins" label) — no new player-facing text. The #108 rules hold: 44px touch targets (global `.button` min-height) and no horizontal overflow at the reference widths.
- **FR-007**: The scrollbar treatment MUST be visually consistent with the existing bounded-scroll precedent (`.summary`'s `scrollbar-width: thin`) — cosmetic only.
- **FR-008**: NO behavior change anywhere else: gather mechanics, economy, vein engine, content data, quest book (144), canvas display-only (116), six-tab order (118), responsive grid, the other tabs' lists (including the Workshop smelting groups that could grow), and the save schema (steam v22 / coal v21 — no migration, no version bump); no combat of any kind (the smoke combat-regex gate stays green).
- **FR-009**: Tests encoding the Mine tab MUST be swept or extended in the same change, not left broken (recurring CI-breakage class). The frozen sweep sites are listed in Background. New coverage MUST include: three rows or fewer → no scroll affordance/bound; more than three rows → scrollable region (attribute/CSS-rule presence — jsdom has no layout, so overflow measurement belongs to the FR-010 headless DOM check, e.g. `scrollHeight` vs `clientHeight` at seeded four-row and ten-row states); row-button reachability and order preserved. The tasks step re-verifies the sweep exhaustively.
- **FR-010**: Verification is DOM/programmatic only (owner removed vision): no screenshots and no image reads anywhere in the workflow; headless DOM measurements at the reference widths plus a text-only playtest verdict (structure, text, state, measurements, console errors) on an ephemeral non-5173 port with the server killed after (145/142 precedent).
- **FR-011**: Owner rules apply: zero code comments anywhere (supersedes the `ponytail:` marker convention for this diff); tests run in CI only (locally only targeted typecheck/lint/build); npm only (never pnpm); `designs/` is read-only; spec and brief in English.

### Key Entities

- **Ore/vein row list (`#vein-list`)**: the Mine tab's growing list — one `.compact-row` per identified vein cell (`mine-vein-<index>`), monotonic, worst case 120 rows. The scroll region.
- **Compact row (`.compact-row`)**: the row unit whose rendered height drives the three-row bound derivation (content-driven height; two-column copy grid at ≥660px, stacked at narrow widths).
- **Scroll bound**: about three rows' worth of height on the region; CSS-native (`max-height` + `overflow-y`), no JS measurement in the shipping path.
- **Dig stone row (`#mine-actions`)**: the static one-row list from 145 — outside the region, never counted, never hidden.
- **Controls (`#mine-controls`)**: "Prospect a new vein" / "Mine block" — outside the region, normal flow above it.
- **Identified vein cell**: the engine fact that adds a row (`identified` never resets; threshold 10 blocks; grid 120 cells).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Boundary: at three identified veins (and at zero), DOM measurement at the reference viewports shows no scrollbar on the region and layout identical to the pre-change render (no reserved space, no chrome); at four veins the region's `scrollHeight` exceeds its `clientHeight` (scrollable) and the fourth row is reachable by scrolling.
- **SC-002**: Bounded growth: at ten or more identified veins `#vein-list.offsetHeight` stays within the three-row bound plus tolerance while its `scrollHeight` grows with the row count; the Mine section's height no longer scales proportionally with rows (the page stops stretching with the list).
- **SC-003**: Reachability: at the reference viewports with a scrollable list, `#mine-controls` and `#mine-actions` sit outside the region in normal flow and their buttons are visible and operable; Tab reaches every row button in the existing order; a focused row outside the visible bound is scrolled into view (or the region is keyboard-scrollable); no focus trap.
- **SC-004**: Responsive/a11y integrity: no horizontal overflow at 320/390/1440; row buttons keep 44px touch targets; the three-row bound shows three full rows at each reference width; zero console errors.
- **SC-005**: Contract/neighbor invariance: all pre-existing Mine-tab assertions pass unchanged (or are intentionally updated only where the sweep names them); the Forest/Workshop/Power/Tower/Inventory surfaces and the quest book are diff-free; the save round-trip is identical (v22/v21, no migration).
- **SC-006**: Gates: typecheck, lint, and build green locally; the swept/added test files pass in CI; zero code comments introduced; no new dependencies; `designs/` zero diff.

## Assumptions

- "Mine screen" means the **Mine tab of `SteamMvpScreen`** — the only rendered screen (`App.tsx`); the unmounted `MineScreen` subtree is dead code and out of scope (143/144/145 precedent).
- **Threshold interpretation**: "more than three rows there" counts rows in the ore/vein list (`#vein-list`) — the fourth vein row triggers the scroll. The Dig stone row is a separate static list (145) with no growth path (hard-coded single entry, verified at `:950-960`) and is neither counted nor scrolled. The task brief's claim that `#mine-actions` contains the ore rows is corrected by the verified code layout (Background).
- The brief's "controls below" framing is likewise corrected: the controls sit **above** the list in the DOM; what today's growth pushes is the page length and the `#feedback` line (`:1708`), not the controls. The bound's outcome (the section stays compact; controls and the dig row stay visible in normal flow) covers the owner's intent either way.
- The bound is CSS-native (`max-height` + `overflow-y`), not JS-measured — ponytail ladder rung 4 (native platform feature). "Three rows' worth" is bound as an outcome (three full rows visible at the reference widths), not as a specific px value; the exact derivation is a plan-step decision validated by measurement.
- No virtualization or pagination is added: all rows keep rendering (worst case 120 DOM rows); this feature is a height bound, not a performance feature.
- No smooth-scroll animation is added (reduced-motion neutral; native instant scroll).
- The other tabs' lists (e.g. the Workshop smelting groups) keep today's behavior — the owner asked for the Mine tab only; if the same treatment is wanted elsewhere it is a follow-up item.
- No new player-facing copy is authored; if a focusable region is chosen, its accessible name reuses existing on-screen text.
- Presentation-only feature: no engine/content/state/lib changes, no save version bump; `#vein-list` row content, ids, and order are unchanged.