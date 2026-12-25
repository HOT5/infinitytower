# Feature Specification: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Feature Branch**: `HOT5/multi-ore-mining` (specify step only — no implementation, no PR in this step)

**Created**: 2026-12-25

**Status**: Draft — awaiting owner review. `/speckit-plan` starts only after the owner confirms or amends the decisions flagged in "Design decisions resolved here" below.

**Input**: Owner direction: "add mining of different ores and, in parallel, mine development, energy generation, resource production and settlement management — the player must feel the possibility to play 'in width' (parallel tracks), not just go forward following a fixed plan." Owner brainstorm result: twelve text-first ideas (`brainstorm/ideas.md` in the `astra-brainstorm` workspace, uncommitted there) — feedstock for the follow-on slices, mapped in "Direction roadmap" below.

## Current state (verified on this branch, base `a7510b4` = latest `origin/main`)

The game on `main` is the coal-era operation (Power Era MVP rows 062–067 shipped; village rows 076–083 shipped):

- **One ore, one currency.** Coal is the only `oreTypes` entry, the generator fuel, the purchase price for machines and houses, and the whole economy (owner decision 2026-12-23: coal replaces credits). There is no sell action, no market, no shafts/veins, no depletion, no backpack anywhere in the current build.
- **The fixed plan.** Tap → flat +1 coal (always succeeds, no RNG) → staffed generators burn coal → power → the share slider splits power between drills (dig coal) and labs (science) → the research trio (Better engine 200, Better drill bit 2 000, Steelworks 40 000 science) → Steelworks ends the era and previews Industry ("better equipment, deeper shafts, new resources").
- **Scalar machine slices.** Generator/drill/lab counts are scalars; miners staff all drills globally; drill power is rationed in purchase order (063); the engine reads ore ids only from content (Principle II).
- **Village.** Houses (30 × 1.3ⁿ coal, 2 beds, cap 12) grow population; villagers staff as stokers/miners/researchers; the 083 settlement scene is presentation-only.
- **Persistence.** Save v21; keyed `inventory: Record<string, Decimal>`; offline settlement through the 8 h-capped `settleProducers` fan-out (067).

The player today follows exactly one track: everything is coal, everything funds everything else. That is the "going forward following a fixed plan" the owner wants to widen.

## Design decisions resolved here — flagged for owner visibility

Each item is an informed guess made for this specify step, with the alternative noted. None blocks planning; the owner may amend any of them before `/speckit-plan`.

1. **The ore set: iron, copper, gold added to coal.** The classic industrial trio fits the era-end promise of "new resources"; three new channels establish parallel tracks without overwhelming the early game; the GTNH reference (`docs/gtnh-2.9.3-ore-reference.md`) stays the source for later expansion. The set is content data — resizing or renaming it is tuning, not redesign. Alternative: two ores (iron + copper) for an even smaller first step, or a GTNH-flavoured set.
2. **Mining mechanism: per-ore drill fleets + a selectable tap target.** No deposit/vein system in this slice — the coal-era build has no geology model, and reintroducing one belongs to the mine-development follow-on slice (the deferred Industry row's survey→extract model). Fleets extend the existing drill seam as data (Constitution II/XI/XIII): one authored fleet definition per ore target.
3. **The value loop: sell non-coal ore for coal at static authored rates.** Coal stays the single currency (owner decision 062 stands); iron/copper/gold are income goods. A static per-unit rate is the ponytail-minimal sink that makes parallel mining worth something immediately (Principle VI: P1 alone is a viable increment). The pre-coal-era dynamic market (013/018) is deliberately NOT revived here. Alternative: no selling in this slice (ores stockpile toward follow-on sinks) — rejected as shipping inert content.
4. **No unlock gating on ore targets; pacing comes from coal-priced drill costs.** Coal's fuel-critical role keeps the core plan intact on its own (no coal → no power → nothing runs), so breadth can be available from frame one — which is exactly the owner's "not just go forward" feel. Alternative: gate copper/gold behind research rows.
5. **Power rationing across fleets in authored fleet order, coal first.** This extends 063's purchase-order rationing; coal-first protects the fuel line (generator fuel security outranks income fleets when power is short). Alternative: equal split across owned fleets — flagged for owner.
6. **All numbers are unsimulated first guesses** (house convention: the ledger's numbers are first guesses, tuned in spec/plan). The binding balance invariant: **coal remains fuel-critical** — no tuned configuration may let an all-income operation out-earn or out-run a mixed operation, because stopping coal mines starves the generators and every fleet with them. Indicative first guesses (tune at plan): new fleets draw ~1 power/s and dig ~2/s; sell rates ~2 / ~3 / ~5 coal per iron / copper / gold unit; drill base prices ~25 / ~40 / ~60 coal with the existing 1.15 growth; flat tap +1 for any target.
7. **Miner staffing stays global.** One miner pool staffs all drill fleets (the existing assign action is unchanged); per-fleet miner assignment is a candidate for the settlement-management follow-on, not this slice.

## Direction roadmap — follow-on slices (direction only, NOT specced here)

The owner's breadth plan continues with four follow-on slices. Proposed order with rationale; the owner's enumeration ("mine development, energy generation, resource production, settlement management") is an equally valid alternative — the proposal reorders by dependency and by the brainstorm's ★ picks.

| Order | Slice | What it deepens | Brainstorm ideas mapped (ideas.md) | Why here |
|---|---|---|---|---|
| 1 | **Multi-ore mining (this spec)** | Ore channels, drill fleets, tap target, sell-for-coal, parallel-production overview | — | Establishes the parallel-track feel; every later slice builds on multiple channels |
| 2 | **Energy generation** | Generator/fuel breadth under the new multi-fleet power load | ★ Fuel forecast (#1), ★ Power breakpoints (#2), Fuel reserve rule (#4) | Power is the core fantasy (Constitution XIII) and multi-fleet drills now compete for it; the owner's two ★ picks target exactly this tension |
| 3 | **Resource production** | Ore processing/refining (structural sinks turning raw ore into components), machine upgrades, queued purchases | Standing orders (#5), Experimental shifts (#6) | Gives iron/copper/gold deep roles beyond selling; deepens the machine tracks this slice opened |
| 4 | **Mine development** | Shafts, depth model, deposit composition — the geological source of ores (deferred Industry row: survey→extract; depth replaces the old tier/credit model) | Manual prospecting streaks (#3) is a candidate rider | The biggest system change; deposit mixes make multi-ore geological; lands after the economy stabilises on flat fleets |
| 5 | **Settlement management** | Village as a management surface: crew qualifications, saved crew plans, per-fleet staffing | Operating contracts (#7), Crew qualifications (#8), Saved crew plans (#12); cross-cutting: Personal pace records (#9), Shift ledger (#10), Offline loss report (#11) | Management/polish layer rides on stable production systems; the cross-cutting "feel" ideas attach to the nearest slice |

Each follow-on is its own feature with the full SDD flow (Constitution sequential-delivery rule: one feature at a time, spec → plan → tasks → implement).

## User Scenarios & Testing

### User Story 1 — Mining different ores in parallel (Priority: P1)

From a fresh start the player keeps tapping and buying coal drills to fuel the generators — and also buys drills for iron, copper, and gold targets. Every ore channel stocks up at the same time, and one production overview shows each ore's stock and per-second rate beside the power and science readouts. The operation reads as a multi-track enterprise instead of a single-ore pipeline.

**Why this priority**: this is the owner's breadth goal — the parallel-track feel IS the feature; without it the new ores are more coal.

**Independent Test**: fresh save → tap coal → buy a coal drill and an iron drill → the iron stock grows beside the coal stock, and the overview shows both rates with no navigation. Deliverable and demonstrable on its own.

**Acceptance Scenarios**:

1. **Given** a fresh save, **When** the player buys a drill for the iron target, **Then** an iron drill fleet exists, its stock starts growing at the authored rate while powered and staffed, and the overview shows the iron stock and rate beside coal's.
2. **Given** several fleets running, **When** the player watches the overview, **Then** every channel's stock and rate are displayed simultaneously (coal, iron, copper, gold), and a channel that stops (power lost, unstaffed) visibly shows it in its own readout.
3. **Given** drills owned for three ore targets with power and miners available, **When** production ticks, **Then** all three stocks grow simultaneously at their own authored rates.
4. **Given** a fresh save, **When** the player looks from frame one, **Then** every ore target is visible and selectable (no hidden gating), and empty channels read 0.

---

### User Story 2 — The ores pay for the operation (Priority: P1)

The player sells mined ore for coal at authored static rates. Coal stays the only currency — fuel and prices — while iron, copper, and gold are income goods. The player chooses the fleet mix: coal fleets keep the generators fuelled, income fleets convert spare digging into buyable coal.

**Why this priority**: without a value loop, parallel mining is inert; selling is the minimal sink that preserves the single-currency decision.

**Independent Test**: stockpile iron → sell → coal rises by exactly stock × rate; selling with zero stock changes nothing. Deliverable on its own.

**Acceptance Scenarios**:

1. **Given** a positive iron stock, **When** the player sells iron, **Then** coal increases by exactly stock × the authored rate and the iron stock empties.
2. **Given** zero stock of an ore, **When** the player attempts to sell it, **Then** nothing changes — no coal gained, no error state.
3. **Given** any sale, **When** observed, **Then** coal is the only currency that moves; machine and house prices stay coal-denominated.
4. **Given** income fleets selling steadily, **When** the player lets the coal supply run to zero, **Then** the generators starve, every fleet visibly stops with its reason, and production resumes when coal is mined again — the fuel-critical invariant holds.

---

### User Story 3 — Hand-mining what you choose (Priority: P2)

The tap button yields the player-selected ore at a flat authored quantity, default coal. Manual play joins the breadth: hand-stockpile iron toward the next drill, or hand-fuel the generators, switching the target as needs change.

**Why this priority**: the manual interaction is where the player spends most taps; breadth there deepens the feel, but auto-production alone is shippable without it.

**Independent Test**: switch the tap target to copper → tap → copper stock rises by the authored quantity per tap while coal stays unchanged.

**Acceptance Scenarios**:

1. **Given** the default state, **When** the player taps, **Then** coal rises by the authored tap quantity exactly as today (behaviour byte-identical for the coal target).
2. **Given** the tap target switched to iron, **When** the player taps, **Then** iron rises by the authored quantity, coal does not move, and the chosen target survives a reload.
3. **Given** any target, **When** the player taps, **Then** the tap always succeeds (never blocked), consumes no random roll, and no ore quantity can go negative anywhere.

---

### Edge Cases

- **Zero coal**: generators starve → power 0 → every drill fleet stops; each stopped fleet shows its reason (the existing taxonomy extended with a power-short reason for fleets that lose the rationing race); restoring coal resumes all fleets without manual restart.
- **Lab diversion**: the share slider cut reduces drill power → fleets ration in authored order (coal first); a fleet that gets no power shows the visible reason, never a silent stall.
- **Unstaffed**: the miner pool is empty → all fleets idle with the existing unstaffed reason; assigning miners resumes production.
- **Old save (v21, scalar drill count)**: loads losslessly — the scalar count becomes the coal fleet, other fleets start at 0, the tap target defaults to coal; no console errors, no progress lost (Principle V).
- **Missing or unknown inventory keys**: read as zero through the existing graceful-default idiom; a corrupt field degrades, never throws.
- **Sell with zero stock**: no-op; state reference unchanged (store convention).
- **Tap**: never blocked, never fails (existing guarantee preserved); no RNG is consumed by taps or sells — this feature introduces no new randomness.
- **Offline**: all fleets settle inside the existing 8 h-capped producer fan-out; the cap semantics are unchanged and the offline path owns the cap end-to-end (the 061/067 lesson); selling never accrues offline — it is an active player action.
- **Invalid content**: a fleet, tap target, or sell rate referencing an unknown ore id, a non-positive rate/price, or growth ≤ 1 is rejected by the load-time validator with the existing problem-list pattern.
- **Huge numbers**: every stock, rate, and price is Decimal; display uses the existing compact notation.
- **Village**: house prices stay coal; population, staffing, and lit-house logic are untouched by this feature.

## Requirements

### Functional Requirements

- **FR-001**: The game MUST support four ore channels — coal (existing) plus iron, copper, and gold (new) — authored entirely as declarative content data; no ore id may be hardcoded in engine, store, or UI logic (Constitution II; the engine keeps reading ore ids only from content).
- **FR-002**: Drills MUST be organised as per-ore fleets; each fleet is authored data (dig rate per second, power draw per second, base price, price growth). Buying a drill adds one to the player-selected fleet at its coal price, keeping the existing purchase idiom: affordable-at-equality Decimal comparison, exact deduction, reject changes nothing.
- **FR-003**: Running drills MUST be allocated across fleets in the authored fleet order (coal first — fuel-line protection): each fleet runs as many drills as the remaining drill power (at that fleet's draw) and the remaining miner staffing allow. The global miner pool continues to cap the total running drills (the existing assign action is unchanged).
- **FR-004**: A stopped drill fleet MUST show a visible reason per fleet — the existing taxonomy (starved / unstaffed / diverted) extended with a power-short reason for a fleet that loses the allocation race; no fleet may stall silently.
- **FR-005**: The tap MUST yield the player-selected ore target at a flat authored quantity; the default target is coal; the selection persists in the save; the tap stays always-succeeding, gate-free, and RNG-free.
- **FR-006**: Every non-coal ore MUST be sellable for coal at a static authored per-unit rate through a player action that sells the ore's whole current stock; coal MUST NOT be sellable; no dynamic prices, trends, or market machinery in this slice.
- **FR-007**: A production overview MUST show every ore channel simultaneously — stock and per-second rate per ore — beside the existing power made/used and science readouts, visible without navigation on the mine screen. This is the parallel-track dashboard: the whole operation at one glance.
- **FR-008**: All new gameplay quantities MUST be Decimal (Constitution III); affordability and rate comparisons use exact Decimal comparison; native numbers appear only in bounded UI counters, per the existing pattern.
- **FR-009**: Existing saves MUST load losslessly: the scalar drill count maps to the coal fleet; new fields (keyed fleet counts, tap target) default sanely when absent; load never throws to the UI (Constitution V). Whether this ships as a schema-version bump or as optional fields with graceful defaults (the 076 precedent) is decided at plan under Principle V; either way no player progress is lost.
- **FR-010**: Offline settlement MUST include every drill fleet inside the existing 8 h-capped producer fan-out; cap semantics unchanged; selling never accrues offline.
- **FR-011**: The content validator MUST reject: fleet/tap/sell ore references not present in the ore types, non-positive dig/burn/sell rates and prices, and price growth ≤ 1 (the existing load-time problem-list pattern).
- **FR-012**: The generator fuel rule MUST stay unchanged: burn clamps to available coal, coal never goes negative; coal remains fuel, currency, and the price channel for machines and houses.
- **FR-013**: The research trio (Better engine, Better drill bit, Steelworks) MUST keep its current costs, effects, and prerequisites in this slice; the era goal stays Steelworks with the Industry preview. Ore sinks for the new ores land in the resource-production follow-on.
- **FR-014**: Village behaviour (houses, population arrivals, staffing, lit houses, the settlement scene) MUST be unchanged by this slice.
- **FR-015**: The engine MUST stay pure and deterministic: settlement takes elapsed time as input, no clock or native randomness is added, and this feature introduces no new RNG draws (taps and sells are deterministic-flat).
- **FR-016**: No combat words may appear in the engine or the rendered UI (the existing smoke-test combat-regex gate stays green).
- **FR-017**: Any change to the visual/interactive surface MUST be preceded by the `/frontend-design` skill gate before implementation begins (Constitution XII) — this feature has UI surface (fleet selection, tap target, overview), so the gate is mandatory at implement time.
- **FR-018**: New economy and save-compatibility logic MUST be covered by tests running in CI (owner policy: no local test runs; local gates are typecheck + lint + build); every acceptance scenario above maps to at least one test.

### Key Entities

- **Ore type**: id, display name, role — coal is fuel + currency, iron/copper/gold are income goods in this slice. Authored data.
- **Drill fleet**: per-ore owned count plus authored dig rate, power draw, and price curve; runs subject to power rationing and the global miner pool.
- **Tap target**: the player-selected ore the manual tap yields; persisted choice, default coal.
- **Sell rate**: static coal-per-unit rate per non-coal ore; authored content, never dynamic.
- **Production channel view** (derived, never persisted): per-ore stock + rate; feeds the overview (FR-007).
- **Power allocation order**: the authored fleet sequence (coal first) that decides who receives drill power when supply is short.
- **Unchanged existing entities**: the power slice (science, share percent, researched ids), the village slice, the keyed inventory, the RNG state.

## Success Criteria

- **SC-001**: From a fresh save, a player can have at least two ore stocks growing in parallel within 5 minutes of play (first-guess pricing makes the first non-coal drill affordable inside that window).
- **SC-002**: One screen shows stock + rate for every active ore channel plus power made/used and science — the whole operation is readable at one glance without navigating away from the mine screen.
- **SC-003**: Selling an ore's stock increases coal by exactly stock × the authored rate; selling at zero stock changes nothing observable.
- **SC-004**: With coal at zero, every drill fleet stops and shows a visible reason; restoring coal resumes production without any per-fleet manual restart.
- **SC-005**: A save created before this feature loads with every coal-era progress intact (generators, drills, labs, science, research, houses, population) and no console errors.
- **SC-006**: During normal play the player faces at least three simultaneous allocation decisions — tap target, fleet mix, power split, purchase timing — verified by an owner playtest of a fresh run.
- **SC-007**: Typecheck, lint, and build are green locally; the CI test suite is green including the new economy/save-compatibility tests.

## Assumptions

- Coal remains the single currency and the fuel (owner decision 2026-12-23 stands); iron/copper/gold are income goods in this slice and gain structural sinks in the resource-production follow-on.
- The iron/copper/gold trio is a first-guess set; because content is data, resizing or renaming the set is tuning, not redesign. The GTNH reference doc stays the source for later expansion.
- No unlock gating on targets; pacing comes from coal-priced drill costs. All numbers in this spec are unsimulated first guesses (house convention) and are tuned at plan; the binding constraint is the fuel-critical invariant (coal mining never becomes optional while generators run).
- Flat tap quantity (+1 per tap for any target, first guess); no randomness is introduced by this feature.
- Static sell rates; the dynamic market (pre-coal-era 013/018) is deliberately not revived here.
- Sequential delivery (owner standing rule): this is one feature; each follow-on slice gets its own full SDD cycle after this ships.
- Tests run in CI only per owner policy; local gates are typecheck + lint + build.
- The brainstorm file (twelve ideas, uncommitted in the `astra-brainstorm` workspace) is feedstock for the follow-on slices; the ★ picks (fuel forecast, power breakpoints, prospecting streaks) are mapped in the Direction roadmap.
- No save-version bump is assumed by default; FR-009 defers the bump-vs-optional-fields decision to plan under Principle V.

## Out of Scope

- **Mine development**: shafts, depth model, deposit composition, survey→extract — the deferred Industry row; follow-on slice 4.
- **Energy generation breadth**: new generator/fuel types, fuel forecast, power breakpoints, fuel-reserve rule (brainstorm #1/#2/#4); follow-on slice 2.
- **Resource production depth**: ore processing/refining sinks, machine upgrades, standing orders, experimental shifts (brainstorm #5/#6); follow-on slice 3.
- **Settlement management depth**: crew qualifications, saved crew plans, operating contracts (brainstorm #7/#8/#12); follow-on slice 5.
- **Cross-cutting feel ideas not in this slice**: prospecting streaks (#3), personal pace records (#9), shift ledger (#10), offline loss report (#11).
- Dynamic market or price trends; ore-denominated purchases; auto-sell; backpack capacity; hazards; vein depletion; per-fleet miner assignment; ore costs on research rows.
- Any village/settlement-scene change; any save migration mechanics beyond FR-009's lossless-load guarantee.
- Plan, tasks, and implementation — each starts at its own SDD step (this dispatch is the specify step only; no PR).