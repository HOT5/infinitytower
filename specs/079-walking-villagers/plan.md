# Implementation Plan: Walking Villagers — Villagers Wander the Village, Count Follows Houses (Item 79)

**Branch**: `HOT5/079-walking-villagers` (already created for the specify step; this
plan step adds no branch, no PR, no source edits — dispatch constraints for this step).
**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md) |
**Checklist**: [checklists/requirements.md](./checklists/requirements.md) (all boxes checked)

**Scope decisions binding from the spec** (do not re-litigate in tasks/implement):
true wandering with direction-aware 4-frame sheets; walker count equals
`population` from `villageView`, which follows houses through the beds rule
(starter 2 + 2 per house, `bedsPerHouse: 2`); presentational only; pause on
hidden tab, stop on unmount; performance budget; fallback preserved. Phase 0/1
artefacts are folded into this plan (Technical Context, Constitution Check,
Research, Data Model, Contracts, Quickstart) rather than split into
`research.md` / `data-model.md` / `quickstart.md` — this dispatch asked for
`plan.md` only, following the 077/078 precedent.

## Summary

`VillageView.tsx` (640×640 PixiJS top-down scene, features 076/077/078) spawns
villagers at fixed job anchors and only bobs them in place: the movement target
is set equal to the anchor at spawn and never changes, and only the `-s` sheet
is ever loaded even though all 16 direction sheets
(`public/assets/village/villagers/{idle,stoker,miner,researcher}-{n,s,e,w}.png`)
are already fetched into `textures` at `VillageView.tsx:57`. This feature makes
villagers actually walk: a per-villager state machine picks wandering points,
moves at a steady delta-driven speed, faces the direction of travel with the
matching sheet, and pauses between trips — while the walker count stays
exactly `population`, so houses grow the village through the existing beds
rule. Nothing else changes: no engine, store, save, or production behaviour.

The work splits into three phases, executed by the tasks/implement steps,
**not** by this plan:

1. **Walker core** — a small pure, Pixi-free walker module (state machine,
   target selection, direction from delta, frame advance) plus a Pixi binding
   inside `VillageView.tsx` that stores a direct node reference per walker
   instead of the current fragile `stage.children` index arithmetic.
2. **Integration** — reconcile walkers against `villageView` job counts on
   every `draw()`, preserving position across signature-change redraws,
   spawning new walkers at the campfire, and binding the ticker to
   `deltaMS` with a `visibilitychange` pause.
3. **Verify** — Pixi-mock tests driving the captured ticker, existing
   076/077/078 tests unchanged, `typecheck`/`lint` green locally, full suite
   in CI.

This plan step stops after writing this file. No code is edited, no test is
written, no PR is opened (FR-013).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4 ·
`pixi.js` v8.24 (already installed, features 076/078). No new package, no
runtime dependency, no build-plugin change. npm only, no pnpm.

**Primary Dependencies**: none new. The only PixiJS surfaces touched are the
ones the current view already uses: `Application` + `app.init()`,
`Assets.load`, `Sprite`/`Texture` sub-textures (`frame`, `dynamic`, `update()`)
per the pixijs skill's scene-sprite rules, `Graphics` fallbacks, and
`app.ticker.add((ticker) => …)` with `ticker.deltaMS` (skill: ticker.md —
`deltaMS` is milliseconds, scaled by `speed`, capped by `minFPS` at 100 ms, so
a hidden-tab gap cannot produce one giant step; `deltaTime` is ~1.0 at 60 fps
and is not milliseconds).

**Storage / Save**: untouched. `CURRENT_SAVE_VERSION` unchanged; no migration;
`loadGame()` behaviour identical. Walker state is ephemeral, lives only while
the view is mounted, and is never persisted.

**Testing**: Vitest with the existing `vi.mock("pixi.js")` fake in
`tests/unit/ui/VillageView.test.tsx` (FakeApplication/FakeGraphics/
FakeContainer/FakeRectangle). The fake currently has **no** `Sprite`,
`Texture`, or `Assets`, and its `ticker.add` discards the callback — the
implement step extends the mock (capture ticker callbacks, add minimal
`Sprite`/`Texture`/`Assets` fakes) rather than introducing a new harness.
**CI-only per owner policy — the suite never runs locally** (constitution,
Development Workflow). Local gates for the implement step: `npm run
typecheck`, `npm run lint`, `npm run build`. Tests use npm only, no pnpm.

**Target Platform**: browser, fixed 1280×720 stage scaled to fit
(`src/lib/viewport.ts`); `VillageView` renders a 640×640 PixiJS scene
(background `0x12151d`, ground `0x1e232e`). Villagers render at ×2 scale from
a 16×16 frame (current behaviour, `VillageView.tsx:158-160`).

**Project Type**: web app (idle mining game). Only the `ui/` layer is
touched; `content/` → `engine/` → `state/` are read-only for this feature.

**Performance Goals**: one shared ticker, per-villager position state only,
no per-frame stage rebuild, no allocation churn in the hot loop. At 26
walkers (12 houses, beds cap 2 + 24) the ticker does O(walkers) position and
frame updates only; `draw()` still runs only on signature change, exactly as
today (FR-009, SC-005).

**Constraints**: no `Math.random()` / `Date.now()` in `src/engine/` (there is
none, and none is added — wandering randomness stays in the UI layer, FR-012);
the current `Date.now()` bob in the ticker (`VillageView.tsx:182`) is removed
in favour of `deltaMS`-driven motion. No engine, store, content, or save
edits; no save-version bump; no combat vocabulary anywhere (standing
smoke-gate regex); no 3D, isometric, or side-view rendering; no new art
assets (078 delivered the sheets).

**Scale/Scope**: 1 new file (`src/ui/components/walker.ts` — pure walker
logic, no Pixi import) and edits confined to the one component that owns the
scene (`src/ui/components/VillageView.tsx`) plus the Pixi-mock extension in
`tests/unit/ui/VillageView.test.tsx`. Minimum viable set: all five user
stories; no partial delivery is meaningful because walking without the count
rule, pause, or redraw preservation breaks the spec's acceptance scenarios.

## Constitution Check

*GATE: evaluated pre-design; re-evaluated after the design below — all pass.*

| Principle | Check |
|---|---|
| I. Spec-Driven | Spec exists (`spec.md` + requirements checklist, all boxes checked); this plan follows it. No implementation before tasks. |
| II. Data-Driven | No content change. Wandering points derive from existing data (`ANCHORS`, house-grid layout, campfire position); walk tuning is presentation constants in the UI layer, not gameplay content. |
| III. Decimal Everywhere | Untouched — walking touches no gameplay quantity; walker coordinates are UI-only pixel positions. |
| IV. Deterministic Engine | Untouched — no engine edit. Wandering randomness uses the UI layer's own `Math.random()` (allowed by spec FR-012/edge case "Determinism boundary"); it never consumes `MiningState.rng`. |
| V. Save Compatibility | Untouched — no schema, version, or migration change; walker state is never persisted. |
| VI. Independent Slices | P1 slices: walking state machine (Story 1), count-follows-houses (Story 2), cosmetic-only guarantee (Story 3) each independently testable; P2 pause-on-hidden (Story 4) and performance budget (Story 5) gate the feature as a whole. |
| VII. Player-Respecting | No dark patterns; ambient motion only. |
| VIII. RETIRED | N/A. |
| IX. Model-Tiered Delegation | Plan authored at orchestration tier; implementation and test work routed per matrix at dispatch time. |
| X. Ponytail | Ladder rung 2/4: reuse the existing Pixi app, ticker, texture cache, `ANCHORS`, house-grid layout, and `villageView` job split instead of a new renderer or engine seam. One new pure module instead of walker logic inline in the component. No new dependency, no abstraction beyond the walker record. No `ponytail:` shortcut is introduced by this plan, so no debt is created at plan time; implement must run `/ponytail-debt` over any it introduces. |
| XI. Composable Extraction | No resolver change; no combat code anywhere; wandering is peaceful ambient motion only. |
| XII. Frontend-Design Gate | **Mandatory pre-implement gate**: the implement step must invoke `/frontend-design` before touching `VillageView.tsx` — walking cadence, speed, and pause feel are the design decision. This plan does not satisfy the gate; it schedules it. |
| XIII. Power Allocated | Untouched — production, lit houses, and assignment rules are already correct and render-only here; walking never gates production (Story 3). Goals remain visible. |

**Complexity Tracking**: none — no constitution violations requiring
justification.

## Research (Phase 0 — decisions)

**R1 — Walker logic lives in a pure module, not inline in the component.**
Decision: put the state machine in `src/ui/components/walker.ts` with no
`pixi.js` import — functions that take a walker record and `deltaMS` and
return the next record (or a flag that the node must be re-textured). Rationale:
the current ticker mixes movement, bobbing, frame advance, and smoke in one
closure over `app.stage.children`; pure functions are unit-testable without
any Pixi mock, which is the cheapest possible check for the state machine.
Alternatives considered: (a) keep everything in `VillageView.tsx` — rejected,
untestable without extending the Pixi mock for every behaviour; (b) an engine
module — rejected, walking is presentational and must not touch `src/engine/`
(FR-012).

**R2 — Bind the node directly; drop the child-index lookup.**
Decision: each walker record holds a `node` reference (the `Sprite` or
`Graphics` added to the stage). `draw()` re-creates nodes on rebuild and
re-binds them onto surviving walker records. Rationale: the current
`app!.stage.children[children.length - villagers.length + villagers.indexOf(v)]`
lookup is order-dependent and breaks silently if any future child is added
between buildings and villagers; a direct reference is O(1) and survives
rebuilds by re-binding. Alternatives considered: keeping the index arithmetic
— rejected, it is the exact fragility FR-010 (preserve position across
redraws) must not depend on.

**R3 — Frame advance by mutating one dynamic texture per sprite.**
Decision: keep the existing pattern — one `Texture` per villager created with
`dynamic: true` and a 16×16 `frame` at construction (skill: scene-sprite.md —
`dynamic` must be `true` at assignment time, `frame` passed at construction,
mutate `frame.x`/`frame.y` then call `texture.update()`). On direction change,
swap `sprite.texture` to a fresh `Texture` built from the target direction's
sheet source (assigning a fresh `Texture` always works and keeps other users
of the old texture unchanged); frame advance then mutates `frame.x` within
that sheet. Rationale: no per-frame allocation, no `AnimatedSprite` needed
(it runs on `Ticker.shared`, which `app.ticker.stop()` does not pause — skill:
pitfalls), and the current code already advances `frame.x` this way.
Alternatives considered: `AnimatedSprite` per villager — rejected, shared
ticker breaks the hidden-tab pause contract; one pre-built `Texture` per
(job, direction, frame) (64 textures) — rejected, more allocation and cache
management than the mutate-one approach for no benefit.

**R4 — Sheet geometry assumption, verified at implement time.**
Decision: assume each `{job}-{dir}.png` is a horizontal strip of four 16×16
frames (frame index `i` at `frame.x = i * 16`, `frame.y = 0`) — the layout
the current code already assumes for `-s`. The implement step verifies this
against the actual PNGs before writing frame code; if a sheet proves
mis-framed that is an asset fix, not a walking feature (spec Assumptions).
If sheets are a 2×2 grid instead, the frame offset becomes
`(i % 2) * 16, Math.floor(i / 2) * 16` — the pure module takes the offset
computation as one small function so this is a one-line change, not a rewrite.

**R5 — Delta-driven motion; no wall-clock reads.**
Decision: the ticker callback takes `(ticker)` and uses `ticker.deltaMS`
(px/s × deltaMS / 1000). The `Date.now()` sine bob is deleted; idle is a
static frame (frame 0 of the last direction, no churn). Rationale: FR-008 —
hidden-tab time must not advance positions; `deltaMS` is capped by `minFPS`
(100 ms) so even a throttled frame cannot teleport a villager, and the
`visibilitychange` stop/start (R6) makes the pause explicit. Alternatives
considered: `deltaTime` — rejected, it is dimensionless (~1.0 at 60 fps), not
milliseconds, and invites the classic `+= dt` NaN bug (skill: ticker.md).

**R6 — Hidden-tab pause via `visibilitychange` + `app.ticker.stop()`/`start()`.**
Decision: register a `visibilitychange` listener inside the effect (after
`app` exists): on `document.hidden`, call `app.ticker.stop()`; on visible,
call `app.ticker.start()`. Remove the listener and destroy the app in
cleanup, preserving the existing `cancelled` flag semantics. Rationale: the
skill states the ticker does not pause on `visibilitychange` by itself and
recommends exactly this pattern; `stop()` freezes the ticker so the first
frame back has no backlog, and resuming continues from stored walker state
with no jump (FR-007). Alternatives considered: a `hidden` guard flag inside
the callback — rejected, it still renders every frame and wastes the
battery the pause exists to save; relying on rAF throttling alone — rejected,
it is implicit and untestable in the mock.

**R7 — Population derivation reuses `villageView`; no new derivation.**
Decision: walker count is derived from the existing job split
(`stokers`/`miners`/`researchers`/`idle`) exactly as `draw()` builds the
`jobs` array today — `jobs.length === current.population` by construction
(`villageView` computes `idle = population - stokers - miners - researchers`,
`power.ts:587`). The beds rule (`villageBeds`, `power.ts:523-524`;
`starterPopulation: 2`, `bedsPerHouse: 2`, `mining.ts:167,171`) and arrival
settling (`settleVillage`, `power.ts:543-560`) are already engine-side; the
view never recomputes them and never exceeds `population` or `beds` because
it only ever spawns one walker per job slot. Rationale: FR-005 is satisfied
by construction; a separate walker-count formula would drift from the engine.
Alternatives considered: deriving from `beds` directly — rejected, that
would show walkers before arrivals settle (SC-002, Story 2 scenario 3).

**R8 — Reconciliation on redraw, keyed by job ordinal.**
Decision: walkers are reconciled, not rebuilt, on every `draw()`: for each
job, keep the first `n` existing walker records of that job (in creation
order) and drop the rest; new slots spawn at the campfire position
(`320, 560` — the idle anchor, matching the campfire sprite at
`VillageView.tsx:124`). Job re-assignment therefore preserves position for
survivors, changes sprite set and preferred anchor for the affected job, and
new arrivals join from the campfire (FR-010, Story 2 scenario 5). Rationale:
matching by job ordinal is the smallest identity that survives a stage
rebuild; no villager identity is persisted or needed. Alternatives
considered: match by nearest position — rejected, O(n²) and unstable when two
walkers cross; rebuild from anchors — rejected, violates FR-010.

## Data Model (Phase 1)

No game data-model change. The new entities are presentational records:

- **Walker**: one walking villager. Attributes: `job` (`VillageJob | "idle"`),
  `x`, `y` (current position, px), `tx`, `ty` (current target), `mode`
  (`"idle" | "walk"`), `dir` (`"n" | "s" | "e" | "w" | null` — last direction
  of travel, `null` before the first trip), `frame` (0–3, current walk
  frame), `frameAccum` (ms accumulated toward the next frame advance),
  `pauseRemaining` (ms left in the current idle pause), `speed` (px/s,
  per-villager, fixed for the trip), `node` (the `Sprite`/`Graphics` bound to
  this walker, re-bound on every `draw()`). Exists only while the view is
  mounted; never persisted.
- **Wandering point**: a walkable destination — a job anchor (`ANCHORS`), the
  campfire (`320, 560`), a house-row point (house slot centres:
  `60 + (i % 6) * 90 + 30`, `440 + Math.floor(i / 6) * 80 + 22`, for
  `i < current.houses`), or an open-ground point (fixed grid inside the
  640×640 scene, e.g. every 80 px from 40 to 600, excluding points inside
  building footprints). Job anchors are preferred for the matching job.
- **Direction sheet**: one of the four existing per-job sheets
  (`-n`, `-s`, `-e`, `-w`), each a 4-frame walk sheet; the sheet shown
  matches the direction of travel.
- **Population rule**: `beds = starterPopulation (2) + houseCount ×
  bedsPerHouse (2)`; `population` grows toward `beds` via arrivals. The
  walker count is `population` (R7).

State transitions for a walker: `idle` (pause timer counts down, frame 0,
no churn) → pick target → `walk` (move at `speed` toward target, face
dominant-axis direction, advance frames) → arrive (within a small arrival
radius) → `idle` with a fresh pause. Hidden tab: ticker stopped, state
frozen mid-transition. Redraw: mode/target/position preserved, node
re-bound.

## Contracts (Phase 1)

Internal, presentation-only. The binding contracts are:

| Contract | Shape |
|---|---|
| Walker module | `src/ui/components/walker.ts` — pure functions, no `pixi.js` import: `pickTarget(walker, points, rng)`, `directionFromDelta(dx, dy)`, `stepWalker(walker, deltaMS, points)` returning the next walker record plus a `directionChanged` flag. UI-layer randomness only (`Math.random()` passed in or used directly); never `MiningState.rng`. |
| Scene integration | Walkers drop into the existing `draw()` / ticker in `VillageView.tsx`; anchors, slot layout, job counts, lit/unlit derivation, production, and building click handling unchanged (FR-006). |
| Signature guard | The existing signature effect (`VillageView.tsx:207-214`) is unchanged: `draw()` runs only on signature change; walking must never trigger a redraw (FR-009). Walkers reconcile inside `draw()` (R8) rather than resetting. |
| Texture binding | One dynamic 16×16 sub-texture per villager sprite; direction change swaps `sprite.texture` to a fresh `Texture` from the new sheet's source; frame advance mutates `frame.x` then `texture.update()` (R3/R4). |
| Load failure | A villager whose sheet fails to load falls back to the existing rectangle placeholder and still moves by position (FR-011, 078 FR-012 precedent). |
| Ticker contract | One `app.ticker.add((ticker) => …)` per app instance, driven by `ticker.deltaMS`; `visibilitychange` stops/starts the ticker; cleanup removes the listener and destroys the app (FR-007, FR-008). |

## Project Structure

```text
specs/079-walking-villagers/
├── spec.md                       # Done
├── checklists/requirements.md    # Done
└── plan.md                       # This file

src/ui/components/
├── VillageView.tsx               # Touched — walker binding, ticker, visibility pause
└── walker.ts                     # NEW — pure walker state machine (no pixi import)

tests/unit/ui/
└── VillageView.test.tsx          # Touched — Pixi-mock extension + walking tests
```

## Tuning (presentation constants, settled here — tune in implement if feel is off)

- **Speed**: 40–80 px/s target (FR-002). Per-villager trip speed drawn from
  50–70 px/s (UI randomness), fixed for the trip, so same-job villagers do
  not move in lockstep (Story 1 scenario 4).
- **Pause**: 1.5–4 s at each destination (UI randomness), drawn fresh at
  each arrival.
- **Frame cadence**: one frame advance per 130 ms of walking (~7.7 fps),
  cycling the 4 frames of the current direction sheet. Idle shows frame 0
  with no frame churn.
- **Direction tie-break**: horizontal if `|dx| >= |dy|`, else vertical
  (spec Edge Cases) — a villager never faces backwards.
- **Arrival radius**: 4 px (snap to target on arrival).
- **Target preference**: 70% chance the next target is the walker's own job
  anchor; otherwise a uniformly chosen other wandering point, never the
  current target and at least 40 px away. Idle villagers prefer the campfire
  and house row over job anchors (their "anchor" is the campfire).

## Integration Procedure (tasks/implement — not this step)

1. `/frontend-design` gate first (Principle XII), then write
   `src/ui/components/walker.ts` (pure module per R1, tuning above).
2. In `VillageView.tsx`: move walker state out of `draw()` into an array
   owned by the effect; `draw()` reconciles (R8) and re-binds node
   references (R2); new walkers spawn at the campfire.
3. Replace the ticker body: `deltaMS`-driven `stepWalker` per walker,
   direction-texture swap on change, frame advance via the dynamic
   texture, position set on the bound node. Delete the `Date.now()` bob and
   the child-index lookup. Smoke behaviour (spawn when generators run) stays
   as-is.
4. Register the `visibilitychange` listener (R6) after `app` exists; remove
   it in cleanup alongside `app.destroy()`.
5. Keep the signature guard and `draw()` scene construction otherwise
   byte-identical in behaviour; keep the rectangle fallback path for missing
   sheets (FR-011).
6. Extend the Pixi mock in `tests/unit/ui/VillageView.test.tsx` (see
   Test Strategy) and add the walking tests. No engine, store, content,
   save, `MineScreen`/`VillagePanel`, or CSS changes.

## Test Strategy (Pixi-mock)

**Mock extension** (in `tests/unit/ui/VillageView.test.tsx`, no new harness):
- `FakeApplication.ticker.add` captures the callback into a list the tests
  can invoke with a fake `{ deltaMS }` argument; add `ticker.stop()` /
  `ticker.start()` toggling a flag, and `destroy()` clearing captured state.
- Minimal `FakeSprite` (records `position.set` calls, `texture` assignment,
  `scale.set`) and `FakeTexture` (records `frame.x`/`frame.y` mutations and
  `update()` calls, exposes `source` identity) so direction swaps and frame
  advance are assertable without rendering.
- `FakeAssets.load` returning a shared fake sheet texture for villager paths
  and `null`/throw for building paths where the existing tests rely on the
  rectangle fallback — preserve the current fallback assertions.
- Pure `walker.ts` tests need no mock at all: drive `stepWalker` with fixed
  `deltaMS` values and a stubbed randomness source.

**Test cases** (map to acceptance scenarios):

| Test | Asserts |
|---|---|
| Pure: direction from delta | N/S/E/W for cardinal and diagonal deltas; tie goes horizontal |
| Pure: walk advance | Position moves at `speed × deltaMS / 1000` toward target; arrival flips mode to idle and starts a pause |
| Pure: frame advance | Frame increments every 130 ms of walking, cycles 0–3; idle does not advance frames |
| Pure: target selection | Own anchor preferred; never picks current target; never picks a point within 40 px |
| Mock: villager leaves anchor | Driving the captured ticker moves sprite positions over frames; a villager is not fixed at its anchor |
| Mock: direction sheet swap | Walking north assigns the `-n` sheet texture; east/west/south likewise |
| Mock: count follows houses | Seeded states at 0, 1, and 3 houses (population at beds cap via `settleProducers` in the engine test style, or `store` dispatches) show 2, 4, and 8 walkers; job split matches `villageView` |
| Mock: redraw preserves position | After a signature change (house bought), surviving walkers keep their current position and a new walker spawns at the campfire; stage child count grows by exactly the scene delta, not per frame |
| Mock: hidden-tab pause | Dispatching `visibilitychange` with `document.hidden` stops the ticker (no position advance on captured-tick attempts); visible restarts it from the pre-hide position |
| Mock: unmount stops loop | Unmounting destroys the app and removes the listener; remounting creates exactly one app with one captured ticker callback |
| Mock: sprite-missing fallback | With `Assets.load` failing for a villager sheet, the rectangle placeholder still moves by position |
| Regression | All existing `VillageView.test.tsx` tests pass unchanged; `tests/unit/mining/village.test.ts` untouched |

**Local gates**: `npm run typecheck`, `npm run lint`, `npm run build`.
**CI**: full Vitest suite (owner policy — workers never run tests locally).
npm only, no pnpm.

## Risks & Mitigations

- **Sheet geometry differs from the assumed horizontal strip.** Mitigation:
  verify PNG geometry at implement time (R4); the frame-offset function is
  isolated in `walker.ts` so a 2×2 grid is a one-line change.
- **Redraw resets walkers (the current `villagers.length = 0` pattern).**
  Mitigation: R2/R8 reconciliation with node re-binding; the redraw-
  preservation test above fails if a future edit reintroduces the reset.
- **Ticker keeps running in a hidden tab.** Mitigation: R6 stop/start on
  `visibilitychange` plus `deltaMS` capping (R5); the hidden-tab test
  asserts the stop flag and no position advance.
- **Walker count drifts from `population`.** Mitigation: R7 — count is
  derived from the existing job split by construction; the count-follows-
  houses tests pin 2/4/8 at 0/1/3 houses.
- **Per-frame allocation or stage rebuild amplifies cost.** Mitigation:
  R3 mutates one dynamic texture per villager; the ticker never calls
  `draw()`; the redraw test asserts child-count stability between signature
  changes.
- **Frontend-Design gate (XII).** UI code before `/frontend-design` is
  unreviewed by definition; implement must run the gate first.
- **Scope creep into gameplay.** Mitigation: integration touches only
  `VillageView.tsx` + `walker.ts` presentation; anchors/counts/derivation
  unchanged (FR-006). If a second cause appears, record it in the plan
  before fixing.

## Verification (Phase 1 — quickstart)

**Local gates (implement step, before CI):** `npm run typecheck`,
`npm run lint`, `npm run build`. No `npm run test` locally — CI only.
npm only, no pnpm.

**Browser check (implement step, `npm run dev`):** seeded state (1 stoker,
1 miner, 1 researcher, 1 idle) — all four villagers leave their anchors
over the next few seconds, face their direction of travel, and cycle walk
frames; assigning a job changes production on the next tick before the
villager arrives; hiding the tab freezes positions and returning resumes
from the same spot; buying a house keeps existing walkers walking and adds
new ones at the campfire. Assertions stay DOM/count-level, never
pixel-level.

**CI (Vitest):** new walking tests (Test Strategy table) plus all existing
076/077/078 suites pass unchanged (SC-006); no engine, store, or save
behaviour changes.

## Out of Scope (do not build)

Implementation in this plan step (FR-013 — plan only); new jobs, buildings,
eras, or gameplay effects from walking; engine/store/save changes;
save-version bump; cloud save; sound, paths/roads rendering, villager
interaction, or dialogue; new art assets (078 delivered the sheets);
day/night, weather, or seasonal cycles.

## Sequencing for the Tasks Step

1. `/frontend-design` gate (Principle XII).
2. Pure walker module (`src/ui/components/walker.ts`) + pure tests.
3. `VillageView.tsx` integration: reconciliation, node binding,
   `deltaMS` ticker, visibility pause.
4. Pixi-mock extension + walking tests.
5. Verification: local gates, browser check, CI.
6. `/ponytail-debt`, Feature Ledger update, commit/push per workflow.

## Extension Hooks

`.specify/extensions.yml` was checked. `before_plan` registers
`speckit.session-gate.check` as mandatory — it is a session/dispatch gate
enforced by the coordinator before this plan step ran, not a file-producing
step; no hook output was generated by this plan. `after_plan` registers only
optional hooks (`speckit.agent-context.update`,
`speckit.obsidian-mind.log-plan`) — skipped in this plan step per dispatch
(no PR/commit in this step; the git hook is `after_implement`).
