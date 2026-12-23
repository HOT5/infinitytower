# Feature Specification: Labs and the Power Split (MVP Step 3 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task; the implement step follows the row shape: feature branch `HOT5/064-labs-and-power-split` + PR into `coal-era`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 3 "Labs and the power split" + the "Coal era numbers" section; Feature Ledger row **064** (Orca item **65**). Rows 062 (Coal and power, PR #59 `aa92678`) and 063 (Drills, PR #60 `30d058b`) are **merged** into `coal-era` — this row builds on the shipped generator + drill loop. Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) **one currency on the branch: coal replaces credits**; (3) **no save migration while experimenting** (fresh `SAVE_KEY`, cloud save off); (4) Orca Items only, no Linear; (5) row shape: feature branch + PR into `coal-era`, auto-merge on green, items close at the final coal-era-to-main merge. Research spending (Better engine / Better drill bit / Blast furnace → renamed **Steelworks**) is row **065**, NOT this row — science accumulates and displays here.

## Background

Roadmap v2 reframes the game around power: mine coal → burn it for power → **split power between drills (more coal) and labs (science)** → research → reach the next era. MVP Step 3 is the third rung: **add labs that turn power into science**, and **add one slider that splits power between drills and labs**. Done when: **you move the slider for a reason at least a few times** (on the `coal-era` branch). The roadmap's loop context: "the main choice is that there is never enough power, so you decide what gets it" — this row puts that decision into the player's hands for the first time (Constitution XIII's allocation mechanic's first UI).

### Branch state (verified against `coal-era` @ `30d058b`)

- **062 shipped**: generators (declarative `content.generators[0]` — burns `fuelOreId` at `burnPerSec`, makes `powerPerSec`) settle off the rAF `tick` fan-out via the pure `src/engine/power.ts` module; flat tap (`applyTap`); fuel-bound coal (`fuelBound: true` on the coal `OreType`, `src/content/mining.ts:505`) protected at every sell path.
- **063 shipped**: drills (declarative `content.drills[0]` — draws 1 power/s, digs 3 coal/s) settle in `settleDrills` (`src/engine/power.ts:169-191`) chained after `settleGenerators` on the store `tick` (`src/state/store.ts:488-489`, same elapsed window, reads POST-burn supply); **purchase-order floor rationing** `min(owned, floor(supply ÷ draw))` with ALL supply going to drills; derived stopped state with two reasons (`drillStopReason`: "starved" | "supply", `power.ts:209-216`); buy path `buyDrill` (price `10 × 1.15^k`); `powerUsedPerSec` / `drillDigPerSec` display helpers; second readout row in the PowerPanel strip.
- **The optional power slice**: `PowerState { generatorCount: number; drillCount?: number }` (`src/engine/model.ts:153-157`), OPTIONAL on `MineState` (`model.ts:213`), graceful-default read idiom (`power.ts:28-30`), seeded on every runtime path, `CURRENT_SAVE_VERSION` stays 20. The slice's current doc invariant says "no Decimal fields" (`model.ts:145-152`) — this row's science field consciously amends that invariant (documented in Scope decision 3); `model.ts` and `schema.ts` are NOT on the do-not-touch list.
- **Save surface**: `parsePower` (`src/engine/save/schema.ts:487+`) defaults absent/malformed fields to tuning knobs with a console warning; serialize maps the slice explicitly (024 Decimal-leak lesson).
- **Content conventions**: `tuning` knobs (`tapYield`, `starterGenerators`, `starterDrills`, `mining.ts:475-494`), the `generators`/`drills` arrays with load-time validation, the bounded-native-counter + Decimal-price-curve pattern (`power.ts:125-130`, `230-235`), the single-authored-type scalar slice with its `ponytail:` keyed-upgrade marker.
- **Legacy machinery still runs**: auto-miner robots mine veins through the resolver pipeline; shafts/veins/backpacks/durability/market are live on credits. The **do-not-touch list is absolute**: `autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`.

### Owner numbers (roadmap v2 — first guesses, not simulated)

| Thing | What it does | Price in coal |
|---|---|---|
| Generator | burns 1 coal per second, makes 2 power | 15 × 1.15^extra generators |
| Drill | uses 1 power, digs 3 coal per second | 10 × 1.15^drills owned |
| **Lab** | **uses 2 power, makes 1 science per second** | **50 × 1.15^labs owned** |

Start unchanged: **20 coal**, **1 generator**, **0 drills**, **0 labs** (the roadmap names only the generator as a starter). "Improve later: more users of power, such as the furnace" — explicitly NOT this row. The research trio that SPENDS science is row 065 — this row accumulates and displays science, nothing spends it.

### The loop this row closes

Labs are the era's second production channel: power in → science out. With drills and labs both drawing from the same generator supply, the slider makes the roadmap's main choice concrete — every point moved to labs is coal production traded for science, and vice versa. The owner's own test ("a simple script reached the blast furnace in about 24 to 38 minutes when labs got 40 to 60% of the power; with 20% it took 83 minutes") is the calibration target that row 065's research trio finally aims at; this row ships the decision instrument.

## Scope decisions (minimal honest choices — flagged for the owner)

These were resolved here rather than left as clarification markers; each is listed under Open Questions for owner confirmation (062/063 precedent: recorded choice + mirrored question).

1. **Allocation semantics: the slider splits the power SUPPLY by percentage; each side applies 063's full-speed-or-stop floor rule to its own allocation; the unallocated remainder is unused (visible as unused power/s).** Concretely: let `p` = the slider's lab share (0–100%). Supply per second is 062's derived `powerMadePerSec` (ZERO when starved). `labPower = supply × p/100`, `drillPower = supply × (1 − p/100)`. Drills: running = min(owned, floor(drillPower ÷ 1)), purchase order, unchanged from 063 — at `p = 0` this is EXACTLY the shipped 063 behavior (regression-safe default). Labs: running = min(owned, floor(labPower ÷ 2)), same rule. Science/s = runningLabs × 1. A machine never runs at a reduced rate; the fractional remainder of each side's allocation goes unused and is displayed honestly. **Rejected alternative**: continuous proportional sharing (every machine runs at a fraction of rate; science/s and coal/s vary continuously with the slider) — it contradicts the owner-confirmed 063 rationing decision (drills never run at a reduced rate), removes every fully-stopped machine (063's done-when demanded "visibly stops"), and blurs the honest integer rates the panel shows. The floor-rule split keeps both machines' rates exact and makes slider boundaries visible and consequential: crossing one boundary starts/stops a whole machine and changes the displayed coal/s and science/s together. **Flagged as Q1.**
2. **Default slider position: 0% to labs.** A fresh coal-era game behaves exactly as the shipped 063 (all supply to drills; no lab can run until the player owns one, and the first lab costs 50 coal — a purchase the player makes deliberately). The 063 test suites stay valid unmodified at the default (stale-test audit below). The slider value persists in the save (Scope decision 4). Alternative (50% default) would silently change shipped behavior on every existing sandbox save. **Flagged as Q2.**
3. **Science lives in the OPTIONAL power slice as a new field `mine.power.science` (Decimal, graceful default ZERO) — NOT as an OreType inventory channel.** Rationale: the inventory channels are ore types bound to the market, veins, backpacks and validators; science is a power-derived production channel, and the power slice is its natural home. Adding `science` as an OreType would drag market/vein/backpack semantics onto a resource no one mines — the "one data entry" rule cuts the other way here. Consequence, stated plainly: the power slice's current "no Decimal fields" doc invariant (`model.ts:145-152`, a 062-era note written when no consumer existed) is consciously AMENDED by this row — serialize/parse must map `science` explicitly (024 Decimal-leak lesson: a spread leaks Decimals into JSON), malformed/absent degrades to ZERO with a console warning, `loadGame` never throws. **Flagged as Q3** (placement + persistence as one decision).
4. **The slider value persists**: `labSharePercent` (bounded native integer 0–100) rides the optional power slice with graceful default 0, clamped at the trust boundary (the store action that sets it); the engine reads it through the graceful-default idiom. The player's allocation is a standing decision, not a per-session default — losing it on reload would make the done-when's "move the slider" churn against an unexpected reset. Same non-breaking optional-field pattern as 062/063; NO schema-version bump, NO migration (owner sandbox decision; migration deferred to merge time).
5. **No offline settlement in this row.** Labs produce science only while the app runs (the rAF `tick` loop), consistent with 062 FR-013 / 063 FR-010; row 067 (MVP Step 6) owns offline rules for the whole power loop.
6. **Balance: the owner's numbers are adopted unchanged; every knob stays explicit.** The document says the numbers are unsimulated first guesses. This row ships the decision instrument, not the calibration: the roadmap's 24–38-min blast-furnace test assumes the research trio (row 065) and instant buying, so the spec makes NO tuning change — lab draw, science rate, base price and growth factor are authored content/tuning constants; rows 064–065 tune once research gives the loop its target.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The first lab: power becomes science (Priority: P1)

The player owns 2 fueled generators (4 power/s) and 3 drills (063 rationing: 3 of 4 power go to drills, 1 drill stopped for supply). With 50+ coal banked from drill output, they buy the first lab (exactly 50 coal). At the default 0% split it cannot run — the panel honestly says it has no power allocation. They move the slider: at 25% (1 of 4 power/s), the lab stops for supply; at 50% (2 of 4), it runs — science ticks up 1/s while one drill stops with the new "power diverted to labs" reason. This IS the done-when's first half ("labs that turn power into science") meeting the second ("you move the slider").

**Why this priority**: The done-when requires BOTH halves; a lab without the slider cannot run, and a slider without labs has nothing to split toward.

**Independent Test**: A seeded engine run (no browser) from a funded state: buy a lab, assert the price deducts exactly, assert the lab runs only when its allocation covers its 2-power draw, assert science grows at the rated rate, assert the drill count drops with the visible diverted reason. Delivers the core value on its own.

**Acceptance Scenarios**:

1. **Given** 50+ coal, **When** the player buys the first lab, **Then** coal deducts exactly 50, the lab count becomes 1, the next price shows 57.5 (50 × 1.15), and the buy control re-prices from the new count.
2. **Given** 2 fueled generators (4 power/s), 3 drills, 1 lab, and the slider at 0%, **When** time settles, **Then** 3 drills run (3 power/s, 9 coal/s) and the lab is stopped with a visible "no power allocated to labs" reason — science stays 0.
3. **Given** the same setup with the slider at 50%, **When** time settles, **Then** drillPower = 2 (2 drills run, 6 coal/s, one drill stopped with the diverted-to-labs reason) and labPower = 2 (the lab runs), science grows 1/s.
4. **Given** science growing, **When** the panel renders, **Then** the science stock is displayed and rises visibly; nothing ever spends it (research is row 065).

---

### User Story 2 - Moving the slider for a reason (Priority: P1)

The player lives the roadmap's main choice. Early game: coal is scarce (the next generator or drill is the bottleneck) — they slide toward drills, watch coal/s climb and science/s fall to zero. Mid game: banking 200 science for the first research item (row 065) is the bottleneck — they slide toward labs, accept fewer drills (visibly stopped, with the stated reason), watch science/s climb. Every move crosses a visible boundary: a machine starts or stops, the rates change, the reason copy changes. This IS the done-when ("you move the slider for a reason at least a few times").

**Why this priority**: The slider is the row's headline — Constitution XIII's allocation mechanic's first UI.

**Independent Test**: UI test asserts the slider control exists, its current split is visible, and changing it changes the displayed drill/lab running counts and the coal/s and science/s rates; engine tests assert the allocation math at boundary values (0%, boundary ±1%, 50%, 100%).

**Acceptance Scenarios**:

1. **Given** labs and drills owned with fuel in stock, **When** the slider moves from 0% to any nonzero value, **Then** the drill side's allocation shrinks by the moved share and any drill whose floor capacity drops is stopped with the diverted reason — no drill ever runs at a reduced rate.
2. **Given** the same, **When** the slider moves to 100%, **Then** ALL drills are stopped with the diverted-to-labs reason, drillPower = 0, and labs take the whole supply (running labs = min(owned, floor(supply ÷ 2))).
3. **Given** the slider at 0%, **When** time settles, **Then** behavior is EXACTLY the shipped 063 behavior (all supply to drills; existing 063 outcomes unchanged) — the default is regression-safe.
4. **Given** the generator starved (no power made), **When** the slider sits anywhere, **Then** drills AND labs are all stopped with the starved reason (supply is ZERO — the split of zero is zero), and moving the slider changes nothing until fuel returns.
5. **Given** a reload, **When** the game loads, **Then** the slider restores the player's last position (persisted choice), and a save missing the field loads the 0% default with a console warning — never an error.

---

### User Story 3 - Scale the operation: more machines, tighter power (Priority: P2)

The player reinvests: more labs (50, 57.5, 66.125…), more generators (15, 17.25…), more drills — supply and demand both climb while the slider's percentage now decides hundreds of power/s. The panel gives the full picture: power made/s, used/s (drills + labs), unused/s (the honest remainder of each side's floor allocation), coal/s and science/s — the numbers the player reads to decide the next move.

**Why this priority**: Purchasing is the spend sink and the panel is the done-when's feedback loop, but the done-when is fully met by US1+US2 without scale.

**Independent Test**: Buy labs/generators repeatedly from a funded state; assert each price equals the authored curve exactly, coal deducts exactly, and the running split at several slider positions tracks the authored increments; UI test asserts the panel shows made/used/unused per second and both production rates.

**Acceptance Scenarios**:

1. **Given** 0 labs, **When** the player buys three labs in a row, **Then** prices are exactly 50, 57.5, 66.125 (50 × 1.15^k), coal deducts exactly each time.
2. **Given** 4 fueled generators (8 power/s) and 2 labs at a 50% split, **When** time settles, **Then** labPower = 4 → both labs run (4 power/s, 2 science/s) and drillPower = 4 → up to 4 drills run.
3. **Given** a split whose allocations leave fractional remainders (e.g. supply 3, 50% → 1.5/1.5), **When** the panel renders, **Then** unused power/s shows the remainder honestly (neither side can use 0.5 power/s of a machine's draw) — the waste is visible, which is what motivates the next slider move.
4. **Given** buying generators, drills or labs in any order, **When** a purchase succeeds, **Then** the other power-slice fields (counts, science, slider) are preserved untouched — the 063 two-way preservation regression extends to three buy paths.

---

### Edge Cases

- **Power supply ZERO (starved)**: supply = 0 → both allocations 0 → drills and labs all stop (starved reason wins over diverted/no-allocation); science/s = 0; the split is irrelevant until fuel returns. Continuous in supply, discrete in machines (063 precedent).
- **Supply below one machine's draw on a side**: e.g. supply 1 at 100% → labPower 1 < 2 draw → 0 labs run (no reduced-rate lab); supply 1 at 0% → 1 drill runs (063 unchanged). Fractional remainders never accumulate — power is a flow, nothing is stored.
- **Slider boundaries**: 0% and 100% are legitimate extremes (all drills / all labs); the value is a clamped integer 0–100 at the trust boundary — engine math uses Decimal (percent ÷ 100 × supply), no float drift on the split.
- **Slider move mid-run**: allocation is fully derived — no hysteresis, no settle ordering coupling between drills and labs; the next settle reflects the new split immediately. Intra-tick settle order (generators → drills/labs) is the plan step's call; the observable contract is: fueled + allocation covering draw ⇒ rated rates; otherwise stopped with the stated reason.
- **Stop-reason precedence**: starved (no power at all) outranks allocation reasons; a nonzero supply that cannot cover a side's floor is "supply"-class for that side (diverted-to-labs for drills when p > 0; no-allocation for labs when p = 0). Reasons are derived, never persisted.
- **Large elapsed (hidden tab / sleeping device / reload)**: one large elapsed window settles at rated rates with no cap — offline rules are row 067's job (062/063 precedent).
- **Buy with exactly the price**: affordable at equality; Decimal comparison, no float drift (062 precedent).
- **Price growth at large counts**: 1.15^k stays a Decimal computation through the wrapper (no native `Math.pow` on the curve — 062/063 precedent); lab count and slider percent are bounded native counters (R9 precedent).
- **Save round-trip**: lab count, science, and slider percent survive export/import and reload; a missing or malformed power slice (or any missing field on an old in-branch save) degrades to the seeded defaults (generators + 0 drills + 0 labs + ZERO science + 0% split) with a console warning — never throws (`loadGame` boundary invariant).
- **Serialize must map the slice explicitly**: the 024 lesson — `science` is a `Decimal`; a `{ ...m }` spread leaks it into JSON. Parse validates it as a Decimal-compatible value and warns on malformed.
- **Science is not sellable, spendable, or storable-capped**: it leaves no inventory channel, so no sell path (manual, auto-sell, robot) can touch it — nothing to protect, but the isolation is asserted (science never appears in `inventory`).
- **Robots/legacy untouched**: robots keep mining veins through the resolver; drills and labs never touch robot, vein, backpack, site or shaft state; the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) takes zero diff.
- **Combat-regex smoke gate**: the new UI copy ("Lab", "Science", "diverted", slider labels) must pass the standing combat-vocabulary gate — no regression.
- **Buy-label uniqueness**: the lab buy control's accessible name must not collide with the existing drill/generator labels or the smoke test's `/Buy a generator/i` (063 lesson).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The player MUST be able to buy labs for coal at price `50 × 1.15^k`, where k = labs owned (starter count 0 — the first lab costs exactly 50 coal, consistent with the owner-confirmed 062/063 exponent reading); the buy control MUST be disabled while coal < price, and a purchase MUST deduct the price exactly and increment the count.
- **FR-002**: Each RUNNING lab MUST produce exactly 1 science per second (authored) into the science channel; settlement MUST be a pure, deterministic, time-anchored computation (elapsed supplied by the caller — no wall-clock or `Math.random()` reads inside the engine), riding the existing per-frame `tick` loop after the generator settlement. Lab production MUST NOT touch veins, sites, shafts, backpacks, robots, the resolver or any inventory channel, and MUST NOT deplete any source.
- **FR-003**: Each running lab MUST consume exactly 2 power per second (authored). Allocation MUST be the Scope decision 1 rule: the slider's lab share `p` splits the per-second supply (`labPower = supply × p/100`, `drillPower = supply × (1 − p/100)`); EACH side applies 063's full-speed floor rule to its allocation (running = min(owned, floor(allocation ÷ draw)), no reduced rates, purchase order within a side); the unallocated remainder is unused and displayed honestly. At `p = 0` the outcome MUST be exactly the shipped 063 behavior.
- **FR-004**: There MUST be ONE slider controlling the power split — an integer percentage 0–100 (extremes 0% and 100% legitimate) — stored as a bounded native counter in the optional power slice with graceful default 0 (Scope decisions 2/4), clamped at the trust boundary when set, and persisted across save/reload. No other allocation control exists (no per-machine assignment).
- **FR-005**: Stopped states MUST be derived, distinct, queryable, and never persisted (auto-recovery by construction). Drill reasons: generators starved / power supply exhausted / **power diverted to labs** (new — supply exists but the split gave it to labs). Lab reasons: no power allocated (slider at 0%) / generators starved / allocation short of draw. Every stopped state is stated on screen — a silent zero is not acceptable.
- **FR-006**: The UI MUST (a) offer the single slider with its current split visible, (b) show power made/s, used/s (drills + labs) and unused/s, (c) display the science stock and science/s, (d) offer the lab purchase at the derived price, disabled below it, with an accessible name that does not collide with existing buy labels or the smoke test's generator regex. Exact presentation semantics are the `/frontend-design` gate's call at implement time; the required information content is fixed here.
- **FR-007**: Science MUST live as `mine.power.science` — an optional `Decimal` field on the power slice with graceful default ZERO (Scope decision 3): seeded on fresh start, defaulted on deserialize with a console warning, never throwing at the load boundary; serialization MUST map the slice explicitly (no Decimal leak); the power slice's "no Decimal fields" doc invariant is amended accordingly. Science MUST NOT enter any inventory channel and MUST NOT be reachable by any sell, spend or transfer path in this row.
- **FR-008**: NO save migration and NO schema-version bump on this branch (owner sandbox decision; the optional fields are non-breaking). The migration decision is deferred to merge time.
- **FR-009**: Lab parameters (power draw per second, science per second, base price, price growth factor) and `tuning.starterLabs` MUST be declarative content — adding or rebalancing is a data edit, never an engine edit (Principle II); the engine reads `content.labs[0]` as THE lab (same single-authored-type scalar ceiling and `ponytail:` keyed-upgrade marker as generators/drills); settlement is pure module helpers beside the existing power engine — the resolver is not forked (Principle XI); no combat vocabulary anywhere (standing combat-regex gate).
- **FR-010**: All unbounded quantities (coal, prices, science amounts, split power amounts) MUST be `Decimal` via the project wrapper — the price curve's power and the percent-split math reach Decimal through the wrapper (no native `Math.pow` on the curve); lab count and slider percent are bounded native counters (062/063 precedent).
- **FR-011**: Labs MUST NOT settle offline in this row — science is produced only while the app runs; row 067 owns offline rules for the power loop (062/063 precedent).
- **FR-012**: The do-not-touch list is ABSOLUTE: `autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts` take zero diff in this row. Legacy machinery coexists untouched.
- **FR-013**: Buy-path preservation: buying a generator, a drill or a lab MUST preserve all other power-slice fields (counts, science, slider) untouched — the 063 two-way preservation regression extends to all three buy paths and is regression-locked.
- **FR-014**: The coal channel MUST stay fuel-bound and never sellable (owner binding, 062 FR-015 / 063 FR-011) — lab purchases deduct coal through the buy path only; no new sell surface touches coal. Science is outside the inventory channels entirely (FR-007), so sell-safety needs no new code here.
- **FR-015**: This row touches the visual/interactive surface (slider, lab buy control, science readout, power feedback), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time.
- **FR-016**: No code comments in any code this row writes or any code example in its artifacts (owner rule) — self-documenting code only.

### Key Entities

- **Lab** (content): authored parameters — power draw per second (2), science per second (1), base price (50), price growth (1.15), price channel (coal). One data entry; parameters are the tuning knobs. (A second lab type is a later row's data edit, not this row's scope.)
- **Lab count** (state): bounded native counter inside the optional power slice; default 0; purchase-only increment; survives save/reload.
- **Science** (state): the new production channel — a `Decimal` amount on the power slice; accumulates from running labs; displayed; NOTHING spends it this row (research is 065); never enters inventory, never sellable.
- **Lab share percent** (state): bounded native integer 0–100 on the power slice; the slider's persisted position; default 0.
- **Running / stopped states** (derived): the allocation result of Scope decision 1 for both machine classes, with the reason taxonomy of FR-005; never persisted; drives the on-screen honesty.
- **Power supply** (derived, exists from 062): per-second power from fueled generators — this row gives it its second and third consumers.
- **Lab price curve**: `50 × 1.15^k` in coal — derived from the count, never stored (062/063 precedent).

#### Non-goals / Scope boundaries

- **No research spending** — the trio (Better engine 200 / Better drill bit 2 000 / Steelworks 40 000) is row 065; science accumulates and displays here only.
- **No other power users** — the furnace as a power consumer is the owner's "improve later"; no settlement touches furnace state.
- **No second lab type, no drill types for other ores** — one authored type each; owner's "improve later".
- **No per-machine or per-shaft assignment, no slider beyond the single split control** — allocation is one percentage, not routing.
- **No offline settlement** — row 067.
- **No coal sellability change, no storage limits** — 062/063 bindings stand.
- **No save migration / version bump** — Scope decision 4 / FR-008.
- **No removal or repurposing of legacy systems** — do-not-touch list absolute (FR-012).
- **No balance tuning** — Scope decision 6; knobs explicit, numbers are the owner's first guesses.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, labs half — item 65)**: With the slider at a share covering a lab's 2-power draw, a fueled generator + one owned lab produce science at exactly 1/s per running lab, displayed on screen; the first lab costs exactly 50 coal. On the `coal-era` branch.
- **SC-002 (done-when, slider half)**: ONE slider splits the power between drills and labs, and moving it is worth doing: at every boundary crossing the running machine counts change, coal/s and science/s change, and the stopped reasons update — demonstrated by engine tests at 0%, a boundary-crossing pair, 50% and 100%, plus a UI test that the slider's move changes the displayed rates.
- **SC-003**: Lab prices are exact: first 50 coal, second 57.5 (50 × 1.15), third ≈ 66.125 (50 × 1.15²); the buy control is disabled below price and a purchase deducts the price exactly.
- **SC-004 (regression safety)**: At the default 0% split, every shipped 063 outcome is unchanged (all supply to drills; identical dig/power/price numbers) — the existing drills suite stays green without edits at the default.
- **SC-005**: Lab count, science and slider percent survive a save/reload round-trip; a save with a missing or malformed power slice (or any missing field) loads with the defaults (starter generator + 0 drills + 0 labs + ZERO science + 0% split) and a console warning, never an error; `loadGame` never throws.
- **SC-006**: Determinism holds: a seeded engine test reproduces exact science/coal/allocation outcomes for identical inputs (no wall-clock, no `Math.random()` in the engine); typecheck, lint, and the CI test suite are green on the implement commit.
- **SC-007**: Science never appears in any inventory channel and no sell/spend/transfer path can reach it; science survives nothing being spent this row (it only grows while labs run).
- **SC-008 (legacy isolation)**: Zero diff under the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`); the combat-regex smoke gate passes with the new UI copy.
- **SC-009**: The row ships on `coal-era` via the row-shape flow (feature branch `HOT5/064-labs-and-power-split` + PR into `coal-era`, auto-merge on green; the specify step commits directly), with the `/frontend-design` gate cleared and Feature Ledger row 064 updated at implement time.

## Constitution Check (v3.1.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.1.0 — Principles I–XIII).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 064 (Orca item 65); flow continues plan → tasks → implement on the row's branch shape. |
| II. Data-Driven Content | ✅ | FR-009 — lab parameters and `starterLabs` are declarative content; new producer = data + pure math; no engine edit for content; rebalance = data edit. The single-authored-type scalar ceiling and its `ponytail:` marker follow the 062/063 pattern. |
| III. Decimal Everywhere | ✅ | FR-010 — coal, prices, science amounts, split power amounts are `Decimal` via the wrapper (curve power and percent-split math through the wrapper); counts and the slider percent are bounded native counters (documented precedent). Science itself is a Decimal on the slice (FR-007) — the documented precedent for bounded-quantity native counters does not apply to an unbounded accumulated amount. |
| IV. Deterministic Engine | ✅ | FR-002/FR-003 — pure time-anchored settlement; elapsed is an input; no `Math.random()`/`Date.now()` under `src/engine/`; the allocation rule is Decimal/floor arithmetic, fully deterministic. Seeded tests assert exact outcomes (SC-006). |
| V. Save Versioning | ✅ | FR-007/FR-008 — optional fields with graceful defaults are non-breaking; no migration while experimenting is the owner's binding sandbox decision; fresh `SAVE_KEY` means no old-shape save exists; `loadGame` never throws; the migration decision is made at merge time, not silently skipped forever. |
| VI. Incremental Slices | ✅ | US1 alone is the MVP core (labs exist and run); US2 makes the split honest (the done-when); US3 adds scale feedback. Each independently testable and shippable. |
| VII. Player-Respecting Design | ✅ | FR-005/FR-006 — every stop is visible with its reason; unused power is displayed, not hidden; the player's slider position is never silently reset (persisted, FR-004); the numbers shown are the numbers computed. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | Reuses the power slice, the PowerPanel strip, the rAF tick fan-out, the 062/063 price-curve/counter/bounded-native patterns and the derived-state idiom; the slider is a native range input behind one persisted integer; research spending, extra power users, lab types, offline settlement and legacy-system removal all explicitly deferred to their own rows. |
| XI. Composable Extraction Resolver | ✅ | FR-009/FR-012 — the resolver is not forked and labs bypass it entirely (no vein/site contact); lab settlement is pure helpers beside the power engine (generator/drill precedent), not an edit to `resolve`; the do-not-touch list takes zero diff; no combat code anywhere (standing combat-regex gate). |
| XII. Frontend-Design Gate | ✅ | FR-015 — this row touches the UI surface (slider, lab buy control, science readout); the gate MUST be cleared before implementation begins (data/engine-only parts are exempt). |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | This row IS the allocation mechanic's first UI: the player decides what gets the power via one visible slider, the trade-off (coal/s vs science/s) is displayed in real time, and the era's goal (science toward the next era) stays always visible — nothing buried, no countdown. |

## Assumptions

- **Price-curve reading — consistent with the owner-confirmed 062/063 readings**: "50 × 1.15^labs owned" means exponent = labs owned at purchase time; starter count is 0, so the first lab costs **exactly 50 coal**, the second 57.5, each further purchase +15%. Recorded verbatim in FR-001 and SC-003.
- **Owner numbers are first guesses, adopted unchanged**: the roadmap says the numbers are unsimulated; the 24–38-min blast-furnace test assumes row 065's research and instant buying, so this row leaves them as explicit declarative knobs (Scope decision 6).
- **Power remains a flow**: displayed as made/used/unused rates per second; no power stock is stored; the split operates on the per-second supply (062's `powerMadePerSec`, ZERO when starved).
- **Starter labs = 0**: the roadmap's start line names "20 coal and 1 generator" only; the first lab is a 50-coal purchase — reachable within seconds-to-minutes of drill output, which is the loop's own pacing.
- **Inexhaustible lab operation**: labs consume power and produce science only; no source state, no depletion, no vein contact (same posture as 063 drills).
- **Slider percent is integer 0–100**: the split granularity is 1% (native range step); finer granularity is a data/UX decision for the frontend-design gate if the owner wants it — no requirement here demands it.
- **Settlement ordering**: generators settle before drills and labs within the tick (the append-only fan-out continues); the exact intra-window bookkeeping and drills-vs-labs order is the plan step's call — the observable contract is fixed in Edge Cases (both sides read the same derived post-burn supply).
- **UI home**: the PowerPanel strip is the natural surface (it already carries made/used rates and the machine readouts); whether the slider and science readout join the strip or the Mine screen gets a section is the frontend-design gate's decision — the information content is fixed by FR-006.

## Open Questions

Three questions are put to the owner NOW (per the dispatch: ask ALL now; there are no questions later in this flow). Each mirrors a recorded Scope decision — an answer confirming it leaves the spec as written; a different answer amends the recorded decision before the plan step.

- **Q1 — allocation semantics (Scope decision 1)**: **Recorded choice**: the slider splits the power supply by percentage; each side applies 063's full-speed-or-stop floor rule to its allocation; the fractional remainder is unused and shown as unused power/s. Continuous proportional sharing was rejected — it contradicts the owner-confirmed 063 rationing rule (no reduced-rate machines) and removes every fully-stopped machine. **Owner: confirm, or do you want continuous sharing (machines run at fractions, science/coal rates vary smoothly with the slider)?**
- **Q2 — default slider position (Scope decision 2)**: **Recorded choice**: 0% to labs — a fresh game behaves exactly as shipped 063 (all supply to drills), and the lab only runs once the player buys one (50 coal) and moves the slider. **Owner: confirm 0%, or prefer a nonzero default (e.g. 50%) that silently changes existing sandbox saves' behavior?**
- **Q3 — science placement and slider persistence (Scope decisions 3/4)**: **Recorded choice**: science lives as a `Decimal` field on the optional power slice (`mine.power.science`, default ZERO — NOT an inventory OreType, so no market/backpack semantics; the slice's "no Decimal fields" doc note is consciously amended), and the slider position persists in the save (bounded integer, default 0). **Owner: confirm this placement + persistence, or should the slider be ephemeral (reset to 0% on reload)?**