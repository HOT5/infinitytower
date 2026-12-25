# Tasks: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Input**: Design documents from `/specs/084-multi-ore-mining/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: INCLUDED — FR-018 requires every acceptance scenario to map to at least one CI test, and contract multi-fleet-engine §9 is the requested test map. Owner policy: **the Vitest suite runs in CI only — never locally**; local gates are typecheck + lint + build (quickstart §1). Test tasks are written first (red), implementation makes them green on CI.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)
- Exact file paths included; constraint citations point at `data-model.md` sections

## Path Conventions

- Single-project web app: `src/` and `tests/` at repository root (existing layout)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Pre-flight — this feature ships on an existing branch with an existing tree; no project initialization.

- [ ] T001 Confirm quickstart §1 prerequisites: worktree on `HOT5/multi-ore-mining` at or after plan commit `de5429f`, clean tree otherwise, `node_modules` present (`npm install` if absent). No new dependencies are added by this row (Ponytail rung 4).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Content-layer generalization + the one ordering-critical save fix + the FR-017 UI gate decision. Per plan note 1: engine/content tasks may proceed in parallel with the gate; UI tasks (Phase 3+) may NOT start before the gate result. **The `deserializeMine` seed-ZERO fix (T004) must land in the SAME commit series as the `oreTypes` additions (T003), before or with them** — adding ores without the fix destroys every existing v21 save via `loadGame`'s catch (research R7).

- [ ] T002 [P] Run the `/frontend-design` skill gate BEFORE any UI edit (FR-017 / Constitution XII): decide overview placement/structure, fleet-card shape, tap-target selector placement, stop-reason copy wording, and first-run hint-copy refresh — within the information bounds of `specs/084-multi-ore-mining/contracts/production-overview-ui.md` §§1–4; record the decisions as input to T021/T022/T030. Pixels are the gate's; information content is bound by the contract.
- [ ] T003 [P] Add the three new `oreTypes` entries (iron, copper, gold) to `src/content/mining.ts` — ids and display names per the `data-model.md` §1.1 table; `OreType` interface unchanged; coal entry untouched (FR-001/FR-012). No ore id is hard-coded in engine/store/UI logic downstream.
- [ ] T004 [P] THE load-loss fix in `src/engine/save/schema.ts` (:155–157): `deserializeMine` seeds missing `oreTypes` inventory keys with `ZERO` + one `console.warn` instead of throwing; malformed values for PRESENT keys keep throwing (the corrupt-save path is unchanged by design). Cites `data-model.md` §2.4 `mine.inventory` row and contract multi-fleet-engine §7 (research R7 — without it, T003's `oreTypes` growth makes every existing v21 save throw inside `deserialize` → `loadGame` starts fresh → total progress loss). Commit-series constraint with T003 applies (see phase header).
- [ ] T005 [P] Update `tests/unit/content/mining-content.test.ts` (red-first, CI-only): duplicate-`digsOreId` uniqueness rejection, the :202 message-fix branch, and corrupted-copy cases per the file's established pattern (contract multi-fleet-engine §9; FR-011).
- [ ] T006 Append the three `DrillDef` fleet entries to `content.drills` in `src/content/mining.ts`, AFTER the existing coal-drill entry — full numeric rows per the `data-model.md` §1.2 table (decision-6 first guesses verbatim: `powerDrawPerSec d(1)`, `digPerSec d(2)`, bases 25/40/60 coal, `priceGrowth 1.15`, `priceOreId "coal"`); `DrillDef` interface unchanged; authored order is load-bearing (coal first = rationing priority); `content.drills[0]` remains the starter-fleet anchor; `tuning` untouched (contract §1). Depends on T003 (fleet ore refs must exist).
- [ ] T007 Validator edits in `src/content/mining.ts` (:182–236): ADD the one-fleet-per-`digsOreId` uniqueness rule across `content.drills`; FIX the :202 message bug to print `drill.digsOreId`, not `drill.id` — rules per `data-model.md` §1.3, existing checks standing (contract §1; FR-011). Depends on T005 (red tests) and T006.

**Checkpoint**: content layer ships four fleets + four ores, validated; the save-load trap is fixed; the UI gate decision is recorded. Engine/UI work can now begin.

---

## Phase 3: User Story 1 — Mining different ores in parallel (Priority: P1) 🎯 MVP

**Goal**: Per-ore drill fleets with coal-first rationing, per-fleet stop reasons, and the production overview — every ore channel stocks up simultaneously and the whole operation reads at one glance (spec US1, FR-001–FR-004, FR-006–FR-008, FR-010–FR-013).

**Independent Test**: fresh save → tap coal → buy a coal drill and an iron drill → the iron stock grows beside the coal stock, and the overview shows both rates with no navigation (spec US1 Independent Test).

### Tests for User Story 1 (red-first; CI-only per owner policy) ⚠️

- [ ] T008 [P] [US1] Update `tests/unit/mining/fixtures.ts`: `staffAll` miner staffing targets `totalDrillsOwned` instead of the retired scalar `drillCount` (research R2; contract §9).
- [ ] T009 [P] [US1] Update `tests/unit/mining/drills.test.ts` (contract §9): coal-first rationing order under short power (coal fleet takes its share before iron/copper/gold — decision 5); three fleets with power + miners grow all stocks simultaneously at authored rates (US1 #3); global miner pool caps total running (decision 7); per-fleet prices EXACTLY 10/25/40/60 at k=0 plus exact growth steps; purchases deduct exactly, affordable at equality, same-reference rejects (unknown oreId, below price); per-fleet stop reasons in the R4 order (starved/unstaffed/diverted/power-short — SC-004, US1 #2); auto-restart recovery loop (starved → tap coal → settle → fleets resume, no per-fleet action); legacy-isolation probes (`rng.counter` untouched, same-reference no-ops).
- [ ] T010 [P] [US1] Update `tests/unit/mining/power.test.ts` — fuel-critical invariant case (contract §9; SC-004 engine side): coal at 0 → every fleet stopped with a visible reason; restoring coal resumes all fleets with no manual restart.
- [ ] T011 [P] [US1] Update `tests/unit/mining/save.storage.test.ts` (contract §9; SC-005/FR-010): a v21-shaped legacy save (scalar `drillCount`, coal-only inventory) loads losslessly — scalar maps to the coal fleet, missing iron/copper/gold keys seed ZERO + warn, no throw, no progress lost; new-field round-trip preserves `drillCounts`; malformed `drillCounts` degrades with warns, never throws; all fleets settle inside the unchanged 8 h cap (the existing cap describes stay green + one fleet-offline case). (`tapOreId` assertions extend this suite in T024.)
- [ ] T012 [P] [US1] Update `tests/unit/mining/coal-research.test.ts`: drillDig override-scope expectations — the researched override applies to the starter fleet only, other fleets dig at their authored rates (contract §6; FR-013).
- [ ] T013 [P] [US1] Update `tests/unit/ui/PowerPanel.test.tsx` (contract §9; FR-007/SC-002/SC-003/FR-016): every channel's stock + rate renders; a stopped fleet renders its reason in its own row; NO selling control, market surface, or price display anywhere; combat-regex smoke gate stays green. Assert INFORMATION, not layout — presentation is T002 gate's call.

### Implementation for User Story 1

- [ ] T014 [US1] `src/engine/model.ts`: replace `PowerState.drillCount: number` with `drillCounts: Record<string, number>` keyed by `digsOreId` — in-memory REQUIRED field (model.ts pattern; bounded native counters, FR-008); cites `data-model.md` §2.1 `drillCount → drillCounts` row; no per-fleet enabled/stopped flags (063 §2 rule carried over). (`tapOreId` lands in US2, T025.)
- [ ] T015 [US1] `src/engine/state.ts`: `createInitialMiningState` seeds `drillCounts = { [content.drills[0].digsOreId]: content.tuning.starterDrills }` (authored `starterDrills: 0` ⇒ identical seed to today; contract §5). Depends on T014.
- [ ] T016 [US1] `src/engine/power.ts`: rewrite `settleDrills` as ONE pure allocation pass — research R3 / contract §2: `remainingMiners = minerCount(state)` and `remainingPower = drillPower(state, content)` (power.ts:305–313 UNCHANGED so 064 share semantics ride); per fleet in `content.drills` order thread both remainders with the 063 §2 step-3 crossing idiom; `digRate_f` scopes the `drillDig` override to `content.drills[0]` (contract §6); deposit `dug_f` into `inventory[f.digsOreId]` (graceful `?? ZERO`, never clamped — FR-012/063 §2); same-reference no-ops (`elapsedMs ≤ 0`, no fleets owned, all running 0); `state.rng` byte-identical (FR-015). Extract the loop into a shared internal allocation helper — contract §3 requires one implementation serving both settle and views. Cites `data-model.md` §2.3 `running_f` and `digRate_f` rows. Depends on T014/T015.
- [ ] T017 [US1] `src/engine/power.ts` derived surface (contract §§3/6; depends on T016): export `fleetViews(state, content): FleetView[]` per the contract §3 interface (one authored-order pass sharing T016's allocation helper); derive per-fleet `stopReason` in the R4 order (`starved → unstaffed → diverted → power-short`; `null` when nothing stopped; no copy for unowned — 063 §3); RETIRE `drillsRunning`, `drillsStopped`, `drillStopReason`, `drillDigPerSec`, `drillPrice` (no shims); KEEP `powerUsedPerSec`/`powerUnusedPerSec` names/signatures, generalized internals; ADD `totalDrillsOwned(state, content): number`; switch `assignVillager`'s miner machine cap (power.ts:512) to it. Cites `data-model.md` §2.3 `digPerSec_f`, `stopReason_f`, `powerUsedPerSec`, `powerUnusedPerSec` rows.
- [ ] T018 [US1] `src/engine/power.ts` purchase surface (contract §4; depends on T016): `fleetPrice(content, oreId, owned): Decimal` — `k = max(0, owned − (starter-fleet ? tuning.starterDrills : 0))`, `basePrice × d(priceGrowth).pow(k)` (Decimal `.pow()` through the wrapper, 062 R4 idiom); `buyDrill(state, content, oreId)` — same-reference rejects (unknown oreId; stock strictly below price via exact Decimal `lt`, affordable at equality), success deducts EXACTLY from `inventory[f.priceOreId]` and rebuilds the whole power slice via `powerSlice` (063 §4 preservation is structural now). Cites `data-model.md` §2.3 `nextPrice_f` row.
- [ ] T019 [US1] `src/engine/save/schema.ts` drill-count slice (contract §7; data-model §2.4): `SerializedPowerState.drillCount` → OPTIONAL (legacy read only, no longer written); NEW `drillCounts?: Record<string, number>`; `parsePower` prefers the record (per-key `count()` idiom; keys FILTERED to authored `digsOreId`s), falls back to the legacy scalar mapping `{ [content.drills[0].digsOreId]: count(obj.drillCount, tuning.starterDrills) }` (content-read — no hard-coded ore id), both absent/malformed → seeded default + warn (never throws); `serialize` writes the copied `drillCounts` and drops `drillCount` from the write path (024 lesson). `CURRENT_SAVE_VERSION` stays 21; `migrate.ts` untouched. Cites `data-model.md` §2.4 `drillCount` + `drillCounts?` rows. Depends on T014.
- [ ] T020 [US1] `src/state/store.ts` (contract §8): `{ type: "buyDrill" }` → `{ type: "buyDrill"; oreId: string }`; the case delegates to `buyDrill(state, content, oreId)` in one line (existing case idiom); `swing`/`tick` fan-out call sites UNCHANGED. Depends on T018/T019.
- [ ] T021 [US1] Implement the production overview + fleet purchase UI per T002's gate decisions — `src/ui/screens/MineScreen.tsx`, `src/ui/components/PowerPanel.tsx`, and `src/ui/components/ProductionOverview.tsx` if the gate calls for a separate component: overview shows EVERY ore channel simultaneously (stock via the existing `inventory[oreId] ?? ZERO` + `formatInt` idiom, `fleetViews[*].digPerSec` rate, fleet status) beside the power made/used and science readouts, no navigation (contract production-overview-ui §1; FR-007/SC-002); per-fleet buy control with coal next-price, disabled below price at the affordable-at-equality boundary (the `machine-card__buy` idiom), dispatching `buyDrill { oreId }` (§2); per-fleet stop-reason copy including the new `power-short` reason replacing 063's supply copy, counts per fleet, no combat vocabulary (§3; FR-004/FR-016). The UI computes no gameplay — every value reads an engine derived helper or `format.ts`. Depends on T002 (gate), T017, T020.
- [ ] T022 [US1] `src/ui/components/VillageView.tsx` (:194): the miner machine-count read switches to `totalDrillsOwned` — one line, the only village touch this slice (contract production-overview-ui §5; FR-014). Depends on T017.

**Checkpoint**: parallel mining is fully functional and independently demonstrable — fleets buy and dig in authored order, stopped fleets show reasons, one screen reads the whole operation. MVP complete.

---

## Phase 4: User Story 2 — Hand-mining what you choose (Priority: P2)

**Goal**: The tap yields the player-selected ore at the flat authored quantity; default coal; the selection persists across reloads (spec US2, FR-005).

**Independent Test**: switch the tap target to copper → tap → copper stock rises by the authored quantity per tap while coal stays unchanged (spec US2 Independent Test).

### Tests for User Story 2 (red-first; CI-only per owner policy) ⚠️

- [ ] T023 [P] [US2] Update `tests/unit/mining/power.test.ts` (contract §5/§9): `applyTap` target cases beside the existing describe (:51) — default coal byte-identical to today (US2 #1); switched target rises, coal unmoved (US2 #2); always succeeds, `rng.counter` unchanged, nothing negative (US2 #3); `setTapTarget` validation — unknown ore → same reference, no-op on same value.
- [ ] T024 [P] [US2] Extend `tests/unit/mining/save.storage.test.ts` (contract §7/§9; US2 #2 persistence): `tapOreId` defaults coal on a legacy save; new-field round-trip preserves `tapOreId`; malformed `tapOreId` degrades with a warn, never throws.

### Implementation for User Story 2

- [ ] T025 [US2] `src/engine/model.ts`: add REQUIRED `PowerState.tapOreId: string` — the persisted tap-target choice, ∈ `oreTypes` at every write (contract §5). Cites `data-model.md` §2.1 `tapOreId` row.
- [ ] T026 [US2] `src/engine/state.ts`: seed `tapOreId = content.tuning.tapYield.oreId` (coal default — FR-005/US2 #1; contract §5). Depends on T025.
- [ ] T027 [US2] `src/engine/power.ts` (contract §5; depends on T026): `applyTap` keeps its signature, reads the target as `state.mine.power?.tapOreId ?? content.tuning.tapYield.oreId`, quantity stays the flat `tuning.tapYield.qty`; guarantees carried over verbatim (always succeeds, no RNG consumption, no clamp, no site contact — coal-target behavior byte-identical). NEW `setTapTarget(state, content, oreId)`: membership check against `content.oreTypes` (the store's trust-boundary guard) AND different value → set via `powerSlice` rebuild; otherwise SAME-reference no-op.
- [ ] T028 [US2] `src/engine/save/schema.ts` tap-target slice (contract §7): NEW optional `tapOreId?: string` on `SerializedPowerState`; parse = string ∈ oreTypes ? value : `tuning.tapYield.oreId` (the researchedIds filter idiom, :124–131 — silent fallback); `serialize` writes `tapOreId` in the explicit mapping. Cites `data-model.md` §2.4 `tapOreId?` row. Depends on T025.
- [ ] T029 [US2] `src/state/store.ts` (contract §8): NEW `{ type: "setTapTarget"; oreId: string }` action → `setTapTarget(state, content, oreId)`; the `swing` → `applyTap` call site stays UNCHANGED (the engine reads the persisted target internally). Depends on T027.
- [ ] T030 [US2] Implement the tap-target selector UI per T002's gate decisions — `src/ui/screens/MineScreen.tsx` (near the swing surface): a selector over ALL `content.oreTypes` (no gating — decision 4), current value = `power.tapOreId`, default coal, dispatching `{ type: "setTapTarget"; oreId }` (contract production-overview-ui §4; FR-005). The swing button itself is UNCHANGED in behavior and its float-pops already render per-ore gains (MineScreen.tsx:40–49 — no change needed); any first-run hint-copy refresh is the gate's call and must stay truthful to the flat +1 mechanic. Depends on T002 (gate), T029.

**Checkpoint**: manual play joins the breadth — hand-stockpile toward the next drill or hand-fuel the generators, target survives reload.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Gates, the real-save proof, and the row's closing obligations (quickstart §§3–4).

- [ ] T031 Run the local gates: `npm run typecheck`, `npm run lint`, `npm run build` all green. NEVER run the Vitest suite locally (CI-only owner policy — FR-018, quickstart §1); CI carries SC-001…SC-007 and every acceptance scenario.
- [ ] T032 Grep gates over the row's diff: no selling/market/price machinery added anywhere (SC-003/FR-006 — no sell action, trade, dynamic price, or trend display in UI or engine); no combat vocabulary in engine or new UI copy (FR-016).
- [ ] T033 Real-save check ONCE against a real pre-084 save (browser localStorage under `infinity-tower/070-save` or an exported save string): loads with every coal-era progress intact (generators, drills, labs, science, research, houses, population), iron/copper/gold read 0, no console errors (quickstart §4; SC-005 — the unit fixtures prove the shape, the real save proves the row).
- [ ] T034 Optional dev-server observation pass (quickstart §3 steps 1–8, fresh save): overview shows all four channels; buy coal + iron drill within the SC-001 window; stop-tap-to-zero → all fleets starved → resume without restart; switch tap target to copper → reload → choice survives; sweep for selling/market/price surfaces and combat vocabulary.
- [ ] T035 Run `/ponytail-debt`: resolve every `ponytail:` comment introduced by this row (e.g. an allocation-loop ceiling marker) before the feature is "done" (Constitution X; quickstart §4).
- [ ] T036 Update the Feature Ledger `.specify/memory/roadmap.md` (current state + decision log) for row 084 at implement time (quickstart §4).
- [ ] T037 Commit + push on `HOT5/multi-ore-mining` (NO PR per the dispatch convention); CI green on the implement commit — typecheck/lint/test (SC-007).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately
- **Foundational (Phase 2)**: T002 (gate) runs in parallel with T003–T005 (different concerns); T006 depends on T003; T007 depends on T005+T006. T004 must land in the SAME commit series as T003, before or with it (plan note 1 — the one ordering constraint that matters). Phase blocks all user stories.
- **User Stories (Phase 3+)**: both depend on Foundational; US1 then US2 (US2's `tapOreId` touches files US1 edits — model/state/power/schema/store — so they run sequentially, not in parallel)
- **Polish (Phase 5)**: depends on both stories

### User Story Dependencies

- **US1 (P1)**: after Foundational — no dependency on other stories; independently demonstrable MVP
- **US2 (P2)**: after Foundational AND US1 (shared files: `model.ts`, `state.ts`, `power.ts`, `schema.ts`, `store.ts`, `power.test.ts`, `save.storage.test.ts`) — its own tap-target value is additive and independently testable once wired

### Within Each User Story

- Tests (T008–T013, T023–T024) written FIRST and failing before implementation (CI carries the red state — never run locally)
- Model → state seeding → engine functions → save schema → store wiring → UI
- UI tasks (T021/T022/T030) additionally depend on T002 (the `/frontend-design` gate) — no UI edit before the gate result (FR-017)
- Same-file tasks within `power.ts` (T016 → T017 → T018) and `schema.ts` (T019 → T028) are strictly sequential

### Parallel Opportunities

- Foundational: T002 ∥ T003 ∥ T004 ∥ T005 (gate vs. content vs. schema-fix vs. content tests — all different files/concerns)
- US1 tests: T008 ∥ T009 ∥ T010 ∥ T011 ∥ T012 ∥ T013 (six different test files)
- US2 tests: T023 ∥ T024 (two different files)
- T014 (model) and T002-class gate work proceed in parallel across phases

---

## Parallel Example: User Story 1

```bash
# Launch all US1 test updates together (red-first, CI carries them):
Task: "fixtures.ts staffAll → totalDrillsOwned in tests/unit/mining/fixtures.ts"
Task: "fleet rationing/reasons/prices/purchases/recovery in tests/unit/mining/drills.test.ts"
Task: "fuel-critical invariant in tests/unit/mining/power.test.ts"
Task: "legacy v21 load-lossless + round-trip + 8h-cap in tests/unit/mining/save.storage.test.ts"
Task: "drillDig override-scope in tests/unit/mining/coal-research.test.ts"
Task: "overview information content + prohibitions in tests/unit/ui/PowerPanel.test.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 setup → Phase 2 Foundational (incl. T004 commit-series-critical fix and the T002 gate)
2. T008–T022: US1 ships the parallel-mining MVP (fleets, coal-first rationing, overview, reasons)
3. **STOP and VALIDATE** against the US1 Independent Test + quickstart §3 steps 2–6
4. Then US2 deepens manual play; each story leaves the previous green

### Incremental Delivery

1. Foundational → content generalized, save trap fixed, gate decision recorded
2. US1 → parallel tracks demonstrable (the owner's breadth goal — MVP!)
3. US2 → hand-mining breadth on top
4. Polish → gates, real-save proof, ledger, CI green

---

## Notes

- **Binding contracts**: `contracts/multi-fleet-engine.md` (§§1–9) and `contracts/production-overview-ui.md` (§§1–5) are the implement step's spec — allocation formulas, reason taxonomy, override scope, save rules, and UI prohibitions are decided there; do not re-litigate without an owner decision.
- **Do-not-touch list** (contract §8 / plan note 6): `rng.ts`, `save/migrate.ts`, `CURRENT_SAVE_VERSION`, `save/storage.ts` (load boundary — its catch-and-reseed is the SC-005 safety net), `settleGenerators`/`settleLabs`/village settlement, research effects + `CoalResearchPanel` (FR-013), village behavior beyond T022's one-line read (FR-014), any sell/market surface (none exists — FR-006: do not add one), resolver/stages (none on this build).
- **Constitution invariants to hold throughout**: Decimal via the wrapper only (FR-008); no `Math.random()`/`Date.now()` under `src/engine/` (FR-015); no hard-coded ore id in engine/store/UI logic (FR-001 — content refs only); reject paths return the SAME state reference; coal never negative, never sold.
- Tests CI-only per owner policy; commit after each task or logical group; stop at any checkpoint to validate independently.