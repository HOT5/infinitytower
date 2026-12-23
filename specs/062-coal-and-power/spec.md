# Feature Specification: Coal and Power (MVP Step 1 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task)

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 1 "Coal and power" + the "Coal era numbers" section; Feature Ledger row **062** (added on `main` by PR #57; Orca item **63**). Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) **one currency on the branch: coal replaces credits**; (3) **no save migration while experimenting** (the branch already carries a fresh `SAVE_KEY` = fresh start, cloud save off — commit `b9b9a07`); (4) the era-end research goal is named **Steelworks** (later rows); (5) Orca Items only, no Linear.

## Background

Roadmap v2 reframes the game around power: mine coal → burn it for power → split power between drills and labs → research → reach the next era. MVP Step 1 is the first rung: keep the tap-to-mine button (giving coal), add generators that burn coal and make power, and show coal-per-second and power made/used. Done when: **you can see the generators running out of coal and fix it.**

### Branch state (verified against `coal-era` @ `b9b9a07`)

- `coal-era` was cut from `b15790a` (PR #56) and carries one owner pre-work commit: `SAVE_KEY = "infinity-tower/coal-era-save"` (`src/engine/save/schema.ts:40`), cloud save disabled (`src/lib/cloudSave.ts`), `App.tsx` reading the save via the imported key. `CURRENT_SAVE_VERSION = 20` (`src/engine/save/schema.ts:41`).
- **`main` is ahead on docs**: PR #57 (`70f1151`) added Constitution v3.1.0 (Principle XIII — power allocation, era progression, always-visible goals) and ledger rows 061–068; PR #58 (`d557244`) shipped the 061 offline-cap fix. The branch predates both — its `.specify/memory/constitution.md` still shows v3.0.0 (I–XII, VIII retired) and its `roadmap.md` lacks rows 061–068. This spec is written against the branch's code and the branch's v3.0.0 constitution; row 062 nonetheless implements the direction of XIII (the power display and the allocation seeding in rows 063–064). The ledger row update happens at implement time per the SDD workflow.
- **Coal already exists** as an ore channel: `OreType` `coal` (`src/content/mining.ts:433`, hardness/density tier 2, sellable on the market), mined in the Surface shaft's coal/lignite veins (`mining.ts:498`, `:549-562`). The roadmap says to **reuse the coal ore channel + the Mine screen**.
- **The tap surface exists**: `SwingButton` on the Mine screen dispatches `{ type: "swing" }` (`src/ui/screens/MineScreen.tsx:191-196`) → the pure resolver folds `swing: [ensureRegen, hitExtract, researchBonus]` (`src/engine/mining/resolver.ts:79-82`). Today a swing lands hits on blocks; blocks yield a random roll within the pickaxe's min–max once `densityTier × hitsPerDensityTier` hits land; deposits clamp to backpack headroom (`src/state/store.ts:288-318`).
- **A per-second engine loop exists**: the app drives `requestAnimationFrame` → `store.dispatch({ type: "tick", nowMs })` every frame (`src/ui/App.tsx:116-127`); the `tick` reducer already settles time-based systems (`settleFurnace`, `src/state/store.ts:528-545`). `MiningState.lastTick` is documented as "reserved for Tier 1 automation" (`src/engine/model.ts:214-215`) — the natural anchor for generator settlement.
- **Optional-slice precedent**: `furnace` / `bars` / `research` / `prestige` / `miningXp` are all OPTIONAL on `MineState` with graceful defaults, seeded by every runtime path (`createInitialMiningState`, `src/engine/state.ts:49`; deserialize degrades without throwing). A new power slice follows this pattern.
- **Load-time offline catch-up exists for robots only** (`offlineCatchUpMiner`, 8 h cap — `src/engine/autoMiner.ts:23`, `src/engine/save/storage.ts:54-56`). Note: the branch does NOT contain main's 061 fix to that path (cut before the merge); offline semantics for the power loop belong to row 067 anyway, and the merge-time decision must reconcile the branch with main's fixed offline path.

### Owner numbers (roadmap v2 — first guesses, not simulated)

| Thing | What it does | Price in coal |
|---|---|---|
| Generator | burns 1 coal per second, makes 2 power | 15 × 1.15^extra generators |

Start: **20 coal**, **1 generator**. Each tap gives **1 coal**. The roadmap's own test note (blast furnace in ~24–38 min) covers the full MVP loop, not Step 1. "Improve later: storage limits for coal" — explicitly NOT this row.

## Scope decisions (minimal honest choices — flagged for the owner)

These were resolved here rather than left as clarification markers; each is listed in Open Questions for owner confirmation.

1. **Tap path becomes flat 1 coal per tap.** The owner's numbers (1 coal/tap feeding a 1 coal/s generator) only work with a deterministic flat yield, and the roadmap's set-aside list names the pickaxe ladder, credit market, backpacks and durability. So on this branch each tap adds exactly `d(1)` coal — no RNG roll, no hit counting, no pickaxe/durability/research modifiers on the tap path. The legacy mine machinery (veins, resurvey, pickaxe gating, backpack clamp, XP) stays in code but goes inert for tap output; its removal or repurposing belongs to later coal-era rows. The disposition of the legacy panels on the Mine screen is a `/frontend-design` decision at implement time.
2. **Coal-replaces-credits reaches only NEW purchases in this row.** The generator is the only thing bought in Step 1, and it is coal-priced. Pre-existing credit-priced systems (market ore-selling, pickaxe shop, backpack/auto-miner upgrades, furnace, research conversion, mine resurvey) keep running unchanged with credits on this row — converting them now is scope creep beyond the row's done-when, and the roadmap sets those systems aside for their own rows. The single-currency end-state is reached when those systems are replaced/removed on later rows (or at branch merge).
3. **No schema-version bump on the branch.** The power slice is OPTIONAL with a graceful default (furnace/bars/research precedent), so adding it is non-breaking: no migration, `CURRENT_SAVE_VERSION` stays 20. The fresh `SAVE_KEY` means no old-shape save exists under this key, and in-branch saves written by row 062 load under later rows' code via the optional-slice defaults. The migration decision (bump + transform chain) happens at merge time, per the owner's sandbox decision.
4. **No offline generator settlement in this row.** Generators burn coal and make power only while the app is open (the rAF `tick` loop). Row 067 (MVP Step 6) owns offline rules for the power loop. Consequence noted in Edge Cases: a long hidden-tab gap burns the whole coal stock on the first settle when the tab resumes.
5. **Balance: the owner's numbers are adopted unchanged; every knob stays explicit.** The document says the numbers are unsimulated first guesses. Step 1 has no progression gate to calibrate against (power has no consumer until row 063's drills; the roadmap's 24–38-min test covers the full MVP, not this row), so this spec makes NO tuning change — it fixes the numbers as declarative content/tuning constants (tap yield, burn rate, power rate, base price, growth factor, starter coal, starter generators) that rows 063–065 tune once power has a purpose.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Feed the generators: starvation is visible and fixable (Priority: P1)

The player starts a fresh coal-era game with 20 coal and 1 generator. The generator burns 1 coal every second and makes 2 power. With no taps, the coal stock drains to zero in ~20 seconds: the generator visibly starves (makes no power), and the screen says the player can fix it by tapping the mine button — each tap gives 1 coal. The player taps; coal flows back in; the generator resumes burning and making power.

**Why this priority**: This IS the row's done-when ("you can see the generators running out of coal and fix it") and the core loop the whole MVP builds on.

**Independent Test**: A seeded engine run (no browser) from the fresh-start state: advance settle time without taps until coal hits 0, assert the starved state; tap N times, assert coal += N and powered production resumes. Delivers the core value on its own.

**Acceptance Scenarios**:

1. **Given** a fresh coal-era game (20 coal, 1 generator, no taps), **When** generator time settles for 20 seconds, **Then** coal reaches 0 (never negative), the generator has burned 20 coal, and it is in the starved state making 0 power.
2. **Given** the starved state, **When** the player taps the mine button 5 times, **Then** coal stock is 5 and the generator resumes burning (1 coal/s) and making power (2 power/s).
3. **Given** coal > 0 and a generator running, **When** time settles, **Then** coal decreases at 1/s per generator and power is made at 2/s per generator — the player can watch the stock drain.
4. **Given** the starved state, **When** the UI renders, **Then** the starvation is visible on screen and communicates the fix (tap to mine coal) — not a silent zero.

---

### User Story 2 - Watch the flows: coal-per-second and power made/used are displayed (Priority: P1)

The player sees the current numbers at a glance: the coal stock, coal flowing in (from taps) and out (generator burn, per second), power made (per second), and power used (per second — zero in this row, because nothing consumes power yet). The display makes the Step-1 economy legible: one generator eats 1 coal/s and makes 2 power/s; power is currently going nowhere, which seeds the allocation choice the later rows introduce.

**Why this priority**: The done-when explicitly requires "coal-per-second and power made/used are displayed"; without it the starvation loop (US1) is not observable.

**Independent Test**: Load the fresh-start state in the app and read the rendered status surface: coal stock, consumption rate, power-made rate, power-used rate match the authored numbers; after taps, the income side reflects them.

**Acceptance Scenarios**:

1. **Given** a fresh game with 1 generator running, **When** the Mine screen renders, **Then** it shows the coal stock, coal used per second (1 with one generator), power made per second (2), and power used per second (0 — no consumers in this row).
2. **Given** the generator starved (coal = 0), **When** the status renders, **Then** power made reads 0 and the display reflects the starved state (US1's fix communication is part of this surface).
3. **Given** the player taps, **When** coal is added, **Then** the coal-per-second view accounts for tap income (however the frontend-design gate presents it — rolling tap rate, net flow, or stock + burn rate).

---

### User Story 3 - Buy more generators: the "never enough power" tension begins (Priority: P2)

The player spends coal to buy additional generators. The first extra generator costs 15 coal; each further purchase costs 15% more than the last. Every new generator raises coal demand by 1/s, so buying deeper starves the tap economy faster — the first taste of the roadmap's main choice ("there is never enough power, so you decide what gets it"), even though power still has no consumer in this row.

**Why this priority**: Purchasing is the row's only spend sink and the seed of the allocation loop; the done-when is still met without it (US1+US2), so it is P2.

**Independent Test**: Buy generators repeatedly from a funded state; assert each price equals 15 × 1.15^k (k = extra generators owned), coal deducts exactly, and burn rate rises by 1/s per purchase; assert purchase is disabled when coal < price.

**Acceptance Scenarios**:

1. **Given** a fresh game (1 generator, 20 coal), **When** the player buys a generator, **Then** coal deducts 15, the generator count becomes 2, coal burn becomes 2/s, and the next price shows 17.25 coal (15 × 1.15).
2. **Given** coal below the displayed price, **When** the buy control renders, **Then** it is disabled and no state change occurs on any attempt.
3. **Given** 3 generators and no tap income, **When** time settles, **Then** a 20-coal stock starves in ≤ 7 seconds — the player watches the extra demand bite.

---

### Edge Cases

- **Coal never goes negative**: burn is clamped to the available stock each settle; a starved generator burns only what exists.
- **Partial fuel, proportional power**: when the stock cannot cover the full elapsed demand, the generator burns all of it and makes power proportional to the coal actually burned (2 power per coal burned) — continuous, never a cliff between "full" and "zero".
- **Large elapsed (hidden tab / sleeping device / reload)**: the first settle after a gap burns the whole stock at once and reports the starved state. No cap or catch-up credit is applied in this row — offline rules for the power loop are row 067's job (the branch also lacks main's 061 offline fix; the merge-time decision must reconcile both).
- **Buy with exactly the price**: affordable at equality; Decimal comparison, no float drift.
- **Price growth at large counts**: 1.15^k stays a Decimal computation through the project wrapper; bounded native counter for the count itself (bounded-count precedent: furnace level, prestige points).
- **Save round-trip**: coal stock and generator count survive export/import and reload; a missing or malformed power slice degrades to the seeded default (1 generator) with a console warning — never throws (load boundary invariant).
- **Serialize must map the new slice explicitly**: the 024 lesson — a `{ ...m }` spread leaks `Decimal` objects into JSON; the power slice's Decimal fields (if any) are mapped losslessly.
- **Taps with the legacy systems present**: tap deposits are never clamped by backpack headroom in this row (no storage limits on coal — owner's "improve later"); the old backpack machinery stays inert for coal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The tap-to-mine button MUST be preserved, and on this branch each tap MUST add exactly 1 coal (flat, deterministic, no RNG draw, no pickaxe/durability/research modifiers) to the coal stock (the existing `coal` ore channel in the inventory).
- **FR-002**: A fresh coal-era game MUST seed 20 coal and 1 generator (authored starter constants).
- **FR-003**: Generators MUST burn 1 coal per second each and make 2 power per second each while fuelled; settlement MUST be a pure, deterministic, time-anchored computation (elapsed supplied by the caller — no wall-clock or `Math.random()` reads inside the engine), riding the existing per-frame `tick` loop like the furnace settlement does.
- **FR-004**: When the coal stock cannot cover demand, generators MUST burn only the available coal and make power proportional to the coal burned; coal MUST never go negative; the starved condition MUST be a distinct, queryable state (drives FR-007).
- **FR-005**: The player MUST be able to buy additional generators for coal at price `15 × 1.15^k`, where k = generators owned beyond the starter 1 (first purchase costs exactly 15; each subsequent purchase +15%); the buy control MUST be disabled while coal < price, and a purchase MUST deduct the price exactly and increment the count.
- **FR-006**: The UI MUST display the coal stock, coal flow per second (income from taps vs generator burn), power made per second, and power used per second (0 in this row — no consumers exist yet). Exact presentation semantics are the `/frontend-design` gate's call at implement time; the required information content is fixed here.
- **FR-007**: Generator starvation MUST be visible on screen and MUST communicate the fix (tap the mine button to get coal) — a silent zero is not acceptable.
- **FR-008**: The power state slice MUST be OPTIONAL with a graceful default (furnace/bars/research precedent): seeded on fresh start, defaulted on deserialize with a console warning, never throwing at the load boundary; serialization MUST map it explicitly (no Decimal leak).
- **FR-009**: No save migration and no schema-version bump on this branch (owner sandbox decision; fresh `SAVE_KEY`; the optional slice is non-breaking). The migration decision is deferred to merge time.
- **FR-010**: All unbounded quantities (coal stock, prices, power amounts, rates) MUST be `Decimal` via the project wrapper; the generator count is a bounded native counter (bounded-count precedent).
- **FR-011**: Generator parameters (burn rate, power rate, base price, growth factor, starter coal, starter generators, tap yield) MUST be declarative content/tuning constants — adding or rebalancing content is a data edit, never an engine edit; the resolver is not forked (Principle XI); no combat vocabulary anywhere (standing combat-regex gate).
- **FR-012**: Coal MUST have no storage limit in this row (owner: "improve later"); tap deposits are never clamped by the legacy backpack machinery.
- **FR-013**: Generators MUST NOT settle offline in this row — burn/make happens only while the app runs; row 067 owns offline rules for the power loop.
- **FR-014**: This row touches the visual/interactive surface (status display, buy control, starvation state), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time.

### Key Entities

- **Generator** (content): authored parameters — coal burn rate per second, power made per second, base price, price growth factor. One data entry; parameters are the tuning knobs.
- **Power slice** (state): generators owned (bounded native count) plus whatever derived/accumulated amounts the plan step settles on; optional with graceful default; seeded on fresh start. Cumulative "total power" is NOT tracked in this row (row 066's village milestones are its first consumer).
- **Coal stock**: the existing `coal` ore channel in the player inventory — reused, not duplicated (roadmap: "reuse the coal ore channel").
- **Starved state** (derived): burn demand exceeds available coal; drives the FR-007 display. Never persisted.
- **Generator price curve**: `base × growth^k` in coal — derived from the count, never stored.

#### Non-goals / Scope boundaries

- **No power consumers** — drills are row 063; labs row 064; power used reads 0 in this row.
- **No research, no science, no village, no era end** — rows 064–066.
- **No storage limits for coal** — owner's "improve later".
- **No offline settlement** for generators — row 067.
- **No removal of legacy systems** (market, pickaxe shop, auto-miners, furnace, backpacks, durability, veins, resurvey) — they keep running unchanged on credits in this row; they are set-aside candidates for later rows, not this one.
- **No conversion of existing credit-priced systems to coal** — see Scope decision 2.
- **No save migration / version bump** — see Scope decision 3 and FR-009.
- **No balance tuning** — see Scope decision 5; knobs are explicit, numbers are the owner's.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, item 63)**: From a fresh game with no taps, the coal stock reaches 0 within 21 seconds (20 coal at 1/s), the starved state is visible within one settle step of hitting 0, and 5 taps restore 5 coal with power making resuming at 2/s — all on the `coal-era` branch.
- **SC-002**: The status surface shows, with one generator fuelled: coal used 1/s, power made 2/s, power used 0/s; starved: power made 0/s and the starvation state visible with the fix communicated.
- **SC-003**: Prices are exact: first purchase 15 coal, second 17.25 coal (15 × 1.15), third ≈ 19.84 (15 × 1.15²); the buy control is disabled below price and a purchase deducts the price exactly.
- **SC-004**: Each extra generator adds exactly 1 coal/s of burn — with 3 generators and no income, a 20-coal stock starves in ≤ 7 seconds.
- **SC-005**: Coal stock and generator count survive a save/reload round-trip; a save with a missing or malformed power slice loads with the default (1 generator) and a warning, never an error; `loadGame` never throws.
- **SC-006**: Determinism holds: a seeded engine test reproduces exact burn/power/price outcomes for identical inputs (no wall-clock, no `Math.random()` in the engine); typecheck, lint, and the CI test suite are green on the implement commit.
- **SC-007**: The row ships on `coal-era` as commits (no PR for the specify step; the implement step follows the branch's commit conventions), with the `/frontend-design` gate cleared and the Feature Ledger row updated at implement time.

## Constitution Check (v3.0.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.0.0, Principles I–XII; VIII retired 2026-12-17). `main` is ahead: v3.1.0 (PR #57) adds Principle XIII (power is allocated, not accumulated; era progression; always-visible goals) — this row implements that direction; the branch file predates the docs merge, and the check is recorded against the branch's version per the dispatch task.

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 062 (Orca item 63); flow continues plan → tasks → implement on the same branch. |
| II. Data-Driven Content | ✅ | FR-011 — generator parameters are declarative content/tuning constants; new consumer/producer = data + pure math; no engine edit for content; rebalance = data edit. |
| III. Decimal Everywhere | ✅ | FR-010 — coal, prices, power, rates are `Decimal` via the wrapper; the count is a bounded native counter (documented precedent). |
| IV. Deterministic Engine | ✅ | FR-003 — pure time-anchored settlement; elapsed is an input; no `Math.random()`/`Date.now()` under `src/engine/`; the flat tap path removes RNG from tap output entirely. Seeded tests assert exact outcomes (SC-006). |
| V. Save Versioning | ✅ | FR-008/FR-009 — optional slice with graceful default is non-breaking; no migration while experimenting is the owner's binding sandbox decision; fresh `SAVE_KEY` means no old-shape save exists; `loadGame` never throws; the migration decision is made at merge time, not silently skipped forever. |
| VI. Incremental Slices | ✅ | US1 alone is the MVP (done-when); US2 makes it observable; US3 adds the spend sink. Each independently testable and shippable. |
| VII. Player-Respecting Design | ✅ | FR-007 — starvation is honest and visible with the fix communicated; no silent zeros, no dark patterns; the numbers shown are the numbers computed (honest-numbers guarantee). |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | Reuses the coal channel, the Mine screen, the rAF tick loop, the furnace-settlement pattern, and the optional-slice precedent; no new dependencies; cumulative power, offline settlement, storage caps and legacy-system removal all explicitly deferred to their own rows. |
| XI. Composable Extraction Resolver | ✅ | FR-011 — the resolver is not forked; generator settlement is a new pure module beside the existing settlement modules (furnace precedent), not an edit to `resolve`; no combat code anywhere (standing combat-regex gate). |
| XII. Frontend-Design Gate | ✅ | FR-014 — this row touches the UI surface; the gate MUST be cleared before implementation begins (data/engine-only parts of the row are exempt). |

## Assumptions

- **Price-curve reading**: "15 × 1.15^extra generators" is read as exponent = generators owned beyond the starter 1, so the first purchase costs exactly 15 — consistent with the roadmap's drill row ("10 × 1.15^drills owned", first drill = 10 at 0 owned). Flagged in Open Questions.
- **Owner numbers are first guesses, adopted unchanged**: the roadmap says the numbers are unsimulated; Step 1 has no progression target to calibrate against (power has no consumer until row 063), so this spec leaves them as explicit declarative knobs rather than tuning them (Scope decision 5). The ledger's "tune in spec" is satisfied by fixing every knob as authored content.
- **Power is a flow in this row**: displayed as made/used rates per second; no power stock is stored, and cumulative "total power" (row 066's village milestones) is not tracked yet.
- **Power used = 0**: no consumer exists in Step 1; the display requirement is met by showing the zero honestly (it previews the Step 2–3 allocation choice).
- **Coal stock = the existing `coal` ore channel**: other ore channels remain in the inventory (channel-key completeness invariant) but are irrelevant to the Step-1 loop; selling them on the legacy market still works (unchanged old system).
- **The branch does not contain main's 061 offline fix** (cut before PR #58 merged); row 067's offline rules and the merge-time reconciliation must account for both.
- **Tap income presentation**: "coal per second" for a manual tap source has no stable authored rate; how it is displayed (rolling tap rate, net flow, or stock + burn rate) is the frontend-design gate's decision at implement time — the information content (income vs burn) is fixed by FR-006.

## Open Questions

Flagged for the owner per the dispatch task ("ask ALL now") — each has a minimal honest choice already made in this spec; none blocks the plan step unless the owner overrules:

- **Q1 — coal-replaces-credits reach in this row**: CHOSEN — only new purchases (the generator) are coal-priced; pre-existing credit-priced systems (market, shop, upgrades, research conversion, resurvey) keep running unchanged with credits until their own row replaces or removes them. Alternative: convert them to coal now (larger diff, breaks systems the roadmap sets aside anyway).
- **Q2 — tap path flattened to 1 coal/tap**: CHOSEN — pickaxe gating, durability, mining XP, research bonus, vein depletion and the backpack clamp go inert for tap output on this branch (roadmap set-aside list); legacy panels' disposition on the Mine screen is a frontend-design decision at implement time. Alternative: keep the hit-based yield and reinterpret "1 coal per tap" — incompatible with the owner's arithmetic and the set-aside decision.
- **Q3 — schema version stays 20, no bump**: CHOSEN — optional slice + graceful default is non-breaking; fresh `SAVE_KEY`; migration deferred to merge time per the sandbox decision. Alternative: bump to 21 with a seeding migration for convention's sake — rejected as noise on a branch where no old-shape save can exist.
- **Q4 — price-curve reading**: CHOSEN — first extra generator costs exactly 15 (exponent = extra owned, consistent with the drill row). Alternative: exponent counts the purchase itself (first costs 17.25).