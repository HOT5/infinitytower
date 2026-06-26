# Tasks: Auto Miner Redesign — Ore Output, Shaft Assignment & Per-Unit Upgrades

**Input**: Design documents from `specs/021-autominer-ore-upgrades/`

**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | quickstart.md ✅

**Organization**: Tasks grouped by user story. US1 (ore output) is the load-bearing slice; US2–US4 layer on top.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete work)
- **[Story]**: Maps to spec.md user story (US1–US4)

---

## Phase 1: Setup

**Purpose**: No new project infrastructure required — this is a modification to an existing codebase. Phase 1 is a no-op; jump straight to Foundational.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Type-system changes that every user story depends on. TypeScript strict mode means these must all compile before any engine or UI work can proceed.

**⚠️ CRITICAL**: Complete all tasks in this phase before starting any user story phase.

- [X] T001 Add `AutoMinerUpgradeDef` interface to `src/content/mining.ts` (new interface, no existing code changed)
- [X] T002 Modify `AutoMinerTier` interface in `src/content/mining.ts`: remove `creditsPerSecond`, add `swingIntervalMs: number`, `pickaxeId: string`, `upgrades: AutoMinerUpgradeDef[]`
- [X] T003 Update authored `autoMiners` array in `src/content/mining.ts`: replace `creditsPerSecond` with `swingIntervalMs` + `pickaxeId` + upgrade defs per `data-model.md §2.3`
- [X] T004 Add 4 validation invariants to `validateMiningContent` in `src/content/mining.ts`: `pickaxeId` refs valid pickaxe, `swingIntervalMs > 0`, `costGrowth > 1`, `maxLevel >= 1`
- [X] T005 [P] Add `OwnedMinerState` interface to `src/engine/model.ts` (new interface: `tierId`, `assignedShaftId`, `upgradeLevels`, `lastSwingMs`)
- [X] T006 Modify `MineState` in `src/engine/model.ts`: remove `autoMinerTierId?: string`, add `ownedMiners: OwnedMinerState[]`
- [X] T007 Add `SerializedOwnedMinerState` interface to `src/engine/save/schema.ts`; modify `SerializedMineState` (replace `autoMinerTierId?: string` → `ownedMiners: SerializedOwnedMinerState[]`); bump `CURRENT_SAVE_VERSION` to 11
- [X] T008 Update `serialize` and `deserializeMine` in `src/engine/save/schema.ts` to handle `ownedMiners[]` (serialize/deserialize each `OwnedMinerState`)
- [X] T009 Add `migrateV10toV11` to `src/engine/save/migrate.ts`: if `mine.autoMinerTierId` present produce single `OwnedMinerState`; else produce `[]`; register at `MIGRATIONS[10]`
- [X] T010 Fix compile errors in `src/state/store.ts` caused by `MineState` type change: update `buyAutoMiner` reducer (push to `ownedMiners[]`), `tick` reducer (remove old `autoMinerTierId` path), `reset` reducer (set `ownedMiners: []`)

**Checkpoint**: `npm run typecheck` passes. `npm run test` passes (existing 239 tests). Ready for user story work.

---

## Phase 3: User Story 1 — Auto Miners Produce Ores (Priority: P1) 🎯 MVP

**Goal**: Auto miners fire swings through `resolve()` and deposit ores into inventory. Online tick wired. Offline catch-up on load. Tests cover the new engine.

**Independent Test**: Own a Crawler Drone assigned to any shaft → wait 30 s without clicking Mine → ore inventory increases. Credits do NOT increase passively.

### Implementation for User Story 1

- [X] T011 [US1] Create `src/engine/autoMiner.ts` with `effectiveSwingIntervalMs(miner, tier) → number` and `effectiveYieldMultiplier(miner, tier) → Decimal` per `data-model.md §5.1–5.2`
- [X] T012 [US1] Add `tickMiner(state, miner, nowMs, content)` to `src/engine/autoMiner.ts`: fires up to 10 `resolve()` calls per miner per tick, folds yields into inventory, advances `lastSwingMs` per `data-model.md §5.3`
- [X] T013 [US1] Add `offlineCatchUpMiner(state, miner, nowMs, content)` to `src/engine/autoMiner.ts`: O(1) formula `completedBreaks = floor(elapsed / intervalMs / avgHitsRequired)`, deposits average yields, 8 h cap per `data-model.md §5.4`
- [X] T014 [US1] Wire `tick` action in `src/state/store.ts`: call `tickMiner` for each entry in `state.mine.ownedMiners`; call `offlineCatchUpMiner` in `loadGame` path (or on first tick after load with large elapsed)
- [X] T015 [US1] Write `tests/unit/autoMiner.test.ts`: seeded single swing (verifies ore deposited), offline catch-up (1 h elapsed → ore > 0), max-online-swing cap (> 10 swings pending → exactly 10 fired), unassigned miner (no ore, no error)
- [X] T016 [US1] Add v10→v11 migration test cases in `tests/unit/save/migration.test.ts`: with `autoMinerTierId: "crawler"` → `ownedMiners[0].tierId === "crawler"`, without → `ownedMiners: []`, credits/ore unchanged

**Checkpoint**: `npm run test` green. A player who buys a Crawler Drone and assigns it to a shaft sees ore accumulate passively. Quickstart Scenario 1 and 6 pass.

---

## Phase 4: User Story 2 — Shaft Assignment (Priority: P2)

**Goal**: Each owned miner can be assigned to any unlocked shaft from the Equipment screen. Unassigned = idle. Assignment persists in save.

**Independent Test**: Assign Crawler to Shaft A → see copper/tin ore increasing. Change assignment to Shaft B → see different ores. Set Unassigned → no ore for 30 s.

### Implementation for User Story 2

- [X] T017 [US2] Add `assignMinerShaft(state, content, minerTierId, shaftId | null) → MiningState` to `src/engine/autoMiner.ts`: validates shaftId is in `unlockedShaftIds`; no-op if not per `data-model.md §5.6`
- [X] T018 [US2] Add `{ type: "assignMinerShaft"; minerTierId: string; shaftId: string | null }` to `Action` union in `src/state/store.ts` and wire reducer calling `assignMinerShaft`
- [X] T019 [US2] Add `assignMinerShaft` tests to `tests/unit/autoMiner.test.ts`: unlocked shaft → success, locked shaft → no-op, null → clears assignment

**Checkpoint**: Shaft assignment dispatches correctly. Quickstart Scenario 2 passes (shaft change switches ore type).

---

## Phase 5: User Story 3 — Auto Miners on Equipment Screen (Priority: P3)

**Goal**: Purchased miners appear on Equipment screen with shaft assignment control and (disabled) upgrade slots.

**⚠️ MANDATORY GATE**: `/frontend-design` MUST be invoked and its output reviewed before T020. No React or CSS code is written before this gate.

**Independent Test**: Buy a Crawler Drone → open Equipment → see Automation section with Crawler card showing shaft selector. No miners owned → section absent.

### Implementation for User Story 3

- [X] T020 [US3] Invoke `/frontend-design` for Equipment screen automation section: shaft-selector card layout, empty-state, miner name/stats display — capture design decision before writing any component code
- [X] T021 [US3] Create `src/ui/components/AutoMinerCard.tsx`: props `miner: OwnedMinerState`, `tier: AutoMinerTier`, `unlockedShafts: ShaftSelectorItem[]`, `credits: Decimal`; renders name, shaft `<select>` (dispatches `assignMinerShaft`), effective interval display; upgrade rows stubbed/disabled (P4 activates them)
- [X] T022 [US3] Update `src/ui/screens/EquipmentScreen.tsx`: add Automation section below pickaxe section, conditional on `ownedMiners.length > 0`, map `state.mine.ownedMiners` to `AutoMinerCard` entries
- [X] T023 [P] [US3] Update `src/ui/screens/ShopScreen.tsx` automation tab: multi-ownership display — "Owned" badge for already-owned tiers, "Buy" for purchasable next tiers, "Locked" only for tiers whose prereq is unmet; update to reflect that multiple tiers can now be owned simultaneously

**Checkpoint**: Quickstart Scenarios 3 and 4 pass. Equipment screen shows Automation section with working shaft selector. Shop correctly shows "Owned" for purchased tiers.

---

## Phase 6: User Story 4 — Per-Miner Upgrades (Priority: P4)

**Goal**: Each owned miner has purchasable Swing Speed and Yield Bonus upgrades, tracked independently per instance.

**Independent Test**: Buy Swing Speed Lv 1 on Crawler → displayed interval decreases → Mining Bot's Swing Speed remains Lv 0. Reach max level → button disabled.

### Implementation for User Story 4

- [X] T024 [US4] Add `buyMinerUpgrade(state, content, minerTierId, upgradeId) → MiningState` to `src/engine/autoMiner.ts`: validates level < maxLevel, deducts `baseCost × costGrowth^currentLevel`, increments level per `data-model.md §5.5`
- [X] T025 [US4] Add `{ type: "buyMinerUpgrade"; minerTierId: string; upgradeId: string }` to `Action` union in `src/state/store.ts` and wire reducer
- [X] T026 [US4] Activate upgrade rows in `src/ui/components/AutoMinerCard.tsx`: show upgrade name, current level, next-level cost, Buy button (disabled at max or insufficient credits); effective interval and yield multiplier update reactively on upgrade purchase
- [X] T027 [US4] Add upgrade tests to `tests/unit/autoMiner.test.ts`: cost deduction (correct geometric scaling), level increment, max-level guard (no-op), insufficient-credits guard (no-op), cross-miner isolation (crawler upgrade doesn't affect bot)

**Checkpoint**: Quickstart Scenario 5 passes. Upgrade purchase works, costs scale correctly, levels persist in save.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Quality gates, debt resolution, documentation.

- [X] T028 Run `/ponytail-debt` over all changed files; resolve every `ponytail:` comment introduced in this feature or promote to tracked TODO with justification
- [X] T029 Run full quality gate: `npm run typecheck && npm run lint && npm run test` — all green, test count ≥ 255 (239 existing + ~16 new)
- [X] T030 Run Quickstart validation manually in browser: all 7 scenarios from `quickstart.md` pass
- [X] T031 Update Feature Ledger at `.specify/memory/roadmap.md`: mark M-014 as Implemented, update Current State Snapshot, bump save schema version note to v11
- [X] T032 Update `claude-mem` via `memory_add`: record decisions (pickaxeId ref pattern, O(1) catch-up formula, yield-bonus outside resolver), gotchas (MineState breaking change in strict TS), and completion status for all 4 user stories

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 2)**: No dependencies — start immediately. Blocks ALL subsequent work.
- **US1 (Phase 3)**: Depends on Phase 2 complete. No other story dependency.
- **US2 (Phase 4)**: Depends on Phase 2 + T011 (`autoMiner.ts` file exists). Can overlap with T015/T016.
- **US3 (Phase 5)**: Depends on Phase 2 + US2 complete (shaft assignment must work for the selector). Requires `/frontend-design` gate (T020) before T021–T023.
- **US4 (Phase 6)**: Depends on US3 complete (`AutoMinerCard.tsx` exists, upgrade rows to activate).
- **Polish (Phase 7)**: Depends on all desired user stories complete.

### User Story Dependencies (summary)

```
Phase 2 (Foundational)
  └─► Phase 3 (US1 — ore output) ──────────┐
        └─► Phase 4 (US2 — shaft assign)    │
              └─► Phase 5 (US3 — equip UI)  │ (all feed into Polish)
                    └─► Phase 6 (US4 — upg) │
                                             ▼
                                        Phase 7 (Polish)
```

### Parallel Opportunities

- T001–T004 (content) can be done before T005–T010 (model/schema) — content compiles independently.
- T005 and T009 are independent of each other (different files: model.ts vs migrate.ts).
- T011, T012, T013 within US1 can be developed together in `autoMiner.ts` before wiring T014.
- T015, T016 (tests) are independent of T014 (store wiring) and can be written in parallel.
- T023 (Shop UI) is independent of T021/T022 (Equipment UI) — different screen files.
- T028 (ponytail-debt) and T029 (quality gate) can run in parallel.

---

## Parallel Execution Examples

### Phase 2 Foundational (two-track)

```
Track A: src/content/mining.ts
  T001 → T002 → T003 → T004

Track B: src/engine/model.ts + save/
  T005 → T006 → T007 → T008 → T009

Both tracks feed into:
  T010 (store compile fix — needs both tracks complete)
```

### Phase 3 US1

```
Parallel (different files, no dep):
  T011 → T012 → T013  (autoMiner.ts functions)
  T015 → T016         (test files)

Sequential (needs T011–T013):
  T014 (store wiring — needs autoMiner.ts functions defined)
```

### Phase 5 US3

```
Sequential gate:
  T020 (/frontend-design) FIRST

Then parallel:
  T021 (AutoMinerCard component)
  T023 (ShopScreen update — different file)

Sequential (needs T021):
  T022 (EquipmentScreen adds AutoMinerCard)
```

---

## Implementation Strategy

### MVP (User Story 1 only — P1)

1. Complete Phase 2: Foundational (T001–T010)
2. Complete Phase 3: US1 — ore output (T011–T016)
3. **STOP and VALIDATE**: Quickstart Scenarios 1 and 6; `npm run test` green
4. Ship: Auto miners produce ores. Credits-per-second model gone.

### Incremental Delivery

1. Foundation (T001–T010) → typecheck passes
2. US1 (T011–T016) → auto miners produce ores ✓
3. US2 (T017–T019) → shaft targeting ✓
4. US3 (T020–T023) → equipment screen ✓ ← requires /frontend-design gate first
5. US4 (T024–T027) → per-miner upgrades ✓
6. Polish (T028–T032) → all gates cleared

---

## Notes

- [P] tasks = different files, no dependency on same-phase incomplete tasks
- US labels map directly to spec.md user story priorities
- T020 (`/frontend-design` gate) is a hard prerequisite for T021–T023 — do not skip
- Every task in autoMiner.ts (T011–T013, T017, T024) is a pure function — testable without store or UI
- Save version 10→11: T007–T009 must all land in the same commit to prevent a partial schema/migration mismatch on load
- Run `npm run typecheck` after T010 before proceeding to user story phases
