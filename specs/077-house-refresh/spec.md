# Feature Specification: Built House Appears Without Page Refresh (Item 77)

**Feature Branch**: `HOT5/077-house-refresh-fix` (specify step only; no implementation, no PR in this step)

**Created**: 2026-12-24

**Status**: Draft

**Input**: Owner report — building a house does not appear in the village view until the page is refreshed. Diagnose from `src/ui/components/VillageView.tsx`, `src/ui/components/VillagePanel.tsx`, `src/ui/screens/MineScreen.tsx`, `src/state/store.ts`, `src/engine/power.ts`. Write spec + requirements checklist only; do not implement.

## Background

Verified against this branch (merge of village feature PR #67 and PixiJS skills PR #68):

- **State path is correct.** `VillagePanel` dispatches `buyHouse` (`src/ui/components/VillagePanel.tsx:43`); the store reduces it via `buyHouse` in `src/engine/power.ts:527-541`, which increments `houseCount` and returns a new state object; `dispatch` emits to subscribers only when the state reference changes (`src/state/store.ts:85-89`). `villageView` (`power.ts:581-595`) derives `houses` from `houseCount`. `VillagePanel` re-renders on every store change via `useSyncExternalStore` and correctly shows the new house count and next price. The bug is therefore not in the engine, store, or panel.
- **The view subscribes, but redraws stale data.** `VillageView` also subscribes with `useSyncExternalStore` (`src/ui/components/VillageView.tsx:22`) and computes a `signature` from `houses`, `litHouses`, job counts, and population (`:134`). An effect without a dependency array calls `drawRef.current?.()` whenever the signature changes (`:136-141`). That part works.
- **Root cause: stale closure in the Pixi draw function.** The `draw` function is created once inside the mount-only Pixi `useEffect` (`:29-132`, dependency array `[]`) and closes over the `village` value computed on the **first render** (`:26`). Every later redraw via `drawRef.current?.()` re-runs the same closure, so the house loop (`:81-88`) still iterates the first render's `village.houses` / `village.litHouses`, and the villager/job rebuild (`:89-102`) likewise uses the first render's counts. The ticker (`:106-123`) reads fresh state via `store.getState()`, which is why animation/smoke still respond — only the static scene is frozen. A page refresh remounts the component, so the first render sees the current `houseCount` and the house appears. The same staleness also affects a purchase made while the async Pixi import is still in flight: the signature effect marks the new signature as seen while `drawRef` is still null, and the initial `draw()` then renders the captured first-render snapshot.
- **Ruled out:** save/load round-trip overwriting (no save is written on purchase; the panel shows the purchase immediately, so state is intact), missing subscription (both components use `useSyncExternalStore` on the same store), and a missing redraw trigger (the signature effect does fire). The defect is purely that the redraw reads a captured snapshot instead of current state.
- **Scope of the same defect:** any scene element derived from `village` — houses, lit windows, villager counts and positions — is stale after the first render, not just houses. Assignment clicks inside the canvas read fresh state (`:61-62`), so job changes via canvas clicks also fail to re-render until refresh.

## User Scenarios & Testing

### User Story 1 — A bought house appears immediately (Priority: P1)

The player buys a house from the Village panel. The house appears in the village view right away, without a page refresh, and the panel and view agree on the house count.

**Why this priority**: this is the reported bug. Until it is fixed, every purchase looks broken even though the purchase itself succeeds.

**Independent Test**: mount the village view with a seeded state (0 houses), buy a house through the store, and assert the rendered scene includes one house and the accessible label reports 1 house — without remounting. Then buy a second house and assert two houses are shown. Delivers the fix on its own.

**Acceptance Scenarios**:

1. **Given** 0 houses shown, **When** the player buys a house, **Then** one house appears in the view without a page refresh.
2. **Given** 1 house shown, **When** the player buys a second house, **Then** two houses are shown and the panel and view both report 2.
3. **Given** the player buys a house while the view is still loading, **When** loading finishes, **Then** the first rendered scene already includes the bought house.
4. **Given** a house is bought, **When** the player buys another house and then refreshes the page, **Then** the count after refresh equals the count before refresh (no double-counting, no loss).

### User Story 2 — The whole scene stays current, not just houses (Priority: P1)

After any state change — assigning villagers, population growth, houses lighting or going dark with power — the scene reflects the current state without a refresh.

**Why this priority**: the same stale snapshot freezes villager counts and lit windows; fixing only the house loop would leave the view lying about jobs and power.

**Independent Test**: with the view mounted, assign a villager to a job and assert the scene shows one more villager at that job's building; change spare power so a house lights and assert its window lights. No remount in either case.

**Acceptance Scenarios**:

1. **Given** all villagers idle, **When** one is assigned as a stoker, **Then** the view shows a villager at the engine house without a refresh.
2. **Given** a house built but unlit, **When** spare power becomes available, **Then** the house's window lights without a refresh.
3. **Given** a villager is assigned by clicking a building in the view, **When** the assignment is accepted, **Then** the view updates to show the villager at that building without a refresh.

### User Story 3 — No regression in what already works (Priority: P2)

Purchasing, pricing, population, and the fallback view behave exactly as before; a refresh remains a valid way to see the same state.

**Why this priority**: the fix touches only how the scene reads state at draw time; game rules and persistence must not move.

**Independent Test**: engine tests for `buyHouse` (price, cap, insufficient funds) pass unchanged; the fallback view (when Pixi fails to load) still reports current counts from fresh state.

**Acceptance Scenarios**:

1. **Given** the player cannot afford the next house, **When** they attempt to buy, **Then** nothing is spent and the view is unchanged.
2. **Given** the maximum houses are built, **When** the player attempts another purchase, **Then** the house count stays at the maximum.
3. **Given** the canvas fails to load, **When** the player buys a house, **Then** the fallback text reports the new house count.

### Edge Cases

- **Purchase during initial load**: buying before the canvas finishes mounting must not be lost — the first scene must include it (see Story 1, scenario 3).
- **Rapid successive purchases**: buying two houses in quick succession must show both; the redraw must not skip the intermediate state in a way that leaves the final count wrong.
- **Unchanged signature**: a store change that does not alter houses, lit houses, job counts, or population must not needlessly rebuild the scene (existing signature guard behaviour preserved).
- **Lit-house changes only**: a power change that flips `litHouses` without changing `houses` must still redraw (the signature already includes `litHouses`).
- **No combat, no save change**: no HP/enemy/attack/defence language; no save-version bump or migration — this is a presentation-only fix. `CURRENT_SAVE_VERSION` is unchanged.
- **Determinism**: the fix must not introduce `Math.random()` or `Date.now()` into the engine; reading current state at draw time is presentation behaviour only.

## Requirements

### Functional Requirements

- **FR-001**: The village view MUST render the current house count on every state change, without requiring a page refresh or component remount.
- **FR-002**: Every redraw of the scene MUST be based on the state current at the moment of drawing, not on state captured when the view first mounted.
- **FR-003**: The first rendered scene (after the canvas finishes loading) MUST reflect all purchases made before loading completed.
- **FR-004**: Villager counts, job placement, and lit-house rendering MUST update without a refresh when assignments, population, or spare power change.
- **FR-005**: The existing signature guard MUST be preserved: a redraw is triggered only when houses, lit houses, job counts, or population change.
- **FR-006**: The accessible label and fallback view MUST continue to report current counts from fresh state.
- **FR-007**: Purchase rules (price growth, maximum houses, insufficient-funds rejection) MUST be unchanged.
- **FR-008**: The fix MUST NOT change the save schema, save version, or engine determinism rules.

### Key Entities

- **House count**: derived from `houseCount` in the power slice; already persisted and correctly updated by `buyHouse`. No new data.
- **Scene snapshot**: the set of values the canvas draws (houses, lit houses, job counts, population). Currently captured once at mount; after the fix it is read fresh at each draw. Presentation only — no persistence.

## Success Criteria

### Measurable Outcomes

- **SC-001**: In 100% of tested purchases (first house through maximum), the new house is visible in the view before any page refresh.
- **SC-002**: After buying a house, the view's reported house count equals the panel's reported house count in every tested sequence, including rapid successive purchases.
- **SC-003**: Job assignments and lit-house changes are reflected in the view without a refresh in all tested scenarios.
- **SC-004**: All pre-existing tests pass unchanged; no new engine, save, or content behaviour is introduced.

## Assumptions

- The reported behaviour is as diagnosed in Background: engine, store, and panel are correct; the defect is the stale closure in the Pixi draw function. If implementation finds a second cause, it must be recorded in the plan before fixing.
- The fix is presentation-only and belongs in the village view component; no engine, store, content, or save changes are expected.
- A redraw on signature change is sufficient; continuous per-frame re-reading of the scene is not required (the ticker already reads fresh state for animation).
- Tests use the existing Vitest setup (`npm run test`); npm only, no pnpm.
- This step is specify only: no implementation, no commit, no PR.
