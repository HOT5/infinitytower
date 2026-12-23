# Feature Specification: Drills (MVP Step 2 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task; the implement step follows the row shape: feature branch `HOT5/063-drills` + PR into `coal-era`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 2 "Drills" + the "Coal era numbers" section; Feature Ledger row **063** (Orca item **64**). Row 062 (Coal and power) is **merged** into `coal-era` (PR #59, squash `aa92678`, 2026-12-23) — this row builds on the shipped generator loop. Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) **one currency on the branch: coal replaces credits**; (3) **no save migration while experimenting** (fresh `SAVE_KEY`, cloud save off); (4) Orca Items only, no Linear; (5) row shape: feature branch + PR into `coal-era`, auto-merge on green, items close at the final coal-era-to-main merge.

## Background

Roadmap v2 reframes the game around power: mine coal → burn it for power → split power between drills and labs → research → reach the next era. MVP Step 2 is the second rung: **add drills that use power and dig coal**, and **stop drills that have no power, and say why on screen**. Done when: **the game keeps mining without taps, and a drill with no power visibly stops and says why on screen** (on the `coal-era` branch).

### Branch state (verified against `coal-era` @ `aa92678`)

- **062 shipped**: generators (declarative `content.generators[0]` — burns `fuelOreId` at `burnPerSec`, makes `powerPerSec`) settle off the rAF `tick` fan-out via the pure `src/engine/power.ts` module (`settleGenerators`, appended after `settleFurnace` in the store's `tick` case, `src/state/store.ts:461-487`); flat tap (`applyTap`, `tuning.tapYield` = 1 coal); generator purchase (`buyGenerator`, price `15 × 1.15^k`, k = extra generators); fuel-bound coal (`fuelBound: true` on the coal `OreType`, `src/content/mining.ts:488`) protected at every sell path (`sellAll`/`sellOre`/`sellMinerOre`).
- **Power is a FLOW, not a stock**: `powerMadePerSec` (`src/engine/power.ts:110-114`) derives made-per-second from the count — ZERO when starved (`isGeneratorStarved`, `power.ts:89-95`: coal balance ≤ 0). Nothing cumulative or stock-like is stored; no power-used helper exists yet — the `PowerPanel` "Used/s" cell renders an honest 0 with a comment reserving it for row 063 (`src/ui/components/PowerPanel.tsx:58-64`).
- **The optional power slice exists**: `PowerState { generatorCount }` (`src/engine/model.ts:153-156`), OPTIONAL on `MineState` (`model.ts:209-212`), graceful-default read idiom `state.mine.power?.generatorCount ?? content.tuning.starterGenerators` (`power.ts:28-30`), seeded on every runtime path, `CURRENT_SAVE_VERSION` stays 20.
- **The status surface exists**: `PowerPanel` strip sits in the Mine action zone above the swing button (`src/ui/screens/MineScreen.tsx:187`), showing coal stock, burn/s, made/s, used/s, the starved state with its fix copy, and the Buy Generator control.
- **Legacy machinery still runs**: auto-miner robots mine veins through the resolver pipeline (`src/engine/autoMiner.ts`), shafts/veins/backpacks/durability/market are live on credits. The tap path is flat coal (062 scope decision 1); robots keep producing legacy ore channels untouched.
- **Content conventions**: `tuning` knobs (`tapYield`, `starterCoalGrant`, `starterGenerators`, `src/content/mining.ts:470-478`), the `generators` array with load-time validation (`mining.ts:1566-1589`), the bounded-native-counter + Decimal-price-curve pattern (`power.ts:125-130`).

### Owner numbers (roadmap v2 — first guesses, not simulated)

| Thing | What it does | Price in coal |
|---|---|---|
| Generator | burns 1 coal per second, makes 2 power | 15 × 1.15^extra generators |
| **Drill** | **uses 1 power, digs 3 coal per second** | **10 × 1.15^drills owned** |

Start unchanged: **20 coal**, **1 generator**, **0 drills** (the roadmap names only the generator as a starter). "Improve later: drill types for different ores" — explicitly NOT this row. The power-split slider is row 064 — NOT this row.

### The loop this row closes

Drill-dug coal feeds the generators that power the drills: one fueled generator burns 1 coal/s and makes 2 power/s; one drill uses 1 power/s and digs 3 coal/s — a running drill pair nets +2 coal/s and is self-sustaining from the first second. Buying more drills saturates the generator's 2 power/s, which is the roadmap's main choice ("there is never enough power") arriving in its first concrete form — the allocation answer (slider) is row 064, so this row's honest rationing rule (Scope decision 1) is what the player lives with.

## Scope decisions (minimal honest choices — flagged for the owner)

These were resolved here rather than left as clarification markers; each is listed under Open Questions for owner confirmation (062 precedent: the owner answered all four there and every answer confirmed the recorded choice).

1. **Power rationing: running drills at full speed in purchase order until the power runs out; the rest stop.** Power is a flow (062: nothing stock-like is stored), so the minimal deterministic rule is: power supply per second (what fueled generators make — ZERO when starved) is allocated to drills in purchase order, each running drill taking the full authored draw (1 power/s); a drill runs only if the supply still covers its full draw. Running count = min(drills owned, floor(supply ÷ draw-per-drill)); no drill runs at a reduced rate. **Rejected alternative**: proportional sharing (every drill runs at a fraction of rate) — with the done-when demanding "a drill with no power **visibly stops**", proportional sharing has no drill that ever fully stops (any nonzero supply scales every drill down), so the stopped state and its on-screen reason would not exist; it also blurs the honest per-second numbers. Fractional supply below one draw stops ALL drills — continuous in supply, discrete in drills. Flagged as Q2.
2. **Drill coal lands in the coal channel and feeds the loop — it is NOT made market-sellable; the coal channel stays fuel-bound.** The dispatch note for this row said drill-dug coal should be "sellable (drill-dug coal is NOT fuel-bound)" — that contradicts the branch's shipped state and the owner's own binding 062 requirement (FR-015: coal used as generator fuel must never be sold by "Sell all", "Sell everything" or any auto-sell; mechanism: the `fuelBound: true` content flag on the coal `OreType`, `mining.ts:488`). Coal is ONE channel on this branch — it cannot be fuel-bound for generator intake and sellable at the same time without per-unit reservation bookkeeping, which 062 explicitly rejected (Scope decision 6 there) and the owner's requirement forbids the outcome of. So drill-dug coal joins the same protected channel: it is the era's **currency** (spent on drills and generators, burned as fuel), never converted to credits. The market's selling side stays off for coal exactly as 062 shipped it. Flagged as Q1 — if the owner truly wants coal sellable again, the 062 sell-safety requirement must be consciously lifted or replaced by earmarking, and this row becomes that decision's vehicle.
3. **Drills coexist with the legacy auto-miner/shaft machinery — no replacement, no assignment, no vein contact.** Drills are a new pure per-second settlement beside the power engine: they dig coal directly at the authored rate, touching NO vein, site, shaft, backpack or robot state, and never depleting anything (an inexhaustible surface coal face — the roadmap's deeper-shaft depths, drill assignment and per-shaft output live in the post-MVP section and are deferred rows). The robots keep running unchanged (their legacy ore output is inert sandbox residue, per the owner's stall acceptance in 062). Removing or repurposing the auto-miners is scope creep beyond the row's done-when and the roadmap's "set aside" list does not name robots for this row. Flagged as Q3.
4. **No schema-version bump on the branch; the drill count rides the existing optional power slice.** `drillCount` is added to `PowerState` as an optional field with graceful default 0 (read idiom `state.mine.power?.drillCount ?? 0`) — the same non-breaking pattern as 062's whole slice (FR-008 there; owner sandbox decision 3: fresh `SAVE_KEY`, no migration while experimenting; migration decision at merge time). Serialization maps the slice explicitly (024 Decimal-leak lesson); malformed/absent values degrade to the default with a console warning — `loadGame` never throws.
5. **No offline drill settlement in this row.** Drills dig only while the app runs (the rAF `tick` loop), consistent with 062 FR-013; row 067 (MVP Step 6) owns offline rules for the whole power loop. Consequence noted in Edge Cases: a long hidden-tab gap settles one large elapsed window.
6. **Balance: the owner's numbers are adopted unchanged; every knob stays explicit.** The document says the numbers are unsimulated first guesses. This row has no progression gate to calibrate against (the roadmap's 24–38-min blast-furnace test assumes the labs + slider + research of rows 064–065), so the spec makes NO tuning change — drill draw, drill dig rate, base price and growth factor are authored content/tuning constants that rows 064–065 tune once labs and the research trio give the loop its calibration target.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The mine runs without taps: buy the first drill (Priority: P1)

The player starts a fresh coal-era game (20 coal, 1 generator, 0 drills), taps a few times, and buys the first drill for 10 coal. The drill takes 1 of the generator's 2 power/s and starts digging 3 coal/s on its own — no taps needed. With the generator fueled, coal flows in faster than the generator burns it (+2/s net), and the player watches the stock grow while doing nothing. This IS the row's done-when ("the game keeps mining without taps").

**Why this priority**: The done-when's first half and the loop's closing act — drills turn the tap-fed generator into a self-running coal economy.

**Independent Test**: A seeded engine run (no browser) from the fresh-start state: buy one drill, settle time with ZERO taps and fuel in stock, assert coal grows at the authored net rate and the drill count/dig state read correctly. Delivers the core value on its own.

**Acceptance Scenarios**:

1. **Given** a fresh game (20 coal, 1 fueled generator, 0 drills), **When** the player buys a drill, **Then** coal deducts exactly 10, the drill count becomes 1, the next price shows 11.5 (10 × 1.15), and the buy control re-prices from the new count.
2. **Given** 1 drill and a fueled generator (2 power/s supply ≥ 1 draw), **When** 10 seconds settle with no taps, **Then** the drill dug 30 coal into the coal stock and the generator burned 10 — the stock grows net +2/s with the player idle.
3. **Given** the same running drill, **When** the status surface renders, **Then** power used reads the real 1/s (not the placeholder 0), coal dug per second reads 3/s, and the drill count is visible.
4. **Given** 0 drills owned, **When** the buy control renders, **Then** it is enabled at exactly 10 coal and disabled below it; a failed attempt changes nothing.

---

### User Story 2 - A drill with no power stops and says why (Priority: P1)

The player buys a third drill while owning one generator (2 power/s): only two drills can run — the third visibly stops and the screen states the reason (power supply is exhausted by the drills ahead of it). Later the generator runs out of coal: power made drops to 0, ALL drills stop, and the screen says why — no power because the generators are starved — and the fix (get coal in: tap or drill output) is legible. When fuel returns, the drills resume on their own.

**Why this priority**: The done-when's second half — "a drill with no power visibly stops and says why on screen" — and the honest face of the rationing rule (Scope decision 1).

**Independent Test**: Seeded engine run: assert the running/stopped split and the reason distinction are queryable states; UI test asserts the stopped drill renders a visible reason (not a silent zero).

**Acceptance Scenarios**:

1. **Given** 1 fueled generator (2 power/s) and 3 drills, **When** time settles, **Then** exactly 2 drills dig (6 coal/s total, 2 power/s used) and the third is in the stopped state digging nothing.
2. **Given** a stopped-for-short-supply drill, **When** the UI renders, **Then** the stop is visible and the stated reason is that power supply is exhausted (not "generators out of fuel" — the generators have fuel).
3. **Given** the generator starved (coal = 0, power made 0), **When** time settles, **Then** every drill is stopped with the no-power reason visible, and no coal is dug.
4. **Given** the starved state, **When** the player taps (or drill output returns fuel) so the generator fuels again, **Then** power made resumes and the drills resume digging on the next settle without any per-drill action.
5. **Given** zero drills owned, **When** the UI renders, **Then** no stopped-drill state or no-power drill copy appears anywhere (the condition cannot render for machines the player does not own).

---

### User Story 3 - Scale the operation: more drills, more generators, tighter power (Priority: P2)

The player reinvests drill output into more drills and generators: every drill adds 1 power/s of demand and 3 coal/s of income; every extra generator adds 1 coal/s of burn and 2 power/s of supply. Prices climb 15% per purchase on both curves. The player now feels the roadmap's main choice concretely — power is the scarce thing and every purchase decides who gets it — even though the slider that formalizes the split is row 064.

**Why this priority**: Purchasing is the row's spend sink and seeds the allocation loop, but the done-when is fully met by US1+US2 without it, so it is P2.

**Independent Test**: Buy drills/generators repeatedly from a funded state; assert each price equals the authored curve exactly, coal deducts exactly, demand/supply rates move by the authored increments per purchase, and the running/stopped split updates with supply.

**Acceptance Scenarios**:

1. **Given** 0 drills, **When** the player buys three drills in a row, **Then** prices are exactly 10, 11.5, 13.225 (10 × 1.15^k), coal deducts exactly each time, and the third purchase with 1 fueled generator leaves 1 of 3 drills stopped (Scenario US2-1 holds immediately after).
2. **Given** power supply exhausted (3 drills, 1 generator), **When** the player buys a second generator, **Then** supply becomes 4 power/s and all 3 drills run (9 coal/s dug) on the next settle.
3. **Given** coal below the displayed drill price, **When** the buy control renders, **Then** it is disabled and no state change occurs on any attempt.
4. **Given** drills running and coal stock high, **When** the player uses "Sell all", a per-ore Sell, the robot Sell, or auto-sell fires, **Then** the drill-dug coal is NOT sold by any of those paths — it stays in the coal channel (062's fuel-bound protection covers drill output; regression guard for FR-011).

---

### Edge Cases

- **Coal never goes negative; power supply never goes negative**: drill dig adds coal (clamped nowhere — no storage limit, Scope decision 5 / 062 FR-012); generator burn clamps as 062 shipped it; supply derives from the fueled-generator rate, ZERO when starved.
- **Supply between draws**: a supply below one drill's draw (cannot occur with the authored 2-vs-1 numbers at integer generator counts, but the rule is general) stops ALL drills — no drill runs at a reduced rate (Scope decision 1).
- **Settlement order within one tick**: generators settle before drills (generation feeds consumption — the 062 append-only fan-out pattern continues); the drill pass reads the post-burn starved state. First settle after a hidden-tab gap: the generator burns the whole stock, and if coal hits 0 the drills in that same window see no power and stop (they resume on the next fueled settle). Exact intra-window bookkeeping is the plan step's call; the observable contract is: fueled + sufficient supply ⇒ rated rates; starved ⇒ drills stop with the reason.
- **Large elapsed (hidden tab / sleeping device / reload)**: one large elapsed window settles at rated rates with no cap — offline rules for the whole loop are row 067's job (062 precedent; the branch also lacks main's 061 offline fix — merge-time reconciliation stands).
- **Buy with exactly the price**: affordable at equality; Decimal comparison, no float drift (062 precedent).
- **Price growth at large counts**: 1.15^k stays a Decimal computation through the project wrapper (no native `Math.pow` on the curve — 062 precedent, `power.ts:117-124`); the drill count itself is a bounded native counter (R9 precedent).
- **Save round-trip**: drill count survives export/import and reload; a missing or malformed power slice (or a missing `drillCount` field on an old in-branch save) degrades to the seeded default (0 drills) with a console warning — never throws (load boundary invariant).
- **Serialize must map the slice explicitly**: the 024 lesson — a `{ ...m }` spread leaks `Decimal` objects into JSON; the power slice's fields are mapped losslessly.
- **Sell paths vs drill coal**: every sell surface leaves the fuel-bound coal channel untouched whether the coal was tapped or drilled — 062's mechanism is channel-level, so drill output needs no new protection; a regression test proves it (SC-008).
- **Robots vs drills**: a robot backpack full of legacy coal never auto-sells (062 behavior, unchanged); drills never touch robot, vein, or backpack state (Scope decision 3).
- **Zero drills**: every drill helper reads 0/absent gracefully; no stopped-state UI, no power-used contribution, same-reference no-ops on settle paths (store convention).
- **Crafting still consumes coal**: pickaxe craft recipes take coal as a material — a spend, not a sell; unaffected (062 precedent).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The player MUST be able to buy drills for coal at price `10 × 1.15^k`, where k = drills bought (starter count 0 — the first drill costs exactly 10 coal, consistent with the owner-confirmed generator reading, 062 Assumptions); the buy control MUST be disabled while coal < price, and a purchase MUST deduct the price exactly and increment the count.
- **FR-002**: Each RUNNING drill MUST dig exactly 3 coal per second (authored) into the coal stock; settlement MUST be a pure, deterministic, time-anchored computation (elapsed supplied by the caller — no wall-clock or `Math.random()` reads inside the engine), riding the existing per-frame `tick` loop after the generator settlement (generation feeds consumption). Drill dig MUST NOT touch veins, sites, shafts, backpacks, robots or the resolver, and MUST NOT deplete any source (inexhaustible surface face — Scope decision 3).
- **FR-003**: Each running drill MUST consume 1 power per second (authored). Power supply per second is what fueled generators make (ZERO when starved — 062's derived helper). Allocation MUST be the Scope decision 1 rule: drills run at full speed in purchase order while the supply covers each full draw; a drill runs only when the remaining supply covers its whole draw; running count = min(owned, floor(supply ÷ draw)); no drill ever runs at a reduced rate.
- **FR-004**: A drill that cannot run MUST be a distinct, queryable state (062 starved-state precedent) that distinguishes the two reasons — power supply exhausted by drills ahead of it vs generators starved (no power made at all). The stopped condition MUST be derived, never persisted.
- **FR-005**: The UI MUST (a) show a stopped drill visibly stopped with its reason stated on screen — a silent zero is not acceptable; (b) replace the placeholder power-used readout with the real consumption per second (the 062 "Used/s" cell reserves exactly this); (c) display the drill count and coal dug per second; (d) offer the drill purchase at the derived price, disabled below it. Exact presentation semantics are the `/frontend-design` gate's call at implement time; the required information content is fixed here.
- **FR-006**: The drill count MUST live in the existing OPTIONAL power slice as a graceful-default field (default 0 — Scope decision 4): seeded on fresh start, defaulted on deserialize with a console warning, never throwing at the load boundary; serialization MUST map the slice explicitly (no Decimal leak).
- **FR-007**: NO save migration and NO schema-version bump on this branch (owner sandbox decision; the optional field is non-breaking). The migration decision is deferred to merge time.
- **FR-008**: Drill parameters (power draw per second, coal dug per second, base price, price growth factor) MUST be declarative content — adding or rebalancing is a data edit, never an engine edit (Principle II); drill settlement is a pure module beside the existing power engine (furnace/generator precedent) — the resolver is not forked (Principle XI); no combat vocabulary anywhere (standing combat-regex gate).
- **FR-009**: All unbounded quantities (coal, prices, dig rates, power amounts) MUST be `Decimal` via the project wrapper — the price curve's power reaches Decimal through the wrapper (no native `Math.pow` on the curve); the drill count is a bounded native counter (062 precedent).
- **FR-010**: Drills MUST NOT settle offline in this row — digging happens only while the app runs; row 067 owns offline rules for the power loop (062 FR-013 precedent).
- **FR-011**: The coal channel MUST stay fuel-bound (owner binding requirement, 062 FR-015): drill-dug coal is protected by every sell path (`sellAll`, per-ore Sell, robot Sell, auto-sell) by the existing channel-level mechanism — no new protection code, but a regression test MUST prove drill-dug coal never leaves the channel through any sell surface (Scope decision 2 / Q1).
- **FR-012**: Coal MUST have no storage limit in this row (owner: "improve later", 062 FR-012); drill deposits are never clamped.
- **FR-013**: Drills MUST coexist with the legacy auto-miner/shaft systems — no removal, no repurposing, no drill-to-shaft assignment in this row (Scope decision 3; the roadmap's shaft/drill assignment lives in post-MVP rows).
- **FR-014**: This row touches the visual/interactive surface (status strip, drill buy control, stopped-drill state), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time.

### Key Entities

- **Drill** (content): authored parameters — power draw per second, coal dug per second, base price, price growth factor. One data entry; parameters are the tuning knobs. (Roadmap "improve later: drill types for different ores" — a second authored drill type is a later row's data edit, not this row's scope.)
- **Drill count** (state): bounded native counter inside the optional power slice; default 0; purchase-only increment; survives save/reload.
- **Running / stopped state** (derived): the allocation result of Scope decision 1 — which drills run and why a stopped one stopped; never persisted; drives FR-004/FR-005.
- **Power supply** (derived, exists from 062): per-second power from fueled generators — this row makes its first consumer real.
- **Drill price curve**: `base × growth^k` in coal — derived from the count, never stored (062 generator-curve precedent).

#### Non-goals / Scope boundaries

- **No power-split slider** — row 064 (MVP Step 3) owns the allocation UI; this row's rationing is the fixed rule of Scope decision 1.
- **No labs, no science, no research trio, no village, no era end** — rows 064–066.
- **No drill types for different ores** — owner's "improve later".
- **No drill/shaft assignment, no shaft depths, no vein depletion by drills** — the roadmap's deeper-shafts section is post-MVP; Scope decision 3.
- **No offline settlement** — row 067.
- **No removal or repurposing of legacy systems** (robots, veins, market, furnace, backpacks, durability) — they keep running unchanged on this row.
- **No coal sellability change** — the channel stays fuel-bound; see Scope decision 2 / FR-011 / Q1.
- **No save migration / version bump** — Scope decision 4 / FR-007.
- **No balance tuning** — Scope decision 6; knobs are explicit, numbers are the owner's.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, first half — item 64)**: From a fresh game, buying the first drill (exactly 10 coal), then settling 10 seconds with ZERO taps and fuel in stock grows the coal stock by net +2/s (30 dug − 10 burned = +20 over the window) with the player idle — the mine demonstrably keeps mining without taps, on the `coal-era` branch.
- **SC-002 (done-when, second half)**: With 1 fueled generator and 3 drills, exactly 2 run (6 coal/s dug, 2 power/s used) and the third is visibly stopped with a stated reason on screen; when the generator starves, all drills stop with the no-power reason visible and resume unaided once fuel returns.
- **SC-003**: Drill prices are exact: first 10 coal, second 11.5 (10 × 1.15), third ≈ 13.225 (10 × 1.15²); the buy control is disabled below price and a purchase deducts the price exactly.
- **SC-004**: Each extra drill adds exactly 1 power/s of demand and 3 coal/s of dig while running; each extra fueled generator adds 1 coal/s burn and 2 power/s supply — the running/stopped split tracks supply exactly under the Scope decision 1 rule.
- **SC-005**: Drill count survives a save/reload round-trip; a save with a missing or malformed power slice (or missing drill field) loads with the defaults (generator + 0 drills) and a warning, never an error; `loadGame` never throws.
- **SC-006**: Determinism holds: a seeded engine test reproduces exact dig/power/price outcomes for identical inputs (no wall-clock, no `Math.random()` in the engine); typecheck, lint, and the CI test suite are green on the implement commit.
- **SC-007**: The row ships on `coal-era` via the row-shape flow (feature branch `HOT5/063-drills` + PR into `coal-era`, auto-merge on green; the specify step commits directly), with the `/frontend-design` gate cleared and Feature Ledger row 063 updated at implement time.
- **SC-008 (sell-safety regression)**: A CI engine test proves drill-dug coal never leaves the coal channel: with drills running and coal stock high, `sellAll` / per-ore Sell / robot Sell / auto-sell all leave the coal balance unchanged (062 FR-015 protections hold with the new income source).

## Constitution Check (v3.1.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.1.0 — the docs merge landed: Principles I–XIII, VIII retired).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 063 (Orca item 64); flow continues plan → tasks → implement on the row's branch shape. |
| II. Data-Driven Content | ✅ | FR-008 — drill parameters are declarative content/tuning constants; new consumer/producer = data + pure math; no engine edit for content; rebalance = data edit. FR-011 reuses 062's authored `fuelBound` flag as-is — no new hard-coded id. |
| III. Decimal Everywhere | ✅ | FR-009 — coal, prices, dig rates, power amounts are `Decimal` via the wrapper (curve power through the wrapper); the count is a bounded native counter (documented precedent). |
| IV. Deterministic Engine | ✅ | FR-002/FR-003 — pure time-anchored settlement; elapsed is an input; no `Math.random()`/`Date.now()` under `src/engine/`; the allocation rule is integer/floor arithmetic on Decimal values, fully deterministic. Seeded tests assert exact outcomes (SC-006). |
| V. Save Versioning | ✅ | FR-006/FR-007 — optional field with graceful default is non-breaking; no migration while experimenting is the owner's binding sandbox decision; fresh `SAVE_KEY` means no old-shape save exists; `loadGame` never throws; the migration decision is made at merge time, not silently skipped forever. |
| VI. Incremental Slices | ✅ | US1 alone is the MVP (done-when half 1); US2 makes starvation honest (done-when half 2); US3 adds the spend sink. Each independently testable and shippable. |
| VII. Player-Respecting Design | ✅ | FR-004/FR-005 — a stopped drill is honest and visible with its reason stated; no silent zeros; the numbers shown are the numbers computed. FR-011 keeps 062's fuel-stock protection for drill output: no sell path can drain the coal the economy runs on. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | Reuses the power slice, the PowerPanel strip, the rAF tick fan-out, the 062 price-curve/counter/bounded-native patterns, and the derived-state idiom; no new dependencies; slider, drill types, shaft assignment, offline settlement and legacy-system removal all explicitly deferred to their own rows. |
| XI. Composable Extraction Resolver | ✅ | FR-008 — the resolver is not forked and drills bypass it entirely (FR-002: no vein/site contact); drill settlement is a new pure module beside the power engine (generator precedent), not an edit to `resolve`; no combat code anywhere (standing combat-regex gate). |
| XII. Frontend-Design Gate | ✅ | FR-014 — this row touches the UI surface; the gate MUST be cleared before implementation begins (data/engine-only parts of the row are exempt). |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | This row makes power allocation REAL: supply is finite (generator output), demand grows with purchases, and the rationing rule + stopped-drill reasons make "who gets the power" visible on screen — the choice the slider (row 064) formalizes. The goal (drill output → more power → the era's loop) stays always visible; nothing is buried or countdown-driven. |

## Assumptions

- **Price-curve reading — consistent with the owner-confirmed generator reading (062 Assumptions)**: "10 × 1.15^drills owned" means exponent = drills owned at purchase time; starter count is 0, so the first drill costs **exactly 10 coal**, the second 11.5, each further purchase +15%. Recorded verbatim in FR-001 and SC-003.
- **Owner numbers are first guesses, adopted unchanged**: the roadmap says the numbers are unsimulated; this row has no progression target to calibrate against (labs/slider/research arrive in rows 064–065, which own the 24–38-min test's assumptions), so the spec leaves them as explicit declarative knobs (Scope decision 6).
- **Power remains a flow**: displayed as made/used rates per second; no power stock is stored; cumulative "total power" (row 066's village milestones) is still not tracked.
- **Starter drills = 0**: the roadmap's start line names "20 coal and 1 generator" only; the first drill is a purchase, which also makes the done-when reachable within seconds of a fresh start (10 ≤ 20).
- **Inexhaustible drill face**: the roadmap gives drills no depletion, vein or depth model in the MVP steps — the deeper-shafts depth/resource table is explicitly post-MVP ("Next after the MVP"), so drill output has no source state in this row (Scope decision 3).
- **Settlement ordering**: generators settle before drills within the tick (the 062 append-only fan-out continues); the exact intra-window bookkeeping is the plan step's call, the observable contract is fixed in Edge Cases.
- **UI home**: the PowerPanel strip is the natural surface (062 reserved its Used/s cell for exactly this row, `PowerPanel.tsx:58-64`); whether drills get their own row/section inside the strip is the frontend-design gate's decision — the information content is fixed by FR-005.

## Open Questions

Three questions are put to the owner NOW (per the dispatch: ask ALL now; there are no questions later in this flow). Each mirrors a recorded Scope decision — an answer confirming it leaves the spec as written; a different answer amends the recorded decision before the plan step.

- **Q1 — coal sellability (Scope decision 2)**: The dispatch note said drill-dug coal should be "sellable … NOT fuel-bound", but the branch ships coal as `fuelBound: true` under the owner's own binding 062 requirement (fuel coal must never be sold by any sell path), and coal is one channel — sellable drill coal means either lifting that requirement or building per-unit earmarking bookkeeping 062 explicitly rejected. **Recorded choice**: coal stays fuel-bound; drill-dug coal is the era's currency (fuel + purchases), never sold for credits. **Owner: confirm, or state which side wins — the 062 sell-safety requirement or coal sellability?**
- **Q2 — power rationing rule (Scope decision 1)**: With power a flow and no slider until row 064, **recorded choice**: drills run at full speed in purchase order until supply runs out (floor allocation); surplus drills stop with a stated reason; proportional sharing was rejected because no drill would ever "visibly stop" under it. **Owner: confirm this rule, or prefer proportional sharing (at the cost of a partially-run drill that never fully stops)?**
- **Q3 — drills vs the legacy auto-miners (Scope decision 3)**: **Recorded choice**: drills coexist — they dig coal directly with no vein contact and no depletion, and the robot/shaft machinery keeps running untouched (removal is a later row's decision). **Owner: confirm coexistence, or does this row replace the auto-miners' coal relevance now?**