# Feature Specification: Work Trips — Assigned Villagers Walk Into Their Workplace, Work Unseen, Exit and Wander (Item 80)

**Feature Branch**: `HOT5/kokanee` (specify step only; no implementation, no PR in this step)

**Created**: 2026-12-24

**Status**: Draft

**Input**: Item 80 — "Work trips: assigned villager walks into mine/lab/production, works unseen, exits and wanders". PixiJS 2D top view, 640×640 `VillageView`. Use the official pixijs skill (`.claude/skills/pixijs/SKILL.md`). Use npm only (no pnpm).

## Background

Features 076–079 delivered the village: `VillageView.tsx` renders a 640×640 PixiJS top-down scene with houses, campfire, and three workplaces — engine house, mine entrance, and lab — plus a walking-villager layer (`src/ui/components/walker.ts`) in which every villager wanders between job anchors, the campfire, house-row points, and open ground. Assignment is a count rule in `src/engine/power.ts` (`assignVillager`, `VillagePanel.tsx`): villagers are assigned by job — stoker, miner, researcher — and production settles on the game tick from those counts (`settleGenerators`, `settleDrills`, `settleLabs`), capped by machine counts and power. The walking layer is presentational: production changes on the next tick whether or not a villager has reached the workplace.

Verified against this branch:

- **Workplaces present**: `VillageView.tsx` always draws the engine house (80, 100, 80×60), the mine entrance (60, 40, 90×60), and the lab (480, 100, 80×60), each clickable to assign/unassign its job. The job anchors in `wanderPoints` (`walker.ts:64-91`) sit inside those footprints: stoker (120, 130), miner (110, 70), researcher (520, 130).
- **Jobs and staffing**: `WalkerJob` is `"stoker" | "miner" | "researcher" | "idle"` (`walker.ts:1`); `stepWalker` walks, pauses, and picks new targets from `wanderPoints`, preferring the own-job anchor (`walker.ts:44-62, 99-162`). `assignVillager` (`power.ts:503-517`) caps assignments at population and at the matching machine count (generators for stokers, drills for miners, labs for researchers); `staffedGenerators`/`drillsRunning`/`labsRunning` (`power.ts:58-59, 204-211, 359-366`) derive how many machines run from staffed counts and power, and `settleProducers` settles generators, drills, and labs every tick.
- **Presentational precedent**: walking already has no effect on production, power, assignment rules, save data, or tick behaviour (079 FR-006, FR-012). Work trips must keep that property.
- **Lifecycle precedent**: the PixiJS app is created in a `useEffect` with a `cancelled` flag and `app.destroy()` on cleanup, and the ticker pauses while the tab is hidden (`VillageView.tsx:15-237`).

This feature is **presentation only**: an assigned villager visibly walks to the workplace for their job, disappears inside it for a work period, reappears at the door, and resumes wandering. No engine, store, save, or gameplay behaviour changes; no new economy rules.

## Scope decisions (resolved here — flagged for owner visibility)

1. **Job-to-building mapping is the existing one.** Stokers go to the engine house (the production/generators workplace), miners to the mine entrance (drills), researchers to the lab. No fourth workplace, and no new job. "Production" in the item title is the engine house; if the owner meant a distinct production building, that is a separate building feature, not this one.
2. **A work trip is a visible cycle, not a permanent relocation.** An assigned villager wanders as today, then periodically heads for their workplace's door, walks in, is hidden for a work period, exits at the door, and resumes wandering. The villager is not permanently stationed inside the building, and not all assigned villagers are inside at once — trips are staggered so the village stays visibly populated.
3. **Hidden means unseen, not removed.** While working, the villager's sprite is not rendered; there is no interior view, no work animation, and no new art. The villager still counts as assigned in every panel and count.
4. **Work duration is a presentation cycle tied to the existing staffing/tick rules, not a new game rule.** Production keeps settling on the game tick from the assigned counts exactly as today, whether or not the villager is currently visible, inside, or wandering. The hidden period is a bounded presentation interval (plan-tuned, suggested 8–15 seconds) driven by the view's frame delta, like the existing pause/walk cycle — it does not gate, delay, or modify any production, and it does not read or write game state. The only tie to staffing is eligibility: only a villager whose job is currently assigned takes work trips (see decision 6).
5. **Unassigned villagers keep wandering.** Idle villagers take no work trips and behave exactly as in 079 (preferring campfire and house-row points). A villager whose assignment is removed mid-trip exits and becomes an idle wanderer; a newly assigned villager starts taking trips to the new workplace on the next cycle.
6. **Assignment is the only gate.** A villager takes work trips only while assigned to a job whose workplace exists in the scene — which all three do, always. Trip eligibility follows the current assignment counts, so a villager never takes a trip for a job they no longer hold, and never trips for a job they have never been assigned.
7. **Presentational only.** Work trips have no effect on production, power, lit houses, assignment rules, save data, or tick behaviour. No engine or store change; no save-version bump; no new state persisted.
8. **Pause when hidden or unmounted.** Work trips pause while the tab is hidden (a hidden villager stays hidden for the same remaining work time on return, with no jump) and stop entirely when the view unmounts, per the existing lifecycle precedent.
9. **Fallback preserved.** If a villager sprite fails to load, the existing rectangle placeholder behaviour stands and the game stays playable (078 FR-012 precedent); a placeholder villager still takes trips by position and disappears on entry.

## User Scenarios & Testing

### User Story 1 — An assigned villager walks into their workplace and works unseen (Priority: P1)

The player assigns a villager as a stoker and watches the village: after wandering, the stoker heads for the engine house, walks through the door, and disappears inside. After a work period the stoker reappears at the door and wanders off again. The same happens for miners at the mine entrance and researchers at the lab.

**Why this priority**: the trip into the building and the unseen work period are the feature. Everything else exists to keep it from breaking the village.

**Independent Test**: seed a state with one assigned villager of each job and watch the view: over the next minute each assigned villager visibly travels to the correct building, disappears on entry, stays hidden for a bounded work period, reappears at the door, and resumes wandering. Delivers the core trip on its own.

**Acceptance Scenarios**:

1. **Given** a stoker assigned, **When** the view runs, **Then** the stoker walks to the engine house door, enters, and is no longer rendered while inside.
2. **Given** a miner assigned, **When** the view runs, **Then** the miner walks to the mine entrance door and disappears on entry; a researcher does the same at the lab.
3. **Given** a villager inside a building, **When** observed, **Then** no sprite, interior view, or work animation is shown for them — the building looks the same as if they were not there.
4. **Given** a villager hidden inside, **When** the work period elapses, **Then** the villager reappears at the same door and resumes wandering from there.
5. **Given** several villagers assigned to the same job, **When** observed, **Then** their trips are staggered — not all of them are inside at once, and the village keeps visible walkers.

### User Story 2 — Unassigned villagers keep wandering, and assignment changes take effect immediately (Priority: P1)

The player unassigns a villager mid-trip: the villager exits and wanders as an idle villager. The player assigns an idle villager: production changes on the next tick, before the villager reaches the workplace, and the villager begins taking trips to the new workplace. A villager never trips for a job they do not currently hold.

**Why this priority**: staffing is a count rule; a visual layer that lags or misrepresents assignment would mislead the player about what the village is doing.

**Independent Test**: assign a villager, watch a trip begin, then unassign mid-trip — the villager exits and wanders idle, and job counts change on the next tick regardless of trip state. Delivers the assignment contract on its own.

**Acceptance Scenarios**:

1. **Given** an idle villager, **When** the view runs, **Then** the villager wanders only (campfire, house row, open ground) and never enters a building.
2. **Given** a villager inside a building, **When** their assignment is removed, **Then** the villager exits and resumes wandering as idle, and the job count drops on the next tick.
3. **Given** an idle villager reassigned to a job, **When** the assignment lands, **Then** production for that job changes on the next tick, before the villager arrives at the workplace.
4. **Given** a villager reassigned from one job to another, **When** observed, **Then** subsequent trips go to the new job's building, never the old one.
5. **Given** a villager wandering, **When** any game value is read, **Then** power, lit houses, job counts, and save data are identical to a view without work trips.

### User Story 3 — Production continues while a villager is hidden (Priority: P1)

The player watches a stoker disappear into the engine house: generators keep burning fuel and making power, drills keep digging, and labs keep producing science — exactly as if the villager were standing at the anchor. Hiding is a rendering fact, not a staffing fact.

**Why this priority**: the village's gameplay contract (076/079) is that animation never affects production; a trip must not quietly break it.

**Independent Test**: assign villagers, let them go inside, and read production over the next ticks — fuel burn, coal dug, and science gain match the assigned counts, identical to a view where the villagers never enter. Delivers the staffing guarantee on its own.

**Acceptance Scenarios**:

1. **Given** a stoker hidden inside the engine house, **When** ticks settle, **Then** generators burn fuel and make power at the staffed rate for the assigned stoker count.
2. **Given** a miner hidden inside the mine entrance, **When** ticks settle, **Then** drills dig at the running rate for the assigned miner count and available power.
3. **Given** a researcher hidden inside the lab, **When** ticks settle, **Then** labs produce science at the running rate for the assigned researcher count and power allocation.
4. **Given** all assigned villagers inside, **When** the view is observed, **Then** VillagePanel counts and the view's aria summary still show the full assigned counts.
5. **Given** the view unmounts and remounts, **When** state is read, **Then** no save write or state change is attributable to work trips.

### User Story 4 — Work trips pause when hidden and stop on unmount (Priority: P2)

The player switches to another tab mid-trip: walking and hidden periods freeze, and on return the villager resumes from the same position or remaining work time. The player leaves the village screen: the animation loop stops completely and resources are released, exactly as the current effect cleanup does.

**Why this priority**: a perpetually running ticker burns battery for a cosmetic layer and risks leaks on remount; this is the lifecycle contract for any animation in the view.

**Independent Test**: hide the tab for 10 seconds during a trip and return — the villager resumes from where it was, having advanced no distance and lost no work time. Unmount the view — no ticker or app remains. Delivers lifecycle on its own.

**Acceptance Scenarios**:

1. **Given** the tab is hidden while a villager walks to a building, **When** time passes, **Then** the villager's position does not advance.
2. **Given** the tab is hidden while a villager is inside, **When** time passes, **Then** the remaining hidden work time does not elapse.
3. **Given** the tab becomes visible again, **When** the view resumes, **Then** the villager continues from its pre-hide position or remaining work time with no teleport.
4. **Given** the view unmounts, **When** cleanup runs, **Then** the ticker stops and the PixiJS app is destroyed (no orphaned loop on remount).
5. **Given** the view remounts, **When** it initializes, **Then** exactly one animation loop runs for the new app instance.

### User Story 5 — Work trips stay cheap and preserve existing wandering (Priority: P2)

The village view runs at a smooth frame rate with a full village (12 houses, up to 26 villagers at the beds cap), and work trips add no per-frame scene rebuilds. Villagers not on a trip keep wandering exactly as in 079 — same speeds, pauses, direction sheets, and job-anchor preference.

**Why this priority**: the current `draw()` rebuilds the whole stage on every signature change; trips must not amplify that cost every frame, and must not regress the shipped wandering behaviour.

**Independent Test**: profile the view at max population with trips running — frame time stays within budget, the stage child count does not grow per frame, and non-tripping villagers wander as before. Delivers the budget on its own.

**Acceptance Scenarios**:

1. **Given** 26 villagers with some on trips, **When** profiled, **Then** the animation loop adds no measurable frame cost beyond moving and hiding sprites (no stage rebuild per frame).
2. **Given** a house is bought or a job assigned, **When** the view redraws, **Then** only the scene rebuild already required today occurs — existing walkers and any in-progress trip resume from their current position or remaining work time.
3. **Given** a villager not on a trip, **When** observed, **Then** their wandering matches 079 behaviour (speed, pauses, direction sheets, job-anchor preference).

### Edge Cases

- **Zero assigned villagers**: with all villagers idle, no one enters a building; the view is exactly the 079 wandering view.
- **All assigned villagers inside**: permitted only if the village has more than one assigned villager per job or the player accepts a momentarily empty street; staggering (US1 scenario 5) should make a fully empty village the exception, not the norm. Counts in panels remain correct regardless.
- **Sprite missing**: a villager whose sheet fails to load keeps the rectangle placeholder and still "walks" by position; on entry the placeholder disappears too, never a crash.
- **Redraw while inside**: a signature change (house bought, job assigned) rebuilds the stage; a villager inside must reappear as hidden at the same building with the same remaining work time, not snap back to the campfire.
- **Pause while mid-step**: a villager caught mid-walk to a door when the tab hides resumes the same trip; no re-pick of destination on resume.
- **Unassign while inside**: the villager exits promptly (US2 scenario 2) rather than completing the work period as a former assignee; the count change is immediate in the engine regardless.
- **Max houses**: at 12 houses the beds cap is 2 + 24 = 26; the walker count saturates there, and trip behaviour is unchanged — no more walkers appear.
- **No combat creep**: work trips are peaceful ambient motion only — no enemies, HP, attack, or defence imagery or copy (standing Constitution XI/XIII).
- **Determinism boundary**: work trips are presentational and may use the UI's own randomness; they MUST NOT consume the engine's seeded RNG (`MiningState.rng`) or touch `src/engine/`.
- **Work period bounds**: the hidden period is bounded (plan-tuned, suggested 8–15 seconds); a villager is never hidden indefinitely, and a hidden villager always exits eventually.

## Functional Requirements

- **FR-001**: The village view MUST present three workplaces — engine house (stokers / production), mine entrance (miners), and lab (researchers) — as the destinations of work trips, using the buildings already drawn in the scene. No new building, job, or workplace type is introduced.
- **FR-002**: An assigned villager MUST periodically take a work trip: walk from their current position to the door of their job's workplace, enter, be hidden for a bounded work period, exit at the same door, and resume wandering.
- **FR-003**: While inside, a villager MUST NOT be rendered (no sprite, no interior view, no work animation). The building renders exactly as it does when no one is inside.
- **FR-004**: The hidden work period MUST be a bounded presentation interval (plan-tuned, suggested 8–15 seconds), driven by the view's frame delta like the existing walk/pause cycle. A villager is never hidden indefinitely.
- **FR-005**: Work trips MUST be staggered: not all assigned villagers of a job enter at once, and the village keeps visible walkers in the ordinary case. Each villager has their own trip rhythm.
- **FR-006**: Only villagers currently assigned to a job take work trips. Unassigned (idle) villagers MUST keep wandering exactly as in 079 and MUST never enter a building.
- **FR-007**: Work trips MUST be presentational only: no change to production, power, lit houses, assignment rules, save data, or tick behaviour; production settles on the game tick from the assigned counts whether or not a villager is visible, inside, or wandering. No engine or store change; no save-version bump; no new state persisted.
- **FR-008**: Removing an assignment while a villager is inside MUST make the villager exit and resume wandering as idle; the count change takes effect on the next tick regardless of trip state. Reassigning a villager changes their subsequent trips to the new job's building.
- **FR-009**: Work trips MUST pause while the document/tab is hidden (position and remaining hidden work time frozen) and MUST stop entirely when the view unmounts (ticker stopped, PixiJS app destroyed on cleanup); resuming MUST continue from the villager's current position or remaining work time with no jump.
- **FR-010**: Movement and hidden periods MUST be driven by frame delta (ticker delta), not wall-clock reads, so hidden-tab time does not advance positions or work periods.
- **FR-011**: Work trips MUST be a constant-cost layer: one shared ticker, per-villager trip state only, no per-frame stage rebuild and no per-frame allocation churn in the hot loop. Villagers not on a trip keep 079 wandering behaviour.
- **FR-012**: A signature-change redraw (house bought, job assigned) MUST preserve each existing villager's current position and any in-progress trip (same building, same remaining work time); new walkers join from the campfire area.
- **FR-013**: A villager whose sprite fails to load MUST fall back to the existing rectangle placeholder and still take trips by position, disappearing on entry; the game stays playable.
- **FR-014**: Work trips MUST NOT consume the engine's seeded RNG or modify any state under `src/engine/`; trip randomness, if any, stays in the UI layer.
- **FR-015**: This specify step MUST NOT write code or open a PR. Those belong to the plan/tasks/implement steps.

## Key Entities

- **Work trip**: a presentational cycle for one assigned villager — walk to the door of their job's workplace, hidden work period inside, exit at the door, resume wandering. Exists only while the view is mounted; never persisted.
- **Workplace**: one of the three existing buildings — engine house (stokers / production), mine entrance (miners), lab (researchers) — each with a door/entry point on its footprint edge. The job anchors inside the footprints remain wandering destinations; the door is the trip entry/exit point.
- **Assigned villager**: a walker whose job is currently stoker, miner, or researcher (per the current assignment counts). Only assigned villagers take work trips; idle villagers only wander.
- **Hidden work period**: the bounded interval during which a villager inside a workplace is not rendered. Driven by frame delta; production settles independently on the game tick.

## Success Criteria

- **SC-001**: In a seeded state with one assigned villager of each job, each assigned villager visibly walks to the correct building, disappears on entry, stays hidden for a bounded work period, reappears at the door, and resumes wandering; idle villagers never enter.
- **SC-002**: Assigning a villager changes production on the next tick regardless of trip progress; unassigning mid-trip exits the villager and drops the count on the next tick. All game values are identical with and without work trips.
- **SC-003**: While a villager is hidden inside, generators, drills, and labs produce at the staffed rates for the assigned counts, and VillagePanel counts and the view's aria summary show the full assigned counts.
- **SC-004**: Hiding the tab for 10 seconds advances no villager position and elapses no hidden work time; returning resumes from the pre-hide position or remaining work time. Unmounting stops the loop and destroys the app; remounting runs exactly one loop.
- **SC-005**: At 26 walkers with trips running, the animation loop performs no per-frame stage rebuild (stage child count stable between signature changes) and the view holds a smooth frame rate on ordinary hardware.
- **SC-006**: Existing village tests (076/077/078/079) continue to pass unchanged; no engine, store, or save behaviour changes.

## Out of Scope

- New jobs, buildings, eras, or gameplay effects from work trips.
- Interior views, work animations, or new art assets.
- Engine/store/save changes; save-version bump; cloud save.
- Sound, paths/roads rendering, villager interaction, or dialogue.
- Day/night, weather, or seasonal cycles.
- A distinct production building separate from the engine house (see Scope decisions, decision 1).

## Assumptions

- The 640×640 top-down scene, buildings, anchors, and slot layout from 076/077/078/079 are the integration target; work trips drop into them without layout changes.
- The existing 4-frame × 4-direction sheets in `public/assets/village/villagers/` (PR #70) are complete and correctly framed at 16×16; if a sheet proves mis-framed, that is an asset fix, not a work-trip feature.
- "Production" in the item title is the engine house (generators); the job-to-building mapping is the one already in the scene. This reading is flagged for owner visibility in Scope decisions.
- Work-period duration, trip frequency, and staggering are presentation tuning (ranges in FR-004/FR-005); exact values are settled in the plan.
- npm only (no pnpm) for any tooling in later steps; no new runtime dependency is expected — PixiJS is already installed.
- No owner questions were asked for this specify step; open decisions take the coherent minimal choice recorded in Scope decisions and flagged for owner visibility.
