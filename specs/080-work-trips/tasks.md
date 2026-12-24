# Tasks: Work Trips — Assigned Villagers Walk Into Their Workplace, Work Unseen, Exit and Wander (Item 80)

**Feature**: `specs/080-work-trips/spec.md` | **Plan**: `specs/080-work-trips/plan.md` | **Checklist**: `specs/080-work-trips/checklists/requirements.md` (all boxes checked)
**Branch**: `HOT5/080-work-trips` (already created; this tasks step adds no branch, no PR, no source edits)
**Date**: 2026-12-24

**Scope binding from spec/plan (do not re-litigate)**: stoker → engine house (production), miner → mine entrance, researcher → lab; a trip is a visible cycle, not permanent relocation; hidden means unseen (`visible = false`, no interior, no work animation, no new art); work period is a bounded presentation interval (8–15 s) driven by frame delta; production settles on the game tick from assigned counts exactly as today; only currently-assigned villagers take trips; presentational only — no engine, store, content, save, or gameplay change, no save-version bump; pause while hidden, stop on unmount; rectangle fallback preserved. No new file, no new dependency, npm only (no pnpm). No `Math.random()` / `Date.now()` in `src/engine/`; trip randomness stays in the UI layer and never consumes `MiningState.rng`.

**Files touched (only these)**:

- `src/ui/components/walker.ts` — trip state machine extension (door target, `inside` phase, cooldown, work countdown)
- `src/ui/components/VillageView.tsx` — node visibility, `draw()` reconciliation demotion and trip preservation, ticker flags
- `tests/unit/ui/walker.test.ts` — pure trip tests
- `tests/unit/ui/VillageView.test.tsx` — Pixi-mock `visible` support + trip tests

No edits to `src/engine/`, `src/state/`, `src/content/`, `MineScreen`, `VillagePanel`, or CSS.

---

## Phase 1: Setup / Gates

- [x] T001 Run the `/frontend-design` gate (Constitution Principle XII) before touching `VillageView.tsx` — decide trip cadence, door placement feel, and stagger feel; record the outcome before Phase 2
- [x] T002 Confirm the working tree is on `HOT5/080-work-trips` and no source files are edited before Phase 2

## Phase 2: Foundational — Trip State Machine in `walker.ts` (blocking prerequisite for all user stories)

**Goal**: Extend the existing pure `stepWalker` machine in `src/ui/components/walker.ts` with trip phases, door anchors, and staggering, without touching `src/engine/`, `src/state/`, or `src/content/`. No PixiJS import is added.

**Independent test**: The pure tests in T008–T011 pass against `stepWalker` driven with fixed `deltaMS` and a stubbed rng, with no mock and no DOM.

- [x] T003 [P] Extend the `Walker` record and `mode` union in `src/ui/components/walker.ts` — add `tripCooldownMs` and `workRemaining` fields and widen `mode` to `"idle" | "walk" | "to-door" | "inside"`; extend `StepResult` with an entry/exit visibility flag (`entered` / `exited`, or a single `visibilityChanged` flag plus resulting phase)
- [x] T004 [P] Add the tuning constants in `src/ui/components/walker.ts` beside the existing tuning block — work period 8–15 s, trip cooldown 8–20 s; reuse `ARRIVAL_RADIUS` (4 px), walk speed 50–70 px/s, frame cadence 130 ms, pause 1.5–4 s
- [x] T005 Add `workplaceDoor(job)` to `src/ui/components/walker.ts` returning the centre of the south edge of each building footprint — stoker (engine house 80, 100, 80×60) → (120, 160), miner (mine entrance 60, 40, 90×60) → (105, 100), researcher (lab 480, 100, 80×60) → (520, 160); `idle` has no door; keep the interior anchors in `wanderPoints` unchanged as wander destinations only
- [x] T006 Implement the `idle` → `to-door` decision in `stepWalker` in `src/ui/components/walker.ts` — when the pause expires and the walker is assigned (`job !== "idle"`) with `tripCooldownMs` expired, target `workplaceDoor(job)` in `to-door` mode; when cooling down or idle, pick a wander target via `pickTarget` exactly as 079
- [x] T007 Implement the `to-door` → `inside` → exit transitions in `stepWalker` in `src/ui/components/walker.ts` — reuse the existing movement code aimed at the door; arrival within `ARRIVAL_RADIUS` flips to `inside`, draws `workRemaining` in 8–15 s, and reports the entry flag; `inside` decrements `workRemaining` by `deltaMS` only, freezes position/frame/direction, and on expiry returns to `idle` at the door point with a fresh pause, a fresh trip cooldown, and the exit flag
- [x] T008 [P] Implement per-villager staggering in `stepWalker` in `src/ui/components/walker.ts` — decrement `tripCooldownMs` only while `idle` (not during `walk`, `to-door`, or `inside`), draw a fresh 8–20 s cooldown at each wander arrival and at exit, and draw a fresh initial cooldown at spawn (spawn initialisation lives in `VillageView.tsx` `draw()`; see T016)
- [x] T009 Verify no behaviour change for non-tripping walkers in `src/ui/components/walker.ts` — `walk` movement, arrival snap, pause draw, frame advance, and `pickTarget` preference are unchanged; `idle` job walkers never enter `to-door`

## Phase 3: User Story 1 — An assigned villager walks into their workplace and works unseen (P1)

**Story goal**: An assigned villager periodically walks to the door of their job's workplace, disappears inside for a bounded work period, reappears at the door, and resumes wandering. Trips are staggered so not all assigned villagers are inside at once.

**Independent test**: Seed a state with one assigned villager of each job; driving the captured Pixi ticker moves each sprite to the correct door, `visible` becomes `false` for a bounded period, then `true` again at the door and wandering resumes; idle walkers never become invisible.

- [x] T010 [US1] Add pure tests for door anchors and trip eligibility in `tests/unit/ui/walker.test.ts` — `workplaceDoor("stoker")` = (120, 160), miner = (105, 100), researcher = (520, 160), `idle` has no door; assigned walker with expired cooldown and expired pause goes `to-door` aimed at the door; assigned walker with cooldown remaining picks a wander target; `job: "idle"` walkers pick wander targets only for any rng
- [x] T011 [US1] Add pure tests for entry, hidden countdown, exit, and bounds in `tests/unit/ui/walker.test.ts` — `to-door` arrival flips to `inside` with `workRemaining` in 8–15 s and the entry flag; `inside` decrements `workRemaining` by `deltaMS`, freezes position and frame, and on expiry returns to `idle` at the door point with the exit flag and a fresh cooldown; seeded rng extremes keep `workRemaining` within 8–15 s and `inside` always exits eventually
- [x] T012 [US1] Add a pure staggering test in `tests/unit/ui/walker.test.ts` — two same-job walkers with different seeded cooldowns do not both enter at once, and a walker's next trip waits for its fresh cooldown
- [x] T013 [US1] Wire visibility transitions in the ticker in `src/ui/components/VillageView.tsx` — on the entry flag set `node.visible = false`, on the exit flag set `node.visible = true`, only on transition (never every frame); keep the node attached to the stage so stage child count is unchanged
- [x] T014 [US1] Initialise trip state for new walkers in `draw()` in `src/ui/components/VillageView.tsx` — spawn walkers at the campfire (320, 560) with a fresh random `tripCooldownMs` in 8–20 s, `workRemaining` 0, `mode: "idle"`, and `visible` defaulting to `true`
- [x] T015 [US1] Apply `visible = false` at node creation in `draw()` in `src/ui/components/VillageView.tsx` for any walker whose phase is `inside` at creation time (both `Sprite` and rectangle `Graphics` paths)
- [x] T016 [US1] Extend the Pixi mock in `tests/unit/ui/VillageView.test.tsx` — add a `visible` property defaulting to `true` on `FakeSprite` and `FakeGraphics` and record it, reusing the existing captured ticker callbacks and `stopped` tracking
- [x] T017 [US1] Add Pixi-mock tests for entry and exit in `tests/unit/ui/VillageView.test.tsx` — seeded state with one stoker: driving the captured ticker moves the sprite to the engine-house door (120, 160), then `visible` becomes `false` for a bounded period, then `true` again at the door and wandering resumes; miner enters at the mine door (105, 100) and researcher at the lab door (520, 160); idle walkers never become invisible

## Phase 4: User Story 2 — Unassigned villagers keep wandering, and assignment changes take effect immediately (P1)

**Story goal**: Removing an assignment while a villager is inside (or heading to a door) makes them exit and wander as idle; reassigning changes subsequent trips to the new job's building; a villager never trips for a job they do not currently hold. Production changes on the next tick regardless of trip state.

**Independent test**: Assign a villager, watch a trip begin, then unassign mid-trip — the villager exits and wanders idle, and job counts change on the next tick regardless of trip state. Reassigning a villager retargets subsequent trips to the new building.

- [x] T018 [US2] Implement `draw()` reconciliation demotion in `src/ui/components/VillageView.tsx` — before reusing walkers for the new job counts, any walker in `to-door` or `inside` whose job is no longer held is demoted: set `job` to the new job (or `idle` if the slot becomes idle), cancel the trip, and if it was `inside`, place it at its door point, set `node.visible = true`, and resume as `idle` with a fresh pause and a fresh trip cooldown; a `to-door` walker cancels the door target and wanders as the new job
- [x] T019 [US2] Preserve in-progress trips across signature-change `draw()` rebuilds in `src/ui/components/VillageView.tsx` — in the existing job-ordinal reconciliation, keep for surviving walkers not only position/target/mode but also `tripCooldownMs`, `workRemaining`, and phase; a walker `inside` keeps its remaining work time and re-enters hidden at the same door; a `to-door` walker keeps its door target and continues from its current position with no re-pick
- [x] T020 [US2] Add a pure demotion-shape test in `tests/unit/ui/walker.test.ts` — a `to-door` / `inside` walker whose `job` is reset to `idle` by the caller resumes as `idle` (the pure function itself does not demote; demotion is a `draw()` concern, tested in the mock suite)
- [x] T021 [US2] Add Pixi-mock tests for demotion and retargeting in `tests/unit/ui/VillageView.test.tsx` — unassigning a walker that is `inside` (or `to-door`) makes it exit and wander as idle on the next `draw()` and the count drops on the next tick; a walker reassigned from stoker to miner trips to the mine next, never the engine house; a signature change (house bought) while a walker is `inside` keeps it hidden with the same remaining work time, and a `to-door` walker keeps its door target

## Phase 5: User Story 3 — Production continues while a villager is hidden (P1)

**Story goal**: Hiding is a rendering fact, not a staffing fact. Generators, drills, and labs settle on the game tick from assigned counts whether or not a walker is visible, inside, or wandering. No engine, store, or save behaviour changes.

**Independent test**: Assign villagers, let them go inside, and read production over the next ticks — fuel burn, coal dug, and science gain match the assigned counts, identical to a view where the villagers never enter; VillagePanel counts and the aria summary still show the full assigned counts while a villager is hidden.

- [x] T022 [US3] Confirm no engine, store, or content edits in the diff — `src/engine/power.ts` (`assignVillager`, `staffedGenerators` / `drillsRunning` / `labsRunning`, `settleGenerators` / `settleDrills` / `settleLabs`), `src/state/store.ts`, and `src/content/` are read-only for this feature; eligibility is read from `walker.job`, derived in `draw()` from `villageView` counts, never re-derived from the store in the ticker
- [x] T023 [US3] Add a Pixi-mock test that a hidden villager still counts in `tests/unit/ui/VillageView.test.tsx` — while `visible` is `false`, store counts and the aria summary still show the full assigned counts, and a tick settles production at the staffed rate (FR-007)

## Phase 6: User Story 4 — Work trips pause when hidden and stop on unmount (P2)

**Story goal**: Work trips pause while the tab is hidden (position and remaining hidden work time frozen, resume without a jump) and stop entirely when the view unmounts. The existing `visibilitychange` stop/start of `app.ticker` is kept unchanged; every trip quantity is decremented only from `ticker.deltaMS`.

**Independent test**: Hide the tab for 10 seconds during a trip and return — the villager resumes from where it was, having advanced no distance and lost no work time. Unmount the view — no ticker or app remains; remounting runs exactly one animation loop.

- [x] T024 [US4] Confirm the hidden-tab pause is preserved in `src/ui/components/VillageView.tsx` — keep the `visibilitychange` listener that stops/starts `app.ticker` byte-identical in behaviour; no `document.hidden` guard inside the ticker callback, no `elapsedMS`, no wall-clock reads; trip quantities advance only from `ticker.deltaMS`
- [x] T025 [US4] Add a Pixi-mock hidden-tab pause test for trips in `tests/unit/ui/VillageView.test.tsx` — `visibilitychange` with `document.hidden` stops the ticker; driving frames while stopped advances no position and elapses no work time; visible restarts from the pre-hide position or remaining work time

## Phase 7: User Story 5 — Work trips stay cheap and preserve existing wandering (P2)

**Story goal**: Work trips add no per-frame scene rebuilds and no measurable frame cost at 26 walkers; villagers not on a trip keep 079 wandering behaviour (speed, pauses, direction sheets, job-anchor preference).

**Independent test**: Profile the view at max population with trips running — frame time stays within budget, stage child count does not grow per frame, and non-tripping villagers wander as before.

- [x] T026 [US5] Audit the hot loop in `src/ui/components/VillageView.tsx` — the ticker does O(walkers) position, countdown, and visibility updates only, sets `node.visible` only on transition flags, and never calls `draw()`; `draw()` still runs only on signature change, exactly as today
- [x] T027 [US5] Add a Pixi-mock regression check in `tests/unit/ui/VillageView.test.tsx` — all existing `VillageView.test.tsx` tests (houses, counts, redraw preservation, hidden-tab pause, unmount/remount) and `walker.test.ts` tests pass unchanged; a signature change (house bought or job assigned) performs only the scene rebuild already required today, with in-progress trips resuming from their current position or remaining work time

## Phase 8: Polish & Cross-Cutting Verification

- [x] T028 [P] Run local gates with npm only (never run the test suite locally — CI only, per owner policy): `npm run typecheck`, `npm run lint`, `npm run build`
- [x] T029 Live browser check with `npm run dev` — seeded state (1 stoker, 1 miner, 1 researcher, 1 idle): each assigned villager walks to their building's door, disappears inside for a bounded period, reappears at the door, and wanders off; trips are staggered; unassigning mid-trip makes the villager exit and wander idle while production changes on the next tick; hiding the tab freezes positions and hidden periods and returning resumes without a jump; assertions stay DOM/count-level, never pixel-level
- [x] T030 Confirm no combat vocabulary is introduced anywhere in the diff (standing Constitution XI/XIII smoke gate); confirm no new art, no new dependency, no save-version bump, and no `ponytail:` comments introduced without resolution
- [x] T031 Run `/ponytail-debt` over any `ponytail:` comments introduced by the implement step and resolve them before the feature is done; update the Feature Ledger (`.specify/memory/roadmap.md`) with the Item 80 outcome
- [x] T032 Commit and push per the SDD workflow (`speckit.git.commit-push` hook) — no PR is opened in the tasks step; the implement step opens it

---

## Dependencies

- Phase 1 (T001–T002) blocks Phase 2. The `/frontend-design` gate must run before any `VillageView.tsx` edit (T013–T019, T024, T026).
- Phase 2 (T003–T009) blocks all story phases: the trip state machine, door anchors, and staggering are the shared prerequisite for US1–US5.
- US1 (Phase 3) is the MVP — it delivers the core trip on its own. US2 (Phase 4) depends on US1's visibility wiring (T013) and demotion builds on the same `draw()` reconciliation.
- US3 (Phase 5) depends on US1's hidden state (T013, T017) and US2's count-change behaviour (T018); it is a guarantee check, not new behaviour.
- US4 (Phase 6) depends on the trip state machine (Phase 2) and the existing hidden-tab pause; it touches only the ticker contract and one mock test.
- US5 (Phase 7) depends on US1's visibility wiring and US2's redraw preservation; it is a performance/regression audit, not new behaviour.
- Phase 8 (T028–T032) depends on all story phases; CI runs the full Vitest suite (owner policy — workers never run tests locally).

## Parallel Execution Examples

- Phase 2, after T003/T004: T005 (`workplaceDoor`) and T006 (idle → `to-door` decision) can proceed in parallel with T008 (staggering) once the record shape is settled; T007 (entry/exit) depends on T005 and T006.
- Phase 3: T010 and T011 (pure tests) can be written in parallel with T013 (ticker visibility) once Phase 2 is done; T016 (mock `visible` support) is independent of T013 and can run alongside it.
- Phase 4: T020 (pure demotion-shape test) can run in parallel with T018 (demotion implementation).
- Phase 8: T028 (local gates) and T029 (browser check) run after implementation; T030 (combat-vocabulary / scope audit) can run in parallel with T028.

## Implementation Strategy

- **MVP first**: Phase 1 + Phase 2 + Phase 3 (US1) delivers the visible trip — walk to door, hidden work period, exit, wander — on its own.
- **Incremental delivery**: US2 (demotion/retargeting) then US3 (production guarantee) then US4 (hidden-tab pause) then US5 (performance audit), each independently testable and each landing on the same two source files.
- **Tests before/with implementation**: pure tests (T010–T012, T020) are written against the plan's transition table; Pixi-mock tests (T016–T017, T021, T023, T025, T027) extend the existing fake without changing its capture model.
- **Verification**: local gates `npm run typecheck`, `npm run lint`, `npm run build` (npm only); live browser check via `npm run dev`; full Vitest suite in CI only. No engine, store, content, save, `MineScreen`/`VillagePanel`, or CSS changes.
