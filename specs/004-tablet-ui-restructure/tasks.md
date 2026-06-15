---
description: "Task list for Tablet UI Restructure (Multi-Screen Landscape Navigation)"
---

# Tasks: Tablet UI Restructure (Multi-Screen Landscape Navigation)

**Input**: Design documents from `specs/004-tablet-ui-restructure/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/ui-shell.md](./contracts/ui-shell.md),
[contracts/preview-selectors.md](./contracts/preview-selectors.md)

**Tests**: Included **only** where the plan/constitution require them — unit tests for the pure
`engine/preview.ts` selectors (derived math; Constitution IV) and the updated smoke test. No
exhaustive per-component UI tests are generated (not requested).

**Organization**: Tasks are grouped by user story. US1 (P1) is the MVP. The shared landscape
**shell skeleton** is Foundational (blocks all stories). All paths are repository-relative.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different file, no dependency on an incomplete task)
- **[Story]**: US1–US5 (Setup/Foundational/Polish carry no story label)

## Path Conventions

Single-project web app: `src/` and `tests/` at the repository root (per
[plan.md](./plan.md) → Project Structure).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm a green baseline and create the new UI folder before restructuring.

- [X] T001 Verify a clean baseline — run `npm run typecheck`, `npm run lint`, and `npm run test`
  (all green) — and create the `src/ui/screens/` directory for the new screen modules.

---

## Phase 2: Foundational (Landscape Shell Skeleton — BLOCKS all user stories)

**Purpose**: Build the shared landscape app shell (top bar + icon nav + screen router) that every
screen plugs into. The app keeps running at this checkpoint: `home` renders the existing
`CombatView` (Punch stays alive) and the existing Export/Import/Reset are **temporarily** retained
until US2 relocates them to the gear.

**⚠️ CRITICAL**: No user-story screen work begins until this phase is complete.

- [X] T002 Define the `Screen` union (`"home" | "tower" | "stats"`) and the static nav-item config
  (screen, label, icon) in `src/ui/screens/types.ts` (per [data-model.md](./data-model.md) §A).
- [X] T003 [P] Create the icon navigation `NavRail` in `src/ui/components/NavRail.tsx` — Home /
  Tower / Stats buttons, active item gets `aria-current="page"`, keyboard-operable, decorative
  icons `aria-hidden` (per [contracts/ui-shell.md](./contracts/ui-shell.md) §A/§B).
- [X] T004 [P] Add the shell layout to `src/ui/styles.css` — landscape CSS-Grid frame (top bar /
  nav rail / screen area), reusing feature-002 sketch tokens, plus a landscape-only media query
  with a **"rotate your device"** hint and a `prefers-reduced-motion` base (FR-001, FR-025,
  FR-029).
- [X] T005 Restructure `src/ui/App.tsx` into the landscape shell — top bar (existing
  `SpiritStonesCounter`), mount `NavRail`, ephemeral `useState<Screen>("home")` router; route
  `home` → content embedding the existing `CombatView` (keeps Punch working), `tower`/`stats` →
  temporary placeholders; remove the old vertical 3-panel layout; **temporarily retain**
  Export/Import/Reset (relocated in US2). Depends on T002, T003.
- [X] T006 Update `tests/smoke/app.test.tsx` to the shell skeleton — assert the `Infinity Tower`
  title, the `Spirit Stones` label, the Home/Tower/Stats nav buttons, and that `Combat` + `Punch`
  render on the default screen; keep the suite green. Depends on T005.

**Checkpoint**: Landscape shell runs; nav switches screens; combat and all save actions still work.

---

## Phase 3: User Story 1 - Landscape shell with Home (compact stats + mob fighter) (Priority: P1) 🎯 MVP

**Goal**: The default **Home** screen pairs a **compact player-status strip** (level/HP/MP) with
the **mob-fighter** (current enemy + Punch), visible without vertical scrolling.

**Independent Test**: Load on a landscape viewport → Home shows the compact status beside the
fighter; punching applies the existing damage/counter/defeat→next-enemy behavior with no scroll.

- [X] T007 [P] [US1] Create `CompactPlayerStatus` in `src/ui/components/CompactPlayerStatus.tsx` —
  level, HP, MP projected from `PlayerState` + `deriveStats()` (display-only via `formatInt`/
  `formatPair`), a strict subset of the full sheet (FR-006, FR-023; [data-model.md](./data-model.md) §B).
- [X] T008 [US1] Create `HomeScreen` in `src/ui/screens/HomeScreen.tsx` — `CompactPlayerStatus`
  beside the existing `CombatView`, with a "choose a zone" prompt when there is no enemy (FR-007,
  FR-008) — and route `home` → `HomeScreen` in `src/ui/App.tsx` (replacing the T005 placeholder).
  Depends on T007.
- [X] T009 [US1] Add Home layout styles (compact strip beside the fighter; no vertical scroll on a
  landscape viewport) to `src/ui/styles.css` (SC-001).
- [X] T010 [US1] Extend `tests/smoke/app.test.tsx` — Home (default) shows the compact status +
  `Combat` + `Punch`; clicking `Punch` advances the fight (enemy HP decreases / next enemy appears)
  in the `Combat` region. Depends on T008.

**Checkpoint**: US1 is the MVP play view — shell + Home fully functional and independently testable.

---

## Phase 4: User Story 2 - Settings menu behind a top-right gear (Priority: P2)

**Goal**: Export / Import / Reset live behind a **gear** in the top-right; the bottom button row is
gone.

**Independent Test**: Click the gear → menu with Export/Import/Reset; Export reveals the code,
Import loads (graceful error on bad input), Reset confirms before wiping; Escape closes and returns
focus; no persistent bottom bar.

- [X] T011 [P] [US2] Create `SettingsMenu` in `src/ui/components/SettingsMenu.tsx` — Export
  (`store.exportSave`), Import (`store.importSave`, graceful failure), Reset (`{ type: "reset" }`
  after `window.confirm`); focus-trapped while open; Escape / outside-click closes and returns focus
  to the trigger (FR-010, FR-012, FR-028; [contracts/ui-shell.md](./contracts/ui-shell.md) §A).
- [X] T012 [US2] Add the **gear** button to the top bar in `src/ui/App.tsx`, wire open/close state,
  render `SettingsMenu`, and **remove** the temporary Export/Import/Reset footer retained in T005
  (FR-009, FR-011). Depends on T011.
- [X] T013 [US2] Add gear + settings-popover styles to `src/ui/styles.css` (reduced-motion aware).

**Checkpoint**: Export/Import/Reset reachable only via the gear; no bottom bar (US1 still works).

---

## Phase 5: User Story 3 - Tower screen: floors/zones with defeated & remaining (Priority: P2)

**Goal**: A **Tower** screen lists floors/zones (locked/current/cleared) and shows per-zone
**enemies defeated / remaining**; selecting an unlocked zone moves the fight there.

**Independent Test**: Open Tower → floors/zones render with correct states + a defeated/remaining
count per zone; selecting an unlocked zone moves to its first enemy; locked zones are
non-selectable; switching screens mid-fight preserves the fight.

- [X] T014 [US3] Create `src/engine/preview.ts` (new pure, read-only module) with `zoneProgress()`
  plus its result types, per [contracts/preview-selectors.md](./contracts/preview-selectors.md)
  (cleared → N/N; current zone → `position.enemyIndex`; else 0). No mutation, no `Date.now()`/DOM.
- [X] T015 [P] [US3] Create `tests/unit/preview.test.ts` covering `zoneProgress` invariants —
  cleared/current/other-zone cases and `defeated + remaining === total` (contract P3). Depends on T014.
- [X] T016 [P] [US3] Create `TowerScreen` in `src/ui/screens/TowerScreen.tsx` (reusing/refactoring
  `TowerMap`) — floors/zones with locked/current/cleared states, per-zone defeated/remaining via
  `zoneProgress()`, select unlocked zone → `{ type: "selectZone" }`, Ascend → `{ type: "ascend" }`
  (FR-013–FR-016) — and route `tower` → `TowerScreen` in `src/ui/App.tsx`. Depends on T014.
- [X] T017 [US3] Add Tower screen styles (floor/zone grid, locked/current/cleared treatment,
  per-zone counts) to `src/ui/styles.css`. Depends on T016.

**Checkpoint**: Tower screen shows every zone with counts; selection + ascension work; fight state
survives screen switches (US1/US2 still work).

---

## Phase 6: User Story 4 - Zone preview: recommended stats, average drop & enemy roster (Priority: P2)

**Goal**: Hovering / focusing / tapping a zone previews **recommended target stats**, **average
drop**, and the **enemy roster** (min–max stats) — deterministic and consistent with combat.

**Independent Test**: Hover/focus/tap a zone → preview shows recommended ATK/DEF/HP, avg XP +
Spirit Stones, and per-enemy-type min–max stats; identical on re-preview; matches what fighting the
zone awards; works for locked zones.

- [X] T018 [US4] Extend `src/engine/preview.ts` with `zoneEnemyRoster()`, `zoneAverageDrop()`,
  `zoneRecommendedStats()`, and the `zonePreview()` aggregate (reusing `enemyEffectiveStats`,
  `enemyXp`, `stonesDrop`, `damage`; advisory `TARGET_HITS`/`SURVIVE_HITS`), per
  [contracts/preview-selectors.md](./contracts/preview-selectors.md).
- [X] T019 [P] [US4] Extend `tests/unit/preview.test.ts` — determinism, `avgXp`/`avgStones` equal
  the mean of the reward formulas, recommended-stat closed forms, roster min ≤ max and
  `Σ count === enemies.length` (contract P1, P2, P4, P5, P7). Depends on T018.
- [X] T020 [P] [US4] Create `ZonePreview` in `src/ui/components/ZonePreview.tsx` — renders
  recommended stats + average drop + enemy roster from `zonePreview()` (display-only formatting);
  usable for locked zones (FR-017, FR-018). Depends on T018.
- [X] T021 [US4] Wire `ZonePreview` into `src/ui/screens/TowerScreen.tsx` on zone hover **and**
  focus **and** tap (DOM-rendered, `aria-describedby`; not hover-only) (FR-020, FR-028). Depends on
  T020.
- [X] T022 [US4] Add zone-preview popover styles to `src/ui/styles.css` (reduced-motion aware).
  Depends on T021.

**Checkpoint**: Zone preview works across hover/focus/tap, is deterministic, and matches combat
(US1–US3 still work).

---

## Phase 7: User Story 5 - Stats screen: full character sheet + resource summary (Priority: P2)

**Goal**: A **Stats** screen shows the **full** character sheet (allocation included) plus a
read-only **resource summary** (Spirit Stones + totals). No separate Inventory.

**Independent Test**: Open Stats → full sheet + resource summary; allocate a point → derived stats
update per formulas; every stat also on Home agrees with Stats.

- [X] T023 [P] [US5] Create `ResourceSummary` in `src/ui/components/ResourceSummary.tsx` — read-only
  Spirit Stones balance + lifetime totals from `state.spiritStones` / `state.stats` (FR-024;
  [data-model.md](./data-model.md) §B).
- [X] T024 [US5] Create `StatsScreen` in `src/ui/screens/StatsScreen.tsx` — full `CharacterPanel`
  (with `AttributeAllocator`) + `ResourceSummary` (FR-021, FR-022) — and route `stats` →
  `StatsScreen` in `src/ui/App.tsx`. Depends on T023.
- [X] T025 [US5] Add Stats screen styles (full sheet + resource summary layout) to
  `src/ui/styles.css`. Depends on T024.
- [X] T026 [US5] Finalize `tests/smoke/app.test.tsx` — navigate Home → Stats (click the `Stats` nav
  button), assert the full `Character` sheet renders and XP increases after a `Punch`, and that a
  compact Home value agrees with its Stats counterpart (FR-023, SC-006). Depends on T024.

**Checkpoint**: Full sheet + resource summary on Stats; Home is a consistent subset; no Inventory
destination. All five stories work independently.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Cross-screen quality, accessibility, and zero-regression verification.

- [X] T027 [P] Accessibility pass across all screens — keyboard operability + visible focus for nav,
  gear/settings, zone selection, Punch, and the allocator; correct `aria-current`; decorative icons
  `aria-hidden`; reduced-motion honored (per [contracts/ui-shell.md](./contracts/ui-shell.md) §B;
  FR-028, FR-029).
- [X] T028 [P] Verify big-number formatting on every screen uses `formatInt`/`formatDecimal` and
  never clips/`NaN`/`Infinity` at ≥ 1e12 (FR-026, SC-011).
- [X] T029 Save-compatibility & regression check — export a pre-restructure save and import it after
  the change (no migration, no data loss); confirm **no** edits under `src/content/`,
  `src/state/store.ts`, `src/engine/save/`, `src/lib/`, or any existing `src/engine/*` file (only
  `src/engine/preview.ts` is added), and the save `version` is still `2` (FR-027, SC-007, SC-008).
- [X] T030 Run the [quickstart.md](./quickstart.md) scenarios 1–6 and automated checks
  (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`) — all green.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (P1)** → no dependencies.
- **Foundational (P2)** → after Setup; **blocks all user stories** (the shell every screen uses).
- **User Stories (P3–P7)** → all require Foundational. **US1 is the MVP.** US2, US3, and US5 are
  independent of one another (each plugs a screen/feature into the shell). **US4 depends on US3**
  (it extends `engine/preview.ts` and the Tower screen). Recommended order: US1 → US2 → US3 → US4
  → US5 (priority + the US3→US4 dependency).
- **Polish (P8)** → after all targeted stories.

### Within each story

- `engine/preview.ts` selectors before the screens/components that consume them, and before their
  tests (TS imports must resolve).
- Components before the screen that composes them; screen wiring before its styles.

### Parallel opportunities

- **Foundational**: T003 (`NavRail`) and T004 (`styles.css` shell) can run in parallel after T002.
- **US1**: T007 (`CompactPlayerStatus`) ∥ other prep before T008 wires Home.
- **US3**: after T014, T015 (tests) ∥ T016 (`TowerScreen`) — different files.
- **US4**: after T018, T019 (tests) ∥ T020 (`ZonePreview`) — different files.
- **US5**: T023 (`ResourceSummary`) before T024 wires the screen.
- **Polish**: T027 ∥ T028.
- Same-file note: tasks editing `src/ui/App.tsx` (T005, T008, T012, T016, T024) and
  `src/ui/styles.css` (T004, T009, T013, T017, T022, T025) are **sequential** (never marked [P]
  against each other).

---

## Implementation Strategy

### MVP first (US1 only)

1. Phase 1 (Setup) → 2. Phase 2 (Foundational shell) → 3. Phase 3 (US1 Home).
4. **STOP & VALIDATE**: landscape shell + Home play view, suite green. 5. Demo the MVP.

### Incremental delivery

1. Setup + Foundational → shell ready.
2. **US1** → landscape Home (MVP) → demo.
3. **US2** → settings gear (bottom bar gone) → demo.
4. **US3** → Tower screen with per-zone counts → demo.
5. **US4** → zone preview (recommended stats / avg drop / roster) → demo.
6. **US5** → Stats screen + resource summary → demo.
7. **Polish** → a11y, number-format, save-compat, quickstart.

Each story keeps the prior ones working; every checkpoint stays green and save-compatible (no
migration; the engine/content/state/save code is untouched except the additive
`src/engine/preview.ts`).

---

## Task Summary

- **Total tasks**: 30 (T001–T030)
- **Setup**: 1 · **Foundational**: 5 · **US1**: 4 · **US2**: 3 · **US3**: 4 · **US4**: 5 ·
  **US5**: 4 · **Polish**: 4
- **MVP scope**: Setup + Foundational + **US1** (T001–T010)
- **Test tasks**: T006/T010/T026 (smoke) + T015/T019 (pure preview selectors)
