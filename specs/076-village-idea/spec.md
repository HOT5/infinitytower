# Feature Specification: Village Jobs & Population (Item 76 — village idea, coal era)

**Feature Branch**: `076-village-idea` (specify step only; no implementation, no PR in this step)

**Created**: 2026-12-24

**Status**: Draft

**Input**: Owner design doc `specs/076-village-idea/idea.md` (Dec 24, 2026, @Danylo) — "the village idea": visible villagers, jobs, population growth via houses, a PixiJS village view, coal era first, later eras as roadmap. The coal/power/drill/lab/Steelworks basics are already shipped; villager jobs, population growth and the later eras are proposals. Three open decisions in the idea doc are resolved here as scope decisions (anonymous villagers; 12-house coal-era limit; ascension carry-over = extra shafts only) — see **Scope decisions**.

## Background

The shipped game (verified against this branch) has a complete coal/power loop with **no people in it**:

- **Generators** (`src/content/mining.ts:96-107`, `src/engine/power.ts:46-154`): burn 1 coal/s, make 2 power/s (3 after Better engine), starter count 1. `settleGenerators` burns fuel and `powerMadePerSec` returns `count × effective rate` — generation depends only on owned count and fuel, never on staffing.
- **Drills** (`mining.ts:108-119`, `power.ts:164-260`): draw 1 power, dig 3 coal/s (5 after Better drill bit), starter 0. `drillsRunning` = `min(owned, floor(drillPower / draw))` — power only.
- **Labs** (`mining.ts:120-130`, `power.ts:296-392`): draw 2 power, make 1 science/s, starter 0. `labsRunning` = `min(owned, floor(labPower / draw))` under the `labSharePercent` split.
- **Research** (`mining.ts:131-156`): Better engine (200), Better drill bit (2 000), Steelworks era goal (40 000, prereqs both).
- **Village presentation** (`power.ts:479-506`, `src/ui/components/VillageGrid.tsx`): milestone houses light at total-power **capacity** thresholds 25/50/100 (one house each, derived, monotone). It is a scoreboard, not a settlement: no houses to buy, no people, no jobs.
- **Screen** (`src/ui/screens/MineScreen.tsx`): left column Generator/Drill/PowerSplit cards + Mine button; centre `VillageGrid`; right column Lab card, research, village status. Store actions (`src/state/store.ts:23-30`): `swing`, `tick`, `buyGenerator`, `buyDrill`, `buyLab`, `buyCoalResearch`, `setLabSharePercent`, `reset`.
- **State** (`src/engine/model.ts`): `PowerState` = generator/drill/lab counts, science, `labSharePercent`, `researchedIds` — no village fields. Save: `CURRENT_SAVE_VERSION` 21, `SAVE_KEY` `infinity-tower/070-save` (`src/engine/save/schema.ts:5-6`).
- **Stack**: React 18.3 + Vite 5 (`package.json`). No PixiJS dependency installed. The idea doc proposes PixiJS React 8 / PixiJS 8 — that package line targets React 19; upgrading React for this feature is out of scope (Scope decision 8).

This feature turns the scoreboard into a settlement: people with jobs, houses with beds, and a rendered village — without changing the shipped rates, prices, research, or era-end behaviour.

## Scope decisions (resolved here — flagged for owner visibility)

1. **Staffing gates production; owned machines alone do nothing.** A machine works only when it has both a villager and power (idea doc, "Villagers"). Effective counts become `min(owned, staffed, power capacity)` for drills and labs, and staffed generators make power (an unstaffed generator burns nothing and makes nothing — the player must assign a stoker before the first power appears; the starter camp's two villagers start idle). This is the one deliberate change to shipped behaviour: `powerMadePerSec`, `drillsRunning`, and `labsRunning` become staffing-aware. Machine purchase, prices, burn/dig/science rates, and the power-split slider are unchanged. **Why coherent**: the idea's loop ("First power. One villager becomes a stoker…") requires it, and the current code has no staffing seam to reuse — the staffing gate is the feature, not a re-skin.
2. **Villagers are anonymous counts, not individuals.** Jobs are counts (`stokerCount`, `minerCount`, `researcherCount`); idle = population − assigned. No names, no per-person identity, no stories (resolves idea doc question 1). Assignment is free and instant (idea doc), clamped to population and to the number of machines of that kind; a request beyond either limit is a same-reference no-op, never a partial move. Newcomers may be auto-assigned to a chosen default job (idea doc risk table) — the default is idle; auto-assign is a later tuning knob, not required for v1.
3. **Houses are bought with coal; beds drive population.** First house 30 coal, each next house costs 30% more than the previous (`30 × 1.3^(n−1)`, Decimal). Each house adds 2 beds; the camp starts with 2 villagers (0 houses). A newcomer arrives every 30 seconds until beds are full, including while the player is away (within the existing 8-hour offline cap, `PRODUCER_OFFLINE_CAP_MS`). Nobody dies or leaves. House price, beds, interval, and growth are declarative content, not engine constants.
4. **12 houses is the coal-era limit** (resolves idea doc question 3). At 12 houses the village holds 26 villagers (2 + 24 beds). Buying beyond 12 is a no-op. The limit is authored content so later eras can raise it.
5. **Each house needs 1 spare power.** A house draws 1 power from the unused pool (`powerMadePerSec − powerUsedPerSec` for drills and labs). Houses do not gate beds: if spare power is short, the newest houses are unlit in the view but beds stay full. Purchase itself requires only coal; the power draw is ongoing and derived, never persisted.
6. **Coal era only.** Jobs are exactly stoker / miner / researcher / idle. No automation research (machines always need a person in the coal era — automation is a later-era idea), no era-specific jobs, no supply chains. The later-eras table (Industry → Oort Cloud) is roadmap only.
7. **Ascension carry-over = extra shafts only** (resolves idea doc question 2). Ascension itself is not built by this feature; when it arrives, the only carry-over is shaft count (1 → 3 after first ascension → 5 after second, per the idea doc). No other bonuses are promised by this spec.
8. **PixiJS renders; React owns state and controls.** A PixiJS 8 application is mounted imperatively inside a React component (vanilla PixiJS inside `useEffect`, canvas host div) — no React 19 upgrade, no new peer-dependency risk. `@pixi/react` may be used only if a React-18-compatible version is verified at plan time; otherwise the vanilla mount is the implementation. The Pixi view is presentation only: production never waits for a villager to arrive, and assignment controls exist as DOM `+`/`−` buttons (accessible, testable) with Pixi building clicks dispatching the same actions. The current CSS `VillageGrid` is replaced by this view.
9. **Save: optional fields, no version bump, no migration.** New village fields ride the existing optional power slice with graceful defaults (0 houses, population 2, all jobs 0) — the 062–066 precedent on the optional slice. `CURRENT_SAVE_VERSION` stays 21. A save missing the fields loads as a fresh camp.
10. **Numbers from the idea doc are first guesses.** The house-price table in the idea doc (30 / 51 / 111 / 245 / 538) matches `30 × 1.3^(n−1)` at the sampled house counts within rounding; the formula governs, the table is illustrative. The idea doc's full-village arithmetic (12 stokers, 4 miners, 10 researchers; Steelworks in ~67 minutes) is rough and needs playtesting — this spec fixes the rules, not a balance guarantee.

## User Scenarios & Testing

### User Story 1 — Staffing makes the machines work (Priority: P1)

A fresh player has two idle villagers, one generator, and 20 coal. They assign a villager as stoker: the generator burns coal and makes 2 power/s. Without a stoker, the generator sits idle and makes nothing. They buy a drill and assign the second villager as miner: coal arrives automatically at 3/s (power permitting). They buy a lab and assign a researcher (needs a third villager — see Story 2): science accrues. Moving a villager is free and instant; idle villagers wait at the camp.

**Why this priority**: the feature's core loop — "people you can see" and "choices, not only bigger numbers". Without it, jobs are decoration.

**Independent Test**: seeded engine run — with 1 generator owned and 0 stokers, `powerMadePerSec` is 0 and no coal is burned over a tick; assign 1 stoker, tick, power is made and coal decreases. Buy a drill with 0 miners → no coal dug; assign 1 miner → coal accrues. Assigning more stokers than generators, or more villagers than exist, is a no-op returning the same state. Delivers the staffing gate on its own.

**Acceptance Scenarios**:

1. **Given** a fresh game (1 generator, 2 idle villagers, coal in stock), **When** no stoker is assigned and time passes, **Then** no coal is burned and power made is 0.
2. **Given** 1 stoker assigned, **When** time passes with coal in stock, **Then** the generator burns 1 coal/s and makes 2 power/s (3/s after Better engine).
3. **Given** a drill owned with 0 miners, **When** power is available, **Then** the drill digs nothing; with 1 miner assigned it digs 3 coal/s (5/s after Better drill bit).
4. **Given** a lab owned with 0 researchers, **When** power is allocated, **Then** no science accrues; with 1 researcher it accrues 1 science/s.
5. **Given** 2 villagers, **When** the player tries to assign 3 stokers, **Then** the assignment is rejected (no state change) and 2 remain idle/assigned as before.
6. **Given** a villager assigned as miner, **When** the player moves them to researcher, **Then** the move is free and instant — no cost, no delay, no lost production beyond the tick boundary.

### User Story 2 — Houses grow the village (Priority: P1)

The player buys a house for 30 coal. Newcomers arrive one every 30 seconds until the 2 new beds are full. With 3 houses the village holds 8 villagers. At 12 houses (max) it holds 26. Coming back after a break, newcomers have arrived (up to the 8-hour cap). Houses draw 1 spare power each; with too little spare power the newest houses show unlit, but the people are still there.

**Why this priority**: population is the resource that makes job choices interesting; without growth the player stalls at two villagers.

**Independent Test**: seeded engine run — buy house 1 (30 coal deducted); advance 30s → population 3; advance 30s → population 4; further ticks → still 4 until another house. Buy house 13 → rejected. With 1 house and 0 spare power, the house reads unlit while population still grows. Delivers growth on its own.

**Acceptance Scenarios**:

1. **Given** 30+ coal, **When** the player buys the first house, **Then** 30 coal is deducted and the village has 2 extra beds.
2. **Given** an empty bed, **When** 30 seconds pass, **Then** exactly one newcomer arrives; when beds are full, no more arrive until another house is bought.
3. **Given** 12 houses owned, **When** the player tries to buy a 13th, **Then** nothing is spent and the house count stays 12.
4. **Given** a house bought and spare power below the number of houses, **When** the village renders, **Then** the newest houses are unlit but population continues to grow to full beds.
5. **Given** the player is away for 2 hours, **When** they return, **Then** newcomers have arrived up to full beds (offline cap 8 hours applies).
6. **Given** the player cannot afford the next house (price is 30% more than the last), **When** they attempt the purchase, **Then** nothing is spent and the house count is unchanged.

### User Story 3 — The village view shows the work (Priority: P1)

The centre of the screen shows the village from above in a cosy pixel style: camp, houses, engine house, mine entrance, lab, and an empty plot for the future Steelworks. Assigned villagers walk to their work and stay there; idle ones return to the campfire. A shovel marks a stoker, a pickaxe a miner, a flask a researcher. Smoke rises from running engines, windows light with power, and everything goes quiet without coal. Clicking a building adds or removes a worker; `+`/`−` buttons do the same.

**Why this priority**: the view is the scoreboard — progress readable without looking at a number (idea doc). The existing milestone grid is a placeholder for this.

**Independent Test**: render the screen with a seeded state (1 stoker, 1 miner, 1 house) and assert the view reports the correct job counts and lit state; the DOM `+`/`−` controls dispatch assignment actions; the Pixi canvas host mounts and unmounts without errors. Delivers presentation on its own.

**Acceptance Scenarios**:

1. **Given** a stoker assigned, **When** the village renders, **Then** a villager is shown at the engine house with a shovel marker.
2. **Given** an idle villager, **When** the village renders, **Then** the villager is shown at the campfire.
3. **Given** the player clicks the lab building (or presses its `+`), **When** a villager is available, **Then** one villager becomes a researcher and the view updates.
4. **Given** generators starved (no coal), **When** the village renders, **Then** smoke stops and windows go dark — production state is visible, not just numbers.
5. **Given** the village view, **When** a screen reader or keyboard user explores it, **Then** job counts and lit state are announced via accessible labels and the `+`/`−` controls are operable without the canvas.

### User Story 4 — Dilemmas, not just bigger numbers (Priority: P2)

A full village (26 villagers) must split hands: roughly 12 stokers to power everything, 4 miners for coal, 10 researchers for science. The player feels the trade-off: a newcomer can research or dig the coal that pays for the next house. Research (Better engine, Better drill bit) frees power and hands, changing the best split.

**Why this priority**: the design goal ("choices, not only bigger numbers"). This story validates that the rules create tension, not a single best split.

**Independent Test**: engine run at full village — with 12 stokers / 4 miners / 10 researchers and Better engine researched, verify power made, coal dug, and science rates against the authored rates; verify that shifting one villager from researcher to miner changes science and coal rates in opposite directions. Delivers the dilemma check on its own.

**Acceptance Scenarios**:

1. **Given** a full village split 12/4/10 with Better engine researched, **When** rates are computed, **Then** power made, coal dug, and science match the authored per-machine rates capped by staffing and power.
2. **Given** a villager moved from researcher to miner, **When** rates are recomputed, **Then** science/s decreases and coal/s increases (or stays capped by power) — the split matters.
3. **Given** the player has researched Better engine, **When** the same split is compared to pre-research, **Then** fewer stokers are needed for the same power, freeing hands for other jobs.

### Edge Cases

- **Assignment over machines**: assigning more stokers than generators owned is clamped/no-op; excess villagers stay idle. Same for miners vs drills, researchers vs labs.
- **Starvation**: with coal at zero, stokers make nothing (generators starved) — the existing starved state and banner carry over; villagers do not leave or die.
- **Power shortfall**: drills/labs stop by the existing power-capacity rules, now additionally capped by staffing; stop reasons (starved / diverted / supply / no-allocation) remain queryable.
- **House power shortfall**: newest houses unlit; beds unaffected; population still grows.
- **Offline**: newcomers arrive during absence up to the 8-hour cap; production follows existing offline settlement rules (staffed machines, capped window).
- **Save/load**: missing village fields load as a fresh camp (0 houses, 2 villagers, all idle) with a warning, never a crash; no version bump.
- **Invalid content**: house price growth ≤ 1, beds < 1, arrival interval ≤ 0, or coal-era house limit < 1 fails load-time validation.
- **No combat**: no HP, enemies, attack/defence, or countdowns anywhere in copy or mechanics (standing smoke-gate regex).
- **Animation ≠ production**: a villager walking to work never delays the first tick of production; rendering failures (WebGL unavailable) fall back to the DOM job controls and counts, never blocking play.
- **Decimal everywhere**: coal prices, burns, and rates are `Decimal` via `src/lib/decimal.ts`; no `Math.random()` or `Date.now()` in the engine; arrival timing derives from tick `elapsedMs` inputs only.

## Functional Requirements

- **FR-001**: The system MUST track, per village: houses owned, population, and counts of stokers, miners, and researchers. Idle villagers are derived as population minus assigned. Initial state: 0 houses, 2 villagers, all idle.
- **FR-002**: Assigning or unassigning a villager MUST be free and instant, MUST be clamped to population and to the number of machines of that kind, and MUST be a no-op (same state reference) when the request exceeds either limit.
- **FR-003**: A generator MUST make power only when staffed by a stoker and fuelled with coal; an unstaffed generator MUST burn nothing and make nothing.
- **FR-004**: A drill MUST dig only when staffed by a miner and powered; a lab MUST make science only when staffed by a researcher and powered. Effective running counts are the minimum of owned, staffed, and power capacity.
- **FR-005**: Buying a house MUST deduct its coal price exactly, MUST be rejected (same state reference, nothing spent) when unaffordable or when 12 houses are already owned, and MUST add 2 beds.
- **FR-006**: One newcomer MUST arrive every 30 seconds of elapsed game time until beds are full, including offline up to the existing 8-hour cap. Nobody dies or leaves.
- **FR-007**: Each house MUST draw 1 spare power from the unused pool; houses beyond the spare-power count MUST render unlit while beds remain usable.
- **FR-008**: House price, beds per house, arrival interval, and the coal-era house limit MUST be declarative content with load-time validation; re-tuning MUST be a data edit, never an engine edit.
- **FR-009**: The village view MUST show camp, houses, engine house, mine entrance, lab, and an empty Steelworks plot; assigned villagers at their workplaces with job markers (shovel/pickaxe/flask), idle villagers at the campfire; smoke when engines run and lit windows with power.
- **FR-010**: Assignment controls MUST exist as DOM `+`/`−` buttons per job; clicking a building in the Pixi view MUST dispatch the same assignment actions. The view MUST expose job counts and lit state through accessible labels.
- **FR-011**: Animation MUST be cosmetic only — production MUST never wait for a villager to arrive, and a rendering failure MUST NOT block play or controls.
- **FR-012**: All unbounded quantities (coal, prices, rates) MUST be `Decimal`; the engine MUST stay deterministic and clock-free (time enters only as `elapsedMs` inputs; seeded RNG only).
- **FR-013**: The era goal (Steelworks) and its preview MUST remain visible from the start and unchanged by this feature; no new era content is introduced.

## Key Entities

- **Villager (anonymous)**: a population unit. Attributes: job (stoker / miner / researcher / idle). No identity, name, or per-person state.
- **House**: a purchased building. Attributes: coal price (growth curve), beds (2), spare-power draw (1).
- **Job assignment**: counts of villagers per job, clamped by population and machine counts.
- **Village view**: presentation state derived from houses, population, staffing, power, and fuel — rendering only, never a production input.

## Success Criteria

- **SC-001**: A fresh player can assign a stoker and see power being made within the first minute of play; with no stoker, no power is made.
- **SC-002**: Population grows from 2 to 26 as the player buys up to 12 houses, with newcomers arriving every 30 seconds; a full village is reachable in the coal era.
- **SC-003**: At a full village, shifting one villager between jobs measurably changes at least one production rate (coal/s or science/s) in the expected direction.
- **SC-004**: The village view renders job counts, lit/unlit houses, and workplace presence correctly for seeded states, and `+`/`−` controls change assignments.
- **SC-005**: Existing coal/power/drill/lab/research tests continue to pass; new staffing, house, and population tests cover the acceptance scenarios above.
- **SC-006**: A save written before this feature loads as a fresh camp (0 houses, 2 villagers) without error; a save written with this feature round-trips houses, population, and job counts.

## Out of Scope / Later Eras (roadmap only)

- **Industry**: Deep shaft great project; equipment to reinforce shafts and find resources; village becomes a steel town.
- **Materials**: Alloy smelter; supply chains (one job feeds another); foundry city.
- **Fusion**: Fusion reactor; automation frees people for expert jobs; bright city.
- **Solar system**: Mass driver; crews sent to other worlds; launch port.
- **Oort Cloud**: Colony ship; choosing who goes; home of the fleet.
- **Automation research**: machines running without a person (coal era: always staffed).
- **Ascension**: implementation itself (carry-over decision recorded in Scope decision 7).
- **Named villagers / stories**: anonymous by decision.
- Old resources stay useful: coal later becomes the carbon in steel (idea doc).

## Assumptions

- The idea doc's numbers (30s arrival, 30% house growth, 12-house limit, 2 beds, 1 spare power per house) are adopted as authored content defaults and need playtesting, not simulation.
- The current power model (capacity-based village milestones at 25/50/100) is superseded by purchasable houses; the milestone presentation is removed with the CSS grid, but its "next threshold" guidance is replaced by house price / bed guidance.
- PixiJS 8 (vanilla mount in React) is the rendering approach; `@pixi/react` is used only if a React-18-compatible version is verified at plan time.
- Art assets must be original or licensed (idea doc); the plan must source or draw them.
- No owner questions were asked for this specify step; all open decisions take the coherent minimal choice recorded above and flagged for owner visibility.
