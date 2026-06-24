---
description: "Task list for Responsive UI Redesign (017)"
---

# Tasks: Responsive UI Redesign

**Input**: Design documents from `/specs/017-responsive-ui-redesign/`

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ (`viewport-scaling.md`, `ui-controls.md`) ✅, quickstart.md ✅

**Tests**: Included. The plan, contracts (`viewport-scaling.md` §4), and quickstart explicitly require unit tests for the parameterized `fitScale` + preference parse/validate/fallback, and keeping the existing smoke/UI tests green. Visual fit/immediacy/persistence are validated manually (jsdom has no layout engine — research R7).

**Organization**: Tasks are grouped by user story. US1 and US2 are co-critical **P1** (together the minimum releasable state); US3 is **P2** polish. Each story is independently testable.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 (omitted for Setup, Foundational, and Polish)
- All paths are repo-relative.

## Path Conventions

Single web application (existing 4-layer `content → engine → state → ui`). All work is confined to `src/ui/` + `src/lib/viewport.ts` + `tests/`. **`engine/`, `content/`, `state/`, and the versioned save are untouched** (plan Structure Decision; Constitution V/XI).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish a clean, no-regression baseline before any change.

- [X] T001 Establish baseline on branch `017-responsive-ui-redesign`: run `npm install`, then `npm run typecheck`, `npm run lint`, `npm run test` and confirm all green (records the no-regression starting point — SC-009).
- [X] T002 [P] Record the dependency baseline from `package.json` / `package-lock.json` so the final review can assert **no dependency was added** (icons are inline SVG; Principle X rung 4, plan Technical Context).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Clear the mandatory design gate that all player-facing work depends on.

**⚠️ CRITICAL GATE**: No component or CSS task may begin until this phase is complete.

- [X] T003 🚧 **PREREQUISITE GATE (Constitution Principle XII / FR-021)** — Run the `/frontend-design` (impeccable) skill for this feature and capture its **binding** design direction in `specs/017-responsive-ui-redesign/design-notes.md`: the exact nav + primary-action icon glyphs, the spacing/density scale, the primary-vs-secondary emphasis treatment, and any visual-hierarchy changes — all while preserving the hand-drawn "sketch" identity. This output is the single source of truth for every icon/CSS/component decision below. **NO component or CSS task (T008–T010, T012–T023) may start until this completes.** (FR-021, plan §Constitution Check XII, research R6, contracts/ui-controls.md §6)

**Checkpoint**: Design direction is settled and binding — player-facing implementation may begin.

> **Gate scope note**: T003 blocks all **component/CSS** work. The pure `src/lib/viewport.ts` logic and its unit test (T004–T007) are not component/CSS and may proceed after Setup independently of the gate (plan defers only *visual* decisions to the skill) — but they remain part of US1's slice.

---

## Phase 3: User Story 1 — Choose UI Size with Proportional Scaling (Priority: P1) 🎯 MVP

**Goal**: The player switches the interface between Small (960×540) / Default (1280×720) / Large (1600×900) from Settings; every element scales by one uniform proportion (0.75× / 1.0× / 1.25×); the choice persists across reloads; gameplay state is untouched.

**Independent Test**: Open Settings, switch between the three sizes — confirm the interface visibly grows/shrinks each time with identical composition and no distortion; reload and confirm the last-chosen size is still active.

### Tests for User Story 1 (write first; confirm they fail before implementing)

- [X] T004 [P] [US1] Extend `tests/unit/viewport.test.ts` per contracts/viewport-scaling.md §4: existing no-factor cases stay green; parameterized `fitScale(w,h,factor)` is pixel-exact at native (`1.0`/`1.25`/`0.75`), governed by `min` when the window is smaller than the preset (FR-007) and on non-16:9 windows; preset-table integrity (3 entries, each 16:9, `factor === width/1280`); `loadUISize()` / `resolveUISizePreset()` fallback (valid id → that id; `null`/absent → `"default"`; unknown/legacy string → `"default"`).

### Implementation for User Story 1

- [X] T005 [US1] In `src/lib/viewport.ts`, generalize `fitScale` to `fitScale(winW, winH, factor = 1)` returning `Math.min(factor, winW / STAGE_WIDTH, winH / STAGE_HEIGHT)` — keep `STAGE_WIDTH`/`STAGE_HEIGHT` at `1280`/`720`; the default `factor = 1` preserves feature-008 behavior byte-for-byte (research R1, contract §2).
- [X] T006 [US1] In `src/lib/viewport.ts`, add the preset table: `UISizePresetId` (`"small" | "default" | "large"`), `UISizePreset` interface, `UI_SIZE_PRESETS` (ordered small/default/large with `factor` 0.75/1.0/1.25 and design dims 960×540 / 1280×720 / 1600×900), and `DEFAULT_UI_SIZE = "default"` (data-model Entity 1, contract §1).
- [X] T007 [US1] In `src/lib/viewport.ts`, add the thin persistence helpers `loadUISize()`, `saveUISize(id)`, `resolveUISizePreset(id)` using `localStorage` key `infinity-tower/ui-size`; never throw to the UI; fallback chain → `"default"` on absent/unknown/unavailable storage (data-model Entity 2, contract §3, FR-008/009/010). Must **not** read or write `infinity-tower/save`.
- [X] T008 [US1] In `src/ui/App.tsx`, add `uiSize` React state initialized from `loadUISize()`; add it (its `factor`) as a dependency of the `--stage-scale` `useLayoutEffect` and pass `factor` into `fitScale(...)` so the scale recomputes immediately on change **and** on first paint (no flash of the default; FR-005/008, research R4, contract §1 Startup). Depends on T005–T007.
- [X] T009 [US1] In `src/ui/App.tsx`, add the UI-size control to the existing inline Settings overlay: three options in order — `Small (960×540)`, `Default (1280×720)`, `Large (1600×900)` — as a labelled `radiogroup` with the active option indicated to assistive tech; `onChange` sets `uiSize` state and calls `saveUISize(id)`. **Presentation-only**: dispatches no gameplay `Action` and never mutates the store/countdown (FR-002/006, SC-005, contract §1). Depends on T008; visual treatment per T003.
- [X] T010 [US1] In `src/ui/styles.css`, style the UI-size control per the T003 design direction (active-state emphasis, spacing/grouping) and confirm it fits fully within the Settings overlay at the 1280×720 surface (FR-012). Depends on T003, T009.

**Checkpoint**: US1 is fully functional — sizes switch immediately, scale uniformly, and persist; gameplay is unaffected. This is the shippable MVP.

---

## Phase 4: User Story 2 — Everything Fits the Screen at Every Size (Priority: P1)

**Goal**: On every screen (Mine, Inventory, Equipment, Market) and in the Settings overlay, all content is fully contained within the stage at every size — no clipping, no overflow, no scrolling to reach a control.

**Independent Test**: Visit each of the four screens and open the Settings overlay; confirm every control and every piece of information is fully visible and reachable without scrolling or clipping (verified at the 1280×720 surface, which — per research R2 — guarantees the same at Small and Large; spot-check all three).

> Because all three presets are the *same* surface scaled uniformly (research R2), US2 is a **one-time overflow audit + fixes at the 1280×720 design surface**; the presets introduce no new overflow by construction.

- [X] T011 [US2] Audit overflow at the 1280×720 design surface across all four screens and the Settings overlay; record each clipping / overflow / below-the-fold / scroll finding in `specs/017-responsive-ui-redesign/design-notes.md`. Prioritize the known fit-risk surfaces (contracts/ui-controls.md §4): Equipment full pickaxe ladder (`src/ui/components/ToolPanel.tsx`, `src/ui/screens/EquipmentScreen.tsx`), Mine Depleted indicator (`src/ui/components/VeinPanel.tsx`, `src/ui/screens/MineScreen.tsx`), Market Sell All + countdown (`src/ui/components/MarketPanel.tsx`, `src/ui/screens/MarketScreen.tsx`), Inventory rows (`src/ui/components/Inventory.tsx`, `src/ui/screens/InventoryScreen.tsx`), and the Settings overlay **with the new size control added** (`src/ui/App.tsx`). Depends on T003 (density scale) and T009/T010 (control present). Gates T012–T016.
- [X] T012 [P] [US2] Fix Equipment overflow so the **full** pickaxe ladder and every Buy/Equipped control fit without scrolling — `src/ui/components/ToolPanel.tsx` / `src/ui/screens/EquipmentScreen.tsx` (per the T003 density scale). (FR-011/012)
- [X] T013 [P] [US2] Ensure the Mine Depleted indicator and all vein info are fully within bounds and operable — `src/ui/components/VeinPanel.tsx` / `src/ui/screens/MineScreen.tsx`. (FR-011/012)
- [X] T014 [P] [US2] Ensure Market per-channel prices, the countdown, and the Sell All button all fit and Sell All is reachable — `src/ui/components/MarketPanel.tsx` / `src/ui/screens/MarketScreen.tsx`. (FR-011/012)
- [X] T015 [P] [US2] Ensure all Inventory channel rows fit without scrolling — `src/ui/components/Inventory.tsx` / `src/ui/screens/InventoryScreen.tsx`. (FR-011)
- [X] T016 [US2] Ensure the Settings overlay (export / import / reset / close **and** the new UI-size control) is fully visible within the stage — `src/ui/App.tsx` / `src/ui/styles.css`. (FR-012). Sequential (shares `styles.css`).
- [X] T017 [US2] Manually verify fit at the Default surface for all four screens + Settings overlay (zero clip / overflow / scroll, legible non-overlapping text), then spot-check Small and Large and a window smaller than the preset (uniform scale-down) per quickstart.md §US2. (FR-011/012/013, FR-007, SC-002/008)

**Checkpoint**: US1 + US2 together are the minimum releasable state — every control is reachable and operable at all three sizes.

---

## Phase 5: User Story 3 — Friendlier UX with Icons (Priority: P2)

**Goal**: Navigation entries and primary actions carry recognizable inline-SVG icons, primary actions are emphasized over secondary ones, the sketch identity and all existing functionality are preserved, and every icon-only control exposes an accessible name.

**Independent Test**: Inspect the sidebar and each screen's primary action — confirm each nav entry and each primary action shows a meaningful icon, icon-only controls expose an accessible name, and the sketch aesthetic and all prior functionality are intact.

> Icons are inline SVG (stroke-based, `currentColor`) matching the existing gear icon — **no new dependency, no icon font, no raster assets** (research R5). This revisits feature 014's "text-only labels" decision (FR-014 overrides). Exact glyphs come from T003.

### Implementation for User Story 3

- [X] T018 [P] [US3] Add inline-SVG icons to the four sidebar nav entries (Mine, Inventory, Equipment, Market) — `src/ui/components/Sidebar.tsx`. Icon **+** visible label (not icon-only), so icons are `aria-hidden="true"` and the accessible name stays the label text; preserve the active affordance (`nav-rail__item--active`) and `aria-current="page"`. The smoke test `getByRole("button", { name: "Mine" })` (etc.) MUST stay green. Glyphs per T003. (FR-014, SC-007, contract §2)
- [X] T019 [P] [US3] Add a recognizable icon + primary emphasis to the Mine/swing action — `src/ui/components/SwingButton.tsx`; if it becomes icon-only, add an `aria-label` describing the action. (FR-015/016)
- [X] T020 [P] [US3] Add an icon + emphasis to the Equipment Buy/upgrade primary action — `src/ui/components/ToolPanel.tsx`; preserve the existing accessible name. (FR-015/016)
- [X] T021 [P] [US3] Add an icon + emphasis to the Market Sell All primary action — `src/ui/components/MarketPanel.tsx`; preserve the existing accessible name (keep `tests/unit/ui/MarketPanel.test.tsx` green). (FR-015/016)
- [X] T022 [US3] In `src/ui/styles.css`, apply the T003 primary-vs-secondary emphasis, icon sizing, and spacing tokens; retain the hand-drawn sketch identity (roughen filter, hand-drawn frame, paper palette) and legible contrast at every size (FR-017/018). Sequential after T018–T021 (shared `styles.css`).
- [X] T023 [US3] Verify accessibility & preservation per quickstart.md §US3: every icon-only control exposes an accessible name; icon+label controls keep their text name; no prior screen/control/information removed; sketch identity intact; portrait rotate hint still shows (FR-020). Run the smoke suite to confirm no accessible-name regression. (FR-016/017/019, SC-007/009)

**Checkpoint**: All three user stories are independently functional; the redesign is feature-complete.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all stories.

- [X] T024 [P] Run the full automated suite — `npm run typecheck`, `npm run lint`, `npm run test` — all green, including the new `tests/unit/viewport.test.ts` cases and the unchanged `tests/smoke/app.test.tsx` + `tests/unit/ui/MarketPanel.test.tsx` (SC-009).
- [X] T025 Persistence edge cases per quickstart.md: set `localStorage['infinity-tower/ui-size']` to a bogus value → falls back to Default without error (FR-010); delete the key → Default (FR-009); confirm `localStorage['infinity-tower/save']` is unchanged by any size switch — no new field, no version bump (Constitution V).
- [X] T026 Execute the full `quickstart.md` manual validation in a real desktop browser at all three sizes — immediacy (no reload), uniform proportional scaling with no distortion, no gameplay-state change on switch, persistence across reload, icons + accessible names, and the portrait rotate hint (US1+US2+US3; FR-003/004/005/006/020, SC-001–SC-010).
- [X] T027 Run `/ponytail-debt` to harvest and resolve all `ponytail:` comments, and confirm `package.json` / `package-lock.json` are unchanged vs. the T002 baseline — **zero new dependencies** (Principle X).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2 / T003 gate)**: Depends on Setup. **Blocks all component/CSS tasks** (T008–T010, T012–T023). Does **not** block the pure `lib/viewport.ts` logic + test (T004–T007).
- **US1 (Phase 3)**: Pure logic (T004–T007) after Setup; UI wiring (T008–T010) after T003 + the pure logic.
- **US2 (Phase 4)**: After T003 and after the size control exists (T009–T010, so the overlay audit includes it). Independently testable at Default.
- **US3 (Phase 5)**: After T003. Independent of US1/US2.
- **Polish (Phase 6)**: After all desired stories are complete.

### User Story Dependencies

- **US1 (P1)** — backbone capability; no dependency on other stories.
- **US2 (P1)** — co-critical with US1; its audit assumes the size control is present (T009/T010) but is otherwise independently testable.
- **US3 (P2)** — independent polish; can ship after the P1 pair without blocking them.

### Within Each Story

- US1: test (T004) → `viewport.ts` logic (T005→T006→T007, same file, sequential) → `App.tsx` wiring (T008→T009) → `styles.css` (T010).
- US2: audit (T011) → per-surface fixes (T012–T015 parallel; T016 sequential) → manual verify (T017).
- US3: per-component icons (T018–T021 parallel) → shared `styles.css` emphasis (T022) → verify (T023).

### Parallel Opportunities

- **Setup**: T002 ∥ T001.
- **US2 fixes**: T012, T013, T014, T015 each own distinct component/screen files → parallel. ⚠️ If any fix needs `src/ui/styles.css`, serialize that edit with T016/T022 (shared file).
- **US3 icons**: T018, T019, T020, T021 each own a distinct component file → parallel; T022 (`styles.css`) is sequential after them.
- **Cross-story**: once T003 clears, US1-UI, US2, and US3 can be staffed in parallel by different developers (mind the shared `App.tsx` between T008/T009/T016 and the shared `styles.css` between T010/T016/T022).

---

## Parallel Example: User Story 3 (after T003)

```bash
# Distinct component files — launch the icon tasks together:
Task: "T018 Add inline-SVG nav icons in src/ui/components/Sidebar.tsx"
Task: "T019 Add swing primary-action icon in src/ui/components/SwingButton.tsx"
Task: "T020 Add Buy primary-action icon in src/ui/components/ToolPanel.tsx"
Task: "T021 Add Sell All primary-action icon in src/ui/components/MarketPanel.tsx"
# Then, sequentially: T022 (src/ui/styles.css emphasis) → T023 (a11y/preservation verify)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Setup (T001–T002).
2. Clear the **T003 design gate** (hard prerequisite).
3. Build US1 (T004–T010).
4. **STOP and VALIDATE**: switch sizes, confirm uniform scaling + persistence + untouched gameplay.
5. Ship the MVP.

### Incremental Delivery

1. Setup + Gate → foundation ready.
2. US1 → test → ship (MVP: player-chosen size).
3. US2 → test → ship (fit guaranteed at every size) — the P1 pair is now the minimum releasable state.
4. US3 → test → ship (icons + UX refresh).

### Parallel Team Strategy

After T003 clears: Dev A → US1 UI (T008–T010), Dev B → US2 fixes (T011–T017), Dev C → US3 icons (T018–T023), coordinating edits to the shared `App.tsx` and `styles.css`.

---

## Notes

- **[P]** = different files, no dependencies. Watch the two shared files: `src/ui/App.tsx` (T008/T009/T016) and `src/ui/styles.css` (T010/T016/T022).
- **Hard scope guardrail**: every change stays in `src/ui/` + `src/lib/viewport.ts` + `tests/`. Do **not** touch `engine/`, `content/`, `state/`, or the versioned save (no schema change, no migration — Constitution V/XI).
- The **T003 design gate is non-negotiable** (Principle XII / FR-021): no component or CSS code before it produces the binding direction.
- Default factor `1.0` must reproduce feature-008 behavior exactly so existing players see no change (FR-009, SC-010).
- jsdom has no layout engine — visual fit/immediacy/persistence are manual (quickstart.md); only pure math + fallback logic are unit-tested.
- Commit after each task or logical group; stop at any checkpoint to validate a story independently.
