# Feature Specification: Walking Villagers — Villagers Wander the Village, Count Follows Houses (Item 79)

**Feature Branch**: `HOT5/bluegill` (specify step only; no implementation, no PR in this step)

**Created**: 2026-12-24

**Status**: Draft

**Input**: Item 79 — "Walking villagers: villagers wander the village, count follows houses". PixiJS 2D top view, 640×640 `VillageView`. Use the official pixijs skill (`.claude/skills/pixijs/SKILL.md`). Use npm only (no pnpm).

## Background

The village view shipped in features 076/077/078 (`src/ui/components/VillageView.tsx`) renders a 640×640 PixiJS top-down scene with pixel-art houses, workplaces, and villager sprites. Villagers currently do not walk: each villager is placed at a fixed job anchor (`ANCHORS`, `VillageView.tsx:14-19`) and only bobs in place via a sine offset and a south-facing frame advance (`VillageView.tsx:173-188`); the movement target (`tx`/`ty`) is set equal to the anchor at spawn and never changes, so no villager ever travels. Direction-aware sheets exist on disk (`public/assets/village/villagers/{idle,stoker,miner,researcher}-{n,s,e,w}.png`, 4-frame sheets from PR #70) but only the `-s` sheet is ever loaded.

Verified against this branch:

- **Scene contract**: top-down 640×640 canvas, background `0x12151d`, ground `0x1e232e` (`VillageView.tsx:41,69`). Villagers are spawned from `villageView(state, content)` job counts (`stokers`/`miners`/`researchers`/`idle`) and rendered at ×2 scale from a 16×16 frame (`VillageView.tsx:147-168`).
- **Population rules (Item 076, `src/engine/power.ts`)**: `villageBeds = starterPopulation (2) + houseCount × bedsPerHouse (2)` (`power.ts:523-524`, `src/content/mining.ts:167,171`); `settleVillage` grows `population` toward `beds` one arrival per `arrivalIntervalSec` (30s) and never above `beds` (`power.ts:543-560`). `villageView` exposes `houses`, `population`, `beds`, and per-job counts (`power.ts:568-595`). Initial state: 0 houses, population 2 (`power.ts:296-297`).
- **Presentational precedent**: assignment already changes production on the next tick regardless of animation (`VillageView.tsx:79-86`, 076 FR-011). Walking must keep that property.
- **Lifecycle precedent**: the PixiJS app is created in a `useEffect` with a `cancelled` flag and `app.destroy()` on cleanup (`VillageView.tsx:29-205`); the ticker runs unconditionally while mounted. There is no visibility pause today.

This feature is **presentation only**: villagers visibly walk around the village using the existing sprites. No engine, store, save, or gameplay behaviour changes.

## Scope decisions (resolved here — flagged for owner visibility)

1. **Wander, don't teleport.** Villagers travel between wandering points in the village (job anchors, campfire, house row, and open ground between them) at a steady, readable walking speed, with direction-aware frames matching the direction of travel and a leg animation while moving. Pauses/idle moments between trips are allowed; permanent stacking on one anchor is not.
2. **Count follows houses through population.** The number of walking villagers equals the current `population` from `villageView` — split by assigned jobs plus idle remainder, exactly as today — and `population` itself follows the house count via the existing beds rule: each house adds capacity for 2 villagers (`bedsPerHouse: 2`), on top of the starter population of 2. A new house therefore raises the walker ceiling by 2, and walkers appear as arrivals settle; the walker count never exceeds `population` or `beds`. (A literal "2 walkers per house, ignoring starters" cap would show zero walkers before the first house is built, contradicting the starter population; capacity, not a display cap, is the rule.)
3. **Job identity stays readable.** A walking villager keeps the sprite set of their current job (idle/stoker/miner/researcher) and prefers their job anchor among wandering points, but may wander to other points. Reassigning a job changes their sprite set and preferred anchor on the next redraw, as today.
4. **Presentational only.** Walking has no effect on production, power, lit houses, assignment rules, save data, or tick behaviour. No engine or store change; no save-version bump; no new state persisted.
5. **Pause when hidden or unmounted.** Walking pauses while the tab is hidden and stops entirely when the view unmounts; returning to the tab resumes from the villager's current position without a jump. The PixiJS ticker must be driven by frame delta, not wall-clock reads.
6. **Performance budget.** Walking is a small constant-cost layer: one shared ticker, per-villager position state only, no per-frame scene rebuilds, no allocation churn in the hot loop. Budgets are in Success Criteria.
7. **Fallback preserved.** If a villager sprite fails to load, the existing rectangle placeholder behaviour stands and the game stays playable (078 FR-012 precedent).

## User Scenarios & Testing

### User Story 1 — Villagers visibly walk around the village (Priority: P1)

The player opens the village view and sees villagers actually moving: they set off from the campfire, cross the ground to the engine house, mine, or lab, pause, and head elsewhere — each step animated, facing the way they walk. No villager stands frozen in a stack on one spot.

**Why this priority**: walking is the feature. Everything else (count, pause, budget) exists to serve it.

**Independent Test**: with a seeded state (1 stoker, 1 miner, 1 researcher, 1 idle), the view shows four villagers leaving their start points over the next few seconds, each changing position continuously and facing the direction of travel; production values are unchanged by the motion. Delivers walking on its own.

**Acceptance Scenarios**:

1. **Given** a villager at an anchor, **When** the view runs, **Then** the villager leaves the anchor and travels toward another wandering point, changing position every frame at walking speed.
2. **Given** a villager walking north, **When** observed, **Then** the north-facing sheet is shown; walking east/west/south shows the matching sheet.
3. **Given** a villager walking, **When** observed, **Then** the walk frames cycle (not a single static frame) at a readable cadence; when paused, the villager idles without frame churn.
4. **Given** two villagers with the same job, **When** observed, **Then** they do not move in lockstep — each has its own pace/pause rhythm.
5. **Given** a villager reaches a wandering point, **When** observed, **Then** it pauses briefly, then heads to a different point (it does not sit on the anchor forever).

### User Story 2 — Walker count follows houses (Priority: P1)

The player builds a house and, as new villagers arrive, more people appear walking in the village. The number of walkers always matches the village population, which each house raises by two beds.

**Why this priority**: "count follows houses" is half the item title; a fixed cast of four walkers would break the village's growth story.

**Independent Test**: seed states at 0, 1, and 3 houses with populations at their beds caps; the view shows 2, 4, and 8 walking villagers respectively (starter 2 + 2 per house), split by job counts plus idle. Delivers the count rule on its own.

**Acceptance Scenarios**:

1. **Given** 0 houses and population 2, **When** the view renders, **Then** 2 villagers walk.
2. **Given** 1 house built and population grown to 4 (beds cap), **When** the view renders, **Then** 4 villagers walk.
3. **Given** a house built but arrivals still settling (population below beds), **When** the view renders, **Then** the walker count equals the current population, not the beds cap, and grows as arrivals land.
4. **Given** population 5 split as 2 stokers, 1 miner, 1 researcher, 1 idle, **When** the view renders, **Then** 5 villagers walk with those job sprites.
5. **Given** a house is bought, **When** the view redraws, **Then** the existing walkers keep walking (no scene reset) and new walkers join from the campfire area.

### User Story 3 — Walking is cosmetic only (Priority: P1)

Assigning a villager to a job changes production immediately, whether or not the walk animation has reached the workplace. Walking never gates, delays, or modifies any game value.

**Why this priority**: the village's gameplay contract (076) is that animation never affects production; walking must not quietly break it.

**Independent Test**: assign a villager while watching the view; production for the job changes on the next tick while the villager is still en route. Delivers the cosmetic guarantee on its own.

**Acceptance Scenarios**:

1. **Given** an idle villager reassigned to stoker, **When** the assignment lands, **Then** stoker production changes on the next tick, before the villager arrives at the engine house.
2. **Given** walkers moving, **When** any game value is read, **Then** power, lit houses, job counts, and save data are identical to a view without walking.
3. **Given** the view unmounts and remounts, **When** state is read, **Then** no save write or state change is attributable to walking.

### User Story 4 — Walking pauses when hidden and stops on unmount (Priority: P2)

The player switches to another tab: walking stops (no wasted frames, no position jump on return). The player leaves the village screen: the animation loop stops completely and resources are released, exactly as the current effect cleanup does.

**Why this priority**: a perpetually running ticker burns battery for a cosmetic layer and risks leaks on remount; this is the lifecycle contract for any animation in the view.

**Independent Test**: hide the tab for 10 seconds and return — villagers resume from where they were, having advanced no distance during the hidden period. Unmount the view — no ticker or app remains. Delivers lifecycle on its own.

**Acceptance Scenarios**:

1. **Given** the tab is hidden, **When** time passes, **Then** villager positions do not advance.
2. **Given** the tab becomes visible again, **When** the view resumes, **Then** walkers continue from their pre-hide positions with no teleport.
3. **Given** the view unmounts, **When** cleanup runs, **Then** the ticker stops and the PixiJS app is destroyed (no orphaned loop on remount).
4. **Given** the view remounts, **When** it initializes, **Then** exactly one animation loop runs for the new app instance.

### User Story 5 — Walking stays cheap (Priority: P2)

The village view runs at a smooth frame rate with a full village (12 houses, up to 26 villagers at the beds cap) on ordinary hardware, and walking adds no per-frame scene rebuilds.

**Why this priority**: the current `draw()` rebuilds the whole stage on every signature change; walking must not amplify that cost every frame.

**Independent Test**: profile the view at max population — frame time stays within budget and the stage child count does not grow per frame. Delivers the budget on its own.

**Acceptance Scenarios**:

1. **Given** 26 villagers walking, **When** profiled, **Then** the animation loop adds no measurable frame cost beyond moving sprites (no stage rebuild per frame).
2. **Given** a house is bought or a job assigned, **When** the view redraws, **Then** only the scene rebuild already required today occurs — walking state for existing villagers is preserved across the redraw.

### Edge Cases

- **Zero / one villager**: with population 1 (only possible via a seeded/loaded edge state), a single villager still wanders alone; no division-by-population assumptions.
- **Sprite missing**: a villager whose sheet fails to load keeps the rectangle placeholder and still "walks" by position (fallback per 078 FR-012), never a crash.
- **Direction ties**: moving exactly diagonally or vertically — pick the dominant axis (horizontal if |dx| ≥ |dy|, else vertical); a villager never faces backwards.
- **Redraw while walking**: a signature change (house bought, job assigned) rebuilds the stage; walkers must reappear at their current positions, not snap back to anchors.
- **Pause while mid-step**: a villager caught mid-walk when the tab hides resumes the same trip; no re-pick of destination on resume.
- **Max houses**: at 12 houses the beds cap is 2 + 24 = 26; the walker count saturates there and no more walkers appear.
- **No combat creep**: wandering is peaceful ambient motion only — no enemies, HP, attack, or defence imagery or copy (standing Constitution XI/XIII).
- **Determinism boundary**: wandering is presentational and may use the UI's own randomness; it MUST NOT consume the engine's seeded RNG (`MiningState.rng`) or touch `src/engine/`.

## Functional Requirements

- **FR-001**: Villagers MUST move continuously between wandering points in the 640×640 view (job anchors, campfire, house row, and open ground between them) instead of remaining fixed at their spawn anchor.
- **FR-002**: Each villager MUST walk at a steady, readable speed (target: roughly 40–80 px/s on the 640×640 canvas, tuned in the plan) and MUST pause briefly at each destination before choosing a new one.
- **FR-003**: While walking, a villager MUST display the sheet for the direction of travel (N/S/E/W) and cycle the 4 walk frames of that sheet; while paused, the villager MUST idle without frame churn.
- **FR-004**: Villagers MUST keep the sprite set of their current job (idle/stoker/miner/researcher) and MUST prefer their job anchor among wandering points; reassigning a job changes the sprite set and preferred anchor on the next redraw.
- **FR-005**: The number of walking villagers MUST equal the current `population` from `villageView`, split into assigned jobs plus idle remainder, and MUST therefore follow the house count through the beds rule (`starterPopulation + houseCount × bedsPerHouse`, 2 per house). The walker count MUST never exceed `population` or `beds`.
- **FR-006**: Walking MUST be presentational only: no change to production, power, lit houses, assignment rules, save data, or tick behaviour; no engine or store change; no save-version bump.
- **FR-007**: Walking MUST pause while the document/tab is hidden and MUST stop entirely when the view unmounts (ticker stopped, PixiJS app destroyed on cleanup); resuming MUST continue from the villager's current position with no jump.
- **FR-008**: Movement MUST be driven by frame delta (ticker delta), not wall-clock reads, so hidden-tab time does not advance positions.
- **FR-009**: Walking MUST be a constant-cost layer: one shared ticker, per-villager position state only, no per-frame stage rebuild and no per-frame allocation churn in the hot loop.
- **FR-010**: A signature-change redraw (house bought, job assigned) MUST preserve each existing villager's current position; new walkers join from the campfire area.
- **FR-011**: A villager whose sprite fails to load MUST fall back to the existing rectangle placeholder and still move by position; the game stays playable.
- **FR-012**: Walking MUST NOT consume the engine's seeded RNG or modify any state under `src/engine/`; wandering randomness, if any, stays in the UI layer.
- **FR-013**: This specify step MUST NOT write code or open a PR. Those belong to the plan/tasks/implement steps.

## Key Entities

- **Walking villager**: a presentational record with current position, current destination, current job, and pace/pause phase. Exists only while the view is mounted; never persisted.
- **Wandering point**: a walkable destination in the 640×640 scene — a job anchor, the campfire, a house-row point, or an open-ground point. Job anchors are preferred for the matching job.
- **Population rule**: `beds = starterPopulation (2) + houseCount × bedsPerHouse (2)`; `population` grows toward `beds` via arrivals. The walker count is `population`, so walkers follow houses through capacity.
- **Direction sheet**: one of the four existing per-job sheets (`-n`, `-s`, `-e`, `-w`), each a 4-frame walk sheet; the sheet shown matches the direction of travel.

## Success Criteria

- **SC-001**: In a seeded 4-villager state, all four villagers change position continuously, face their direction of travel, and cycle walk frames while moving; no villager remains fixed at an anchor for more than a brief pause.
- **SC-002**: Walker counts match population at every house count: 2 at 0 houses, 4 at 1 house (beds cap), 26 at 12 houses (beds cap); during arrival settling the count equals current population, never the beds cap.
- **SC-003**: Assigning a villager changes production on the next tick regardless of walking progress; all game values are identical with and without walking.
- **SC-004**: Hiding the tab for 10 seconds advances no villager position; returning resumes from the pre-hide position. Unmounting stops the loop and destroys the app; remounting runs exactly one loop.
- **SC-005**: At 26 walkers the animation loop performs no per-frame stage rebuild (stage child count stable between signature changes) and the view holds a smooth frame rate on ordinary hardware.
- **SC-006**: Existing village tests (076/077/078) continue to pass unchanged; no engine, store, or save behaviour changes.

## Out of Scope

- New jobs, buildings, eras, or gameplay effects from walking.
- Engine/store/save changes; save-version bump; cloud save.
- Sound, paths/roads rendering, villager interaction, or dialogue.
- New art assets (078 delivered the sheets this feature uses).
- Day/night, weather, or seasonal cycles.

## Assumptions

- The 640×640 top-down scene, anchors, and slot layout from 076/077/078 are the integration target; walking drops into them without layout changes.
- The existing 4-frame × 4-direction sheets in `public/assets/village/villagers/` (PR #70) are complete and correctly framed at 16×16; if a sheet proves mis-framed, that is an asset fix, not a walking feature.
- "2 villagers per house" is read as the beds capacity rule (`bedsPerHouse: 2` plus starter population), so the walker count is `population` — never a display cap that hides starters before the first house. This reading is flagged for owner visibility in Scope decisions.
- Walking speed and pause durations are presentation tuning (target ranges in FR-002); exact values are settled in the plan.
- npm only (no pnpm) for any tooling in later steps; no new runtime dependency is expected — PixiJS is already installed.
- No owner questions were asked for this specify step; open decisions take the coherent minimal choice recorded in Scope decisions and flagged for owner visibility.
