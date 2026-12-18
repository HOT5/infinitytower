---

description: "Task list for feature 029 — M-012 Smelting: furnace queue, single-metal bars, v16→v17 migration"
---

# Tasks: Smelting — furnace queue, bars from raw ore

**Input**: Design documents from `specs/029-smelting/` (spec.md, plan.md, research.md R1–R12, data-model.md §1–§4 + tuning table, contracts/furnace-engine.md §1–§7, contracts/save-migration-v17.md §1–§4, quickstart.md)

**Tests**: Requested via the TDD-style implement step and mapped in quickstart.md — test tasks below encode the quickstart test table and contract scenarios. **CI-only** (owner policy — never run vitest locally in a worker; local gates are `npm run typecheck` + `npm run lint`; GitHub Actions runs `npm test` on the PR push).

**Organization**: Tasks are grouped by user story. US1 (P1, queue → bars + v17 migration) is the foundation; US2 (P1, sell bars) closes the economy loop; US3 (P2, furnace upgrade) is additive. A single Sonnet-tier implementer (Principle IX) runs them in priority order; one worker owns the whole diff and its PR.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 map to spec.md user stories
- Exact file paths in every description
- **UI gate**: tasks marked `⚠ XII` require the `/frontend-design` skill to have run first (Constitution XII, research R11). Engine/content/store tasks skip the gate.

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [x] T001 Confirm branch `029-smelting` is checked out (stacked on `028-tool-rework` head `c374902` per the stacked-branch rule — do NOT rebase onto main; PR #38 stays untouched), at `9166dcc` or later (`git fetch --all --prune`), working tree clean; then `npm install` once if `node_modules` is absent (npm — NEVER pnpm; if a worker install stalls on pnpm, use `npm install` and continue, do not restart the worker).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution XII gate — no ⚠ XII task may start before it.

**⚠️ CRITICAL**: Constitution XII / research R11 — `/frontend-design` MUST run BEFORE any edit to `src/ui/screens/FurnaceScreen.tsx`, `src/ui/App.tsx`, or `src/ui/styles.css` (tasks marked ⚠ XII: T012–T014, T018, T022).

**⚠️ CRITICAL**: The ponytail skill (full) MUST be engaged for EVERY code task (Principle X) — no implementation task starts unless it is active; `/ponytail-debt` runs and is resolved in Phase 6 (T026, quality gate #6).

- [x] T002 Run the `/frontend-design` skill gate for the furnace-screen surfaces: furnace header (level + effects, next-rung cost + Upgrade button), queue rows (progress + remaining time), recipe rows (affordability + Queue button), bar inventory rows + Sell all. Design input is the contract in contracts/furnace-engine.md §7 plus the existing screen art direction (one-screen-per-concern nav, sketch-card/panel conventions) — engine/content tasks are unaffected by this gate.

**Checkpoint**: Gate cleared — the ⚠ XII tasks are unblocked. Implementation routes to a Sonnet-tier worker in its workspace (Principle IX); the worker owns the whole diff and its PR.

---

## Phase 3: User Story 1 — Smelt raw ore into bars (Priority: P1) 🎯 MVP

**Goal**: The player queues a single-metal smelting recipe — input ore consumed at queue time (FR-001); batches complete deterministically from elapsed engine time, including offline catch-up in bounded steps (FR-002/SC-001/SC-002); completed bars land in a bar inventory distinct from the mining inventory and never touching the backpack (FR-003); queue capacity is level-bounded and rejects without consuming (FR-006); recipes are declarative single-metal content (FR-007/FR-008); v16→v17 migration seeds furnace + bars with zero delta to existing progress (FR-009/SC-004).

**Independent Test**: With copper ore in stock, queue a copper batch; ore disappears, a running batch with a visible duration appears; after the authored duration passes (simulated or real), copper bars appear in the inventory. Queue a batch, leave, return — the batch is complete and the bars are there. A v16 fixture save loads: furnace seeded level 0, empty queue, zero bars, everything else byte-equal (SC-004).

### Tests for User Story 1

> **NOTE: CI-only per owner policy — tests are authored alongside the implementation (fail-first is not locally observable); they MUST be written before the story is reported complete.**

- [x] T003 [P] [US1] Create `tests/unit/mining/furnace.test.ts` per the quickstart table: queueBatch accept/reject — unknown recipe, short stock, capacity full (FR-001/FR-006, US1 sc.1/3/5, SC-006); completion at authored duration with simulated `nowMs` (US1 sc.2, SC-001); offline catch-up — queue 3 batches, jump `nowMs` past all durations, one `settleFurnace` pass credits all bars, none lost or duplicated (US1 sc.4, SC-002); clock regression no-op; bars never touch the backpack (FR-003). CI-only. Depends on T001 (authorable in parallel with T010; must land with it).
- [x] T004 [P] [US1] Create `tests/unit/mining/save-migration-v17.test.ts` with the 6 scenarios verbatim per contracts/save-migration-v17.md §4 (v16 fixture → v17 byte-equal + seeded furnace/bars, SC-004; v15 chain v15→v16→v17 survival; corrupt `mine.furnace` seeds/clamps/drops with warns; corrupt `mine.bars` drops keys with warns; v17 round-trip with a running batch + huge-exponent Decimals lossless; migrate idempotence on v17), established vitest fixture pattern of the existing `tests/unit/mining/` suites. CI-only. Author alongside T008 (migration API shape); must land with it.

### Implementation for User Story 1

- [x] T005 [P] [US1] Content in `src/content/mining.ts` per data-model.md §1: (a) add the three interfaces per data-model.md §1.1 — `SmeltRecipeDef`, `BarDef`, `FurnaceLevelDef` — with every field constraint exactly per data-model.md §1.1 (`SmeltRecipeDef.inputQty`/`SmeltRecipeDef.outputQty` Decimal > 0, `SmeltRecipeDef.durationMs` > 0 finite, `BarDef.sellPrice` Decimal > 0, `FurnaceLevelDef.queueCapacity` integer ≥ 1, `FurnaceLevelDef.speedFactor` Decimal ∈ (0, 1], `FurnaceLevelDef.upgradeCost` = 0 ONLY on the first entry, later rungs > 0); (b) `MiningContent` gains `bars`/`smeltRecipes`/`furnaceLevels` per data-model.md §1.2 (≥ 1 entry each; ordered = UI display order); (c) initial tuning exactly per data-model.md §1.3 (7 bars / 7 recipes / 3 rungs — retunable without engine changes, FR-007/SC-005; the `furnaceLevels` ladder tuning serves US3 but ships here — one content edit). Native `number` only for bounded values (`durationMs`/`startMs`/`queueCapacity`/`level` — research R9); everything else Decimal (FR-011). Depends on T001.
- [x] T006 [P] [US1] State model in `src/engine/model.ts` + `src/engine/state.ts` per data-model.md §2: add `QueuedBatch` + `FurnaceState` interfaces (constraints per data-model.md §2 — `QueuedBatch.uid` = `${recipeId}-${queueSeq}`, `QueuedBatch.startMs`/`QueuedBatch.durationMs` native number time anchors R9, `FurnaceState.level` index into `content.furnaceLevels`); `MineState.furnace?: FurnaceState` OPTIONAL (graceful-default precedent, research R8) + `MineState.bars: Record<string, Decimal>` required (keyed per `BarDef.id`, research R3 — never the mining backpack; the ore-only channel-key invariant stays untouched); `createInitialMiningState` in `src/engine/state.ts` seeds `{ level: 0, queue: [] }` + `{}` (R8). Invariants per data-model.md §2 (queue ≤ capacity at every queue action; `recipeId` ∈ `smeltRecipes`; `level` ∈ [0, len−1]; `bars` keys ⊆ `BarDef.id` — enforced by reducers/deserialize, not the validator). Parallel with T005/T007 (different files). Depends on T001.
- [x] T007 [P] [US1] Save schema in `src/engine/save/schema.ts`: `CURRENT_SAVE_VERSION` 16 → 17; `SerializedMineState` gains `furnace?` `{ level: number; queue: Array<{ uid: string; recipeId: string; startMs: number; durationMs: number }> }` and `bars?: Record<string, string>` per data-model.md §3; `serialize` writes both fields explicitly (Decimals → strings via `serializeDecimalMap` — never spread raw state into JSON, the 024 ownedMiners lesson); `deserializeMine` seeds/degrades gracefully exactly per contracts/save-migration-v17.md §3 (furnace missing/malformed → `{ level: 0, queue: [] }` + warn; malformed queue entries dropped + warn; unknown `recipeId` dropped at load + warn; `level` out of range → clamp 0 + warn; `bars` missing/malformed → `{}` + warn; non-finite values drop the key + warn; unknown bar keys dropped; NEVER throws, never wipes the save — FR-009). Parallel with T005/T006 (different file). Depends on T001.
- [x] T008 [US1] Implement `migrateV16toV17` in `src/engine/save/migrate.ts` — binding algorithm exactly per contracts/save-migration-v17.md §2 (guard `env.version !== 16` → throw; seed `mine.furnace` `{ level: 0, queue: [] }` when not a plain object; seed `mine.bars` `{}` when not a plain object; everything else rides the spreads 1:1 — zero transformation, SC-004; return `{ version: 17, savedAt, state }`); register `MIGRATIONS[16]` — the walker chains every older save through it, so no existing migration function is edited (research R12). Depends on T006, T007.
- [x] T009 [US1] Content validator in `src/content/mining.ts` (`validateMiningContent`) per data-model.md §4 invariants 1–4: bars ≥ 1 entry, ids unique lowercase kebab, `sellPrice > 0`; smeltRecipes ≥ 1 entry, ids unique, `inputOreId` ∈ `oreTypes`, `outputBarId` ∈ `bars`, `inputQty`/`outputQty` > 0, `durationMs` > 0 finite; SC-003 margin — for every recipe `bar.sellPrice × outputQty > inputQty × ore.sellPriceMax` (ore valued at band MAX, research R9); furnaceLevels ≥ 1 entry, ids unique, first rung `upgradeCost = 0`, later rungs > 0 ascending, `queueCapacity` integer ≥ 1, `speedFactor` ∈ (0, 1]. Invariant 5 (no multi-input shape) holds by construction — FR-008. Existing invariants + the ore-only channel-key completeness invariant UNCHANGED (research R3). Dev builds throw, prod logs (existing pattern). Depends on T005 (same file, sequential).
- [x] T010 [P] [US1] Engine core — create `src/engine/furnace.ts` (new, small) per contracts/furnace-engine.md §1–§3: derived helpers (§1: `furnaceLevelDef` clamp never throws, `furnaceCapacity`, `furnaceSpeedFactor`, `isRunning`/`isComplete`/`progressFraction`/`remainingMs`, `queueCapacity`); `settleFurnace` (§2 — ONE pass: complete every `isComplete` batch adding `outputQty` bars to `mine.bars` with NO capacity clamp FR-003, then start pending head-first while running < capacity; return the SAME state reference when nothing changed); `queueBatch` (§3 — unknown recipe → same reference; capacity gate FR-006 counts the WHOLE queue → reject consuming nothing; stock check exact; consume `inputQty`, append `{ uid, recipeId, startMs: 0, durationMs: round(recipe.durationMs × furnaceSpeedFactor(currentLevel)) }` frozen at queue time R6). ALL PURE: no `Date.now()`, no `Math.random()`, no I/O — `nowMs` is an engine input (Constitution IV); same-reference reject convention. `sellBars` (§4) and `upgradeFurnace` (§5) land in their story phases (T016/T020 — same file, sequential). Depends on T005, T006.
- [x] T011 [US1] Store + storage wiring in `src/state/store.ts` and `src/engine/save/storage.ts` per contracts/furnace-engine.md §6 (US1 slice): actions `{ type: "queueBatch"; recipeId: string }` — `nowMs: Date.now()` is the ONLY clock read (store layer) and the seq is store-supplied per the contracts §3 binding (engine never reads the clock); the existing `tick` dispatch gains ONE line `next = settleFurnace(next, content, action.nowMs)` (no new rAF loop, no new timer); `loadGame` + `importSave` in `storage.ts` gain ONE `settleFurnace` call after the miner catch-up loop (offline credit — one pass suffices, research R5); optional `bars` admin grant kind (dev convenience, mirrors the ore grant — same-reference reject on unknown bar id). Depends on T006, T010.
- [x] T012 ⚠ XII [US1] Create `src/ui/screens/FurnaceScreen.tsx` per contracts/furnace-engine.md §7 (US1 surface): queue section — one row per batch (recipe name, bar output, progress bar via `progressFraction`, remaining time via `remainingMs` human-formatted; pending rows show a waiting state); recipes section — one row per `smeltRecipes` entry (input ore icon + qty held vs needed, duration, Queue button disabled + missing-ore reason when stock short — FR-012/US1 sc.3); read-only furnace header (level name, capacity + speed effect). `formatInt` for quantities; existing `OreIcon`/`icons.tsx` conventions; no new icon library. Requires T002 (⚠ XII gate). Depends on T011.
- [x] T013 ⚠ XII [US1] Add the sixth nav entry "Furnace" in `src/ui/App.tsx` per contracts/furnace-engine.md §7: `NavScreen` union + `NAV_ENTRIES` + screen switch rendering `FurnaceScreen`. Requires T002 (⚠ XII gate). Depends on T012 (imports the screen).
- [x] T014 ⚠ XII [P] [US1] Furnace styles in `src/ui/styles.css` per the `/frontend-design` gate output from T002 (queue rows, progress bar, recipe rows, disabled-vs-enabled states). Requires T002. Parallel with T012/T013 (different file).

**Checkpoint**: MVP — fresh game queues copper ore → ~60 s batch → copper bars in the bar inventory; queue rejects at capacity consuming nothing; offline batches credit on return; v16 saves load seeded with zero delta (SC-001/SC-002/SC-004/SC-006 asserted by CI via T003/T004 + quickstart manual scenarios 1, 4, 5).

---

## Phase 4: User Story 2 — Bars are worth more than raw ore (Priority: P1)

**Goal**: Completed bars sell for credits at a fixed authored price strictly above the input ore's market value (FR-004/SC-003 — content side enforced by the T009 validator margin rule); the player sells all bars with one control (FR-012); selling with zero bars consumes nothing (US2 sc.3).

**Independent Test**: Sell a batch's bars; compare the credits earned against selling the same input ore at market prices — the bars earn strictly more. With zero bars the sell control is unavailable and nothing is consumed.

### Tests for User Story 2

> **NOTE: CI-only per owner policy — authored alongside the implementation, never run locally.**

- [x] T015 [P] [US2] Create `tests/unit/mining/sell-bars.test.ts` per the quickstart table: `sellBars` credits gained equal Σ bars × `sellPrice` and zeroes every authored bar; zero bars → SAME-reference no-op, nothing consumed (US2 sc.3); per recipe the bars' value is strictly > the input ore's value at band MAX (SC-003, US2 sc.2 — content-level assertion against the data-model.md §1.3 tuning table). CI-only. Depends on T001 (authorable in parallel with T016; must land with it).

### Implementation for User Story 2

- [x] T016 [US2] Add pure `sellBars(state, content)` to `src/engine/furnace.ts` per contracts/furnace-engine.md §4: total = Σ `mine.bars[barId] × bar.sellPrice` over `content.bars` (Decimal — FR-011); `total ≤ 0` → return the SAME reference (US2 sc.3); else `credits += total` and `bars` cleared to `d(0)` for EVERY authored bar (the `sellAll` all-channels pattern); no settle dependency (fixed price — research R4). Depends on T010 (same file, sequential); after T015 is authored per the TDD-style flow.
- [x] T017 [US2] Store action `sellBars` in `src/state/store.ts` (clock-free) delegating to T016. Depends on T016, T011 (same file, sequential).
- [x] T018 ⚠ XII [US2] Add the bars section to `src/ui/screens/FurnaceScreen.tsx` per contracts/furnace-engine.md §7: one row per authored bar with balance > 0 (or all rows — design decision at the gate), balance + per-bar value, **Sell all** button disabled at zero bars (US2 sc.3, FR-004/FR-012). Requires T002 (⚠ XII gate). Depends on T017.

**Checkpoint**: US1 + US2 both hold — bars sell for strictly more credits than the same batch's ore at market (SC-003 via CI T015 + validator T009 + manual scenario 2); Sell all zeroes every bar.

---

## Phase 5: User Story 3 — Upgrade the furnace (Priority: P2)

**Goal**: The player spends credits to climb the authored 3-rung ladder (FR-005): each rung's capacity + speed effects apply to newly queued batches immediately; the current level and next rung's cost/effects are visible (FR-012); unaffordable upgrades consume nothing (US3 sc.2).

**Independent Test**: With sufficient resources, upgrade the furnace; the queue's capacity/effect changes as authored; with insufficient resources, nothing is consumed and the upgrade is visibly unavailable.

### Tests for User Story 3

> **NOTE: CI-only per owner policy — authored alongside the implementation, never run locally.**

- [x] T019 [P] [US3] Extend `tests/unit/mining/furnace.test.ts` with the upgrade cases per contracts/furnace-engine.md §5: at last rung → same reference; unaffordable → same reference, nothing consumed (US3 sc.2); affordable → `credits −= cost`, `level += 1`, a NEWLY queued batch gets the new `speedFactor` duration and the new capacity admits more queued batches (US3 sc.1, FR-005/FR-006, SC-006); running batches keep their frozen `durationMs` (research R6). CI-only. Depends on T003 (same file; author alongside T020).

### Implementation for User Story 3

- [x] T020 [US3] Add pure `upgradeFurnace(state, content)` to `src/engine/furnace.ts` per contracts/furnace-engine.md §5: absent furnace → treat level 0; at last rung → same reference; `credits < furnaceLevels[level + 1].upgradeCost` → same reference (US3 sc.2); else `credits −= cost`, `level += 1` — running batches keep their frozen `durationMs` (research R6), new effects apply to queueing immediately (US3 sc.1). Depends on T016 (same file, sequential).
- [x] T021 [US3] Store action `upgradeFurnace` in `src/state/store.ts` (clock-free) delegating to T020. Depends on T020, T017 (same file, sequential).
- [x] T022 ⚠ XII [US3] Extend the furnace header in `src/ui/screens/FurnaceScreen.tsx` per contracts/furnace-engine.md §7 (US3): next rung's cost + effects, Upgrade button (disabled + reason when unaffordable or at max rung — US3 sc.2), current level + next-level effects visible (US3 sc.3, FR-005/FR-012). Requires T002 (⚠ XII gate). Depends on T021.

**Checkpoint**: All three stories functional — upgrade ladder live (500 → Improved: capacity 2, speed 0.8; 5 000 → Industrial: capacity 3, speed 0.65); unaffordable upgrade consumes nothing (SC-006 via CI T019 + manual scenario 3).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Ledger, test suites, debt sweep, scope audit, ship flow.

- [x] T023 [P] Update the Feature Ledger `.specify/memory/roadmap.md`: row M-012 → ✅ Implemented (quality gate #4; Principle VIII retired — no claude-mem, Constitution v3.0.0).
- [x] T024 [P] Create or extend `tests/unit/content/mining-content.test.ts` with the data-model.md §4 validator invariants per the quickstart table: bars/recipe unknown channel refs, non-positive qty/duration, ladder bounds (first rung cost 0, later > 0 ascending, `queueCapacity` integer ≥ 1, `speedFactor` ∈ (0, 1]), SC-003 margin rejection. CI-only. Depends on T009.
- [x] T025 [P] Create `tests/unit/ui/FurnaceScreen.test.tsx` per the quickstart table: nav entry renders the screen; queue rows show progress + remaining; recipe affordability disables Queue; Sell all disabled at zero bars; Upgrade disabled when unaffordable (FR-012, US2 sc.3, US3 sc.2). CI-only. Depends on T012, T018, T022.
- [x] T026 Run `/ponytail-debt` over all files changed by this feature; resolve and remove every introduced `ponytail:` comment or promote it to a tracked TODO (quality gate #6, Principle X).
- [x] T027 Verify the scope gates: `git diff --stat` shows changes ONLY in the plan's file set (`src/content/mining.ts`, `src/engine/{model,state,furnace}.ts`, `src/engine/save/{schema,migrate,storage}.ts`, `src/state/store.ts`, `src/ui/App.tsx`, `src/ui/screens/FurnaceScreen.tsx`, `src/ui/styles.css`, the test files above, the ledger) — no new dependencies, no resolver fork; `npm run typecheck` and `npm run lint` green locally (quality gate #2, local half — tests are CI-only). Depends on T023–T026.
- [ ] T028 Commit on `029-smelting` (message style `tasks(029)`/`feat(029)`; the mandatory after-implement hook `speckit.git.commit-push` commits/pushes), then watch CI: GitHub Actions must run `npm test` green including the new suites (quality gate #2 CI half). **The implement step creates the PR (pre-approved in this Linear flow; merge ONLY on explicit owner request)**, owns it until ready to merge (watch checks + reviews, fix what fails or is asked), comments the PR link on Linear HOT-11 (PR created = in review per the owner Linear rule), and hands off to the coordinator chat so the next roadmap row can start. Never two tasks at once. Depends on T027.
  - Owner decision 2026-12-18: this PR's CI red is accepted — the sole failure is the inherited ore-icon snapshot test (base 028-tool-rework / PR #38 identical; never green since 027 shipped it). T028's CI-green criterion is owner-waived for this PR; the proven two-line fix (HOT-11 comment) lands centrally as a separate future task.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend-design gate) — after T001; **blocks every ⚠ XII task** (T012–T014, T018, T022).
- **US1 (Phase 3)**: after T001 — T003/T004 authored in parallel; T005 ∥ T006 ∥ T007; T008 after T006 + T007; T009 after T005; T010 after T005 + T006; T011 after T010; T012 after T011 + T002; T013 after T012; T014 ∥ after T002.
- **US2 (Phase 4)**: after US1 engine (T010) + content (T005) — T015 authored in parallel; T016 → T017; T018 after T017 + T002.
- **US3 (Phase 5)**: after T016 (same-file sequential) — T019 authored in parallel; T020 → T021; T022 after T021 + T002.
- **Polish (Phase 6)**: after all stories — T023 ∥ T024 ∥ T025; T026; T027; T028 last.

### User Story Dependencies

- **US1**: foundation — content model (T005), state model (T006), engine core (T010) are consumed by US2/US3; the v17 migration (T008) is part of US1 per SC-004.
- **US2**: needs US1's content (T005) + `furnace.ts` (T010); independently testable once `sellBars` + the bars UI land.
- **US3**: needs US1's content (T005) and the same-file `furnace.ts` state after T016; additive — SC-001/SC-002 hold without it (Constitution VI).

### Within Each User Story

- TDD-style: implementation first where the API must exist to type the test, tests authored in the same increment — CI-only means fail-first is not locally observable; every story's tests land before the story is reported complete.
- Content/state before engine reducers before store wiring before UI.

### Parallel Opportunities

- T005 ∥ T006 ∥ T007 (content vs model/state vs save schema — different files); T003 ∥ T010 (tests vs engine core); T014 ∥ T012/T013; T015 ∥ T016; T023 ∥ T024 ∥ T025.
- A single worker implements strictly in dependency order; the [P] pairs only matter if the work is split.

---

## Implementation Strategy

### MVP First (US1, Phases 1–3)

1. T001 setup; T002 `/frontend-design` gate (unblocks ⚠ XII only — engine/content work may proceed).
2. T005/T006/T007 content + state + save schema → T008 migration; T009 validator; T010 engine core; T011 store wiring.
3. **STOP and VALIDATE**: SC-001/SC-002/SC-004 — quickstart manual scenarios 1, 4, 5 + CI via T003/T004.

### Incremental Delivery

4. US2: T016/T017 `sellBars` + store → T018 UI → SC-003 asserted (CI T015 + manual scenario 2).
5. US3: T020/T021 `upgradeFurnace` + store → T022 UI → SC-006 (CI T019 + manual scenario 3).
6. Polish: T023–T028 — ledger, validator + UI test suites, debt sweep, scope audit, commit + CI, PR.

---

## Notes

- **Owner decisions are baked in** (spec.md, item 27 / HOT-11): time-based furnace queue + upgradeable furnace; single-metal bars only (alloys → M-024 refinery tier); no fuel mechanic; ore consumed at queue time. Do NOT re-litigate.
- **Constraints**: stacked branch (`029-smelting` from `028-tool-rework` head `c374902`; PR #38 untouched; NO rebase onto main); npm, never pnpm; tests CI-only (local gates typecheck + lint); ponytail skill full for ALL code tasks (Principle X) with `/ponytail-debt` after implementation (T026); `/frontend-design` before any ⚠ XII task (Principle XII); no new dependencies (plan: ponytail rung 4); implementation routes to a Sonnet-tier worker in its workspace (Principle IX) — one worker owns the whole diff and its PR.
- **Numbers are first-pass tuning** (data-model.md §1.3): the implement step may retune recipes/bars/ladder without engine changes (FR-007/SC-005) — validator bounds (data-model.md §4) are the hard rules.
- **No retired requirements**: claude-mem RETIRED (Constitution v3.0.0) — no memory-capture task; the Feature Ledger (T023) replaces it.
- **Linear flow**: HOT-11 is the smelting issue; a created PR = in review (Linear has no review status) — comment the PR link on HOT-11 (T028); merge ONLY on explicit owner request.
- **UI validation policy**: programmatic checks FIRST (owner rule); screenshots only as a last resort via a fresh-context subagent — at most two (before/after), text verdict only; more → ask the owner.
- Check off each task in this file as it completes; docs commit style `docs(029)`.