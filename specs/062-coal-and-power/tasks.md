---
description: "Task list for feature 062 — Coal and Power (MVP Step 1 — coal era): flat tap coal, declarative generators burning coal for power, visible starvation, and the owner-binding fuel-bound coal sell-safety rule"
---

# Tasks: 062 — Coal and Power (MVP Step 1 — coal era)

**Input**: Design documents from `specs/062-coal-and-power/`

**Prerequisites**: plan.md (binding), spec.md (binding — final revision `a34127f`; Q1–Q4 resolved by the owner, FR-015 binding), research.md (R1–R9 — all resolved, binding), data-model.md (§1–§4), contracts/generator-engine.md (§§1–8, binding), contracts/fuel-bound-sell.md (§§1–7, binding), quickstart.md (SC map + optional dev-server pass)

**Tests**: Required by the spec (SC-001…SC-008). **CI-only per owner policy — the Vitest suite NEVER runs locally.** Local gates are `npm run typecheck`, `npm run lint`, `npm run build` (+ optional dev-server observation, quickstart §3). TDD order per house convention (061 precedent): each new test task is authored BEFORE the implementation it covers, blind against the binding contracts — the red phase is not locally verifiable, so CI is the counting authority for every test task.

**Organization**: Four-layer dependency flow (`content/ → engine/ → state/ → ui/`) drives the phase order. Foundational lands the declarative content + the optional state/save seams that every story rides. US1 (P1) IS the done-when core loop (flat tap + generator settlement + visible starvation); US2 (P1) makes the flows observable; US3 (P2) adds the only spend sink. FR-015 (fuel-bound coal sell safety) is an **owner-binding cross-cutting requirement with its own contract and its own success criterion** — it shares no code with the generator system and gets its own phase (Phase 6), not a sub-task of US3. Phase 7 is the stale-test sweep (research R9, corrected — see the anchor corrections below). Phase 8 is polish/gates.

## ⚠️ Anchor corrections (re-verified against the branch code at `24fb3cf`, 2026-12-23)

Research R9 and plan §Project Structure carry **four** errors found by re-reading the code rather than trusting the anchors. They are recorded here so the implement step does not chase them:

1. **`autoMiner.test.ts` is at `tests/unit/autoMiner.test.ts`**, NOT `tests/unit/mining/autoMiner.test.ts` (plan §Project Structure's audited-suite list implies the `unit/mining/` path; the file lives one level up, next to `tests/unit/ui/`).
2. **`tests/smoke/app.test.tsx` is NOT render-only.** R9's "no swing dispatch; must simply render the new UI clean" is wrong: it clicks the Mine button at `:143`, `:162` and `:189`, and asserts a fresh all-zero inventory at `:103`. It needs a full rework (T025).
3. **A sixth store-level swing suite exists**: `tests/unit/ui/VeinPanel.test.tsx:111-136` dispatches `{ type: "swing" }` and asserts the 059 durability-pair drops live on a mined-out block. R9 named five suites; there are six.
4. **Two more FR-015 breakage sites R9 did not enumerate**: the `026 V7 — bulk channel end-to-end: Coal` describe block at `tests/unit/mining/economy.multi-channel.test.ts:164-245` (calls `sellOre(…, "coal")` at `:230` and asserts "EVERY authored channel is d(0)" at `:236-244`), and the fresh-start baseline shift caused by the FR-002 20-coal grant — **33 test files call `createInitialMiningState`**, so every assertion that assumes a zero-baseline fresh inventory is now suspect (T028 carries the mechanical sweep).

Every other anchor cited below was re-verified at `24fb3cf` and is accurate. Line numbers are locators, not contracts — **locate by symbol name where numbers drift**.

## T002 gate decisions (recorded at implement, 2026-12-23 — Charcoal Forge tokens only)

1. **PowerPanel placement/treatment**: a full-width status strip inside `mine-screen__bottom` as its own span row (`grid-column: 1 / -1`, the 043 F-14 idiom), ordered hint → strip → button row so the starvation message sits directly above the Mine button it points at; the vein `1fr` row absorbs the height (nothing pushed out of the 1280×720 stage). Strip = one line: "Generators" eyebrow + owned count, stat cells (Coal stock · Burn/s · Made/s · Used/s), buy control at the right end. Normal state: `--panel` surface, `--edge` border, `--mut2` eyebrow labels, `--txt` tabular numerals. **Starved**: `--accent-danger` border/text tint + the fix message "Starved — tap Mine for coal" (FR-007: visible, non-silent). Buy control: the house gold-gradient CTA idiom (`.automation-tree__buy`/`.shop-row__buy--ok` treatment) when affordable; muted `--surf` + `--edge` + `disabled` below price.
2. **Tap-income presentation**: **stock + burn rate + per-tap receipt** — no fabricated rolling tap rate (a measured click rate is false precision for a manual source) and no net-flow merge (discrete income vs continuous burn). FR-006 information content satisfied: the strip shows stock (net result) + burn/s (outflow); income is the existing float-pop receipt ("+1 COAL" per tap — the MineScreen inventory-diff already fires it) plus the flat "+N" statement in the hint copy.
3. **Legacy-panel disposition**: **keep all as-is** — VeinPanel, shaft selector, Resurvey, OpsColumn unchanged (scope decision 1: they keep working, the tap no longer feeds them; removal/repurposing is a later row). OpsColumn Haul keeps showing the coal stock (contract fuel-bound-sell §6: stock is shown everywhere).
4. **First-run hint copy**: **update** (dismiss mechanism kept). New copy states the coal-era loop and reads `content.tuning.tapYield` (no literal): "Tap Mine for coal — each tap: +{qty} {oreName}. Generators burn it to make power." The `hintOre`/`hintHits` derivation retires with it.
5. **Market coal row**: **hidden from the sellable list** — the screen-level `oreTypes` filter (T021 requires zero diff to `MarketPanel.tsx`, so in-panel disabled-row copy is not selectable) + a conditional muted note on MarketScreen when coal stock > 0: "Coal is generator fuel — never sold." (`.ops-hint` idiom). Payout preview excludes fuel-bound channels; `canSell` follows from the filtered total.

**SwingButton `depleted`/`full` disposition**: the Mine button is NEVER disabled on this branch — the tap always succeeds (FR-001/FR-012), and a vein/backpack-derived gate would block the very fix starvation demands. MineScreen passes `depleted={false}` (commented: vein state no longer gates the tap) and omits `full`; `SwingButton.tsx` stays byte-identical. Float-pop receipts and the hits props keep flowing (harmless — `blockProgress` stays null on this branch).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 / US2 / US3 — which user story the task belongs to (Foundational / FR-015 / Polish phases carry no story label)
- Exact file paths in every description; each task names its verification step

## Path Conventions

Single web project at repository root. This feature touches (plan §Project Structure, verified):

- `src/content/mining.ts` (modify — `GeneratorDef` + `generators`, 3 tuning knobs, `OreType.fuelBound`, validator branches)
- `src/engine/power.ts` (**NEW** — the whole generator system: settlement, tap, price, purchase, derived display helpers)
- `src/engine/model.ts` (modify — `PowerState`, optional `MineState.power`)
- `src/engine/state.ts` (modify — `createInitialMiningState`: coal grant + power slice seed)
- `src/engine/economy.ts` (modify — FR-015 guards in `sellAll` / `sellOre` + doc comments)
- `src/engine/autoMiner.ts` (modify — FR-015 retention in `minerBackpackValue` / `sellMinerOre` / `maybeAutoSell`)
- `src/engine/save/schema.ts` (modify — `SerializedMineState.power?`, `parsePower`, explicit serialize mapping)
- `src/state/store.ts` (modify — `tick` fan-out, `reduceSwing` → `applyTap`, `buyGenerator` action)
- `src/ui/components/PowerPanel.tsx` (**NEW** — status surface + buy control + starvation)
- `src/ui/screens/MineScreen.tsx` (modify — renders PowerPanel; hint copy + legacy-panel disposition = gate decision)
- `src/ui/screens/MarketScreen.tsx` (modify — payout preview + sellable rows exclude fuel-bound)
- Tests: 2 new files + ~10 audited existing suites (Phase 7)
- Docs: `.specify/memory/roadmap.md` (Feature Ledger row 062 + decision log)

**NOT touched** (verified — contracts/fuel-bound-sell §5, research R5/R7, plan §Implementation Notes 6): `src/engine/save/migrate.ts`, `CURRENT_SAVE_VERSION` (stays **20**), `src/engine/mining/resolver.ts` + its stages, `src/engine/furnace.ts` (`sellBars`/`sellBar`/`settleFurnace`), `src/engine/market.ts`, `src/ui/components/MarketPanel.tsx` (the coal filter happens at the screen), crafting paths (`craftPickaxe`/`repairPickaxe`), market buying, robot fill math (`robotFillRates`), `src/lib/viewport.ts`, `package.json` (no new dependencies — Ponytail rung 4).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule. No code changes.

- [x] T001 Re-run the session gate (`orca agent list --json` + `orca bot work list` — only this chat and the coordinator may be working; the gate already passed for the tasks step, re-check before the implement step starts). `git fetch --all --prune`; confirm branch `coal-era` is at `24fb3cf` (plan tip) or later with a clean tree and up to date with origin. Run `npm install` once if `node_modules` is absent (**npm — never pnpm**). Never stage `.specify/extensions/.cache/` or any untracked path outside this feature's list; never `git add -A`. **Verify**: `git status -sb` clean, `git log --oneline -1` shows the plan tip or later, `npm run typecheck` green on the untouched tree (proves the baseline compiles before any edit).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The `/frontend-design` gate (FR-014) plus the declarative content and the optional state/save seams every story rides. The four-layer flow means content lands before engine, engine before state, state before UI.

- [x] T002 **Run the `/frontend-design` gate (FR-014 / Principle XII — BEFORE any UI edit, no exceptions).** Decide and record the five presentation questions the plan deliberately leaves open (research R8): **(1)** `PowerPanel` placement on the Mine screen and its visual treatment; **(2)** coal-per-second *income* presentation — a manual tap has no stable authored rate, so the gate chooses rolling tap rate, net flow, or stock + burn rate (FR-006 fixes the information content, not the semantics; spec Assumptions); **(3)** legacy-panel disposition on the Mine screen (`VeinPanel`, shaft selector, Resurvey, `OpsColumn`) per scope decision 1 — they keep working, the tap no longer feeds them; **(4)** the first-run hint copy at `MineScreen.tsx:185` ("Swing to break blocks — each block needs {hintHits} hits") describes mechanics the flat tap no longer performs — update or retire it; **(5)** the Market coal row — hidden vs disabled "fuel — not sold" copy (contracts/fuel-bound-sell §6 permits either). Also confirm the `SwingButton` `depleted`/`full` props disposition (they derive from vein/backpack state that no longer gates the tap). Files the gate decides about: `src/ui/components/PowerPanel.tsx` (new), `src/ui/screens/MineScreen.tsx`, `src/ui/screens/MarketScreen.tsx`. **Verify**: the gate is cleared and all five decisions are written down before T010/T013/T017/T021 start; the decisions are carried into the Feature Ledger row at T032. Engine/content tasks (T003–T006) MAY proceed in parallel with the gate — UI tasks MAY NOT.

- [x] T003 [P] Author the generator content + the fuel-bound flag + the tuning knobs in `src/content/mining.ts`, all in one atomic edit: **(a)** `export interface GeneratorDef` per data-model §1.1 (`id`, `displayName`, `fuelOreId`, `priceOreId`, `burnPerSec: Decimal`, `powerPerSec: Decimal`, `basePrice: Decimal`, `priceGrowth: number`) and `MiningContent.generators: GeneratorDef[]` added to the interface at `:372-392`; **(b)** the authored single entry — `{ id: "coal-generator", displayName: "Generator", fuelOreId: "coal", priceOreId: "coal", burnPerSec: d(1), powerPerSec: d(2), basePrice: d(15), priceGrowth: 1.15 }` (owner numbers adopted unchanged, scope decision 5); **(c)** `MiningTuning` (`:47-70`) gains `tapYield: { oreId: string; qty: Decimal }` = `{ "coal", d(1) }`, `starterCoalGrant: { oreId: string; qty: Decimal }` = `{ "coal", d(20) }`, `starterGenerators: number` = `1`; **(d)** `OreType` (`:79-93`) gains `fuelBound?: boolean` with a doc comment naming the semantics (never converted to credits by any sell path — FR-015) and setting `fuelBound: true` on the coal entry at `:433` ONLY; **(e)** validator branches in `validateMiningContent` (`:1078`): `generators.length ≥ 1`, unique lowercase-kebab ids, both `fuelOreId`/`priceOreId` ∈ `oreTypes[*].id`, `burnPerSec > 0`, `powerPerSec > 0`, `basePrice > 0`, `priceGrowth > 1`; tuning: both knob `oreId`s known, both `qty > 0`, `starterGenerators` an integer ≥ 1. The pinned "exactly 49 oreTypes" validator (`:1271`) is UNTOUCHED — coal keeps its entry, it only gains a flag. Add a `ponytail:` comment on `GeneratorDef` naming the scalar-slice ceiling and the keyed-`Record<generatorId, number>` upgrade path (research R6; resolved at T031). **Verify**: `npm run typecheck` + `npm run lint` green; `validateMiningContent(miningContent)` returns `[]` on the untouched tree (the module-level `__problems` check at `:1500` throws otherwise). Depends on T001.

- [x] T004 [P] Add the optional power slice type in `src/engine/model.ts`: `export interface PowerState { generatorCount: number }` (data-model §2.1 — bounded native counter, FR-010; ≥ 1 after seed; purchase-only increment this row) and `power?: PowerState` on `MineState`, OPTIONAL exactly like `furnace`/`prestige`/`miningXp` (FR-008). Doc comment: absent = graceful default; every runtime path seeds it; read idiom `state.mine.power?.generatorCount ?? content.tuning.starterGenerators`; no Decimal fields, no time anchor (settlement rides `MiningState.lastTick` at `:215`), no power stock, no cumulative total (row 066 is cumulative's first consumer). **Field shape only — `lastTick`, `lastTickMs` and every existing field are byte-identical.** **Verify**: typecheck + lint green. Depends on T001.

- [x] T005 Seed the fresh game in `src/engine/state.ts` `createInitialMiningState` (`:49`): after the existing all-zero per-channel inventory loop (`:66-69`, the channel-key completeness invariant), apply `inventory[tuning.starterCoalGrant.oreId] = tuning.starterCoalGrant.qty` (20 coal — FR-002), and seed the slice `power: { generatorCount: tuning.starterGenerators }` on the `MineState` literal. Both values come from content refs — no literal `"coal"` and no literal `20`/`1` in engine code (Principle II). **Do NOT clamp by backpack headroom** (FR-012 — coal has no storage limit this row). **Verify**: typecheck + lint green; `createInitialMiningState(miningContent, t).mine.inventory["coal"]` equals `d(20)` and `.mine.power.generatorCount` equals `1` (read the code — the suite is CI-only). Depends on T003, T004.

- [x] T006 [P] Add the save slice in `src/engine/save/schema.ts` (contracts/generator-engine §7): `SerializedMineState.power?: { generatorCount: number }` (`:70`); `parsePower(raw, tuning)` — absent / non-object / negative / non-finite → `{ generatorCount: tuning.starterGenerators }` + `console.warn`, well-formed finite ≥ 0 → `Math.trunc` (prestige-points precedent); **never throws** (Constitution V — `loadGame` never throws to the UI); wire it into `deserializeMine`; add the EXPLICIT field-by-field serialize mapping for `power` (024 lesson — never spread raw state, a `{ ...m }` leaks `Decimal` into JSON; this slice has no Decimal fields, but the mapping style must match the file's convention). **`CURRENT_SAVE_VERSION` stays 20 (`:41`) and `migrate.ts` is UNTOUCHED** (FR-009 — fresh `SAVE_KEY = "infinity-tower/coal-era-save"` at `:40`, no old-shape save exists under this key; the migration decision is deferred to merge time). **Verify**: typecheck + lint green; `grep -n "CURRENT_SAVE_VERSION = " src/engine/save/schema.ts` still prints `20`; `git diff --stat` shows zero files under `src/engine/save/migrate.ts`. Depends on T004.

**Checkpoint**: Foundation ready — content, the optional slice, the fresh seed and the save round-trip all exist. No user-story work has started; no UI has been edited.

---

## Phase 3: User Story 1 — Feed the generators: starvation is visible and fixable (Priority: P1) 🎯 MVP

**Goal**: FR-001/FR-002/FR-003/FR-004/FR-007/FR-012/FR-013 — each tap adds a flat 1 coal (resolver bypassed entirely, research R2); one declarative generator burns 1 coal/s and makes 2 power/s, settled purely off the existing rAF `tick` through the new `src/engine/power.ts`; the stock never goes negative; starvation is a distinct queryable state AND is visible on screen with the fix communicated. **This IS the row's done-when** ("you can see the generators running out of coal and fix it").

**Independent Test** (spec US1 / SC-001): a seeded engine run with no browser — advance settle time without taps until coal hits 0, assert the starved state; tap 5×, assert coal += 5 and production resumes.

### Tests for User Story 1 (TDD — write first; CI is the counting authority)

- [x] T007 [US1] Create `tests/unit/mining/power.test.ts` with the US1 cases (contracts/generator-engine §8; research R9; SC-001/SC-004/SC-006): **(a) drain-to-zero** — fresh seeded state (20 coal, 1 generator), settle 20 s with no taps → coal reaches exactly `d(0)` (never negative), `isGeneratorStarved` true, `powerMadePerSec` 0; **(b) tap-resume** — from the starved state, 5 × `applyTap` → coal `d(5)`, starved false, burn resumes at 1/s; **(c) watch-the-drain** — coal > 0 + a running generator + a settle → coal falls at 1/s per generator; **(d) partial-burn proportionality** — a settle whose demand exceeds the stock burns the whole stock and reports starved (Edge Cases: continuous, no cliff between "full" and "zero"); **(e) never-negative clamp** — a settle far larger than the stock leaves coal at exactly `d(0)`, not negative; **(f) SC-004** — 3 generators, no income, a 20-coal stock starves in ≤ 7 s (`+1` coal/s per generator); **(g) tap flatness** — `applyTap` adds exactly `tapYield.qty`, does NOT clamp at a full backpack (FR-012), leaves `state.rng` byte-identical (`rng.counter` unchanged), and leaves every `sites[…].remaining` and `lastTick` untouched (no vein spend); **(h) same-reference no-ops** — `elapsedMs ≤ 0` and `generatorCount ≤ 0` return the SAME state reference (store convention); **(i) determinism** — a seeded replay reproduces exact burn outcomes (SC-006). Follow the file conventions of `tests/unit/mining/economy.test.ts` (helper builders, Decimal-exact assertions). CI-only — never run locally. Depends on T001.

### Implementation for User Story 1

- [x] T008 [US1] Create `src/engine/power.ts` (research R1 — one module, one seam for rows 063–065) with the US1 slice, per contracts/generator-engine §§2–3 and §5: **`settleGenerators(state, content, elapsedMs): MiningState`** — read `count = state.mine.power?.generatorCount ?? tuning.starterGenerators`; `elapsedMs ≤ 0` or `count ≤ 0` → return `state` (same reference); `demand = d(count).mul(gen.burnPerSec).mul(d(elapsedMs)).div(d(1000))` (every operation a Decimal wrapper call — ms→s conversion INSIDE Decimal, no native division of gameplay quantities; native values enter only via `d(...)` at the boundary, precedent `autoMiner.ts:212`); `balance = state.mine.inventory[gen.fuelOreId] ?? ZERO`; `burned = min(demand, max(balance, 0))`; `burned ≤ 0` → return `state` (the starved no-op); otherwise return `{ ...state, mine: { ...state.mine, inventory: { ...inv, [gen.fuelOreId]: balance − burned } } }` and **nothing else** (power made is a flow — data-model §2.5, no cumulative field). **`applyTap(state, content): MiningState`** — `inventory[tapYield.oreId] += tapYield.qty`, always succeeds, no reject path; no RNG consumption, no backpack clamp, no vein/site contact, no XP, no wear, no unlock evaluation. **`isGeneratorStarved(state, content): boolean`** — `count > 0 ∧ inventory[fuelOreId] ≤ 0`; derived, NEVER persisted (FR-004 "distinct, queryable state"). Resolve the generator from `content.generators[0]` and every ore channel from content refs — **the string `"coal"` appears in NO engine file** (Principle II). Pure and clock-free: no `Math.random()`, no `Date.now()`, no I/O (Constitution IV). **Verify**: typecheck + lint green; `grep -rn '"coal"' src/engine/` returns nothing; `grep -rn "Math.random()\|Date.now()" src/engine/power.ts` returns nothing. Depends on T003, T004, T007 (tests first).

- [x] T009 [US1] Wire the tap and the settlement into `src/state/store.ts`: **(a)** `reduceSwing` (`:288`) becomes a one-line delegation to `applyTap(state, content)` — the resolver call, the yields→deposit clamp, the XP accrual, the durability wear, the vein spend and the `evaluateShaftUnlocks` call all leave the tap path (research R2; legacy machinery inert per scope decision 1). The `swing` action type and `SwingButton`'s dispatch (`MineScreen.tsx:196`) stay byte-identical. **(b)** the `tick` case (`:527`) computes `const elapsedMs = action.nowMs - state.lastTick` BEFORE the existing `{ ...state, lastTick: action.nowMs }` spread (`:528`), keeps the miner fan-out and `settleFurnace` (`:545`) exactly as they are, and returns `settleGenerators(furnaceSettled, content, elapsedMs)` — ONE append-only line after the furnace, mirroring the 029 comment at `:543-544` (research R5: ordering immaterial, the two touch disjoint state — no smelt recipe consumes coal, verified). **(c)** no other action changes; the `sellAll`/`sellOre`/`sellMiner` cases (`:462-477`, `:576`) keep their `evaluateShaftUnlocks` wrappers untouched. **Verify**: typecheck + lint green; `git diff src/state/store.ts` shows the tick change as append-only (the miner fan-out and the furnace line byte-identical) and `reduceSwing` reduced to a delegation. Depends on T008, T005.

- [x] T010 [US1] Build the US1 surface: create `src/ui/components/PowerPanel.tsx` and render it from `src/ui/screens/MineScreen.tsx`. Required information content (FR-006/FR-007, US1 scenarios 1–4, US2 scenarios 1–2): the coal stock, the generator count, the starved state rendered as a **visible, non-silent** condition that communicates the fix ("tap the mine button to get coal" — a silent zero is not acceptable), and the burn/made/used rates at their US2 values if the gate's layout lands them together. Presentation follows the T002 gate decisions exactly — placement, treatment and the tap-income semantics are the gate's call, not this task's. All numbers come from the `power.ts` derived helpers + `src/lib/format.ts`; **the UI computes no gameplay** (Technical Standards). `SwingButton` stays the tap surface; its `depleted`/`full` props and the `MineScreen.tsx:185` hint copy follow the T002 decision (3)/(4). No combat vocabulary in any new string (standing smoke regex gate). **Verify**: typecheck + lint + `npm run build` green; optional dev-server pass per quickstart §3 steps 1–3 (fresh save: 20 coal / 1 generator; no taps → drains to 0 in ~20 s with starvation visible and the fix communicated; tap 5× → coal 5, burn resumes). Depends on T002 (gate), T008, T009.

**Checkpoint**: US1 complete — the done-when of Orca item 63. MVP shippable at this point: the player can watch the generators starve and fix it by tapping.

---

## Phase 4: User Story 2 — Watch the flows: coal-per-second and power made/used are displayed (Priority: P1)

**Goal**: FR-006 — the Step-1 economy is legible at a glance: coal used per second (burn), power made per second, power used per second (an honest 0 — no consumers exist this row), and the tap income side per the T002 decision (2). US2 scenario 3 leaves the income presentation to the gate; the information content (income vs burn) is fixed.

**Independent Test** (spec US2 / SC-002): with one generator fuelled the surface reads coal used 1/s, power made 2/s, power used 0/s; starved, power made reads 0 and the starvation state is visible.

- [x] T011 [US2] Extend `tests/unit/mining/power.test.ts` with the rate-helper cases (contracts/generator-engine §5; SC-002/SC-004): `generatorBurnPerSec` = `count × burnPerSec` (1 with one generator, 3 with three — SC-004); `powerMadePerSec` = `count × powerPerSec` when fuelled (2 with one generator) and `ZERO` when `isGeneratorStarved`; both pure and same-input-stable across repeated calls (no hidden state). Test-only — no production edits. Depends on T012 (helpers under test), serial with T007 (same file). CI-only.

- [x] T012 [US2] Add the two derived display helpers to `src/engine/power.ts` (contracts/generator-engine §5): `generatorBurnPerSec(state, content): Decimal` = `count × burnPerSec`, and `powerMadePerSec(state, content): Decimal` = `isGeneratorStarved(...) ? ZERO : count × powerPerSec`. **No power-used helper this row** — the constant 0 is displayed with honest copy ("no consumers yet"); the helper becomes real in row 063 when drills exist (YAGNI rung 1). Read-only; never persisted. **Verify**: typecheck + lint green; no `Math.random()`/`Date.now()` in the file; `grep -rn '"coal"' src/engine/` still empty. Depends on T008 (same file, serial).

- [x] T013 [US2] Render the flow rates in `src/ui/components/PowerPanel.tsx` per the T002 gate decisions: coal used per second, power made per second, power used per second (honest 0 with copy that says so), and the tap-income side in whichever form the gate chose (rolling tap rate / net flow / stock + burn rate — FR-006 fixes the information content, not the presentation). Values come from the T012 helpers + `format.ts`; the UI computes no gameplay. Starved state keeps the US1 fix communication intact (power made reads 0 — US2 scenario 2). **Verify**: typecheck + lint + `npm run build` green; optional dev-server pass per quickstart §3 step 1 (rates read 1 coal/s, 2 power/s made, 0/s used with one generator). Depends on T002, T010, T012.

**Checkpoint**: US1 + US2 complete — the core loop is observable. The done-when ("see the generators running out of coal and fix it" + "coal-per-second and power made/used are displayed") is met without US3.

---

## Phase 5: User Story 3 — Buy more generators: the "never enough power" tension begins (Priority: P2)

**Goal**: FR-005 — the row's only spend sink. Price `15 × 1.15^k` where k = generators bought beyond the starting one (owner-confirmed reading, spec Assumptions/Q4): the first extra generator costs **exactly 15** coal, the second 17.25, the third 15 × 1.15² = 19.8375 (SC-003's "≈ 19.84" is display rounding — tests assert the exact Decimal). The control is disabled while coal < price (affordable AT equality); a purchase deducts the price exactly and increments the count. Coal prices NEW purchases on this branch (scope decision 2) — the purchase currency is the coal channel, not credits.

**Independent Test** (spec US3 / SC-003): buy repeatedly from a funded state; assert each price equals the curve, coal deducts exactly, the count rises, the burn rate rises by 1/s per purchase, and the control is disabled below price with no state change on any attempt.

- [x] T014 [US3] Extend `tests/unit/mining/power.test.ts` with the price/purchase cases (contracts/generator-engine §4/§8; SC-003/SC-004): **(a)** price exactness at seed (`k = 0` → exactly `d(15)`), after one purchase (`d(17.25)`), after two (`d(19.8375)` — compared against the SAME wrapper ops as §4, `basePrice.mul(d(priceGrowth).pow(k))`, not a float literal); **(b)** purchase success — coal deducts the price EXACTLY, `generatorCount += 1`, the next price rises; **(c)** reject below price → SAME state reference, nothing spent; **(d)** affordable AT equality → succeeds (Edge Cases: Decimal comparison, no float drift); **(e)** SC-004 — with 3 generators and no income, a 20-coal stock starves in ≤ 7 s. Test-only. Depends on T015, serial with T007/T011 (same file). CI-only.

- [x] T015 [US3] Add the price curve and the purchase to `src/engine/power.ts` (contracts/generator-engine §4; research R4): `generatorPrice(content, count): Decimal` = `gen.basePrice.mul(d(gen.priceGrowth).pow(k))` with `k = Math.max(0, count − tuning.starterGenerators)` — the Decimal pow reached through the `src/lib/decimal.ts` wrapper (the sole importer of `break_infinity.js`); `k` is the native bounded counter input (R9 bounded-count precedent: `regenCount`, prestige points). **Deliberate divergence from the legacy helpers** (`backpackUpgradeCost` at `economy.ts:208` and `buyMinerUpgrade` at `autoMiner.ts:357` use native `Math.pow` wrapped in `d()`) — the spec's Edge Cases bind this curve to a Decimal computation at large counts; the legacy helpers keep their pattern (bounded small levels, out of scope). `buyGenerator(state, content): MiningState` — reject paths return the SAME reference with nothing spent: unknown/absent generator content, and `inventory[gen.priceOreId].lt(price)` (strict `lt` — affordable at equality). Success deducts the price EXACTLY from `inventory[gen.priceOreId]` and increments `generatorCount`. **Verify**: typecheck + lint green; `grep -rn "Math.pow" src/engine/power.ts` returns nothing (the curve is Decimal-only). Depends on T012 (same file, serial).

- [x] T016 [US3] Add the `buyGenerator` action to `src/state/store.ts`: the action union gains `| { type: "buyGenerator" }`, and the reducer gains a case delegating to `buyGenerator(state, content)` from `power.ts`. No other action changes; the existing `buyAutoMiner` case (`:547`) is untouched. **Verify**: typecheck + lint green; the new case follows the file's existing delegation style (compare `buyAutoMiner`). Depends on T015, T009 (same file, serial).

- [x] T017 [US3] Add the generator buy control to `src/ui/components/PowerPanel.tsx` per the T002 gate decisions: the current price (from `generatorPrice` + `format.ts`), the owned count, and a buy button that dispatches `{ type: "buyGenerator" }` and is **disabled while coal < price** (FR-005 — no state change on any attempt; the engine reject path is the backstop, the disabled control is the honest surface). The UI reads the derived price; it never recomputes the curve. No combat vocabulary in the new strings. **Verify**: typecheck + lint + `npm run build` green; optional dev-server pass per quickstart §3 step 4 (buy at 15 coal → count 2, burn 2/s, next price shows 17.25; below price shows the control disabled). Depends on T002, T010, T013, T016.

**Checkpoint**: All three user stories complete — the done-when is met and the row's only spend sink exists.

---

## Phase 6: Fuel-Bound Coal Sell Safety (FR-015 / SC-008 — owner-binding, cross-cutting)

**Goal**: The owner's binding requirement (revision `a34127f`, 2026-12-23): coal used as generator fuel MUST NOT be sold by "Sell all", "Sell everything" or any auto-sell. Mechanism (scope decision 6): ONE authored content flag — `OreType.fuelBound`, landed in T003 — enforced at the five shared pure sell functions every sell surface routes through. **This phase shares no code with Phases 3–5** (it touches `economy.ts`, `autoMiner.ts`, `MarketScreen.tsx`), so it can run alongside them; the only overlap is `src/state/store.ts` (none — contracts/fuel-bound-sell §5 puts the guards in the engine helpers, root-cause placement: one guard in the shared function beats a guard per caller).

**The retention subtlety the spec only hints at** (research R7): today `sellMinerOre` empties the whole backpack (`autoMiner.ts:330`, `inventory: {}`) and `maybeAutoSell` rebuilds the miner with `inventory: {}` (`:251`). Both would **silently destroy carried coal** on a mixed sell. The robot paths must RETAIN fuel-bound entries, not merely exclude them from valuation.

**Independent Test** (spec SC-008 / US3 scenario 4): on seeded states, `sellAll` with coal + other ores leaves the coal balance unchanged; `sellOre("coal")` is a same-reference no-op; the robot/auto-sell paths never sell carried coal; the market payout preview excludes it.

- [x] T018 Create `tests/unit/mining/fuel-bound-sell.test.ts` with the SC-008 engine cases (contracts/fuel-bound-sell §7): **(a)** `sellAll` with coal + other ores → non-fuel channels convert to credits at settled prices, the **coal balance is UNCHANGED** (not zeroed, not sold), every sellable channel lands at `d(0)` (the narrowed invariant); the coal-only-inventory edge → `totalGain = 0` → same-reference no-op, coal untouched; **(b)** `sellOre(state, content, "coal")` → SAME state reference at any balance; **(c)** auto-sell owned + a robot backpack full and carrying coal: `maybeAutoSell` via `tickMiner` never sells coal — coal stays carried, the valuation excludes it, credits unchanged for the coal portion; a MIXED backpack sells the non-fuel entries only and keeps the coal; a COAL-ONLY backpack → same-reference no-op and the robot stays full (inert pause — scope decision 6, owner-accepted). Follow `tests/unit/autoMiner.test.ts`'s fixture conventions. CI-only. Depends on T003 (the flag), T001.

- [x] T019 Apply the player-stock guards in `src/engine/economy.ts` (contracts/fuel-bound-sell §2/§3): **`sellAll` (`:50`)** — the total-gain loop SKIPS fuel-bound channels (their balance contributes no credits), and the clear loop KEEPS fuel-bound balances (`clearedInventory[ore.id] = current balance`) while zeroing every sellable channel, so the channel-key completeness invariant is preserved (coal's key stays present, balance unchanged). The existing `totalGain ≤ 0` → same-reference reject is UNCHANGED. **`sellOre` (`:88`)** — after the known-ore check, a fuel-bound `oreId` returns `state` (SAME reference); sellable ores keep today's exact semantics. Read the flag from `content.oreTypes` entries — **the string `"coal"` appears in NO engine file**. Update the doc comments that state the old invariant (`:7` "every authored channel cleared to d(0)", `:38`, `:46`, `:59-63`) to the NARROWED rule: *every authored SELLABLE channel is d(0); every fuel-bound channel keeps its exact pre-sell balance.* The historical contract docs (`economy.md`, `market.md`) stay as written — this contract supersedes them for the coal-era branch. **Verify**: typecheck + lint green; `grep -rn '"coal"' src/engine/` empty; `git diff src/engine/economy.ts` touches only `sellAll`/`sellOre` and their comments (`sellBars`/`sellBar`/crafting paths zero diff). Depends on T003, T018 (tests first).

- [x] T020 [P] Apply the robot retention fix in `src/engine/autoMiner.ts` (contracts/fuel-bound-sell §4; research R7): **(1)** `minerBackpackValue` (`:293`) — the valuation loop SKIPS fuel-bound channels (it drives both the robot Sell-button preview and `sellMinerOre`'s gain — one pricing path); **(2)** `sellMinerOre` (`:320`) — `gain ≤ 0` → SAME state reference (covers the coal-only backpack: nothing sellable, nothing happens); on success, credits += the non-fuel gain only, and the miner's new inventory **KEEPS fuel-bound entries as-is and drops every non-fuel entry** (replacing the unconditional `inventory: {}` at `:330`) — one shared 3-line retention filter over `content.oreTypes`, **no new abstraction** (Ponytail rung 6); **(3)** `maybeAutoSell` (`:231`) — if `sellMinerOre` returned the same state reference, return `{ state, miner }` UNCHANGED (no phantom emptying of the `inventory: {}` at `:251`); otherwise the post-sell miner keeps its fuel-bound entries via the same filter. The full-and-non-empty trigger checks (`:241-242`) are UNCHANGED. A per-tick same-reference no-op for a coal-only backpack costs a few Decimal comparisons — no short-circuit caching this row (YAGNI). **Verify**: typecheck + lint green; `robotFillRates` (`:113-157`) and `OFFLINE_CAP_MS` (`:23`) byte-identical; `grep -rn '"coal"' src/engine/` empty. Depends on T003, T018. [P] with T019 (different file).

- [x] T021 [P] Apply the market UI exclusions in `src/ui/screens/MarketScreen.tsx` (contracts/fuel-bound-sell §6; SC-008d): the inline payout preview (`:24-29`) SKIPS fuel-bound channels, so a coal-holding inventory's preview shows only sellable value; the sellable rows handed to `MarketPanel` (the `oreTypes` prop at `:59`) exclude fuel-bound channels — hidden row vs disabled "fuel — not sold" copy is the T002 gate decision (5). `MarketPanel.tsx` needs NO prop change (the filter happens at the screen); `canSell`/payout disabling follows from the filtered total automatically. Inventory/ops displays of the coal channel are unaffected — the stock is shown everywhere (it is the era's currency and fuel); only conversion-to-credits is excluded. No combat vocabulary in any new string. **Verify**: typecheck + lint + `npm run build` green; `git diff --stat src/ui/components/MarketPanel.tsx` shows zero. Depends on T002, T003. [P] with T019/T020 (different file).

- [x] T022 [P] Add the SC-008d case to `tests/unit/ui/MarketScreen.test.tsx`: a coal-holding inventory's payout preview excludes the fuel-bound channel (the preview total equals the sum over sellable channels only), and the coal row is absent-or-marked per the T002 decision. The file currently covers only the BARS tab (`:16-30`) — append a new describe block following its convention. CI-only. Depends on T002, T021. [P] with T019/T020.

**Checkpoint**: FR-015 satisfied on every sell surface — player stock, robot stock, auto-sell, and the payout preview. SC-008 (a)–(d) proven in CI.

---

## Phase 7: Stale-Test Sweep (research R9, corrected — the row changes a store-level path five-plus suites exercise)

**Purpose**: The flat tap (FR-001), the fresh 20-coal grant (FR-002) and the fuel-bound exclusion (FR-015) make a specific set of existing suites fail **by design**. Leaving them unlisted surfaces as mysterious CI failures at implement time. The full audit list is below — **sweep every test that encodes the old tap mechanics, not just the five R9 named** (see the anchor corrections at the top). Engine-level suites that call `resolve`/`applyWear` directly stay valid and are NOT touched.

**Direction for every rework**: assert the NEW flat behaviour plus inertness where the mechanism is now dead on this branch (a tap adds no XP, no wear, no vein spend, no clamp, no receipt). Do not delete coverage — re-point it. Owner-accepted trade-off (scope decision 1, recorded in the spec): legacy progress that depended on tapping may stall on this branch; that is accepted, not a defect to work around.

- [x] T023 [P] Rework the four engine-level store suites that dispatch the swing through `reduceAction`: **`tests/unit/mining/backpack.test.ts:112-134`** (describe "reduceAction swing at zero headroom" — the full-backpack same-reference block no longer exists: the flat tap never clamps and never rejects, FR-012; the partial-headroom "never exceeds capacity" assertion no longer holds) and **`tests/unit/mining/durability-timing.test.ts`** (the `swing()` helper at `:87`, the full-backpack swing at `:184`, and every wear-per-mined-out-block assertion — the tap no longer wears or breaks blocks), **`tests/unit/mining/xp-accrual.test.ts`** (`:83`, `:93`, `:110`, `:122`, `:130`, `:207` — no XP accrues from a tap) and **`tests/unit/mining/xp-no-drift.test.ts`** (`:29` — same). Each becomes: the tap adds exactly `tapYield.qty` coal, and the legacy mechanism it used to assert is provably inert (vein `remaining` unchanged, `rng.counter` unchanged, durability unchanged, XP unchanged). Keep the file's non-swing coverage (backpack capacity math, `buyBackpackUpgrade`, robot paths) byte-identical. CI-only. Depends on T009, T005.

- [x] T024 [P] Rework the two UI suites that dispatch the swing through the store: **`tests/unit/ui/MineLevelFeedback.test.tsx:125`** (the level-up toast can never fire — no XP from a tap) and **`tests/unit/ui/VeinPanel.test.tsx:111-136`** ("a dispatched swing that mines a block out decrements the displayed pair live" — the 059 durability-pair assertion; **the sixth swing suite, missed by R9**). Assert the new flat behaviour + inertness (durability pair never moves on a tap). Their non-swing coverage (rendering, ARIA, auto-miner durability exemption) stays untouched. CI-only. Depends on T009, T010.

- [x] T025 Rework `tests/smoke/app.test.tsx` — **R9 called this render-only; it is not** (anchor correction 2). Five sites: **`:103`** "starts a fresh game with 0 ore + 0 credits" — the fresh state now carries the 20-coal starter grant (FR-002); re-point to the new baseline (credits still 0, ore total = `starterCoalGrant.qty`, vein total unchanged). **`:143`** "increments ore AND decrements the vein by the same total delta when Mine is clicked" — the flat tap adds coal and does NOT touch the vein; split the assertion (coal rises by exactly N per tap; `Σremaining` unchanged). **`:162`** "renders a per-channel receipt matching `/^\+\d+\s+[A-Z][A-Z\s-]+$/` after a block break" — no resolver yields means no float-pop receipt; re-point to whatever the T002 gate decides the tap feedback is, or retire the case if the gate removes the receipt. **`:189-258`** "swing N → Sell All → craft + equip Iron from materials → next swing lands in iron's 3–5 range" — 90 taps yield coal only; coal is fuel-bound so Sell All no-ops (`totalGain = 0`) and the inventory stays put; Iron craft materials never arrive from a tap. Rework to the coal-era loop (tap → coal rises → generators burn it → starvation visible → buy a generator) or narrow it to what still holds; the craft/equip half depends on legacy mining that the tap no longer performs (scope decision 1 — the stall is accepted). **`:259`** "Sell All is disabled when ore is 0" — the premise changes (a fresh game is no longer ore-0), but with the coal row excluded from `payoutTotal` the button stays disabled on a coal-only inventory; re-point the assertion to that truth. The combat-regex gate (`:173-187`) must stay clean against the new power/coal/starvation strings. CI-only. Depends on T009, T010, T021.

- [x] T026 [P] Narrow the sell-invariant assertions in the three sell suites: **`tests/unit/mining/economy.test.ts`** — the all-channel-zero loop at `:69-74` (make the NARROWED invariant explicit: sellable channels `d(0)`, fuel-bound channels keep their balance), the reject-path case at `:77-84` ("returns state unchanged when inventory is empty across every channel" — it asserts a fresh `createInitialMiningState` is all-zero, which the 20-coal grant breaks, and `sellAll` on it is no longer a no-op once coal carries a price), and `:86-92` ("treats all-negative inventory as no-op" — its base is a fresh state, now carrying coal). **`tests/unit/mining/economy.multi-channel.test.ts`** — the "sparse inventory still clears EVERY authored channel" case at `:79-90`, AND the `026 V7 — bulk channel end-to-end: Coal` describe at `:164-245` (**anchor correction 4 / R9 gap**): its `sellOre(mined, miningContent, "coal")` at `:230` becomes a same-reference no-op and its "EVERY authored channel is d(0)" loop at `:236-244` keeps coal — re-point to the fuel-bound truth (the resolve-based `mineCoalSwings` helper is engine-level and stays valid; only the sell assertions change). **`tests/unit/autoMiner.test.ts`** (anchor correction 1 — the path is `tests/unit/autoMiner.test.ts`, NOT `tests/unit/mining/`) — the `sellMinerOre` describe at `:364` and the 056 auto-sell coverage at `:577+`: any case whose backpack carries coal must expect RETENTION, not emptying. CI-only. Depends on T019, T020.

- [x] T027 [P] Extend `tests/unit/content/mining-content.test.ts` with the new validator branches (research R9): an authored-clean case for `generators` (≥ 1 entry, unique kebab ids, both ore refs known, `burnPerSec > 0`, `powerPerSec > 0`, `basePrice > 0`, `priceGrowth > 1`) and for the three tuning knobs (known `oreId`s, `qty > 0`, `starterGenerators` integer ≥ 1), plus a corrupted-copy case on every branch following the file's established pattern (`:65`, `:181`, `:318` precedent). Also assert `OreType.fuelBound` is `true` on coal ONLY (exactly one channel flagged) and that the pinned 49-oreTypes validator (`:1271`) is unaffected. CI-only. Depends on T003.

- [x] T028 **Fresh-start baseline sweep (FR-002)** — the 20-coal grant changes the `createInitialMiningState` baseline for **all 33 test files that call it** (anchor correction 4). Run the mechanical sweep: `grep -rln "createInitialMiningState" tests/` then, in each hit, check for assertions that assume a zero-baseline fresh inventory — patterns `inventory[…].eq(0)`, `eq(ZERO)`, `toBe(0)`, `backpackUsed(...)`, `totalInventoryFromStore()`, `for (const ore of …oreTypes)` loops over a fresh state. Fix every hit to the new baseline (coal = `starterCoalGrant.qty`, everything else unchanged). T023/T025/T026 already cover the confirmed economy/swing/smoke sites; this task is the residual sweep over the rest (notably `tests/unit/autoMiner.test.ts`, `tests/unit/mining/{furnace,prestige,save-migration-v13,economy.tool-craft,economy.sellOre,sell-bars}.test.ts`, `tests/unit/ui/EquipmentScreen.test.tsx`). Confirmed-safe by construction (they build their own all-zero inventory or assert unrelated fields): `tests/unit/mining/market.test.ts:23`, `backpack.test.ts:106`, `economy.test.ts:32-44`, `economy.multi-channel.test.ts:47-63`. **Verify**: the sweep is complete — every remaining hit either builds its own inventory or asserts something the grant cannot move. CI-only. Depends on T005; run LAST in this phase (it covers the same files as T023–T027).

**Checkpoint**: Every suite that encoded the old mechanics now encodes the new ones. CI is the counting authority — no suite is left to fail "by design" unnoticed.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T029 [P] Verify the non-goals held (plan §Implementation Notes 6; contracts/fuel-bound-sell §5): `git diff --stat` shows only the files listed in Path Conventions plus this feature's docs; ZERO diff under `src/engine/save/migrate.ts`, `src/engine/mining/**`, `src/engine/furnace.ts`, `src/engine/market.ts`, `src/ui/components/MarketPanel.tsx`, crafting paths, market buying and `robotFillRates`; `CURRENT_SAVE_VERSION` still `20`; `resolve` and its stages byte-identical; `SwingButton`'s dispatch byte-identical; zero new `Math.random()`/`Date.now()` under `src/engine/`; the string `"coal"` appears in NO `src/engine/**` file; zero new dependencies in `package.json`. Any deviation = scope violation — report, do not proceed.

- [x] T030 Local quality gates + the CI obligation. **Allowed locally**: `npm run typecheck`, `npm run lint`, `npm run build`. **NEVER run Vitest locally** (owner policy — `npm run test` / `npx vitest` are not part of local verification on this row). CI must prove: SC-001…SC-008 green (the two new suites + the audited ones), the smoke combat-regex gate clean against the new copy, and every existing suite green in its reworked form. CI's counting authority is `tests/unit/mining/power.test.ts`, `tests/unit/mining/fuel-bound-sell.test.ts`, the Phase 7 audited suites, and `tests/smoke/app.test.tsx`. Optional dev-server observation per quickstart §3 (steps 1–7) if a browser is available — the running dev server belongs to another workspace when it is not (owner rule).

- [x] T031 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced by T003–T021 (Constitution X — must be cleared before the feature is "done"). The expected marker is the scalar `generatorCount` ceiling from T003 in `src/content/mining.ts` (research R6): one generator type assumed by the scalar slice; the upgrade path is a keyed `Record<generatorId, number>` if a second generator type is ever authored. Resolve by keeping the comment only if the ceiling is genuinely still binding, otherwise removing it. Sweep every `ponytail:` marker under `src/` introduced by T003–T021 (`grep -rn "ponytail:" src/`).

- [x] T032 Update the Feature Ledger (`.specify/memory/roadmap.md`): add row **062** to §3 Feature Ledger following the branch convention, and a §6 Decision Log entry recording the shipped loop (flat tap coal, declarative generator settlement off the rAF `tick`, the optional `mine.power` slice with no version bump, the fuel-bound sell-safety rule with robot RETENTION) plus the owner-accepted residuals: (1) legacy progress that depended on tapping may stall on this branch (scope decision 1); (2) no offline generator settlement — the first settle after a hidden-tab gap burns the whole stock at once, row 067 owns offline rules and the merge must reconcile the branch with main's 061 fix (FR-013, spec Edge Cases); (3) no save migration / version bump on the sandbox branch, decision deferred to merge time (FR-009); (4) the narrowed `sellAll` post-invariant supersedes the historical `economy.md`/`market.md` contracts on this branch; (5) a robot backpack filled entirely with coal can never auto-sell — it stays full and the robot pauses (scope decision 6). Note the branch's ledger predates rows 061–068 — add row 062 per branch convention; back-filling 061–068 is a merge-time docs concern, not this row's.

- [x] T033 Commit + push on `coal-era` using the branch convention (`implement(062): …`); stage explicit paths only (never `git add -A` — `.specify/extensions/.cache/` is junk); verify each commit with `git show --stat`. **NO PR** — this is a sandbox row (SC-007); the PR decision is the coordinator's/owner's move. After this task the mandatory `speckit.git.commit-push` hook (`extensions.yml`, `after_implement`, `forced: true`) commits + pushes automatically. **Verify**: `git status -sb` clean and in sync with `origin/coal-era`; CI green on the implement commit.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, start immediately.
- **Foundational (Phase 2)**: T002 (gate) ∥ T003 ∥ T004 → T005, T006. T002 blocks every UI task (T010, T013, T017, T021, T022) but NOT the engine/content tasks.
- **US1 (Phase 3)**: T007 (tests) → T008 → T009 → T010. Needs Foundational complete.
- **US2 (Phase 4)**: T012 (helpers) → T011 (tests) → T013 (UI). Needs T008/T010.
- **US3 (Phase 5)**: T015 → T016 → T017, with T014 (tests) before T015. Needs T009/T013.
- **FR-015 (Phase 6)**: T018 (tests) → {T019 ∥ T020 ∥ T021 → T022}. Needs T003 + T002. **Shares no code with Phases 3–5** — can run alongside them.
- **Sweep (Phase 7)**: T023 ∥ T024 ∥ T025 ∥ T026 ∥ T027 after the behaviour they cover lands; **T028 strictly last** (it covers the same files).
- **Polish (Phase 8)**: T029 ∥ T030 after all code/test tasks; T031 → T032 → T033 strictly sequential (T033 gates the forced commit hook).

### Task Order (strict — same-file chains are serial)

```
T001 → [T002 ∥ T003 ∥ T004] → [T005 ∥ T006]
      → T007 → T008 → T009 → T010            (US1)
      → T012 → T011 → T013                   (US2)
      → T015 → T016 → T014 → T017            (US3)
T018 → [T019 ∥ T020 ∥ T021 → T022]           (FR-015, parallel to the story phases)
      → [T023 ∥ T024 ∥ T025 ∥ T026 ∥ T027] → T028
      → [T029 ∥ T030] → T031 → T032 → T033
```

### Serial chains (same file — never parallelize these)

- `tests/unit/mining/power.test.ts`: T007 → T011 → T014
- `src/engine/power.ts`: T008 → T012 → T015
- `src/ui/components/PowerPanel.tsx`: T010 → T013 → T017
- `src/state/store.ts`: T009 → T016
- `src/content/mining.ts`: T003 (single atomic edit) → T027

### Parallel Opportunities

- T002 (gate) ∥ T003 ∥ T004 — different concerns, no file overlap.
- T005 ∥ T006 — `state.ts` vs `save/schema.ts`.
- T019 ∥ T020 ∥ T021 — `economy.ts` vs `autoMiner.ts` vs `MarketScreen.tsx`.
- T023 ∥ T024 ∥ T025 ∥ T026 ∥ T027 — five disjoint test-file groups.
- T029 ∥ T030 — diff-boundary review vs local gates.
- Phase 6 as a whole ∥ Phases 3–5 (no shared files except `src/state/store.ts`, which Phase 6 does not touch).

---

## Parallel Example: FR-015 sell guards (after T018 lands)

```bash
Task: "sellAll skip+retain and sellOre reject in src/engine/economy.ts"        # T019
Task: "robot retention in src/engine/autoMiner.ts"                            # T020
Task: "market payout preview + coal-row exclusion in src/ui/screens/MarketScreen.tsx"  # T021
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 Setup → 2. T002 gate ∥ T003–T006 content/state/save seams → 3. T007 tests → 4. T008 `power.ts` → 5. T009 store wiring → 6. T010 the status surface → **STOP and VALIDATE**: SC-001 holds — the player can watch the generators starve on coal and fix it by tapping. The done-when of Orca item 63 is met here.

### Incremental Delivery

1. **US1** → the core loop ships (MVP; the row's done-when).
2. **US2** → the flows become legible (SC-002): coal/s, power made, power used.
3. **US3** → the spend sink (SC-003/SC-004): the "never enough power" tension begins.
4. **FR-015** → the owner's binding fuel-safety rule; independently shippable and testable, no dependency on the story phases.
5. **Phase 7** → the stale-test sweep; without it CI fails on suites that encode retired mechanics.
6. **Phase 8** → boundary proof, gates, ponytail sweep, ledger, commit.

### Suggested Scope Note

Phases 3–5 are the roadmap row. Phase 6 is an owner-mandated requirement that landed in the same spec revision — it is not optional and not deferred. Phase 7 is not optional either: five-plus suites fail by design without it.

---

## Notes

- [Story] labels map tasks to user stories for traceability (US1: T007–T010, US2: T011–T013, US3: T014–T017). Foundational, FR-015 and Polish phases carry no story label — FR-015 is a cross-cutting owner requirement with its own contract (`contracts/fuel-bound-sell.md`) and its own success criterion (SC-008), not a sub-task of US3.
- Line anchors are from the 2026-12-23 reading of `24fb3cf`. **Locate by symbol name where numbers drift** (`settleGenerators`, `applyTap`, `reduceSwing`, `sellAll`, `sellOre`, `minerBackpackValue`, `sellMinerOre`, `maybeAutoSell`, `createInitialMiningState`, `parsePower`, `validateMiningContent`).
- The binding contracts decide the formulas, the reject paths, the retention rules and the narrowed invariants. Do not re-litigate them at implement time without an owner decision (plan §Implementation Notes 2).
- **CI-only policy recap**: never run the Vitest suite locally. Local gates are `npm run typecheck`, `npm run lint`, `npm run build` (+ optional dev-server observation). CI carries SC-001…SC-008.
- Owner rules recap: npm (NOT pnpm); tests CI-only; **NO PR for this sandbox row**; never `git add -A`; clean tree before the forced commit.
- The `/frontend-design` gate (T002) is a HARD prerequisite for every UI task (FR-014 / Principle XII). Engine and content tasks are exempt and may proceed while the gate runs.
- After T033, the mandatory `speckit.git.commit-push` hook commits + pushes automatically (`extensions.yml`, `after_implement`, `forced: true`); there is no `after_tasks` hook registered, so this tasks step needs no post-execution hook dispatch.