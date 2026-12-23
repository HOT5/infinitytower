---
description: "Task list for feature 063 — Drills (MVP Step 2 — coal era): power-fed drills that dig coal into the fuel-bound channel, floor-allocation rationing with a derived stopped state and two on-screen reasons, auto-restart by construction (no persisted flag), the buy-path preservation rule, and the owner-mandatory recovery-loop + sell-safety regressions"
---

# Tasks: 063 — Drills (MVP Step 2 — coal era)

**Input**: Design documents from `specs/063-drills/`

**Prerequisites**: plan.md (binding), spec.md (binding — commit `6d2d309`; owner answers Q1–Q3 + additions 2/4 recorded in plan), research.md (R1–R9 — all resolved, binding), data-model.md (§1–§4), contracts/drill-engine.md (§§1–7, binding), quickstart.md (SC map + optional dev-server pass), checklists/requirements.md

**Tests**: Required by the spec (SC-001…SC-008) + owner addition 4 (the recovery-loop test — REQUIRED). **CI-only per owner policy — the Vitest suite NEVER runs locally.** Local gates are `npm run typecheck`, `npm run lint`, `npm run build` (+ optional dev-server observation, quickstart §3). TDD order per house convention: each new test task is authored BEFORE the implementation it covers, blind against the binding contracts — the red phase is not locally verifiable, so CI is the counting authority for every test task.

**Organization**: Four-layer dependency flow (`content/ → engine/ → state/ → ui/`) drives the phase order. Foundational lands the declarative content + the optional state/save seams every story rides. US1 (P1) IS the done-when's first half (buy the first drill; the mine keeps mining without taps); US2 (P1) is the done-when's second half (a stopped drill says why; recovery is automatic); US3 (P2) proves the scale-up behavior + carries the owner-mandatory FR-011/SC-008 drill-output sell-safety regression. FR-011 gets **no production code** this row — 062's channel-level sell guards are unchanged (do-not-touch list), only a mandatory regression case rides in US3's suite. Phase 6 is the validator-case addition + the stale-test sweep (audit verdict: **zero suites need rework**; the sweep verifies the discovered constraint sites instead — see below). Phase 7 is polish/gates.

## ⚠️ Anchor verification (re-verified against the branch code at `01cbcaa`, 2026-12-23)

Every anchor the plan/research/contract cite was re-read against the code rather than trusted. All are accurate or drift harmlessly; the drifts and the **four discovered constraints** are recorded here so the implement step does not chase ghosts or trip hidden gates:

1. **Line drift — locate by symbol name**: `SAVE_KEY` is at `schema.ts:41` and `CURRENT_SAVE_VERSION` at `:42` (062's tasks said :40/:41); `SerializedMineState.power?` at `schema.ts:120` (062 said :70); the "exactly 49 oreTypes" pin at `mining.ts:1344-1345` (062 said :1271); `PowerState` at `model.ts:153-157` (spec said :153-156); the price-curve doc block starts at `power.ts:116` (spec said :117-124; the function body is :125-130).
2. **Warn-message substring constraint (discovered)**: `tests/unit/mining/power.test.ts:265` and `:274` assert `expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"))`. The amended `parsePower` may reword its message (it now seeds BOTH counters) but must KEEP the substring `mine.power` — else 062's suite fails.
3. **Smoke buy-button selector (discovered)**: `tests/smoke/app.test.tsx:191` queries the generator buy via `getByRole("button", { name: /Buy a generator/i })`. The new drill buy control's accessible name MUST NOT match that regex (e.g. "Buy a drill for …") — a second match makes `getByRole` throw and breaks the smoke suite.
4. **`starterDrills` validation is integer ≥ 0, NOT ≥ 1**: data-model §1.2 states the generator knob's ≥ 1 bound does NOT transfer (the roadmap's start line names only 20 coal + 1 generator). Do not copy the `starterGenerators` branch at `mining.ts:1600`.
5. **`withCount` fixture + serialize default**: `power.test.ts:49-51` builds `power: { generatorCount: count }` WITHOUT `drillCount` — the optional field keeps it compiling; serialize must default an absent `drillCount` via `tuning.starterDrills` (contract §6) so the round-trip case (`power.test.ts:240-246`) stays green.
6. **Combat-regex gate vs new copy (standing)**: the smoke's forbidden-word regex (`app.test.tsx:21` — HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit stones?|tower|floor|zone) applies to every new strip string. Note `floor` is a forbidden WORD in UI copy (the `Decimal.floor()` engine call is code, not copy — unaffected).
7. **Verified exact (no drift)**: `power.ts` :23-25 (`theGenerator`) / :28-30 (graceful read) / :46-67 (`settleGenerators`) / :89-95 (`isGeneratorStarved`) / :110-114 (`powerMadePerSec`) / :125-130 (`generatorPrice`) / :139-156 (`buyGenerator`, slice rebuild at :152); `state.ts` :49 / :70-74 / :97-98; `schema.ts` :487-504 (`parsePower`) / :648-652 (serialize mapping); `store.ts` :45 (power import) / :65-93 (Action union, `buyGenerator` at :78) / :461-488 (tick case; `elapsedMs` at :464; `settleGenerators` return at :487) / :508-512 (`buyGenerator` case); `mining.ts` :47 / :72-78 / :395-398 (generator ponytail comment) / :400-417 (`GeneratorDef`) / :420-442 (`MiningContent`, `generators` at :441) / :475-477 (authored tuning knobs) / :488 (coal `fuelBound`) / :1100-1111 (authored generators array) / :1566-1589 (generators validator) / :1591-1602 (tuning validator); `PowerPanel.tsx` :23-81 / :58-64 (Used/s placeholder); `MineScreen.tsx` :187 (`<PowerPanel />`); `styles.css` :1167-1227 (power-strip block; starved treatment :1178-1200); `autoMiner.ts` :294 (`tickMiner`) / :349 (`minerBackpackValue`) / :379 (`sellMinerOre`) / :433 (`assignMinerShaft`); `Decimal.floor()` at break_infinity `dist/index.d.ts:158` + `toNumber()` at `:142`; `power.test.ts` fixtures :28-57; `mining-content.test.ts` :417-418 (49-pin) / :531-637 (062 validator describe); `roadmap.md` row 063 at :190.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 / US2 / US3 — which user story the task belongs to (Setup / Foundational / Sweep / Polish phases carry no story label)
- Exact file paths in every description; each task names its verification step

## Path Conventions

Single web project at repository root. This feature touches (plan §Project Structure, verified):

- `src/content/mining.ts` (modify — `DrillDef` + `content.drills` + `tuning.starterDrills` + validator branches + ponytail ceiling comment)
- `src/engine/power.ts` (modify — `settleDrills`, §3 helpers, `drillPrice`, `buyDrill`, the `buyGenerator` preservation fix)
- `src/engine/model.ts` (modify — `PowerState.drillCount?: number`, optional field on the existing slice)
- `src/engine/state.ts` (modify — fresh seed: `power { generatorCount, drillCount }`)
- `src/engine/save/schema.ts` (modify — `SerializedMineState.power.drillCount?`, `parsePower` default + warn, explicit serialize mapping)
- `src/state/store.ts` (modify — Action union `buyDrill`, reducer case, tick chain, import line)
- `src/ui/components/PowerPanel.tsx` (modify — drill readouts, real Used/s, stopped state + reason, drill buy control)
- `src/ui/styles.css` (modify — stopped-drill + drill-buy treatments, per the gate)
- Tests: NEW `tests/unit/mining/drills.test.ts`, NEW `tests/unit/ui/PowerPanel.test.tsx`, extend `tests/unit/content/mining-content.test.ts`
- Docs: `.specify/memory/roadmap.md` (Feature Ledger row 063 + §6 Decision Log entry)

**NOT touched** (owner answer 3 / FR-013 / contract §5 do-not-touch list): `src/engine/autoMiner.ts` (all exports — `tickMiner`, `minerBackpackValue`, `sellMinerOre`, `assignMinerShaft`, upgrade math), `src/engine/mining/**` (resolver + stages), shaft/vein/backpack/durability logic, market math (`src/engine/market.ts`), 062's fuel-bound sell guards (`src/engine/economy.ts`, `src/engine/autoMiner.ts`), `src/engine/save/migrate.ts`, `CURRENT_SAVE_VERSION` (stays **20**), `src/ui/components/MarketPanel.tsx`, `SwingButton.tsx`, `package.json` (no new dependencies — Ponytail rung 4). `MineScreen.tsx` expects zero structural diff (PowerPanel already renders at :187) unless the gate decides a copy change. **If any task seems to need rewiring a do-not-touch file, STOP and report to the coordinator — do not proceed.**

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule + the row-shape branch cut. No code changes.

- [x] T001 Re-run the session gate (`orca agent list --json` + `orca bot work list` — only this chat and the coordinator may be working; the gate already passed for the tasks step, re-check before the implement step starts). `git fetch --all --prune`; cut the row branch **`HOT5/063-drills`** from `coal-era` at the tasks.md commit or later (row shape per SC-007 / quickstart §1 — the plan artifacts stay on `coal-era`). Confirm a clean tree, up to date with origin. Run `npm install` once if `node_modules` is absent (**npm — never pnpm**). Never stage `.specify/extensions/.cache/` or any untracked path outside this feature's list; never `git add -A`. **Verify**: `git status -sb` clean on `HOT5/063-drills`; `git log --oneline -1` shows the tasks commit or later; `npm run typecheck` green on the untouched tree (proves the baseline compiles before any edit).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The `/frontend-design` gate (FR-014) plus the declarative content and the optional state/save seams every story rides. The four-layer flow means content lands before engine, engine before state, state before UI.

- [x] T002 **Run the `/frontend-design` gate (FR-014 / Principle XII — BEFORE any UI edit, no exceptions).** Decide and record the presentation questions the plan deliberately leaves open (research R8): **(1)** drill-readout placement inside the strip — own row/section vs inline stats beside the generator cells (spec Assumptions: the information content is fixed by FR-005, the pixels are the gate's call); **(2)** the stopped-drill treatment + reason copy — the two reasons ("power supply exhausted by the drills ahead" vs "generators starved — no power made") visibly distinct, mirroring the 062 starved-strip danger-accent treatment (`styles.css:1178-1200` precedent); the gate also decides summary-line vs per-drill chips (research R4: with one drill type all stopped drills share one reason class, so a count + reason surface carries the full information content); **(3)** the real Used/s cell wording — the placeholder "no consumers yet" note goes away (`PowerPanel.tsx:58-64` reserved exactly this row); **(4)** the drill buy control — placement beside the generator control, the house gold-gradient CTA idiom when affordable, muted `--surf` + `disabled` below price, and the accessible name must NOT match the smoke's `/Buy a generator/i` (anchor constraint 3); **(5)** the combined presentation — starved strip + all-drills-stopped can be true simultaneously (starved ⇒ reason `"starved"`); how the two surfaces compose. Files the gate decides about: `src/ui/components/PowerPanel.tsx`, `src/ui/styles.css`. **Verify**: the gate is cleared and all decisions are written down before T011/T013/T014 start; the decisions are carried into the Feature Ledger row at T021. Engine/content tasks (T003–T006) MAY proceed in parallel with the gate — UI tasks MAY NOT.

- [x] T003 [P] Author the drill content in `src/content/mining.ts`, all in one atomic edit: **(a)** `export interface DrillDef` per data-model §1.1 — `id`, `displayName`, `digsOreId`, `priceOreId`, `powerDrawPerSec: Decimal`, `digPerSec: Decimal`, `basePrice: Decimal`, `priceGrowth: number`; NO `fuelOreId` (a drill burns no fuel — it claims power; data-model §1.1); mirror the `GeneratorDef` field-comment style (:400-417). **(b)** `MiningContent` (:420-442) gains `drills: DrillDef[]` with the ≥ 1 validated note, mirroring the `generators` entry (:440-441). **(c)** The authored single entry beside `generators` (:1100-1111): `{ id: "coal-drill", displayName: "Drill", digsOreId: "coal", priceOreId: "coal", powerDrawPerSec: d(1), digPerSec: d(3), basePrice: d(10), priceGrowth: 1.15 }` (owner numbers adopted unchanged, scope decision 6). **(d)** `MiningTuning` (:47-78) gains `starterDrills: number` = `0`, authored beside `starterGenerators` (:477). **(e)** A `ponytail:` comment on `DrillDef` (or the `drills` field) naming the scalar `drillCount` ceiling and the keyed `Record<drillId, number>` upgrade path (research R6 — the same ceiling `mining.ts:395-398` already records for generators; resolved at T020). **(f)** Validator branches mirroring the generators block (:1566-1589): `drills.length ≥ 1`, unique lowercase-kebab ids, both `digsOreId`/`priceOreId` ∈ `oreTypes[*].id`, `powerDrawPerSec > 0`, `digPerSec > 0`, `basePrice > 0`, `priceGrowth > 1`; tuning: `starterDrills` an integer ≥ **0** (anchor constraint 4 — do NOT copy the ≥ 1 bound at :1600). The pinned "exactly 49 oreTypes" validator (:1344-1345) is UNTOUCHED. **Verify**: `npm run typecheck` + `npm run lint` green; `validateMiningContent(miningContent)` returns `[]` (the module-level `__problems` gate at :1608 throws in dev otherwise — read the branches). Depends on T001.

- [x] T004 [P] Add the optional field to the existing slice in `src/engine/model.ts`: `drillCount?: number` on `PowerState` (:153-157) — data-model §2.1 (bounded native counter; default 0 via `tuning.starterDrills`; purchase-only increment this row). Doc comment: absent = graceful default; read idiom `state.mine.power?.drillCount ?? content.tuning.starterDrills`; the preservation rule (both buy success paths reconstruct the slice with BOTH counters — research R6 trap); no Decimal fields, no time anchor. `generatorCount` stays byte-identical; the slice stays optional on `MineState` (:212). **Verify**: typecheck + lint green. Depends on T001.

- [x] T005 [P] Seed the fresh game in `src/engine/state.ts` `createInitialMiningState` (:49): extend the power-slice seed (:97-98) to `power: { generatorCount: content.tuning.starterGenerators, drillCount: content.tuning.starterDrills }` — both values from content refs (Principle II: no literal ore id / quantity in engine code). **Verify**: typecheck + lint green; read the code — the fresh `.mine.power` equals `{ generatorCount: 1, drillCount: 0 }` from the authored knobs (the suite is CI-only). Depends on T003, T004.

- [x] T006 [P] Add the save slice in `src/engine/save/schema.ts` (contract §6): **(a)** `SerializedMineState.power?` (:120) grows `drillCount?: number`; **(b)** `parsePower` (:487-504) — `drillCount` missing or malformed (non-number / non-finite / negative) on an otherwise-valid slice → `tuning.starterDrills` + `console.warn`; well-formed finite ≥ 0 → `Math.trunc`; whole-slice absence still seeds `{ generatorCount: starterGenerators, drillCount: starterDrills }`; **the warn message must KEEP the substring `mine.power`** (anchor constraint 2 — `power.test.ts:265`/`:274`); never throws (Constitution V — `loadGame` never throws to the UI); **(c)** the serialize mapping (:648-652) maps `drillCount` EXPLICITLY (024 lesson — never spread raw state), defaulting via `tuning.starterDrills` when the field is absent on a hand-built state (anchor constraint 5 — the `power.test.ts:240-246` round-trip stays green); **(d)** `CURRENT_SAVE_VERSION` stays **20** (:42) and `migrate.ts` is UNTOUCHED (FR-007 — owner sandbox decision; migration deferred to merge time). **Verify**: typecheck + lint green; `grep -n "CURRENT_SAVE_VERSION = " src/engine/save/schema.ts` still prints `20`; `git diff --stat` shows zero files under `src/engine/save/migrate.ts`. Depends on T004.

**Checkpoint**: Foundation ready — content, the optional field, the fresh seed and the save round-trip all exist. No user-story work has started; no UI has been edited.

---

## Phase 3: User Story 1 — The mine runs without taps: buy the first drill (Priority: P1) 🎯 MVP

**Goal**: FR-001/FR-002/FR-003/FR-005/FR-006/FR-009/FR-012 — one authored drill (1 power/s draw, 3 coal/s dig into the fuel-bound coal channel, price `10 × 1.15^drills owned`, starter 0); `settleDrills` chained after `settleGenerators` in the tick fan-out with the same elapsed, reading the post-burn supply; floor allocation `min(owned, floor(supply ÷ draw))`; the derived helpers; the purchase with the preservation rule. **This IS the done-when's first half** ("the game keeps mining without taps").

**Independent Test** (spec US1 / SC-001): a seeded engine run, no browser — fresh state, buy one drill (exactly 10 coal), settle 10 s with ZERO taps and fuel in stock: +30 dug, −10 burned, stock 10 → 30 (net +2/s, player idle).

### Tests for User Story 1 (TDD — write first; CI is the counting authority)

- [x] T007 [US1] Create `tests/unit/mining/drills.test.ts` with the US1 cases (contract §7; SC-001 / SC-003 first two points / SC-005 / SC-006). Fixtures mirror `power.test.ts`'s `fresh`/`withFuel`/`withCount` pattern (:33-51) plus a `withDrills` sibling; the `siteRemainingTotal` probe (:54-57). Cases: **(a)** purchase — fresh (coal 20, 0 drills): `buyDrill` deducts EXACTLY 10 → coal 10, `drillCount` 1, next price 11.5 (US1 scenario 1; SC-003 first two points, compared against the same wrapper ops, not float literals); **(b)** reject below price → SAME reference, nothing spent (scenario 4); **(c)** affordable AT equality → succeeds (Edge Cases — Decimal comparison, no float drift); **(d)** SC-001 idle settle — 1 drill + fueled generator, settle 10_000 ms with ZERO taps: +30 dug, −10 burned, stock 10 → 30 (net +2/s, player idle); **(e)** no-ops — `owned = 0` / `elapsed ≤ 0` / fractional supply below one draw → same reference; every helper reads 0/`null`/ZERO gracefully (Edge Cases: zero drills); **(f)** legacy isolation — a settle with drills running leaves site remaining totals, `ownedMiners`, `rng.counter` and shaft state untouched (probe pattern; owner answer 3 / FR-002); **(g)** determinism SC-006 — a seeded replay reproduces exact dig/power/price outcomes; **(h)** preservation (two MANDATORY regressions) — `buyGenerator` with drills owned keeps `drillCount`; `buyDrill` keeps `generatorCount` (contract §4 / research R6); **(i)** SC-005 save — `drillCount` survives serialize→deserialize; a missing/malformed `drillCount` on a 062-era slice → seeded 0 + `console.warn` spy (message contains `mine.power`), never throws; whole-slice absence seeds `{ starterGenerators, starterDrills }`. Follow `power.test.ts`'s file conventions (helper builders, Decimal-exact assertions). **Verify**: `npm run typecheck` + `npm run lint` green (the suite itself is NEVER run locally — CI is the counting authority). Depends on T001; authored blind against contract §6/§7.

### Implementation for User Story 1

- [x] T008 [US1] Add `settleDrills(state, content, elapsedMs): MiningState` to `src/engine/power.ts` per contract §2 steps 1–6: read `drill = content.drills[0]` (a `theDrill` helper mirroring `theGenerator` :23-25) and `owned = state.mine.power?.drillCount ?? tuning.starterDrills`; `!drill || elapsedMs ≤ 0 || owned ≤ 0` → return `state` (same reference); `supply = powerMadePerSec(state, content)` — read from the POST-generator-settle state (the fan-out chain guarantees it; ZERO when starved); `capacity = supply.div(drill.powerDrawPerSec).floor()` (`Decimal.floor()` — verified present, `dist/index.d.ts:158`); `running = capacity.lt(owned) ? capacity.toNumber() : owned` (the native crossing is reached only when `capacity < owned` — bounded counter ⇒ exact; `toNumber()` verified at `:142`); `running ≤ 0` → return `state` (fractional supply below one draw stops ALL drills — scope decision 1, owner-confirmed); `dug = d(running).mul(drill.digPerSec).mul(d(elapsedMs)).div(d(1000))` (every operation a Decimal wrapper call — ms→s conversion INSIDE Decimal, the 062 contract §2 pattern); deposit into `inventory[drill.digsOreId]` — the deposit is NEVER clamped (FR-012); nothing else is written (no vein, site, shaft, backpack, robot, durability, market or RNG state; `state.rng` byte-identical). **No persisted enabled/stopped flag exists, is stored, or may be added** — auto-restart is derivation by construction (contract §2 / owner addition 2). Pure and clock-free (Constitution IV). **Verify**: typecheck + lint green; `grep -rn '"coal"' src/engine/` returns nothing; `grep -n "Math.random()\|Date.now()" src/engine/power.ts` returns nothing. Depends on T003, T004, T007 (tests first).

- [x] T009 [US1] Extend `src/engine/power.ts` with the §3 helpers + the §4 purchase (same file — serial after T008): **§3** `drillsRunning` = `min(owned, floor(powerMadePerSec ÷ powerDrawPerSec))` (§2 steps 1–3 in scalar form), `drillsStopped` = `max(0, owned − drillsRunning)` (never negative), `drillStopReason` → `"starved"` if `isGeneratorStarved` (no power made at all), else `"supply"` if fueled but stopped > 0 (supply exhausted by the drills ahead), else `null` (owned = 0 → null — US2 scenario 5; FR-004's two reasons are DISTINCT and queryable, never persisted), `powerUsedPerSec` = `drillsRunning × powerDrawPerSec` (an allocation claim on the flow, NOT a stock deduction), `drillDigPerSec` = `drillsRunning × digPerSec` — all degrade gracefully at owned 0 / absent slice / invalid content (read 0/`null`/ZERO, never throws). **§4** `drillPrice(content, count)` = `drill.basePrice.mul(d(drill.priceGrowth).pow(max(0, count − tuning.starterDrills)))` — Decimal pow through the wrapper (NO native `Math.pow` on the curve; the 062 R4 pattern :116-130); `buyDrill(state, content)` — reject paths return the SAME reference with nothing spent (absent drill content; `inventory[priceOreId].lt(price)` — strict `lt`, affordable AT equality); success deducts the price EXACTLY, `drillCount += 1`, and **PRESERVES `generatorCount`** on the reconstructed slice. **Preservation fix (research R6 — the trap)**: amend 062's `buyGenerator` success path (:139-156) — the slice rebuild at :152 (`power: { generatorCount: count + 1 }`) must reconstruct the slice with BOTH counters (`drillCount` via the graceful-default read of the sibling), else every generator purchase silently drops all drills. **Verify**: typecheck + lint green; `grep -n "Math.pow" src/engine/power.ts` returns nothing (the curve is Decimal-only); `grep -rn '"coal"' src/engine/` still empty. Depends on T008.

- [x] T010 [US1] Wire the store in `src/state/store.ts` (contract §5): **(a)** the Action union (:65-93) gains `| { type: "buyDrill" }` beside `buyGenerator` (:78); **(b)** the reducer gains a case delegating to `buyDrill(state, content)` — one line, mirroring the `buyGenerator` case (:508-512); **(c)** the `tick` case (:461-488): the final `return settleGenerators(furnaceSettled, content, elapsedMs)` (:487) becomes a two-step chain — `settleGenerators` first, then `settleDrills(generatorsSettled, content, elapsedMs)` with the SAME `elapsedMs` (research R5 — append-only minimal diff; no sub-window splitting); **(d)** the power import line (:45) grows `settleDrills, buyDrill`. `swing`/`applyTap`, `sellAll`/`sellOre`/`sellMiner` cases, the miner fan-out and `settleFurnace` are untouched. **Verify**: typecheck + lint green; `git diff src/state/store.ts` shows the tick change as append-only (the miner fan-out and the furnace line byte-identical). Depends on T008, T009, T005.

- [x] T011 [US1] Build the US1 surface in `src/ui/components/PowerPanel.tsx` (+ `src/ui/styles.css` if the gate lands new treatments) per the T002 gate decisions: the drill-count readout; coal dug per second (`drillDigPerSec` — FR-005c); the Used/s cell reads the REAL `powerUsedPerSec` — the placeholder `0` + "no consumers yet" note at :58-64 goes away (FR-005b); the drill buy control beside the generator's — price from `drillPrice(content, drillCount)` + `formatInt`, disabled while coal < price (affordable AT equality), dispatching `{ type: "buyDrill" }`, and an accessible name that does NOT match the smoke's `/Buy a generator/i` (anchor constraint 3 — e.g. "Buy a drill for …"). All numbers come from the `power.ts` helpers + `format.ts`; **the UI computes no gameplay**. No combat vocabulary in any new string (anchor constraint 6). `MineScreen.tsx`: zero structural diff expected (PowerPanel already renders at :187). **Verify**: typecheck + lint + `npm run build` green; optional dev-server pass per quickstart §3 steps 1–3 (fresh save: 20 coal / 1 generator / 0 drills; Used/s reads the real 0; buy the drill at 10 → stock 10, count 1, next price 11.5; below 10 the control is disabled; idle → the stock climbs at net +2/s). Depends on T002 (gate), T009, T010.

**Checkpoint**: US1 complete — the done-when's first half. MVP shippable at this point: the player buys the first drill and watches coal grow with zero taps.

---

## Phase 4: User Story 2 — A drill with no power stops and says why (Priority: P1)

**Goal**: FR-004/FR-005a — the running/stopped split is a queryable state; the two reasons are visibly distinct on screen; recovery is automatic (owner addition 2: no manual re-enable exists — a persisted flag may not exist at all). **This IS the done-when's second half.**

**Independent Test** (spec US2 / SC-002): a seeded engine run — 3 drills + 1 fueled generator: exactly 2 run (6 coal/s, 2 power/s used), the third stopped with reason `"supply"` (NOT `"starved"`); the starved fixture → every drill stopped with reason `"starved"`, nothing dug; the recovery loop resumes unaided.

### Tests for User Story 2 (TDD — extend the suite; serial with T007, same file)

- [x] T012 [US2] Extend `tests/unit/mining/drills.test.ts` with the US2 cases (contract §7; SC-002; owner addition 4): **(a)** allocation split — 3 drills + 1 fueled generator (supply 2, draw 1): exactly 2 run, `drillsStopped` 1, `powerUsedPerSec` 2, `drillDigPerSec` 6, reason `"supply"` (NOT `"starved"` — the generators have fuel; US2 scenarios 1–2); **(b)** starved — coal-0 fixture: every drill stopped, reason `"starved"`, nothing dug (scenario 3); **(c)** owned 0 — `drillsStopped` 0, reason `null`, no stopped copy anywhere (scenario 5); **(d)** **THE RECOVERY LOOP — owner addition 4, REQUIRED, scripted step by step per contract §7**: starved state (coal 0, 3 drills, 0 running, reason `"starved"`) → `applyTap` ×5 (coal 5) → settle 1 s: the generator burns 1 (coal 4, no longer starved) → supply 2 → `drillsRunning` returns to 2 AUTOMATICALLY — assert NO per-drill action is dispatched anywhere (no persisted flag exists to toggle) → 6 coal dug in the window → coal 4 + 6 = 10. This is the row's signature proof: tap gives coal → the generator burns it → power returns → the drills auto-restart and dig again. **Verify**: typecheck + lint green (suite CI-only — CI is the counting authority). Depends on T007; serial (same file).

### Implementation for User Story 2

- [x] T013 [US2] Add the stopped-drill surface to `src/ui/components/PowerPanel.tsx` (+ `src/ui/styles.css`) per the T002 gate decisions: `drillsStopped > 0` renders a visible, non-silent stopped indication whose stated reason comes from `drillStopReason` — "power supply exhausted" (the supply reason) vs "generators starved — no power made" (the starved reason), mirroring the 062 starved-strip danger-accent treatment (`styles.css:1178-1200` precedent). No engine change — the helpers exist from T009. When `drillsStopped = 0` NO stopped copy appears anywhere (US2 scenario 5). New strings combat-regex clean (anchor constraint 6). **Verify**: typecheck + lint + `npm run build` green; optional dev-server pass per quickstart §3 steps 4–6 (buy drill #2 → the generator starves → BOTH drills visibly stop with the STARVED reason; tap → the drills RESUME ON THEIR OWN with no re-enable button anywhere; build stock → buy #3 → the third stops with the "power supply exhausted" copy — NOT the starved copy). Depends on T002, T011, T012 (tests first).

- [x] T014 [US2] Create `tests/unit/ui/PowerPanel.test.tsx` — FR-005a information content ONLY (presentation is the gate's call; assert the stopped state renders its reason text and the drill readouts, not layout): 3 drills + 1 fueled generator → the stopped indication and the supply reason are on screen; starved → the starved reason; 0 drills → no stopped copy anywhere (US2 scenario 5). Mirrors the 062 precedent of a screen-level UI test for one SC (`MarketScreen.test.tsx` SC-008d); follow the `tests/unit/ui` conventions (render `<App />`, the store-singleton reset, fake timers, navigation by accessible name). Seed the drill/generator counts via the store's actions (`adminGrant` + `buyDrill`/`buyGenerator` dispatches — the smoke's precedent). **Verify**: typecheck + lint green (suite CI-only — CI is the counting authority). Depends on T002, T013.

**Checkpoint**: US1 + US2 complete — the done-when is met in FULL: the mine runs without taps, a stopped drill says why, and recovery is automatic.

---

## Phase 5: User Story 3 — Scale the operation: more drills, more generators, tighter power (Priority: P2)

**Goal**: The scale-up proof — FR-001 across multiple purchases (SC-003), the supply/demand increments (SC-004), and the owner-mandatory FR-011/SC-008 drill-output sell-safety regression. **No new production code this phase**: the buy control re-prices automatically (T011), the supply tracking is derived (T009), and 062's sell guards are unchanged by design (do-not-touch list) — this phase proves the behavior and pins the regression.

**Independent Test** (spec US3): buy repeatedly from a funded state — prices equal the authored curve exactly, coal deducts exactly, demand/supply move by the authored increments per purchase, and the running/stopped split tracks supply.

- [x] T015 [US3] Extend `tests/unit/mining/drills.test.ts` with the US3 cases (contract §7; SC-003/SC-004/SC-008): **(a)** price exactness — seed `k = 0` → exactly `d(10)`; after one purchase `d(11.5)`; after two `d(13.225)` — compared against the SAME wrapper ops (`basePrice.mul(d(priceGrowth).pow(k))`, not float literals; SC-003); **(b)** three consecutive buys deduct exactly each time; the third purchase with 1 fueled generator leaves 1 of 3 drills stopped immediately (US3 scenario 1); **(c)** supply lift — with power exhausted (3 drills, 1 generator), buying a 2nd generator lifts supply to 4 → all 3 drills run (9 coal/s) on the next settle (scenario 2; SC-004: each extra drill adds exactly 1 power/s demand + 3 coal/s dig while running; each extra fueled generator adds 1 coal/s burn + 2 power/s supply); **(d)** **SC-008 DRILL-OUTPUT SELL-SAFETY REGRESSION — the owner-mandatory case (FR-011 / dispatch item 5)**: drills running, coal stock high → `sellAll`, `sellOre(…, "coal")`, the robot `sellMinerOre` and auto-sell all leave the coal balance UNCHANGED — 062's channel-level guards ride the drill output with no new protection code (scenario 4). Follow `tests/unit/mining/fuel-bound-sell.test.ts`'s fixture conventions for the sell cases. Test-only — no production edits. **Verify**: typecheck + lint green (suite CI-only — CI is the counting authority). Depends on T012; serial (same file).

**Checkpoint**: All three user stories complete — the done-when is met and the row's spend-sink scaling is proven.

---

## Phase 6: Test Coverage & Stale-Test Sweep

**Purpose**: (1) the validator-branch cases for the new content (062 precedent — its T027); (2) the stale-test sweep (research R9's audit, carried with verdicts — 062 precedent). **The audit verdict: ZERO suites need rework** — every change is additive and inert for existing fixtures (no 062 fixture owns a drill ⇒ `settleDrills` same-reference no-ops make the tick fan-out change inert; `drillCount` optional ⇒ the `withCount` fixtures compile; no suite asserts the power-slice shape with `toEqual`; no UI suite counts buttons on the Mine screen). The sweep instead VERIFIES the discovered constraint sites (anchor constraints 2/3/5/6) and carries the full audit list so nothing fails "by design" unnoticed.

- [x] T016 [P] Extend `tests/unit/content/mining-content.test.ts` with the new validator branches (research R2; contract §7): authored-clean cases for `drills` (≥ 1 entry, unique kebab ids, both ore refs known, `powerDrawPerSec > 0`, `digPerSec > 0`, `basePrice > 0`, `priceGrowth > 1`) and for `starterDrills` (integer ≥ **0** — anchor constraint 4), plus corrupted-copy cases on every branch following the file's established pattern (:531-637 precedent — empty drills array, non-kebab/duplicate id, ghost ore refs, non-positive rates, `starterDrills: -1` / `1.5`). The 49-oreTypes pin (:417-418) and the 062 generators/tuning describes stay untouched. **Verify**: typecheck + lint green (suite CI-only — CI is the counting authority). Depends on T003.

- [x] T017 [P] Stale-test sweep — audit the existing suites for expectations the drill change invalidates, and verify the constraint sites (062 precedent — the full list with verdicts): **`tests/unit/mining/power.test.ts`** — expected green UNMODIFIED: the `withCount` fixture (:49-51) compiles (optional field); the deserialize/warn cases (:240-275) stay green iff T006 keeps the `mine.power` warn substring (constraint 2) and serialize defaults an absent `drillCount` via `tuning.starterDrills` (constraint 5); every assertion is field-level (`generatorCount`) — no shape assertions; **`tests/unit/mining/fuel-bound-sell.test.ts`** — 062's guards unchanged (do-not-touch) → green by construction; **`tests/unit/autoMiner.test.ts`, `tests/unit/mining/economy*.test.ts`** — the R7 boundary: `autoMiner.ts`/`economy.ts` zero-diff → green; **`tests/smoke/app.test.tsx`** — verify: the `buyBtn()` regex uniqueness vs the drill buy control's aria-label (constraint 3, :191); the combat regex vs the new strip copy (constraint 6, :21); the starved-strip assertions (:204-207) and the `totalInventory` arithmetic (:196-201/:215) are unaffected (the smoke never owns drills; `settleDrills` no-ops at owned 0); **`tests/unit/ui/MarketScreen.test.tsx`** — the market exclusion is untouched → green; **`tests/unit/ui/shaft-selector-summary.test.tsx`** — it renders `MineScreen` directly (:13) but asserts only the shaft-row texts (:17-19); no new strip copy matches those regexes → green; **all remaining suites** — additive inertness (no fixture owns drills; the tick fan-out is append-only). Direction for any hit: if a constraint site fails in CI, fix the PRODUCTION side to honor the constraint (the constraints are the audit's findings) — do not re-point the tests. **Rework list: NONE** — carried explicitly so the implement step does not re-audit. **Verify**: the audit list above is walked suite by suite with its verdict recorded; typecheck + lint green (the sweep itself is a CI observation, never a local suite run). Depends on T006, T011, T013 (the behavior + copy they audit have landed).

**Checkpoint**: Validator coverage complete; every suite audited with a verdict. CI is the counting authority — nothing is left to fail "by design" unnoticed.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T018 [P] Verify the non-goals held (plan §Implementation Notes 7 / contract §5 do-not-touch / FR-013): `git diff --stat` shows only the files listed in Path Conventions plus this feature's docs; ZERO diff under `src/engine/autoMiner.ts`, `src/engine/mining/**` (resolver + stages), the shaft/vein/backpack/durability logic, `src/engine/market.ts`, `src/engine/economy.ts` (the fuel-bound guards), `src/engine/save/migrate.ts`, `src/ui/components/MarketPanel.tsx`, `SwingButton.tsx`; `CURRENT_SAVE_VERSION` still `20`; `resolve` and its stages byte-identical; zero new `Math.random()`/`Date.now()` under `src/engine/`; the string `"coal"` appears in NO `src/engine/**` file; zero new dependencies in `package.json`; **no persisted drill enabled/stopped flag anywhere** (contract §2 — the model/schema carry no such field beyond the derived helpers). Any deviation = scope violation — report, do not proceed.

- [x] T019 Local quality gates + the CI obligation. **Allowed locally**: `npm run typecheck`, `npm run lint`, `npm run build`. **NEVER run Vitest locally** (owner policy — `npm run test` / `npx vitest` are not part of local verification on this row). CI must prove: SC-001…SC-008 green (the new `drills.test.ts` + `PowerPanel.test.tsx` + the validator cases + the audited suites), the recovery-loop test green (owner addition 4 — the row's signature proof), the preservation regressions green, the SC-008 drill-output regression green, and the smoke combat-regex gate clean against the new copy. Optional dev-server observation per quickstart §3 (steps 1–10) if a browser is available — the running dev server belongs to another workspace when it is not (owner rule).

- [x] T020 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced by T003–T015 (Constitution X — must be cleared before the feature is "done"). The expected marker is the scalar `drillCount` ceiling from T003 in `src/content/mining.ts` (research R6): one drill type assumed by the scalar slice; the upgrade path is a keyed `Record<drillId, number>` if a second drill type is ever authored. Resolve by keeping the comment only if the ceiling is genuinely still binding (the 062 precedent KEPT the parallel generator-ceiling marker — `mining.ts:395-398` — the ceiling was genuinely binding), otherwise removing it. Sweep every `ponytail:` marker under `src/` introduced by this row (`grep -rn "ponytail:" src/`).

- [x] T021 Update the Feature Ledger (`.specify/memory/roadmap.md`): flip row **063** (:190) from 🧭 Planned to delivered following the branch convention, and add a §6 Decision Log entry recording the shipped loop (power-fed drills claim supply in purchase order at full speed; the derived stopped state with two distinct reasons; auto-restart by construction — no persisted flag; the buy-path preservation rule; the drill-output sell-safety regression) plus the T002 gate decisions (the 062 precedent carried its five into the ledger row), plus the owner-accepted residuals: (1) no offline drill settlement — row 067 owns offline rules (FR-010); (2) no power-split slider — row 064 owns it; (3) no drill types for different ores — the owner's "improve later"; (4) no save migration / version bump on the sandbox branch — decision deferred to merge time (FR-007); (5) the legacy auto-miner/shaft machinery coexists untouched (FR-013); (6) drill-dug coal stays in the fuel-bound channel — the era's currency, never sold (FR-011 / owner answer 1).

- [x] T022 Commit + push on `HOT5/063-drills` using the branch convention (`implement(063): …`); stage explicit paths only (never `git add -A` — `.specify/extensions/.cache/` is junk); verify each commit with `git show --stat`. Open the PR into `coal-era` per the row shape (SC-007), auto-merge on green — merge routing is the coordinator's move (the 062 precedent: PR #59). After this task the mandatory `speckit.git.commit-push` hook (`extensions.yml`, `after_implement`, `forced: true`) commits + pushes automatically. **Verify**: `git status -sb` clean and in sync; CI green on the implement commit.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, start immediately.
- **Foundational (Phase 2)**: T002 (gate) ∥ T003 ∥ T004 → T005 ∥ T006. T002 blocks every UI task (T011, T013, T014) but NOT the engine/content tasks.
- **US1 (Phase 3)**: T007 (tests) → T008 → T009 → T010 → T011. Needs Foundational complete.
- **US2 (Phase 4)**: T012 (tests) → T013 (UI) → T014 (UI test). Needs T009/T011 (helpers + surface exist).
- **US3 (Phase 5)**: T015 (tests). Needs T012; no production code.
- **Sweep (Phase 6)**: T016 ∥ T017 after the behavior they cover lands (T017 also needs T013 — the copy it audits).
- **Polish (Phase 7)**: T018 ∥ T019 after all code/test tasks; T020 → T021 → T022 strictly sequential (T022 gates the forced commit hook).

### Task Order (strict — same-file chains are serial)

```
T001 → [T002 ∥ T003 ∥ T004] → [T005 ∥ T006]
      → T007 → T008 → T009 → T010 → T011          (US1)
      → T012 → T013 → T014                        (US2)
      → T015                                      (US3)
      → [T016 ∥ T017]                             (Sweep)
      → [T018 ∥ T019] → T020 → T021 → T022        (Polish)
```

### Serial chains (same file — never parallelize these)

- `tests/unit/mining/drills.test.ts`: T007 → T012 → T015
- `src/engine/power.ts`: T008 → T009
- `src/ui/components/PowerPanel.tsx`: T011 → T013
- `src/state/store.ts`: T010 (single task)

### Parallel Opportunities

- T002 (gate) ∥ T003 ∥ T004 — different concerns, no file overlap.
- T005 ∥ T006 — `state.ts` vs `save/schema.ts`.
- T016 ∥ T017 — different test files / audit vs extension.
- T018 ∥ T019 — diff-boundary review vs local gates.
- Engine/content tasks proceed while the gate runs — T002 blocks only the UI tasks.

---

## Parallel Example: Foundational (after T001)

```bash
Task: "T003 — Author DrillDef + drills + starterDrills + validators in src/content/mining.ts"
Task: "T004 — Add drillCount?: number to PowerState in src/engine/model.ts"
Task: "T002 — Run the /frontend-design gate (decisions recorded, not yet applied)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 Setup + branch cut → 2. T002 gate ∥ T003–T006 content/state/save seams → 3. T007 tests → 4. T008 `settleDrills` → 5. T009 helpers + price + purchase + preservation fix → 6. T010 store wiring → 7. T011 the strip readouts + buy control → **STOP and VALIDATE**: SC-001 holds — the player buys the first drill and watches the mine keep mining with zero taps. The done-when's first half is met here.

### Incremental Delivery

1. **US1** → the core loop closes (MVP; done-when half 1).
2. **US2** → the stopped state becomes honest and visible (done-when half 2: SC-002 + the owner's recovery proof).
3. **US3** → the scale-up + the owner-mandatory sell-safety regression (SC-003/SC-004/SC-008).
4. **Phase 6** → validator coverage + the stale sweep (verdict: zero reworks; constraint sites verified).
5. **Phase 7** → boundary proof, gates, ponytail sweep, ledger, commit + PR.

### Suggested Scope Note

Phases 3–5 are the roadmap row. FR-011/SC-008 is an owner-mandatory regression (dispatch item 5) — it carries NO production code (062's guards are unchanged by design) but its test case is required, not optional. Phase 6's sweep is not optional either: the audit found zero reworks, but the four discovered constraint sites (warn substring, buy-button regex, serialize default, validator bound) are hidden gates that fail silently if ignored.

---

## Notes

- [Story] labels map tasks to user stories for traceability (US1: T007–T011, US2: T012–T014, US3: T015). Setup, Foundational, Sweep and Polish phases carry no story label — the sweep is a cross-cutting audit and FR-011's regression rides US3's suite task (its only surface this row).
- Line anchors are from the 2026-12-23 reading of `01cbcaa`. **Locate by symbol name where numbers drift** (`settleGenerators`, `buyGenerator`, `parsePower`, `createInitialMiningState`, `validateMiningContent`, `theGenerator`, `PowerState`, `tick`).
- The binding contract (contracts/drill-engine.md §§1–7) decides the allocation math, the helper semantics, the reject paths, the preservation rule and the test list. Do not re-litigate them at implement time without an owner decision (plan §Implementation Notes 2).
- **Auto-restart is derivation, not machinery (owner addition 2)**: no per-drill enabled/stopped flag may exist anywhere — contract §2 is binding; T018 proves it by diff.
- **CI-only policy recap**: never run the Vitest suite locally. Local gates are `npm run typecheck`, `npm run lint`, `npm run build` (+ optional dev-server observation). CI carries SC-001…SC-008 + the recovery-loop + preservation + SC-008 regressions.
- Owner rules recap: npm (NOT pnpm); tests CI-only; the row shape is feature branch `HOT5/063-drills` + PR into `coal-era` (SC-007) — the tasks artifact itself commits directly to `coal-era`; never `git add -A`; clean tree before the forced commit.
- The `/frontend-design` gate (T002) is a HARD prerequisite for every UI task (FR-014 / Principle XII). Engine and content tasks are exempt and may proceed while the gate runs.
- After T022, the mandatory `speckit.git.commit-push` hook commits + pushes automatically (`extensions.yml`, `after_implement`, `forced: true`); there is no `after_tasks` hook registered, so this tasks step needs no post-execution hook dispatch.