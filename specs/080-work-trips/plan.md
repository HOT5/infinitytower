# Implementation Plan: Work Trips — Assigned Villagers Walk Into Their Workplace, Work Unseen, Exit and Wander (Item 80)

**Branch**: `HOT5/080-work-trips` (already created for the specify step; this
plan step adds no branch, no PR, no source edits — dispatch constraints for this step).
**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md) |
**Checklist**: [checklists/requirements.md](./checklists/requirements.md) (all boxes checked)

**Scope decisions binding from the spec** (do not re-litigate in tasks/implement):
job-to-building mapping is the existing one (stoker → engine house,
miner → mine entrance, researcher → lab; "production" is the engine house);
a trip is a visible cycle, not permanent relocation; hidden means unseen
(no interior, no work animation, no new art); work period is a bounded
presentation interval (8–15 s) driven by frame delta; production settles on
the game tick from assigned counts exactly as today; only currently-assigned
villagers take trips; presentational only — no engine, store, save, or
gameplay change; pause while hidden, stop on unmount; rectangle fallback
preserved. Phase 0/1 artefacts are folded into this plan (Technical Context,
Constitution Check, Research, Data Model, Contracts, Quickstart) rather
than split into `research.md` / `data-model.md` / `quickstart.md` — following
the 077/078/079 precedent.

## Summary

`VillageView.tsx` (640×640 PixiJS top-down scene, features 076/077/078)
already draws the three workplaces — engine house (80, 100, 80×60), mine
entrance (60, 40, 90×60), lab (480, 100, 80×60) — and, since 079, walks
every villager between job anchors, the campfire, house-row points, and
open ground via the pure `stepWalker` state machine in
`src/ui/components/walker.ts`. Assignment is a count rule in
`src/engine/power.ts` (`assignVillager`, capped by population and machine
counts); `settleGenerators` / `settleDrills` / `settleLabs` settle
production every tick from those counts. Nothing in the walking layer
affects production, and this feature keeps that property.

This feature adds one new cycle to the walker: an assigned villager, after
wandering, walks to the **door** of their job's workplace, disappears
inside for a bounded work period, reappears at the door, and resumes
wandering. Trips are staggered per villager so the village stays visibly
populated. Nothing else changes: no engine, store, content, save, or
production behaviour; no new building, job, art, or dependency.

The work splits into three phases, executed by the tasks/implement steps,
**not** by this plan:

1. **Trip state machine** — extend `walker.ts` with a door target, an
   `inside` phase with a frame-delta work countdown, and a per-villager
   trip cooldown that staggers entries. Pure and Pixi-free, like 079.
2. **Integration** — in `VillageView.tsx`, hide/show the bound node on
   entry/exit, preserve in-progress trips across signature-change
   `draw()` rebuilds, and demote mid-trip walkers to idle wanderers when
   their assignment is removed or changed.
3. **Verify** — pure walker tests for the new phases plus Pixi-mock tests
   driving the captured ticker through entry, hiding, exit, demotion, and
   hidden-tab pause; existing 076–079 tests unchanged, `typecheck`/`lint`
   green locally, full suite in CI.

This plan step stops after writing this file. No code is edited, no test is
written, no PR is opened (FR-015).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4 ·
`pixi.js` v8.24 (already installed, features 076/078). No new package, no
runtime dependency, no build-plugin change. npm only, no pnpm.

**Primary Dependencies**: none new. The only PixiJS surfaces touched are
the ones the current view already uses: `Application` + `app.init()`,
`Assets.load`, `Sprite`/`Texture` sub-textures, `Graphics` fallbacks, and
`app.ticker.add((ticker) => …)` with `ticker.deltaMS` (pixijs skill,
ticker.md — `deltaMS` is milliseconds, capped by `minFPS` at 100 ms so a
hidden-tab gap cannot produce one giant step). Hiding a villager uses
`visible = false` on the bound node (scene-container.md — `visible` removes
the object from drawing and hit-testing; `onRender` still runs, which is
why the ticker must not treat invisibility as absence). No `AnimatedSprite`
(its shared ticker is not stopped by `app.ticker.stop()`).

**Storage / Save**: untouched. `CURRENT_SAVE_VERSION` unchanged; no
migration; `loadGame()` behaviour identical. Trip state is ephemeral,
lives only while the view is mounted, and is never persisted.

**Testing**: Vitest. Pure `walker.ts` tests need no mock (079 precedent:
drive the step function with fixed `deltaMS` and a stubbed rng). Pixi-mock
tests extend the existing `vi.mock("pixi.js")` fake in
`tests/unit/ui/VillageView.test.tsx` — the fake already captures ticker
callbacks, provides `FakeSprite`/`FakeTexture`/`FakeGraphics`, and tracks
`stopped` on the ticker; it needs only a `visible` property on the fake
nodes and assertions against it. **CI-only per owner policy — the suite
never runs locally** (constitution, Development Workflow). Local gates for
the implement step: `npm run typecheck`, `npm run lint`, `npm run build`.
Tests use npm only, no pnpm.

**Target Platform**: browser, fixed 1280×720 stage scaled to fit
(`src/lib/viewport.ts`); `VillageView` renders a 640×640 PixiJS scene.
Villagers render at ×2 scale from a 16×16 frame (current behaviour).

**Project Type**: web app (idle mining game). Only the `ui/` layer is
touched; `content/` → `engine/` → `state/` are read-only for this feature.

**Performance Goals**: one shared ticker, per-villager trip state only,
no per-frame stage rebuild, no allocation churn in the hot loop. At 26
walkers (12 houses, beds cap 2 + 24) the ticker does O(walkers) position,
countdown, and visibility updates only; `draw()` still runs only on
signature change, exactly as today (FR-011, SC-005).

**Constraints**: no `Math.random()` / `Date.now()` in `src/engine/` (none
added — trip randomness stays in the UI layer, FR-014); no engine, store,
content, or save edits; no save-version bump; no combat vocabulary
anywhere (standing smoke-gate regex); no 3D, isometric, or side-view
rendering; no new art assets (078 delivered the sheets).

**Scale/Scope**: edits confined to `src/ui/components/walker.ts` (trip
state machine extension) and `src/ui/components/VillageView.tsx` (node
visibility, reconciliation, ticker handling) plus the Pixi-mock extension
in `tests/unit/ui/VillageView.test.tsx` and pure tests in
`tests/unit/ui/walker.test.ts`. No new file is needed: the trip logic is
an extension of the existing walker, not a second walker.

## Constitution Check

*GATE: evaluated pre-design; re-evaluated after the design below — all pass.*

| Principle | Check |
|---|---|
| I. Spec-Driven | Spec exists (`spec.md` + requirements checklist, all boxes checked); this plan follows it. No implementation before tasks. |
| II. Data-Driven | No content change. Doors derive from the existing building footprints already drawn in `VillageView.tsx` and the job anchors in `wanderPoints`; trip tuning is presentation constants in the UI layer, not gameplay content. |
| III. Decimal Everywhere | Untouched — trips touch no gameplay quantity; positions and countdowns are UI-only pixels and milliseconds. |
| IV. Deterministic Engine | Untouched — no engine edit. Trip randomness uses the UI layer's own `Math.random()` (spec FR-014 / "Determinism boundary"); it never consumes `MiningState.rng`. The hidden period is driven by `ticker.deltaMS`, never a wall clock. |
| V. Save Compatibility | Untouched — no schema, version, or migration change; trip state is never persisted. |
| VI. Independent Slices | P1 slices: trip into/out of the workplace (Story 1), assignment-change contract (Story 2), production-continues guarantee (Story 3) each independently testable; P2 hidden-tab pause (Story 4) and performance budget (Story 5) gate the feature as a whole. |
| VII. Player-Respecting | No dark patterns; ambient motion only. |
| VIII. RETIRED | N/A. |
| IX. Model-Tiered Delegation | Plan authored at orchestration tier; implementation and test work routed per matrix at dispatch time. |
| X. Ponytail | Ladder rung 2/4: extend the existing `stepWalker` machine and the existing ticker/draw reconciliation instead of a second walker, a new renderer, or an engine seam. No new dependency, no abstraction beyond trip fields on the existing `Walker` record. No `ponytail:` shortcut is introduced by this plan, so no debt is created at plan time; implement must run `/ponytail-debt` over any it introduces. |
| XI. Composable Extraction | No resolver change; no combat code anywhere; trips are peaceful ambient motion only. |
| XII. Frontend-Design Gate | **Mandatory pre-implement gate**: the implement step must invoke `/frontend-design` before touching `VillageView.tsx` — trip cadence, door placement, and stagger feel are the design decision. This plan does not satisfy the gate; it schedules it. |
| XIII. Power Allocated | Untouched — production, lit houses, and assignment rules are already correct and render-only here; trips never gate production (Story 3). Goals remain visible. |

**Complexity Tracking**: none — no constitution violations requiring
justification.

## Research (Phase 0 — decisions)

**R1 — Extend `stepWalker`, do not add a second walker module.**
Decision: add trip fields to the existing `Walker` record and trip phases
to the existing step function in `walker.ts` (no `pixi.js` import), so the
whole cycle — wander, go to door, hidden work, exit, wander — is one pure
machine driven by `deltaMS` and an injected rng, exactly like 079.
Rationale: a second module would duplicate movement, direction, and frame
logic for the door walk; the door walk is the same movement code aimed at
a different target. Alternatives considered: (a) a separate `stepTrip`
function with its own record — rejected, two state machines per villager
and a merge problem on every transition; (b) trip logic inline in the
ticker closure — rejected, untestable without the Pixi mock for every
behaviour, the exact trap 079 avoided.

**R2 — Trip phases reuse the existing `mode` union.**
Decision: extend `mode` to `"idle" | "walk" | "to-door" | "inside"`:

- `idle` — existing pause countdown; when it expires, decide: if the
  walker is assigned and its trip cooldown has expired, go `to-door`;
  otherwise pick a wander target and go `walk` (existing behaviour).
- `walk` — existing movement toward a wander point; arrival → `idle`
  with a fresh pause and a fresh trip cooldown.
- `to-door` — same movement code as `walk`, aimed at the door point;
  arrival within `ARRIVAL_RADIUS` → `inside`, hiding the node and
  starting the work countdown.
- `inside` — position and frame frozen; the work countdown decreases by
  `deltaMS`; expiry → exit at the door: position set to the door point,
  node shown, `idle` with a fresh pause and a fresh trip cooldown.

`StepResult` gains an `entered` / `exited` flag pair (or a single
`visibilityChanged` flag plus the resulting phase) so the ticker can set
`node.visible` only on transition, never every frame. Rationale: one
transition table, one place where arrival, pausing, and frame advance
live. Alternatives considered: a boolean `inside` flag alongside `mode` —
rejected, it splits the state across two fields and invites the
combination `mode: "walk"` + `inside: true`.

**R3 — Doors sit on the south edge of each building footprint.**
Decision: a pure `workplaceDoor(job)` in `walker.ts` returns the centre
of the south edge of the building footprint — engine house (80, 100,
80×60) → (120, 160); mine entrance (60, 40, 90×60) → (105, 100); lab
(480, 100, 80×60) → (520, 160). The existing interior anchors
(stoker (120, 130), miner (110, 70), researcher (520, 130)) stay as
wander destinations; the door is the trip entry/exit point only. The
door points live beside `wanderPoints` so a future footprint change is
one place. Rationale: south edge is the side facing open ground for all
three buildings, so the villager walks in from the street and the door
reads naturally in a top-down view; it needs no new scene geometry.
Alternatives considered: entering through the interior anchor — rejected,
the villager would walk through the building sprite to reach it; a door
on the north edge — rejected, it faces the top edge / steelworks plot
for the mine and is the least legible; offsetting the door by a fixed
walk-in step inside the footprint — rejected, it adds a second target
for no visible benefit.

**R4 — Staggering is a per-villager cooldown, not a global schedule.**
Decision: a `tripCooldownMs` field, decremented only while `idle`
(not during `walk`, `to-door`, or `inside`), drawn fresh at each
wander arrival and at exit, in the range 8–20 s. Spawned walkers draw an
initial cooldown in the same range (079 precedent: spawn pauses drawn
randomly, so initial trips are staggered from the first frames). A walker
whose cooldown has not expired when its pause ends wanders instead.
Rationale: per-villager cooldowns need no shared state, cannot
synchronise, and keep at most a fraction of a job's walkers inside at
once in the ordinary case (FR-005, US1 scenario 5) — a property the
pure tests can assert by seeding the rng. Alternatives considered:
(a) a global trip timer or rotating schedule — rejected, shared state
in the view for a cosmetic stagger; (b) a fixed probability roll at
every pause expiry — rejected, it can still fire for several walkers
in the same few seconds and gives no minimum spacing between a
walker's own trips; (c) all assigned walkers trip on a shared phase
offset — rejected, offsets drift and re-sync under redraws.

**R5 — Hidden means `visible = false` on the bound node.**
Decision: on `entered`, the ticker sets `node.visible = false`; on
`exited`, `node.visible = true`. The node stays attached to the stage
(the stage child count is unchanged, FR-011); the building renders
exactly as before. The rectangle placeholder gets the same treatment —
visibility is a node property, not a texture property, so FR-013 holds
by construction. `draw()` re-creates nodes on rebuild, so it applies
`visible = false` to any walker whose phase is `inside` at creation
time (R7). Rationale: the skill's hiding table makes `visible` the
only option that removes the object from drawing and hit-testing;
removing the child from the stage would churn `stage.children` on
every entry/exit and break the redraw-preservation logic. Alternatives
considered: `renderable = false` — rejected, it still counts in
`getBounds()` and reads as a bug in the hiding table; `alpha = 0` —
rejected, it remains hit-testable; `removeChild` / re-add — rejected,
per-frame churn and no benefit.

**R6 — Assignment changes are handled in `draw()` reconciliation, not
the ticker.**
Decision: the ticker never reads the store for job eligibility (it
already reads it only for the smoke check, which stays). `draw()` runs
on every signature change (assign/unassign changes the signature), and
its existing job-ordinal reconciliation is extended: before reusing
walkers for the new job counts, any walker in `to-door` or `inside`
whose job is no longer held is demoted — set `job` to the new job
(or `idle` if the slot becomes idle), cancel the trip, and if it was
`inside`, place it at its door point and show the node, resuming as
`idle` with a fresh pause and a fresh trip cooldown. A walker in
`to-door` for the old job cancels the door target and wanders as the
new job; it never trips for a job it no longer holds, and its next
trip goes to the new job's building (FR-008, US2 scenarios 2 and 4).
Rationale: the signature effect already guarantees `draw()` runs
immediately on assignment change, so demotion happens before the next
ticker frame can advance a stale trip; production has already changed
on the next game tick regardless (US2 scenario 3). Alternatives
considered: checking assignment inside the ticker — rejected, it
reads the store every frame for a decision `draw()` already makes,
and it would desync the walker's `job` from the sprite sheet used at
`draw()` time; dropping excess walkers outright (current behaviour
when a job count shrinks) — rejected, a walker inside would vanish
instead of exiting, violating US2 scenario 2 and the "redraw while
inside" edge case.

**R7 — Redraw preserves in-progress trips.**
Decision: `draw()` reconciliation keeps, for surviving walkers, not only
position/target/mode (079) but also `tripCooldownMs`, `workRemaining`,
and phase. A walker `inside` when `draw()` rebuilds the stage keeps
its remaining work time and re-enters hidden at the same door (FR-012);
a walker `to-door` keeps its door target and continues from its
current position with no re-pick. New walkers spawn at the campfire
with a fresh random cooldown (R4). Rationale: the current
reconciliation already preserves position by job ordinal; trip fields
are the same class of ephemeral state and must travel with it.
Alternatives considered: resetting trip state on redraw — rejected,
it teleports an inside villager back to the campfire and violates
FR-012; persisting trip state — rejected, presentational state is
never persisted (spec decision 7).

**R8 — Hidden-tab pause is the existing one, unchanged.**
Decision: keep the `visibilitychange` listener that stops/starts
`app.ticker` (`VillageView.tsx:222-227`), already delivered in 079.
Because every trip quantity is decremented only from `ticker.deltaMS`
and the ticker is stopped while hidden, positions and
`workRemaining` freeze together with no jump on return (FR-009/FR-010,
US4). No new pause mechanism, no `elapsedMS` (never capped — skill
ticker.md), no wall-clock reads. The only change this feature makes
to the ticker body is the visibility flag handling (R5) and passing
the extended step result through.
Rationale: the pause contract is already proven; re-litigating it
would risk the shipped behaviour for no gain. Alternatives considered:
a `document.hidden` guard inside the ticker callback — rejected, it
still renders every frame and wastes the battery the pause exists
to save (079 R6); relying on rAF throttling alone — rejected,
implicit and untestable in the mock.

**R9 — No engine change; production independence is by construction.**
Decision: `src/engine/power.ts` is read-only. Eligibility is read from
the walker's own `job`, which `draw()` derives from `villageView`
counts — the same derivation that builds the `jobs` array today.
`assignVillager` (power.ts:503-517) caps assignments at population and
machine counts, and `settleGenerators` / `settleDrills` / `settleLabs`
settle from `stokerCount` / `minerCount` / `researcherCount` on the
tick whether or not any walker is visible. The aria summary and
`VillagePanel` counts come from `villageView` and are untouched.
Rationale: FR-007 and US3 are satisfied by construction, not by a
test-only promise. Alternatives considered: gating settlement on
walker visibility — rejected outright, it is the exact behaviour the
spec forbids; a new engine "working" flag — rejected, no engine edit
is allowed and none is needed.

**R10 — Tuning settled here, presentation constants only.**
Decision: work period 8–15 s (drawn per trip, rng); trip cooldown
8–20 s (R4); door arrival reuses `ARRIVAL_RADIUS` (4 px) and the
existing walk speed range (50–70 px/s) and frame cadence (130 ms);
pause 1.5–4 s as today. All constants live in `walker.ts` beside the
existing tuning block. Rationale: the spec's suggested 8–15 s range
and the existing 079 tuning are the only numbers the design needs;
no new balancing surface is introduced. Alternatives considered:
work period tied to tick length or machine counts — rejected,
production must not depend on the visual layer and vice versa.

## Data Model (Phase 1)

No game data-model change. The entities are presentational records in
`src/ui/components/walker.ts`:

- **Walker**: one walking villager. Attributes: `job` (`WalkerJob`),
  `x`, `y` (current position, px), `tx`, `ty` (current target),
  `mode` (`"idle" | "walk" | "to-door" | "inside"`), `dir` (`WalkerDir
  | null`), `frame` (0–3), `frameAccum` (ms toward next frame advance),
  `pauseRemaining` (ms left in the current idle pause),
  `tripCooldownMs` (ms of idle time remaining before the next trip is
  eligible), `workRemaining` (ms left in the hidden work period,
  meaningful only in `inside`), `speed` (px/s, per trip), `node` (the
  `Sprite`/`Graphics` bound to this walker, re-bound on every
  `draw()`). Exists only while the view is mounted; never persisted.
- **Workplace door**: a trip entry/exit point — the centre of the
  south edge of a building footprint, per `workplaceDoor(job)`. The
  interior job anchors in `wanderPoints` remain wandering
  destinations; the door is never a wander target.
- **Work trip**: a cycle for one assigned walker — `idle` (cooldown
  expires) → `to-door` (walk to the door) → `inside` (hidden,
  countdown) → exit at the door → `idle` with a fresh pause and
  cooldown. Exists only while the view is mounted; never persisted.
- **Population rule**: unchanged from 079 — `beds = starterPopulation
  (2) + houseCount × bedsPerHouse (2)`; walker count is `population`
  from `villageView`. Trip behaviour does not depend on it beyond
  eligibility.

State transitions for a walker: `idle` (pause counts down, cooldown
counts down in parallel) → if cooldown expired and assigned, `to-door`
→ arrival at door → `inside` (countdown, hidden) → expiry → `idle`
at the door. `idle` with cooldown remaining → `walk` to a wander
point → arrival → `idle` with fresh pause and fresh cooldown. Any
phase, on assignment change: demote to `idle` (R6). Hidden tab:
ticker stopped, all state frozen mid-transition. Redraw: phase,
position, target, cooldown, and remaining work time preserved (R7).

## Contracts (Phase 1)

Internal, presentation-only. The binding contracts are:

| Contract | Shape |
|---|---|
| Walker module | `src/ui/components/walker.ts` — pure functions, no `pixi.js` import: `pickTarget(walker, points, rng)`, `directionFromDelta(dx, dy)`, `workplaceDoor(job)`, `stepWalker(walker, deltaMS, points, rng)` returning the next walker record plus `directionChanged`, `frameChanged`, and an entry/exit visibility flag. UI-layer randomness only (`Math.random()` passed in or used directly); never `MiningState.rng`. |
| Trip eligibility | Only `job !== "idle"` walkers take trips. Eligibility is read from `walker.job`, set by `draw()` reconciliation from `villageView` counts — never re-derived from the store in the ticker. |
| Scene integration | Walkers drop into the existing `draw()` / ticker in `VillageView.tsx`; anchors, slot layout, job counts, lit/unlit derivation, production, and building click handling unchanged (FR-007). |
| Signature guard | The existing signature effect is unchanged: `draw()` runs only on signature change; walking and trips must never trigger a redraw (FR-011). Walkers reconcile inside `draw()` (R6/R7) rather than resetting. |
| Visibility | Entry sets `node.visible = false`, exit sets `node.visible = true`; `draw()` applies `visible = false` at node creation for walkers in `inside`. The node is never removed from the stage for a trip (R5). |
| Texture binding | Unchanged from 079: one dynamic 16×16 sub-texture per villager sprite; direction change swaps `sprite.texture`; frame advance mutates `frame.x` then `texture.update()`. `inside` freezes frame and direction. |
| Load failure | A villager whose sheet fails to load falls back to the existing rectangle placeholder and still takes trips by position, disappearing on entry (FR-013). |
| Ticker contract | One `app.ticker.add((ticker) => …)` per app instance, driven by `ticker.deltaMS`; `visibilitychange` stops/starts the ticker; cleanup removes the listener and destroys the app (FR-009). |
| Production contract | No engine or store change; `settleGenerators` / `settleDrills` / `settleLabs` settle from assigned counts on the tick regardless of walker visibility (FR-007). |

## Project Structure

```text
specs/080-work-trips/
├── spec.md                       # Done
├── checklists/requirements.md    # Done
└── plan.md                       # This file

src/ui/components/
├── VillageView.tsx               # Touched — node visibility, reconciliation demotion, ticker flags
└── walker.ts                     # Touched — trip phases, doors, cooldown, work countdown

tests/unit/ui/
├── walker.test.ts                # Touched — pure trip tests
└── VillageView.test.tsx          # Touched — Pixi-mock `visible` support + trip tests
```

## Tuning (presentation constants, settled here — tune in implement if feel is off)

- **Work period**: 8–15 s, drawn per trip (rng). A villager is never
  hidden indefinitely (FR-004).
- **Trip cooldown**: 8–20 s of idle time between trips, drawn fresh at
  each wander arrival and at exit (R4). Initial spawn cooldown drawn
  from the same range.
- **Door arrival**: reuses `ARRIVAL_RADIUS` (4 px); walk speed and
  frame cadence unchanged from 079 (50–70 px/s, 130 ms per frame).
- **Pause**: 1.5–4 s at each destination, as today.

## Integration Procedure (tasks/implement — not this step)

1. `/frontend-design` gate first (Principle XII), then extend
   `src/ui/components/walker.ts` (R1/R2/R3/R4/R10): trip phases,
   `workplaceDoor`, cooldown, work countdown, entry/exit flag.
2. In `VillageView.tsx`: in the ticker, set `node.visible` only on the
   entry/exit flag; in `draw()`, apply `visible = false` at node
   creation for `inside` walkers and preserve trip fields in the
   existing job-ordinal reconciliation (R7); demote mid-trip walkers
   whose job changed before reusing walkers (R6).
3. Keep the signature guard, `draw()` scene construction, texture
   binding, smoke behaviour, and the `visibilitychange` pause
   otherwise byte-identical in behaviour; keep the rectangle fallback
   path for missing sheets (FR-013).
4. Extend the Pixi mock in `tests/unit/ui/VillageView.test.tsx` (see
   Test Strategy) and add pure + mock trip tests. No engine, store,
   content, save, `MineScreen`/`VillagePanel`, or CSS changes.

## Test Strategy

**Pure tests** (`tests/unit/ui/walker.test.ts`, no mock — drive
`stepWalker` with fixed `deltaMS` and a stubbed rng, 079 pattern):

| Test | Asserts |
|---|---|
| Door point per job | `workplaceDoor("stoker")` = (120, 160), miner = (105, 100), researcher = (520, 160); idle has no door |
| Idle → to-door | Assigned walker with expired cooldown and expired pause goes `to-door` aimed at the door, not a wander point |
| Idle → wander when cooling down | Assigned walker with cooldown remaining picks a wander target exactly as 079 |
| Idle villagers never trip | `job: "idle"` walkers pick wander targets only, for any rng |
| to-door arrival enters | Walking into the door radius flips to `inside`, sets `workRemaining` in 8–15 s, and reports the entry flag |
| inside counts down and exits | `inside` decrements `workRemaining` by `deltaMS`, freezes position and frame, and on expiry returns to `idle` at the door point with the exit flag and a fresh cooldown |
| Work period bounded | Seeded rng extremes give `workRemaining` within 8–15 s; `inside` always exits eventually |
| Staggering | Two same-job walkers with different seeded cooldowns do not both enter at once; a walker's own next trip waits for its fresh cooldown |
| Demotion shape | A `to-door`/`inside` walker whose job is reset to `idle` by the caller resumes as `idle` (the pure function itself does not demote — demotion is a `draw()` concern, tested in the mock suite) |

**Pixi-mock tests** (`tests/unit/ui/VillageView.test.tsx` — the fake
already captures ticker callbacks and tracks `stopped`; add only a
`visible` property defaulting to `true` on `FakeSprite`/`FakeGraphics`
and record it):

| Test | Asserts |
|---|---|
| Assigned villager enters and exits | Seeded state with one stoker: driving the captured ticker moves the sprite to the engine-house door, then `visible` becomes `false` for a bounded period, then `true` again at the door and wandering resumes |
| Correct building per job | Miner enters at the mine door, researcher at the lab door; idle walkers never become invisible |
| Hidden villager still counts | While `visible` is `false`, `store` counts and the aria summary still show the full assigned counts, and a tick settles production (FR-007, US3) |
| Unassign mid-trip exits | Unassigning a walker that is `inside` (or `to-door`) makes it exit and wander as idle on the next `draw()`; the count drops on the next tick |
| Reassignment retargets | A walker reassigned from stoker to miner trips to the mine next, never the engine house |
| Redraw preserves trip | A signature change (house bought) while a walker is `inside` keeps it hidden with the same remaining work time; a `to-door` walker keeps its door target |
| Hidden-tab pause freezes trips | `visibilitychange` with `document.hidden` stops the ticker; driving frames while stopped advances no position and elapses no work time; visible restarts from the pre-hide state (US4) |
| Placeholder takes trips | With villager sheets failing to load, the rectangle placeholder still enters (becomes invisible) and exits by position |
| Regression | All existing `VillageView.test.tsx` tests (houses, counts, redraw preservation, hidden-tab pause, unmount/remount) and `walker.test.ts` tests pass unchanged; no engine, store, or save behaviour changes (SC-006) |

**Local gates**: `npm run typecheck`, `npm run lint`, `npm run build`.
**CI**: full Vitest suite (owner policy — workers never run tests
locally). npm only, no pnpm.

## Risks & Mitigations

- **Redraw resets trip state (the current `walkers` rebuild pattern).**
  Mitigation: R7 preserves phase, cooldown, and remaining work time in
  the existing reconciliation; the redraw-preserves-trip test fails if
  a future edit reintroduces the reset.
- **Assignment change leaves a stale trip running.** Mitigation: R6
  demotes in `draw()` before the next ticker frame; the unassign
  mid-trip and reassignment tests pin it.
- **All same-job walkers enter at once.** Mitigation: R4 per-villager
  cooldowns with random initial draws; the staggering pure test pins
  the minimum spacing.
- **Ticker keeps running in a hidden tab.** Mitigation: R8 — the
  existing `visibilitychange` stop/start plus `deltaMS` capping; the
  hidden-tab trip test asserts the stop flag and no work-time elapse.
- **Per-frame allocation or stage rebuild amplifies cost.** Mitigation:
  visibility is set only on transition flags (R2/R5); the ticker never
  calls `draw()`; the existing redraw test asserts child-count
  stability between signature changes.
- **Frontend-Design gate (XII).** UI code before `/frontend-design`
  is unreviewed by definition; implement must run the gate first.
- **Scope creep into gameplay.** Mitigation: integration touches only
  `VillageView.tsx` + `walker.ts` presentation; anchors, counts, and
  derivation unchanged (FR-007). If a second cause appears, record it
  in the plan before fixing.

## Verification (Phase 1 — quickstart)

**Local gates (implement step, before CI):** `npm run typecheck`,
`npm run lint`, `npm run build`. No `npm run test` locally — CI only.
npm only, no pnpm.

**Browser check (implement step, `npm run dev`):** seeded state
(1 stoker, 1 miner, 1 researcher, 1 idle) — each assigned villager
walks to their building's door, disappears inside for a bounded
period, reappears at the door, and wanders off; trips are staggered;
unassigning mid-trip makes the villager exit and wander idle while
production changes on the next tick; hiding the tab freezes
positions and hidden periods and returning resumes without a jump.
Assertions stay DOM/count-level, never pixel-level.

**CI (Vitest):** new pure + Pixi-mock trip tests (Test Strategy
tables) plus all existing 076/077/078/079 suites pass unchanged
(SC-006); no engine, store, or save behaviour changes.

## Out of Scope (do not build)

Implementation in this plan step (FR-015 — plan only); new jobs,
buildings, eras, or gameplay effects from trips; engine/store/save
changes; save-version bump; cloud save; interior views, work
animations, or new art assets; sound, paths/roads rendering, villager
interaction, or dialogue; day/night, weather, or seasonal cycles; a
distinct production building separate from the engine house.

## Sequencing for the Tasks Step

1. `/frontend-design` gate (Principle XII).
2. Trip state machine in `src/ui/components/walker.ts` + pure tests.
3. `VillageView.tsx` integration: visibility flags, reconciliation
   demotion and trip preservation, ticker handling.
4. Pixi-mock extension + trip tests.
5. Verification: local gates, browser check, CI.
6. `/ponytail-debt`, Feature Ledger update, commit/push per workflow.

## Extension Hooks

`.specify/extensions.yml` was checked. `before_plan` registers
`speckit.session-gate.check` as mandatory — it is a session/dispatch
gate enforced by the coordinator before this plan step ran, not a
file-producing step; no hook output was generated by this plan.
`after_plan` registers only optional hooks
(`speckit.agent-context.update`, `speckit.obsidian-mind.log-plan`) —
skipped in this plan step per dispatch (no PR/commit in this step;
the git hook is `after_implement`).
