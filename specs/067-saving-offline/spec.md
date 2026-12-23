# Feature Specification: Saving & Offline (MVP Step 6 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task). The implement step follows the row shape: feature branch **`HOT5/067-saving-offline`** (slug confirmed here, matching the prior rows' `HOT5/0NN-<slug>` convention) + PR into `coal-era`, auto-merge on green.

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 6 "Saving and offline": (1) **save all amounts and research**; (2) **apply the same production rules to time away, capped at 8 hours**. Done when: **closing and reopening loses nothing and adds no more than 8 hours** (on the `coal-era` branch). Improve later: a "while you were away" summary — OUT of this row (noted only, per the dispatch). Feature Ledger row **067** (Orca item **68**). Rows 062 (PR #59 `aa92678`), 063 (PR #60 `30d058b`), 064 (PR #61 `f729398`), 065 (PR #62 `45a48a2`) and 066 (PR #63 `4007143`) are **merged** into `coal-era` — this row closes the MVP's persistence loop on the new power economy. Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) one currency for purchases — coal, fuel-bound and never sold; (3) **no save migration while experimenting** (fresh `SAVE_KEY`, cloud save off) — but "save all amounts and research" still means full serialize coverage of the new slices; (4) Orca Items only, no Linear; (5) row shape: feature branch + PR into `coal-era`, auto-merge on green, items close at the final coal-era-to-main merge. **NO QUESTIONS RULE (owner, 2026-12-23)**: no owner questions on this row — every genuinely ambiguous scope point takes a coherent minimal choice recorded under "Scope decisions" and flagged in the specify report; the owner may redirect at the report.

## Background

Roadmap v2's Step 6 is the persistence clause for the power economy: everything the player has built must survive closing the game, and time away must produce at the game's own rates — never more, never less than the rules allow. The ledger row 067 binds two prior residuals into this row: 062's "no offline generator settlement — the first settle after a hidden-tab gap burns the whole stock at once; row 067 owns offline rules, merge reconciles with main's 061 fix" (ledger 2026-12-23), and 063/064/065/066's repeated "row 067 owns offline rules". Main's **061 offline-cap fix is already synced** into `coal-era` (merge `fcf53ed`): the uniform cap guard lives in the shared robot fill core (`src/engine/autoMiner.ts:219` — production window `W = min(elapsedMs, OFFLINE_CAP_MS)`, the clock consumes the FULL real elapsed; `OFFLINE_CAP_MS = 8 * 3600 * 1000` at `autoMiner.ts:23`), and `offlineCatchUpMiner` is a one-line delegation to that core (`autoMiner.ts:315`) — the 8-h cap lives in exactly ONE place for robots.

### Branch state (verified against `coal-era` @ `4007143`)

- **The live settlement fan-out** (`src/state/store.ts:475-504`): the `tick` case computes `elapsedMs = nowMs − lastTick` (`store.ts:478`), advances `lastTick` to `nowMs` (`store.ts:479`), then runs robot fill per miner, `settleFurnace`, and the producer chain **`settleGenerators → settleDrills → settleLabs` with the SAME elapsed window** (`store.ts:496-503`). The rAF loop dispatches `tick` every frame (`src/ui/App.tsx:115-128`).
- **The load chain** (`src/engine/save/storage.ts:38-75`): `loadGame` runs `settleMarket` (`:53`), the per-miner offline catch-up (`:54-66`), then ONE `settleFurnace` (`:70`). **No power-producer settlement exists anywhere on load** — and `lastTick` is NOT consumed at load, so the FIRST live tick after boot computes `elapsed = now − lastTick` ≈ the whole away window and settles the producers on it, uncapped: with enough coal stock, drills dig an unbounded amount in one frame; with a hidden-tab gap inside a session, the same uncapped credit arrives without any reload. This is exactly the 062 residual ("the first settle after a hidden-tab gap burns the whole stock at once") and the class of bug 061 fixed for robots.
- **The producer settle functions** (`src/engine/power.ts`): `settleGenerators` (`:46-67`) — demand = count × burn/s × elapsed, clamped to the coal balance (never negative; a settle that cannot cover demand burns all of it and reports starved); `isGeneratorStarved` (`:89-95`) — DERIVED, never persisted; `powerMadePerSec` (`:110-113`) reads ZERO when starved; `settleDrills` (`:165-190`) — purchase-order floor rationing on the POST-burn supply (the 063 single-window post-burn read, locked by `tests/unit/mining/drills.test.ts:132`); `settleLabs` (`:297-315`) — science on the allocated share, the ONLY write being `power.science`. The 064 split (`labSharePercent`, `power.ts:271-273`) is a persisted integer, so it applies to any settle window automatically.
- **The persisted power slice** (`mine.power`, `src/engine/save/schema.ts`): serialized shape `:120-127`; `parsePower` (`:494-590`) degrades every field to its authored default with a `mine.power`-substring warning, never throws; serialize maps ALL fields explicitly (`:736-746` — science as a string, no Decimal leak). `CURRENT_SAVE_VERSION` stays **20** (sandbox rule — no bump, no migration; decision deferred to merge).
- **The save-completeness proofs already on the branch**: `generatorCount` round-trip + malformed-slice degradation (`tests/unit/mining/power.test.ts:245-268`); `drillCount` round-trip + degradation (`tests/unit/mining/drills.test.ts:247-290`, SC-005); all five power fields survive serialize → deserialize (`tests/unit/mining/labs.test.ts:232`, SC-005); `researchedIds` round-trip + every degradation branch + `loadGame` never throws (`tests/unit/mining/coal-research.test.ts:317-368`, SC-004); the v6 per-channel inventory completeness invariant (`schema.ts:223-229`) covers coal and every other channel; the legacy offline equivalence pattern: "4-hour offline catch-up = exactly 8 ticks (SC-008) byte-identical to step-by-step" (`tests/unit/mining/save.storage.test.ts:59`, market side).
- **The autosave lifecycle** (`storage.ts:94-128`): persists every 30 s AND on `visibilitychange` (hidden) / `pagehide` — the close-time write the done-when's "loses nothing" clause rests on already exists.
- **The do-not-touch list is absolute**: `autoMiner.ts` (which HOLDS the legacy `OFFLINE_CAP_MS`), `resolver/stages`, shafts/veins/backpacks, `migrate.ts`. The legacy offline catch-up behavior for OLD producers (market price grid, robots, furnace) must not regress — the legacy SC-008 storage test passes unmodified.

### The two gaps this row closes

1. **Save completeness (audit)**: every amount and research field the branch ships is already mapped and individually proven (table above) — what is MISSING is (a) one integrated close/reopen proof covering the whole new slice set together, and (b) nothing at all for the away-time side of settlement.
2. **Offline settlement**: producers do not settle at load, the clock is not consumed at load, and no cap guards the producer window on either path — so "adds no more than 8 hours" is violated today in both the reload and the hidden-tab cases.

## Scope decisions (minimal honest choices — flagged for owner visibility)

Resolved here, not left as clarification markers (NO QUESTIONS RULE — the owner may redirect any of these at the specify report; none conflicts with a binding owner decision).

1. **ONE shared settlement rule, applied per-producer through the EXISTING settle functions — no separate offline formula.** "Apply the same production rules to time away" is read literally: the offline pass reuses `settleGenerators → settleDrills → settleLabs` (the live fan-out's own functions, in the live order, same input shape) over the capped window — the engine gains no second arithmetic that could drift from the live rules (ponytail rung 2/4; Principle XI's "new mechanics are data + handlers", never a forked path). Byte-identity with step-by-step replay is required where the legacy pattern already proves equivalence for constant-rate windows (the SC-008 market test and the 061 robot fill-core precedent); at exhaustion boundaries, equivalence is with the engine's OWN single-window semantics (063's post-burn read, `drills.test.ts:132`) — see Scope decision 4. FLAGGED.
2. **The load chain owns the away-time settlement and consumes the clock; the live fan-out guards the hidden-tab gap.** Concretely: `loadGame` gains ONE capped producer pass after the existing furnace settle, and consumes `lastTick` (advances it to the load time) so the first live tick cannot re-credit the away window — the 061 double-pay lesson ("the offline path owns the cap end-to-end", ledger row 067). The SAME uniform window cap also guards the live `tick` fan-out, so a hidden-tab/sleeping-device gap inside a session credits at most 8 hours — the 061 robot precedent ("the SAME uniform cap guard applies here") extended to the producers. `importSave` keeps its shipped shape (market + furnace settle only, no miner catch-up — the legacy asymmetry): with the live guard in place, the first settle after an import is capped by the same rule, so the observable done-when holds on every path with no import-path change. FLAGGED.
3. **The 8-hour cap value mirrors the legacy constant; `autoMiner.ts` is not touched.** The do-not-touch list is absolute, so the new settlement cannot export or import `OFFLINE_CAP_MS` from `autoMiner.ts:23`; the row defines ONE new constant (value: 8 hours) in non-legacy code, used by both the load pass and the live guard — a single definition on the new side, documented as mirroring the legacy value. FLAGGED: the duplication is forced by the absolute list; hoisting the constant to a shared module would edit a legacy file (rejected — the list wins over DRY here; the merge-time reconciliation with main is the natural moment to revisit).
4. **Fuel exhaustion mid-catch-up follows the engine's established single-window semantics, not a fine-grained replay.** When the coal stock runs out inside the window: generators burn the remainder and starve (062's clamp, coal never negative); the post-burn read (063, `drills.test.ts:132`) zeroes Made/s, which stops drills and labs for the REST of the window; and coal the drills dig during the window does not become generator fuel within the SAME pass (the fan-out order is generators-first, mirroring the live chain). Fine-grained step replay would interleave differently at the boundary (drills keep digging while fuel lasts); the row adopts the engine's own window semantics as the definition of "the same production rules" — inventing a boundary-exact offline model would be a new formula (Scope decision 1 rejects it) for a boundary the live engine itself does not model at sub-window granularity. FLAGGED.
5. **ZERO new persisted state (the 066 precedent, taken further).** The away window derives from the EXISTING `lastTick`; the cap is a constant; starvation, stopped counts and the split are already derived. No new `PowerState` field, no schema-version change (stays **v20**), no migration, no `parsePower`/serializer diffs, no new store actions. The settlement's only clock-facing change is consuming `lastTick` at load — a field that is already persisted.
6. **"While you were away" summary is OUT of scope** — the roadmap's improve-later for this step, noted only. Consequently this row has NO UI surface: the away-time credit lands in the same numbers the screens already render; no new copy, no new control, no `/frontend-design` gate (data/engine/save-only row — Principle XII exempt). If the implement step finds itself adding any visual element, the gate fires and the scope decision is revisited.
7. **No balance tuning.** The owner's numbers (burn 1/s, dig 3/s, science 1/s, the 24–38-min calibration) are unsimulated first guesses adopted unchanged by 062–065; the offline rules change NO rate — settlement scales the shipped rates by the window. The calibration pass stays later work.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Closing and reopening loses nothing (Priority: P1)

The player has bought generators, drills and labs, moved the power-split slider, banked coal and science, and researched items. They close the game (the autosave fires on hide/pagehide) and reopen it. Everything comes back exactly: every count, the slider position, the science balance, the researched flags, the coal stock, and every other channel — the power slice reloads through the shipped graceful-default parser, and the integrated proof shows the WHOLE slice set surviving one save/load cycle together, not just field-by-field in isolation.

**Why this priority**: The done-when's first clause ("closing and reopening loses nothing") and roadmap item 1 ("save all amounts and research"); progress is sacred (Constitution V/IX).

**Independent Test**: An integrated engine-level run (no browser): build a state with non-default values in EVERY power field + coal + science + researchedIds, write it through the save envelope, `loadGame` it back, and assert every field matches byte-for-byte (Decimal strings identical). The per-field proofs (062–065 suites) stay green unmodified; the new coverage is the ONE consolidated cycle plus the audit record. Delivers roadmap item 1 on its own.

**Acceptance Scenarios**:

1. **Given** a state with generators/drills/labs counts above starter, a slider position ≠ default, science > 0 and researchedIds non-empty, **When** the save is written and `loadGame` reads it back, **Then** every one of those values is restored exactly (the persisted integers, the Decimal science string, the id list — no field falls back to its default).
2. **Given** coal (and any other channel) stock above zero, **When** the save round-trips, **Then** the inventory map restores every channel exactly (the v6 completeness invariant), including the fuel-bound coal channel.
3. **Given** a save whose power slice is malformed or absent (hand-edited), **When** the game loads, **Then** it degrades to the authored defaults with the `mine.power` warning exactly as 062–065 behave — `loadGame` never throws (Constitution V unchanged).
4. **Given** the autosave-on-hide lifecycle, **When** the player closes and reopens, **Then** the persisted snapshot is the last state before closing — no new persistence mechanism is introduced; the existing lifecycle is the proof.

---

### User Story 2 - Time away produces at the game's own rates, capped at 8 hours (Priority: P1)

The player closes the game with fueled generators, drills digging and labs running at some slider split. Four hours later they reopen: the generators burned their share of coal, the drills dug their share of coal on the powered part of the split, the labs made science — exactly what four hours of the live loop would have produced (byte-identical to stepping the same window), because the SAME settle functions ran over the SAME window. If the coal ran out during the window, the generators starved partway, drills and labs stopped with the post-burn read, and coal never went negative. Ten hours away credits exactly eight: the cap bites, and the first live tick after boot does not credit the away window a second time.

**Why this priority**: The done-when's second clause ("adds no more than 8 hours") and roadmap item 2 — the row's headline mechanic; the 062/063/064/065 residuals all name this row.

**Independent Test**: Engine-level seeded runs (no browser, no wall clock — windows passed as parameters): (a) a 4-hour window with fueled producers equals the chunked step-by-step replay byte-for-byte (the SC-008 pattern extended to the producers); (b) a 10-hour window credits exactly 8 hours of burn/dig/science per producer; (c) a window where coal exhausts mid-way starves the generators and zeroes the drills/labs per the 063 post-burn read, coal never negative; (d) after `loadGame`, the first `tick` with a near-zero elapsed changes nothing producer-side (no double credit). Delivers roadmap item 2 on its own.

**Acceptance Scenarios**:

1. **Given** fueled generators, drills and labs at a slider split p, **When** 4 hours pass offline and the game loads, **Then** coal, drill output and science equal the same window stepped through the live fan-out byte-for-byte (constant-rate equivalence — the legacy SC-008 pattern).
2. **Given** the persisted slider split, **When** the away window settles, **Then** the drills/labs allocation follows that split exactly (the split applies to offline time — it is persisted state, Scope decision 5).
3. **Given** coal stock smaller than the window's burn demand, **When** the away window settles, **Then** generators burn the whole stock and starve, Made/s reads zero, drills and labs produce nothing for the post-exhaustion remainder (063's post-burn read), and the coal balance is exactly zero — never negative.
4. **Given** a 10-hour away window, **When** the game loads, **Then** producer output equals exactly 8 hours of production (the cap), and the elapsed clock is consumed at load so the first live tick adds nothing.
5. **Given** a fresh (never-saved) game, **When** the game loads, **Then** no settlement runs and the starter state is seeded exactly as today (the load chain's no-save path is untouched).

---

### User Story 3 - The cap is honest end-to-end — no hidden-tab loophole, no double credit (Priority: P2)

The 061 lesson: a cap applied at one entry while another path consumes the full window double-pays or leaks. This row binds the cap to BOTH producer paths: a hidden-tab gap inside a session (the rAF loop stalls, one giant `tick` on resume) credits at most an 8-hour window while the clock consumes the full elapsed — and the load path settles the away window itself and consumes `lastTick`, so no second credit ever arrives from the first tick. The legacy producers (market grid, robots, furnace) keep their shipped behavior untouched: the robot cap stays where 061 put it, the market SC-008 test passes unmodified.

**Why this priority**: It is the row's regression-safety clause — the done-when's "no more than 8 hours" is only true if EVERY path is capped; but it ships as the guard binding US2's settlement, hence P2.

**Independent Test**: Engine/store-level runs: (a) a simulated hidden-tab gap (one `tick` with a 10-hour elapsed) credits exactly 8 hours to the producers; (b) after `loadGame` of a 10-hour-old save, an immediate `tick` with a small elapsed changes no producer value; (c) the legacy robot/market/furnace catch-up results are byte-identical to the pre-row behavior for the same inputs (the legacy SC-008 storage test passes unmodified). Delivers the end-to-end cap guarantee on its own.

**Acceptance Scenarios**:

1. **Given** a running session, **When** the tab sleeps 10 hours and wakes to one `tick`, **Then** producer output for that tick equals exactly 8 hours of production and `lastTick` advanced by the FULL elapsed (the 061 clock-consumption semantics).
2. **Given** a save 10 hours old, **When** the game loads and the first `tick` fires, **Then** the away window was already settled at load (capped at 8 h) and the first tick adds zero producer output.
3. **Given** owned robots and a market grid, **When** the same 10-hour load runs, **Then** the robot fill and market catch-up behave EXACTLY as they did before this row (legacy isolation — zero diff under `autoMiner.ts`, the storage SC-008 test unmodified).

---

### Edge Cases

- **Window exactly 8 hours**: `min(elapsed, cap)` credits the full window (the cap bites strictly ABOVE 8 h — the 061 guard's semantics).
- **Zero elapsed / same-tick load**: the settle functions' existing `elapsedMs <= 0` same-reference no-ops cover it; the load pass must not corrupt state on a fresh-boot load.
- **No producers owned / zero counts**: every settle function's existing no-op path returns the same reference — the offline pass adds nothing.
- **Coal exhausts exactly at the window end**: burn clamp makes "starved at the boundary" and "fueled to the boundary" identical at the boundary instant — the existing clamp semantics decide it, no new branch.
- **Starved at load time (save written while starved)**: the away window's generator pass burns nothing (stock ≤ 0 → same-reference no-op), drills/labs read post-burn supply zero — nothing produced, nothing corrupted; the player's tap-to-refuel loop (063/064 recovery tests) still works after load.
- **Slider at 0 or 100 offline**: the split math is the persisted-share read — p = 0 gives drills the whole supply (063 identity), p = 100 the labs; both settle correctly with no new branch.
- **Research rate overrides offline**: the effective-rate seam (`rateOverrideValue`, 065) is read inside the settle functions — a researched Better engine / Better drill bit applies to the away window automatically (the flags are persisted); no offline special case.
- **Corrupt power slice at load**: `parsePower` seeds defaults + warns (shipped behavior) — the offline pass then settles whatever the seeded state says; `loadGame` never throws.
- **`lastTick` in the future** (clock skew / hand-edited save): negative elapsed hits the existing `elapsedMs <= 0` no-ops — the load pass is inert, nothing corrupts.
- **Import path**: `importSave` keeps its shipped settle chain; the first settle after import is capped by the live guard (Scope decision 2) — no import-specific settlement code.
- **Legacy isolation**: `autoMiner.ts` (cap constant + fill core), `resolver/stages`, shafts/veins/backpacks, `migrate.ts` take ZERO diff; the market/robot/furnace load settlements are byte-unchanged; the storage SC-008 market test passes unmodified.
- **No combat vocabulary**: this row adds no UI copy; the standing smoke regex gate is unaffected (no new surfaces).
- **Tests use fake clocks + store reset** (the repo fixture shape): windows are PARAMETERS to the settle functions (the engine is clock-free, Constitution IV); new suites pass explicit elapsed values; `store.dispatch({ type: "reset" })` keeps runs seeded.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (save completeness)**: Every amount and research field the branch ships MUST survive the close/reopen cycle: coal and every inventory channel, credits, `generatorCount`, `drillCount`, `labCount`, `labSharePercent` (the slider), `science`, `researchedIds`, `rng` and `lastTick`. The audit (field → serialize/parse mapping → proving test) is recorded in Background and the checklist; the existing per-field proofs stay green unmodified; the row ADDS the missing integrated coverage: ONE save exercising the whole new slice set together, written and `loadGame`-restored, every field exact. No schema bump (stays v20), no migration, no serializer/parser diffs beyond what the audit proves necessary (expected: none — the mappings shipped).
- **FR-002 (same production rules offline)**: Time away MUST be settled with the EXISTING producer settle functions (`settleGenerators → settleDrills → settleLabs`, live fan-out order) applied over the capped window — no separate offline formula, no second arithmetic (Scope decision 1; Principle XI). The 064 slider split applies to offline time through the persisted `labSharePercent` read; 065's effective-rate seam applies through the persisted `researchedIds` read.
- **FR-003 (fuel exhaustion offline)**: When the coal stock runs out inside the away window, generators MUST burn the remainder and starve per 062's clamp (coal NEVER negative), and drills/labs MUST stop for the post-exhaustion remainder per 063's established post-burn read (`drills.test.ts:132` semantics) — Scope decision 4 binds the boundary behavior to the engine's own window semantics.
- **FR-004 (8-hour cap, end-to-end)**: Producer production over ANY single settlement window (load-time away settlement OR live `tick` gap) MUST be capped at 8 hours, while the clock (`lastTick`) consumes the FULL elapsed — the 061 uniform-guard semantics extended to the producers. The load chain MUST consume `lastTick` when it settles the away window so the first live tick cannot re-credit (no double pay — the 061 lesson); the cap value lives in ONE new non-legacy constant mirroring `OFFLINE_CAP_MS` (Scope decision 3; `autoMiner.ts` untouched).
- **FR-005 (equivalence)**: Offline settlement MUST be byte-identical to the live path for the same window: constant-rate windows equal the chunked step-by-step replay (the SC-008 pattern extended to the producers — new tests, named in the stale-test audit); exhaustion windows equal the engine's single-window semantics (FR-003).
- **FR-006 (zero new persisted state)**: The row MUST add ZERO new persisted state (Scope decision 5; the 066 precedent): the window derives from the existing `lastTick`, the cap is a constant; no `PowerState` field changes, no schema-version bump (stays **v20**), no migration, no `parsePower`/serializer diffs, no new store actions. Fresh `SAVE_KEY` and cloud-save-off stay as shipped (sandbox rule — the migration decision stays deferred to merge time).
- **FR-007 (legacy isolation)**: The do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) takes ZERO diff; the legacy offline catch-up for the OLD producers (market grid, robots, furnace) is byte-unchanged for the same inputs — the storage SC-008 test passes unmodified; the robot cap constant stays where 061 put it.
- **FR-008 (purity + determinism)**: The settlement stays pure and clock-free — the engine reads no wall clock (`Date.now()`/`Math.random()` stay out of `src/engine/`; windows ride in as parameters, the shipped convention); seeded tests reproduce the exact boundaries (4 h equivalence, 8 h cap, exhaustion) bit-for-bit (Constitution IV).
- **FR-009 (Decimal everywhere)**: All amounts through the settlement (coal stock, burn demand, dug coal, science gain) stay `Decimal` via the project wrapper — no native float arithmetic on unbounded quantities; counts and the slider remain bounded native integers (the R9 precedent) (Constitution III).
- **FR-010 (load safety)**: `loadGame` NEVER throws to the UI: a malformed/absent power slice degrades to authored defaults with the `mine.power` warning exactly as shipped; the new settlement runs inside the same load boundary and inherits its never-throws contract (Constitution V).
- **FR-011 (no UI surface)**: This row is data/engine/save-only — no new screens, copy or controls; the `/frontend-design` gate is NOT triggered (Principle XII exempt) and the combat-regex smoke gate is unaffected. If the implement step adds any visual element, the gate fires and Scope decision 6 is revisited.
- **FR-012 (owner rules)**: No code comments in any code this row writes or any code example in its artifacts (owner rule) — self-documenting code only.

### Key Entities

- **Away window** (derived): the elapsed time between the persisted `lastTick` and the load moment — the settlement input, capped at 8 hours for production while the clock consumes the full elapsed.
- **Production window** (derived): `min(elapsed, 8 h)` — the amount of time each producer actually produces for in one settlement.
- **Settlement pass** (behavior): the existing producer settle functions applied once over the production window at load (and guarded on the live path) — the SAME rules, not a copy of them.
- **Persisted power slice** (state, from 062–065): counts, slider, science, researchedIds — the values FR-001 audits and FR-002's settlement reads; zero new fields.
- **Cap constant** (new, non-legacy): the 8-hour production cap value, single definition on the new side, mirroring the legacy `OFFLINE_CAP_MS` (Scope decision 3).

#### Non-goals / Scope boundaries

- **No "while you were away" summary** — the roadmap's improve-later for this step, noted only (Scope decision 6).
- **No new persisted state, no schema bump, no migration** — FR-006; the migration decision stays deferred to merge time.
- **No balance tuning** — the shipped rates settle the window; no rate changes (Scope decision 7).
- **No new formulas** — the offline pass reuses the live settle functions (Scope decision 1); a boundary-exact sub-window model is explicitly NOT built (Scope decision 4).
- **No legacy change** — FR-007; the robot/market/furnace offline behavior is byte-unchanged, `autoMiner.ts` untouched.
- **No UI change** — FR-011; the credit lands in the numbers the screens already render.
- **No import-path settlement code** — Scope decision 2; the live cap covers the import case.
- **No combat vocabulary anywhere** — standing smoke gate (unchanged; no new copy).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, item 68)**: On the `coal-era` branch, closing and reopening the game loses nothing (every audited field restores exactly — FR-001's integrated proof) and credits at most 8 hours of production (FR-004's cap proofs) — both clauses verified by CI tests, not by hand.
- **SC-002 (equivalence)**: A 4-hour offline window with fueled producers is byte-identical to the same window stepped through the live fan-out (the SC-008 pattern extended); a 10-hour window credits exactly 8 hours per producer (burn, dig and science each pinned to their 8-hour totals).
- **SC-003 (exhaustion)**: A window whose burn demand exceeds the coal stock starves the generators mid-settlement, zeroes the drills/labs remainder (post-burn read), and leaves coal at exactly zero — never negative.
- **SC-004 (no double credit)**: After loading a save older than the cap, the first live `tick` adds zero producer output; after a simulated 10-hour hidden-tab gap, one `tick` credits exactly the capped window.
- **SC-005 (regression safety)**: The legacy suites pass unmodified except the re-points named in the stale-test audit (expected: NONE — `save.storage.test.ts` SC-008, the migration suites v7–v20, `autoMiner.test.ts`, the 062–066 engine suites); typecheck, lint and the CI test suite are green on the implement commit (tests CI-only per owner policy).
- **SC-006 (zero-state diff)**: `PowerState`'s shape is unchanged; the schema stays v20; `migrate.ts` and the save-migration suites take zero diff; no new persisted field exists anywhere in the row's diff.
- **SC-007 (legacy isolation)**: Zero diff under the do-not-touch list; the robot/market/furnace load settlements produce byte-identical results to the pre-row code for the same inputs.
- **SC-008 (row shape)**: The row ships on `coal-era` via the feature branch `HOT5/067-saving-offline` + PR into `coal-era` (auto-merge on green; the specify step commits directly), with Feature Ledger row 067 updated at implement time and `/ponytail-debt` cleared.

## Constitution Check (v3.1.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.1.0 — Principles I–XIII).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 067 (Orca item 68); flow continues plan → tasks → implement on the row's branch shape. |
| II. Data-Driven Content | ✅ | No content change — the settlement reads the shipped authored rates/knobs generically; no new content entries, no engine fork. |
| III. Decimal Everywhere | ✅ | FR-009 — coal, burn demand, dug coal and science stay `Decimal` via the wrapper; counts/slider are bounded native integers (R9 precedent). |
| IV. Deterministic Engine | ✅ | FR-008 — the settlement is pure and clock-free (windows ride in as parameters); seeded tests reproduce the exact boundaries (SC-002/003/004). |
| V. Save Versioning | ✅ | FR-006 — zero new persisted state, no version bump (stays v20), no migration; FR-010 — `loadGame` never throws, malformed slices degrade to shipped defaults. |
| VI. Incremental Slices | ✅ | US1 (save completeness), US2 (away settlement) and US3 (end-to-end cap) are independently testable; each delivers its roadmap clause alone. |
| VII. Player-Respecting Design | ✅ | The away credit is capped and honest (no uncapped windfalls, no silent loss); the done-when is the player's promise ("loses nothing, adds no more than 8 hours"); no buried state. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | Scope decision 1 — the settlement reuses the existing settle functions (rung 2/4: no new formula); FR-006 — zero new state (rung 1); Scope decision 6 — no UI, no summary surface; the cap duplication is the minimum forced by the absolute do-not-touch list (Scope decision 3), with the upgrade path recorded for merge time. |
| XI. Composable Extraction Resolver | ✅ | The resolver is not forked; the offline pass rides the existing settle chain (the resolver's stage registry is untouched); the do-not-touch list takes zero diff; no combat code anywhere. |
| XII. Frontend-Design Gate | ✅ (exempt) | FR-011 — data/engine/save-only row, no visual surface; the gate is not triggered. If any UI element appears at implement time, the gate fires. |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | The 064 slider stays the allocation instrument — offline time allocates through the SAME persisted split; no goal is buried or reset by the settlement; production rules are the player's visible rules, applied identically away. |

## Assumptions

- **"Apply the same production rules to time away" = reuse the live settle functions over the capped window** (Scope decision 1) — the literal reading; a bespoke offline calculator is rejected as a drift risk. A redirect amends the spec before the plan step.
- **"The offline path owns the cap end-to-end" (ledger row 067) = load-time settlement consumes the clock + the live fan-out carries the same guard** (Scope decision 2): both producer paths (reload, hidden-tab gap) are capped, and no path double-pays. The robot precedent (061) is the model: cap production, consume clock, one definition.
- **The 8-hour value is the legacy `OFFLINE_CAP_MS`** (8 × 3600 × 1000 ms) — mirrored, not imported (Scope decision 3): the do-not-touch list is absolute; the merge-time reconciliation with main is the recorded moment to consider hoisting the constant.
- **Fuel-exhaustion boundaries follow the engine's single-window semantics** (Scope decision 4): 063's post-burn read is the shipped, test-locked behavior; sub-window boundary-exactness is not a goal of this row.
- **The away window derives from `lastTick`** — the field the live fan-out already owns; the furnace/miner/market clocks stay as they are (per-producer clocks are the legacy producers' business, untouched).
- **No producer sells or spends coal outside the burn path on this branch** — coal is fuel-bound and never sold (owner decision); the settlement's coal arithmetic therefore has no sell interaction to model.
- **Constitution XIII keeps the slider a pure allocation instrument** — the offline pass reads the persisted share; no new allocation control exists.
- **Test fixture shape**: new suites follow the repo's (explicit window parameters, fake clocks at the store boundary, `store.dispatch({ type: "reset" })`); new suite names and file placement are the plan step's call.
- **Rows 062–066 stay as merged** — this row amends no shipped behavior except by ADDING the settlement/cap; every prior suite's assertions remain the regression baseline.

## Owner-visibility flags (NO QUESTIONS RULE — nothing is asked; each is a recorded choice)

Per the owner's NO QUESTIONS RULE (2026-12-23) no questions are put to the owner. The choices below are the row's consequential ambiguities, resolved minimally and recorded under "Scope decisions"; each is flagged here so the owner can redirect at the specify report — a redirect amends the spec before the plan step.

- **Flag 1 — the settlement reuses the live functions; no offline formula** (Scope decision 1): "the same production rules" is taken literally — one arithmetic, two call paths. Alternative: a bespoke closed-form offline calculator (rejected: a second source of truth that can drift from the live rules — the exact failure class the ledger warns about).
- **Flag 2 — the load chain settles away time and consumes `lastTick`; the live fan-out carries the same cap for hidden-tab gaps; `importSave` keeps its shipped shape** (Scope decision 2): both producer paths are capped end-to-end per the ledger's "the offline path owns the cap end-to-end". Alternative A: cap only at the first live tick (no load settlement) — simpler, but the ledger names the offline path as the cap's owner and the legacy pattern settles at load. Alternative B: add producer settlement to `importSave` too — rejected as unneeded (the live cap already makes the post-import first settle safe) and asymmetric with the legacy miner catch-up.
- **Flag 3 — the 8-hour constant is mirrored, not shared** (Scope decision 3): `autoMiner.ts` is on the absolute do-not-touch list, so the row defines its own single 8-hour constant instead of exporting/importing the legacy one. Alternative: hoist the constant to a shared module — would edit a legacy file; recorded as the merge-time upgrade path instead.
- **Flag 4 — exhaustion boundaries follow the engine's own single-window semantics** (Scope decision 4): at the fuel-run-out boundary the offline pass adopts 063's shipped post-burn read rather than modeling sub-window interleaving; byte-identity with fine-grained replay is required only for constant-rate windows (where the legacy pattern already proves it). Alternative: a boundary-exact piecewise model — a new formula for a boundary the live engine itself does not model (rejected by Flag 1's reasoning).
- **Flag 5 — no UI, no away-summary** (Scope decision 6): the roadmap's "while you were away" summary is improve-later, noted only; the row is engine/save-only and skips the `/frontend-design` gate by exemption.

No genuine conflict with any binding owner decision was found: coal stays the one currency and stays fuel-bound; no save migration and no schema bump on the sandbox (the decision stays deferred to merge time, as 062–066 left it); the do-not-touch list takes zero diff; the 061 fix stays synced and untouched; the row shape (feature branch `HOT5/067-saving-offline` + PR into `coal-era`, auto-merge on green) follows the confirmed rows' convention.