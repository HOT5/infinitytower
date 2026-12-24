# Tasks: Walking Villagers — Villagers Wander the Village, Count Follows Houses (Item 79)

**Input**: Design documents from `specs/079-walking-villagers/` — `spec.md`, `plan.md`, `checklists/requirements.md` (all boxes checked)

**Prerequisites**: plan.md (required), spec.md (required for user stories). Phase 0/1 artefacts are folded into plan.md (Technical Context, Constitution Check, Research R1–R8, Data Model, Contracts, Test Strategy, Verification) — there is no separate research.md, data-model.md, or quickstart.md for this feature.

**Tests**: Explicitly requested by the plan's Test Strategy (Pixi-mock tests plus pure `walker.ts` tests). Test tasks are listed first within each story phase and must fail before the implementation they cover. Local gates are `npm run typecheck`, `npm run lint`, `npm run build` (npm only, no pnpm). Vitest is CI-only per owner policy — no `npm run test` locally.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Walking is presentational only: no engine, store, content, save, or CSS edits; no save-version bump; no new runtime dependency; no new art assets.

**Scope reminder for every task**: `src/ui/components/walker.ts` (new, pure, no `pixi.js` import) and `src/ui/components/VillageView.tsx` are the only source files touched. Tests live in `tests/unit/ui/walker.test.ts` (new, pure) and `tests/unit/ui/VillageView.test.tsx` (Pixi-mock extension). Do not touch `src/engine/`, `src/state/`, `src/content/`, `src/ui/components/MineScreen.tsx`, `src/ui/components/VillagePanel.tsx`, or any CSS file.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/` and `tests/` at repository root
- Feature branch: `HOT5/079-walking-villagers`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Gates and ground truth that must be settled before any walking code is written.

- [X] T001 Invoke `/frontend-design` (Principle XII, Constitution Check in plan.md) before touching `src/ui/components/VillageView.tsx`; record walking cadence, speed, and pause feel decisions and confirm the plan's tuning (50–70 px/s per-villager trip speed, 1.5–4 s pauses, one frame per 130 ms, 4 px arrival radius, 70% own-anchor preference, ≥40 px minimum target distance)
- [X] T002 Verify the geometry of the 16 direction sheets in `public/assets/village/villagers/{idle,stoker,miner,researcher}-{n,s,e,w}.png` (plan R4): confirm each is a horizontal strip of four 16×16 frames (frame `i` at `frame.x = i * 16`, `frame.y = 0`); if a sheet is a 2×2 grid instead, record the offset formula `(i % 2) * 16, Math.floor(i / 2) * 16` in the frame-offset task (T008) and treat any mis-framed sheet as an asset fix, not a walking feature
- [X] T003 Confirm the no-touch scope in `src/ui/components/VillageView.tsx`: the existing signature guard (`VillageView.tsx:207-214`), building click handling (`VillageView.tsx:79-86`), smoke behaviour, and rectangle fallback paths stay behaviour-identical; no edits to `src/engine/`, `src/state/`, `src/content/`, or save code are planned (FR-006, FR-012)

**Checkpoint**: Design gate cleared and sheet geometry known; implementation may begin.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure walker state machine every user story builds on. This phase creates `src/ui/components/walker.ts` and its pure tests only — no Pixi, no component edits.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Write failing pure tests for direction and frame offset in `tests/unit/ui/walker.test.ts`: `directionFromDelta` returns N/S/E/W for cardinal and diagonal deltas with horizontal winning ties (`|dx| >= |dy|`), and the frame-offset function maps frame index 0–3 to `(i * 16, 0)` for a horizontal strip (or the 2×2 offset recorded in T002)
- [X] T005 [P] Write failing pure tests for walk advance and frame cadence in `tests/unit/ui/walker.test.ts`: `stepWalker` moves position by `speed × deltaMS / 1000` toward the target, arrival within 4 px flips mode to `idle` and starts a fresh pause, frames advance every 130 ms of walking and cycle 0–3, and idle does not advance frames
- [X] T006 [P] Write failing pure tests for target selection in `tests/unit/ui/walker.test.ts`: `pickTarget` prefers the walker's own job anchor 70% of the time, never picks the current target, never picks a point within 40 px of the current position, and idle villagers prefer the campfire and house row over job anchors
- [X] T007 Create the walker record and tuning constants in `src/ui/components/walker.ts` (no `pixi.js` import): `Walker` with `job`, `x`, `y`, `tx`, `ty`, `mode` (`"idle" | "walk"`), `dir` (`"n" | "s" | "e" | "w" | null`), `frame` (0–3), `frameAccum`, `pauseRemaining`, `speed`, and a `node` slot bound by the component; plus the tuning constants from plan.md (speed 50–70 px/s drawn fresh per trip, pause 1.5–4 s drawn fresh per arrival, 130 ms frame cadence, 4 px arrival radius, 70% own-anchor preference, 40 px minimum distance)
- [X] T008 Implement `directionFromDelta(dx, dy)` and the frame-offset function in `src/ui/components/walker.ts`, using the geometry verified in T002
- [X] T009 Implement `pickTarget(walker, points, rng)` in `src/ui/components/walker.ts`: own-anchor preference, never the current target, ≥40 px away, UI-layer randomness only (a caller-supplied or direct `Math.random()` source — never `MiningState.rng`, FR-012)
- [X] T010 Implement `stepWalker(walker, deltaMS, points)` in `src/ui/components/walker.ts`: idle counts down `pauseRemaining` then picks a target and enters `walk`; walk moves at `speed × deltaMS / 1000`, faces the dominant-axis direction, advances frames every 130 ms, and on arrival snaps to the target, enters `idle`, and draws a fresh pause; return the next walker record plus a `directionChanged` flag for the component's texture swap
- [X] T011 Define the wandering-point set in `src/ui/components/walker.ts`: job anchors from `ANCHORS` in `src/ui/components/VillageView.tsx` (stoker 120,130; miner 110,70; researcher 520,130; idle/campfire 320,560), house-row slot centres `60 + (i % 6) * 90 + 30`, `440 + Math.floor(i / 6) * 80 + 22` for `i < houses`, and an open-ground grid every 80 px from 40 to 600 excluding points inside building footprints
- [X] T012 Run the pure tests for `tests/unit/ui/walker.test.ts` in CI and confirm T004–T006 now pass; confirm no `pixi.js` import exists in `src/ui/components/walker.ts`

**Checkpoint**: Foundation ready — the walker state machine is pure, tested, and Pixi-free; user story implementation can now begin.

---

## Phase 3: User Story 1 — Villagers visibly walk around the village (Priority: P1) 🎯 MVP

**Goal**: Villagers leave their anchors, travel between wandering points at a steady delta-driven speed, face their direction of travel with the matching direction sheet, cycle walk frames while moving, and pause briefly at each destination — each with its own pace/pause rhythm.

**Independent Test**: With a seeded state (1 stoker, 1 miner, 1 researcher, 1 idle), all four villagers leave their start points over the next few seconds, change position continuously, and face the direction of travel; production values are unchanged by the motion.

### Tests for User Story 1 (Pixi-mock extension + walking tests)

- [X] T013 [P] Extend the Pixi mock in `tests/unit/ui/VillageView.test.tsx` (plan Test Strategy, mock extension): `FakeApplication.ticker.add` captures callbacks into a list tests can invoke with a fake `{ deltaMS }` argument; add `ticker.stop()` / `ticker.start()` toggling a stopped flag; `destroy()` clears captured state; add minimal `FakeSprite` (records `position.set` calls, `texture` assignment, `scale.set`) and `FakeTexture` (records `frame.x` / `frame.y` mutations and `update()` calls, exposes `source` identity); add `FakeAssets.load` returning a shared fake sheet texture for villager paths and preserving the current rectangle-fallback behaviour for building paths
- [X] T014 [P] Write failing mock tests in `tests/unit/ui/VillageView.test.tsx`: driving the captured ticker moves villager sprite positions over frames (a villager is not fixed at its anchor); walking north assigns the `-n` sheet texture and east/west/south likewise; frames cycle 0–3 while walking and do not churn while paused
- [X] T015 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for per-villager rhythm: two villagers with the same job do not move in lockstep (different trip speeds or pause lengths)

### Implementation for User Story 1

- [X] T016 Move walker state out of `draw()` into an array owned by the effect in `src/ui/components/VillageView.tsx`: each walker record holds a direct `node` reference (the `Sprite` or `Graphics` added to the stage), replacing the order-dependent `app!.stage.children[children.length - villagers.length + villagers.indexOf(v)]` lookup (plan R2)
- [X] T017 Rebind walker nodes on every `draw()` in `src/ui/components/VillageView.tsx`: when the stage is rebuilt, attach the freshly created villager node to the surviving walker record instead of discarding the record
- [X] T018 Replace the ticker body in `src/ui/components/VillageView.tsx` with a `deltaMS`-driven loop over walkers (plan R5): call `stepWalker` per walker with `ticker.deltaMS`, set the bound node's position from the walker record, and delete the `Date.now()` sine bob (`VillageView.tsx:182`) and the per-frame `v.x += (v.tx - v.x) * 0.06` easing
- [X] T019 Bind direction-aware textures in `src/ui/components/VillageView.tsx`: on `directionChanged`, swap `sprite.texture` to a fresh `Texture` built from the target direction's sheet source (`/assets/village/villagers/${job}-${dir}.png`) with `dynamic: true` and a 16×16 `frame` at construction; on frame advance, mutate `frame.x` (via the T008 offset function) then call `texture.update()` (plan R3)
- [X] T020 Spawn new walkers at the campfire position (320, 560) in `src/ui/components/VillageView.tsx` and preserve the rectangle-placeholder fallback for a villager whose sheet fails to load (FR-011); keep smoke behaviour (`VillageView.tsx:190-195`) as-is
- [X] T021 Confirm the T013–T015 mock tests pass in CI and the eight existing tests in `tests/unit/ui/VillageView.test.tsx` still pass unchanged

**Checkpoint**: User Story 1 is fully functional and testable independently — villagers visibly walk with direction-aware frames.

---

## Phase 4: User Story 2 — Walker count follows houses (Priority: P1)

**Goal**: The number of walking villagers equals the current `population` from `villageView` — split by assigned jobs plus idle remainder, exactly as today — so each house raises the walker ceiling by two through the existing beds rule (starter 2 + 2 per house, `bedsPerHouse: 2`), and walkers appear as arrivals settle.

**Independent Test**: Seed states at 0, 1, and 3 houses with populations at their beds caps; the view shows 2, 4, and 8 walking villagers respectively (starter 2 + 2 per house), split by job counts plus idle.

### Tests for User Story 2

- [X] T022 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for count-follows-houses: seeded states at 0, 1, and 3 houses with population at the beds cap (via `settleProducers` in the engine test style or store dispatches) show 2, 4, and 8 walkers respectively, with the job split matching `villageView`
- [X] T023 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for settling and growth: with a house built but population below the beds cap, the walker count equals current `population`, not the beds cap; buying a house keeps existing walkers walking (no scene reset) and a new walker joins from the campfire area

### Implementation for User Story 2

- [X] T024 Reconcile walkers on every `draw()` in `src/ui/components/VillageView.tsx` (plan R8, keyed by job ordinal): for each job, keep the first `n` existing walker records of that job in creation order and drop the rest; spawn new slots at the campfire; derive the job split from `villageView` exactly as `draw()` builds the `jobs` array today (`jobs.length === current.population` by construction — never recompute beds or arrivals in the view, plan R7)
- [X] T025 Confirm the T022–T023 mock tests pass in CI; confirm no engine, store, or save code was edited and no save-version bump was made

**Checkpoint**: User Stories 1 and 2 both work — villagers walk, and the walker count follows houses through population.

---

## Phase 5: User Story 3 — Walking is cosmetic only (Priority: P1)

**Goal**: Assigning a villager changes production on the next tick regardless of walking progress; walking never gates, delays, or modifies any game value, and reassigning a job changes the walker's sprite set and preferred anchor on the next redraw.

**Independent Test**: Assign a villager while watching the view; production for the job changes on the next tick while the villager is still en route.

### Tests for User Story 3

- [X] T026 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx`: reassigning an idle villager to stoker changes stoker production on the next tick before the villager arrives at the engine house, and the walker's sprite set switches to the stoker sheets with the stoker anchor preferred
- [X] T027 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx`: while walkers move, power, lit houses, job counts, and save data read identically to a view without walking; unmounting and remounting produces no save write or state change attributable to walking

### Implementation for User Story 3

- [X] T028 Verify (do not change) that assignment already applies on the next tick independent of animation (`src/ui/components/VillageView.tsx:79-86`) and that the walking layer reads `villageView` / `store.getState()` only — it never dispatches, never writes save data, and never consumes `MiningState.rng` (FR-006, FR-012)
- [X] T029 Confirm the T026–T027 mock tests pass in CI and `tests/unit/mining/village.test.ts` is untouched

**Checkpoint**: All three P1 stories work — walking, count, and the cosmetic guarantee are each independently testable.

---

## Phase 6: User Story 4 — Walking pauses when hidden and stops on unmount (Priority: P2)

**Goal**: Walking pauses while the tab is hidden (no wasted frames, no position jump on return) and stops entirely when the view unmounts, with exactly one animation loop per mounted app instance.

**Independent Test**: Hide the tab for 10 seconds and return — villagers resume from where they were, having advanced no distance during the hidden period. Unmount the view — no ticker or app remains.

### Tests for User Story 4

- [X] T030 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for hidden-tab pause: dispatching `visibilitychange` with `document.hidden` stops the ticker (captured-tick attempts advance no position); becoming visible again restarts it from the pre-hide position with no teleport, and a walker caught mid-walk resumes the same trip
- [X] T031 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for unmount: unmounting destroys the app and removes the `visibilitychange` listener; remounting creates exactly one app with exactly one captured ticker callback

### Implementation for User Story 4

- [X] T032 Register a `visibilitychange` listener inside the effect in `src/ui/components/VillageView.tsx`, after `app` exists (plan R6): on `document.hidden` call `app.ticker.stop()`, on visible call `app.ticker.start()`; remove the listener in cleanup alongside the existing `app.destroy()` and preserve the `cancelled` flag semantics
- [X] T033 Confirm the T030–T031 mock tests pass in CI and movement remains `ticker.deltaMS`-driven with no wall-clock reads anywhere in the ticker (FR-007, FR-008)

**Checkpoint**: Lifecycle contract holds — hidden pauses, unmount stops, remount runs exactly one loop.

---

## Phase 7: User Story 5 — Walking stays cheap (Priority: P2)

**Goal**: At 26 walkers (12 houses, beds cap 2 + 24) the animation loop performs no per-frame stage rebuild and no allocation churn in the hot loop; a signature-change redraw preserves each existing walker's current position.

**Independent Test**: Profile the view at max population — frame time stays within budget and the stage child count does not grow per frame.

### Tests for User Story 5

- [X] T034 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for redraw preservation: after a signature change (house bought or job assigned), surviving walkers keep their current position (no snap back to anchors), a new walker spawns at the campfire, and the stage child count grows by exactly the scene delta — not per frame
- [X] T035 [P] Write a failing mock test in `tests/unit/ui/VillageView.test.tsx` for per-frame stability: driving many captured ticks without a signature change leaves the stage child count unchanged and never calls `draw()` from the ticker

### Implementation for User Story 5

- [X] T036 Audit the ticker in `src/ui/components/VillageView.tsx` for constant-cost behaviour (FR-009): one shared ticker, per-villager position state only, one dynamic texture per sprite mutated in place (no per-frame allocation), and no `draw()` call from the ticker — `draw()` still runs only on signature change via the existing guard (`VillageView.tsx:207-214`)
- [X] T037 Confirm the T034–T035 mock tests pass in CI

**Checkpoint**: All five user stories are complete; the feature meets the performance budget.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Local gates, live browser verification, debt clearance, ledger, and handoff. This phase runs after implementation; it does not open a PR in this tasks step.

- [X] T038 Run the local gates with npm only (no pnpm, no local test run — CI only): `npm run typecheck`, `npm run lint`, `npm run build` — all must be green
- [X] T039 Perform the live browser check with `npm run dev` (plan Verification): seeded state (1 stoker, 1 miner, 1 researcher, 1 idle) — all four villagers leave their anchors over the next few seconds, face their direction of travel, and cycle walk frames; assigning a job changes production on the next tick before the villager arrives; hiding the tab freezes positions and returning resumes from the same spot; buying a house keeps existing walkers walking and adds new ones at the campfire. Assertions stay DOM/count-level, never pixel-level
- [X] T040 Run `/ponytail-debt` over any `ponytail:` comments introduced during implementation and clear them before marking the feature done (Principle X); confirm no combat vocabulary (HP, attack, defence, enemy) entered the rendered UI (smoke-test regex gate)
- [X] T041 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the Item 79 delivery record, per the SDD workflow
- [X] T042 Commit and push on `HOT5/079-walking-villagers` per the SDD workflow (speckit git commit-push); open a PR only in the implement step, not during tasks

**Checkpoint**: Feature complete — gates green, browser-verified, ledger updated.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately. The `/frontend-design` gate (T001) blocks all source edits.
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories.
- **User Stories (Phases 3–7)**: All depend on Foundational phase completion. P1 stories (US1, US2, US3) land first; P2 stories (US4, US5) gate the feature as a whole.
- **Polish (Phase 8)**: Depends on all user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) — no dependencies on other stories.
- **User Story 2 (P1)**: Depends on US1's walker binding (T016–T017) for reconciliation, but its count rule is derived independently from `villageView` (plan R7).
- **User Story 3 (P1)**: Depends on US1's ticker and US2's reconciliation; independently testable once those exist.
- **User Story 4 (P2)**: Depends on US1's ticker; touches only the effect lifecycle.
- **User Story 5 (P2)**: Depends on US1's ticker and US2's reconciliation; verifies the invariants the earlier stories establish.

### Within Each User Story

- Tests (Pixi-mock or pure) MUST be written and FAIL before implementation
- Pure state machine before component binding (Phase 2 before Phase 3)
- Core implementation before integration
- Story complete before moving to the next priority

### Parallel Opportunities

- T004, T005, T006 (pure test tasks) can run in parallel; T007–T011 are sequential within the pure module
- T013, T014, T015 (mock extension + US1 tests) can run in parallel once Phase 2 is done
- T022/T023, T026/T027, T030/T031, T034/T035 (test pairs) can run in parallel within their story
- US1 implementation (T016–T020) is sequential — all edits touch `src/ui/components/VillageView.tsx`

---

## Parallel Example: User Story 1

```text
# Launch all US1 tests together (after Phase 2):
Task: "Extend the Pixi mock in tests/unit/ui/VillageView.test.tsx"
Task: "Write failing mock tests: villager leaves anchor, direction sheet swap"
Task: "Write failing mock test: same-job villagers do not move in lockstep"

# Then implement sequentially in src/ui/components/VillageView.tsx:
Task: "Bind walker nodes directly and rebind on draw()"
Task: "Replace ticker body with deltaMS-driven stepWalker loop"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (frontend-design gate, sheet geometry)
2. Complete Phase 2: Foundational (pure walker module + pure tests)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently in CI

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → (MVP!)
3. Add User Story 2 → Test independently
4. Add User Story 3 → Test independently
5. Add User Stories 4 and 5 → Test independently
6. Polish phase: local gates, browser check, `/ponytail-debt`, ledger, commit/push

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (walker binding + ticker)
   - Developer B: Pure tests for US2–US5 in parallel (test files only)
3. US2–US5 implementation lands sequentially in `src/ui/components/VillageView.tsx` (single-file edits serialize)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- npm only (no pnpm) for all tooling; no local test runs — CI only
- No code comments in implementation; no engine/store/save edits; no save-version bump
