---
description: "Task list for Robot Backpack (024)"
---

# Tasks: Robot Backpack

**Input**: Design documents from `/specs/024-robot-backpack/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/save-migration.md, contracts/ui-states.md, quickstart.md

**Tests**: Included per spec (SC-001…SC-005). **CI-only** per owner policy — no task instructs a local test run. Local verification is typecheck + lint (+ build); behavioural verification is via CI.

**Organization**: Tasks grouped by user story so each can be implemented and tested independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths included in descriptions

## Path Conventions

Single project: `src/`, `tests/` at repository root (web app, four-layer architecture).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Branch + feature-pointer hygiene before any code. Completed by the cancelled 2026-12-17 run; verified on retry.

- [x] T001 Confirm working on branch `HOT5/feat-robot-backpack`, up to date with `origin/main` (branch already created by speckit.git.create-branch; retry verified zero commits beyond main and main unmoved — no reset/rebase needed)
- [x] T002 [P] Update `.specify/feature.json` → `{ "feature_directory": "specs/024-robot-backpack" }` (already pointed by the cancelled run; uncommitted)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Content schema widening, state field, save v12→v13 bump + migration, version markers. **⚠️ CRITICAL**: no user-story work until this phase is complete — the model/schema changes make typecheck red at every `OwnedMinerState` construction site until T006/T009 land.

- [x] T003 [P] Add `baseBackpackCapacity: Decimal` (required) to `AutoMinerTier` and author values for all 4 tiers — crawler 50, mining-bot 150, industrial 400, quantum 1000 (data-model.md §2) — in `src/content/mining.ts`
- [x] T004 [P] Widen `AutoMinerUpgradeDef` in `src/content/mining.ts`: `upgradeType` union += `"backpack"`; add optional `capacityPerLevel?: Decimal` (required and > 0 iff `upgradeType === "backpack"`; `effectPerLevel` stays required, authored 0 and unread for backpack rows — research §R3). Extend `validateMiningContent` section (15): `baseBackpackCapacity > 0` per tier; backpack-type upgrades must carry `capacityPerLevel > 0`
- [x] T005 [P] Add `inventory: Record<string, Decimal>` to `OwnedMinerState` in `src/engine/model.ts` (per-ore-type carried amounts; absent key = zero; data-model.md §1)
- [x] T006 Bump `CURRENT_SAVE_VERSION` 12 → 13; add `inventory?: Record<string, string>` to `SerializedOwnedMinerState`; map owned miners **explicitly** in `serialize` (`{ ...m }` spread would leak Decimal objects — research §R6, contract §2); parse `inventory` in `deserializeOwnedMiner` via `deserializeDecimalMap` in try/catch → malformed/missing defaults `{}` (+ `console.warn` on malformed), never throws — in `src/engine/save/schema.ts`
- [x] T007 Implement `migrateV12toV13` (seed `inventory: {}` per owned miner unless a plain-object map is already present) and register `12: migrateV12toV13` in `MIGRATIONS` per `contracts/save-migration.md` §3 — in `src/engine/save/migrate.ts`
- [x] T008 [P] Bump the kept-in-sync `VERSION` constant 12 → 13 in `src/engine/state.ts`
- [x] T009 [P] Seed `inventory: {}` on the new `OwnedMinerState` in the `buyAutoMiner` reducer in `src/state/store.ts` (FR-013 — new robots start empty)

**Checkpoint**: Foundation ready — typecheck green across all construction sites; robot backpack field, content schema, migration, and version markers in place.

---

## Phase 3: User Story 1 — Robot fills its own backpack and stops when full (Priority: P1) 🎯 MVP

**Goal**: Robot mining deposits into `miner.inventory` (clamped), never the player backpack (FR-006); a full robot backpack blocks swings before `resolve()` (no vein, no RNG, `lastSwingMs` put — FR-005); the card shows the fill level.

**Independent Test**: Assign a robot to a shaft, let it mine until its backpack is full, verify it stops producing (vein and RNG untouched) while the card's fill reads at capacity; free capacity → resumes without re-assignment.

### Tests for User Story 1 (CI only) ⚠️

- [x] T010 [P] [US1] Rewrite robot-facing tests in `tests/unit/autoMiner.test.ts`: `crawlerMiner` fixture seeds `inventory: {}`; tick deposits into `miner.inventory` with `state.mine.inventory` unchanged (US1 scenario 1); full robot backpack blocks tick — same `state` reference, RNG counter put, `lastSwingMs` put (US1 scenario 2); capacity freed → resumes next tick (US1 scenario 3); player backpack full does NOT block robot mining (FR-006); offline catch-up deposits into robot backpack, full → `lastSwingMs` put, partial → clamped with excess cut (US1 scenario 4, SC-001)
- [x] T011 [P] [US1] Unit test `effectiveBackpackCapacity` in `tests/unit/autoMiner.test.ts`: base at level 0; base + `capacityPerLevel` × level after backpack-upgrade levels (data-model.md §3)

### Implementation for User Story 1

- [x] T012 Add pure `effectiveBackpackCapacity(miner, tier): Decimal` beside the existing `effective*` helpers in `src/engine/autoMiner.ts`
- [x] T013 Swap `tickMiner` in `src/engine/autoMiner.ts`: per-iteration guard reads robot headroom (`backpackHeadroom(minerCapacity, minerInventory)`), deposits route into a local `minerInventory` via `depositUpToCapacity` (yieldMul-before-clamp kept), returned `miner` carries `{ inventory, lastSwingMs: lastSwingMs + taken × intervalMs }`; `state.mine.inventory` untouched (research §R5)
- [x] T014 Swap `offlineCatchUpMiner` in `src/engine/autoMiner.ts`: full robot backpack → early return with `lastSwingMs` put; partial → O(1) formula clamped into the robot backpack via `depositUpToCapacity`; formula for `lastSwingMs` unchanged (023 semantics mirrored)
- [x] T015 Run `/frontend-design` gate BEFORE any `AutoMinerCard` edit (Constitution XII; `contracts/ui-states.md` §1–2 binds states/data; Charcoal Forge tokens from 022)
- [x] T016 [P] [US1] Add fill readout to `src/ui/components/AutoMinerCard.tsx`: `Backpack {carried} / {capacity}` via `formatInt`, `role="progressbar"` + aria values, non-colour-only indicator, full/blocked hint row (contracts/ui-states.md §2; FR-010; derived values only — FR-014)

**Checkpoint**: US1 functional and independently testable. Robots no longer compete with the player backpack for space.

---

## Phase 4: User Story 2 — Manual Collect into the player backpack (Priority: P1)

**Goal**: A Collect button per robot card transfers carried ore into the player backpack, clamped by player headroom; excess stays in the robot backpack; conservation exact (FR-007/FR-008, SC-002).

**Independent Test**: Fill a robot's backpack partially, press Collect with ample player space → robot empties, player gains exactly that ore; repeat with a nearly-full player backpack → player fills to capacity, robot keeps the remainder.

### Tests for User Story 2 (CI only) ⚠️

- [x] T017 [P] [US2] Unit tests for `collectMinerOre` in `tests/unit/autoMiner.test.ts`: full transfer with ample headroom (robot empty, player gains all); partial transfer conserves per channel — `playerGain + robotRemainder == pre-collect load` (SC-002); no-ops by reference for empty robot, zero player headroom, unknown tierId, unknown miner (FR-008); collecting one robot leaves others untouched (US2 scenario 4)

### Implementation for User Story 2

- [x] T018 Add pure `collectMinerOre(state, content, minerTierId): MiningState` in `src/engine/autoMiner.ts` per data-model.md §3 / research §R4 (depositUpToCapacity player-side; per-channel remainder stays on the robot; no `evaluateShaftUnlocks` re-run — R5 note)
- [x] T019 Add `{ type: "collectMiner"; minerTierId: string }` to the `Action` union + reducer case delegating to `collectMinerOre` in `src/state/store.ts`
- [x] T020 Add the Collect button to `src/ui/components/AutoMinerCard.tsx`: dispatches `{ type: "collectMiner"; minerTierId: tier.id }`, disabled when `canCollect` false (robot empty OR player headroom zero) with explanatory label (contracts/ui-states.md §3; FR-010; T015 gate already ran — same visual system)

**Checkpoint**: US1 + US2 functional. The manual-collect loop closes: fill → block → collect → resume.

---

## Phase 5: User Story 3 — Purchasable backpack upgrades per robot (Priority: P2)

**Goal**: Each robot tier offers a Backpack upgrade row in its existing upgrade list; buying raises that robot's effective capacity (FR-009/FR-011, SC-003).

**Independent Test**: Buy a backpack level on a robot with sufficient credits → capacity rises by the authored `capacityPerLevel`, credits deducted; refused at max level or without credits.

### Tests for User Story 3 (CI only) ⚠️

- [x] T021 [P] [US3] Unit test in `tests/unit/autoMiner.test.ts`: `buyMinerUpgrade` on a `backpack`-type def deducts credits and bumps the level; `effectiveBackpackCapacity` rises by `capacityPerLevel` per level; max-level and insufficient-credit refusals return the same state reference

### Implementation for User Story 3

- [x] T022 Author one `backpack` upgrade def per tier in `tier.upgrades` in `src/content/mining.ts` (data-model.md §2: crawler 25/40/2.5/10, mining-bot 75/250/2.5/10, industrial 200/3000/2.5/10, quantum 500/45000/3/10). No engine or UI task — `buyMinerUpgrade` and the generic upgrade-row renderer handle it for free (research §R3); row appears automatically (FR-011)

**Checkpoint**: US1–US3 functional. Feature fully playable.

---

## Phase 6: User Story 4 — Existing saves survive the feature (Priority: P1)

**Goal**: v1–v12 saves load after the update; robots from older saves start with empty backpacks; progress preserved; load never throws (FR-012, US4, SC-004). Implementation landed in Foundation (T006–T008); this phase verifies.

**Independent Test**: Load v11/v12 fixtures through `migrate()`/`loadGame()` → valid v13 state, empty robot backpacks, zero field loss, no thrown errors.

### Tests for User Story 4 (CI only) ⚠️

- [x] T023 [P] [US4] Create `tests/unit/mining/save-migration-v13.test.ts`: v12 fixture with owned miners (no `inventory`) → v13 seeds `{}` per miner, all other fields preserved verbatim; v1 chain-collapses to v13; `CURRENT_SAVE_VERSION` `toBe(13)`; wrong-version guard throws; `loadGame` on a v12 save with a robot → empty backpack, player inventory unchanged, robot resumes mining into its own backpack; malformed `inventory` → `{}` + warn, no throw; export/import round-trip lossless (contract §4, §6–7)
- [x] T024 [P] [US4] Update version pins: `tests/unit/mining/save-migration-v12.test.ts:33` `toBe(12)` → `toBe(13)` (+ stale "lands on v12" titles), `tests/unit/mining/save-migration-v9.test.ts:177` `toBe(12)` → `toBe(13)`

**Checkpoint**: All user stories functional and independently verified.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T025 [P] Run `/frontend-design` gate confirmation for all UI changes (Constitution XII) — verify Charcoal Forge tokens respected, no saturated colour outside the token set
- [x] T026 [P] Run `/ponytail-debt` and resolve all `ponytail:` comments introduced during implementation
- [x] T027 [P] Update Feature Ledger `.specify/memory/roadmap.md` (Current State header → schema 13, ledger row, Decision Log entry for manual-collect robot backpacks)
- [x] T029 Confirm `npm run typecheck` + `npm run lint` green locally; do NOT run tests locally (CI only per owner policy)
- [x] T030 [P] Verify combat-regex smoke gate copy safety: no forbidden vocabulary in new UI strings (`Collect`, `Backpack`, `ore` are safe; gate regex `/HP|attack|defen[cs]e|enemy|skill|.../i` in `tests/smoke/app.test.tsx`)
- [x] T031 Commit + push branch `HOT5/feat-robot-backpack` (speckit.git.commit-push mandatory after implement — commit + push only; **do NOT open a PR without the owner's command**)

---

## Phase 8: Owner Override 2026-12-17 — Continuous Fill Bug Fix + Collect → Sell

**Goal**: Fix the owner-reported bug ("backpack fills up instantly") at the root, and replace manual Collect with Sell (backpack → credits at current market prices). Supersedes the FR-005 "timestamp put" clause and the FR-007/FR-008 manual-collect loop; `data-model.md` §3 / `contracts/ui-states.md` reflect the revised design. Phases 3–4 task text above stays as historical record.

**Root cause** (investigated before fixing): lump-credit catch-up architecture, not a single arithmetic bug — (a) `tickMiner` drained the backlog at up to `MAX_LIVE_SWINGS` whole-swing resolves per rAF frame (chunky whole-block deposits, ~600 swings/s after tab-throttle); (b) `offlineCatchUpMiner` dumped up to 8 h of average-yield blocks in one load-time call clamped to capacity (crawler fills in ≈ 24 min ⇒ any longer absence = FULL instantly on load); (c) full-backpack `lastSwingMs`-put banked blocked time as backlog, so freeing space refilled instantly.

- [x] T032 [P] Rewrite `src/engine/autoMiner.ts` fill paths: private `robotFillRates` (per-channel ore/ms derived from content — same derivation as 021's offline formula) + private shared core `advanceRobotMiner(miner, elapsedMs, content)` (continuous `rate × creditedMs` accumulation, `depositUpToCapacity` clamp, idle-advance semantics — blocked/unassigned time advances the clock, never banked); `tickMiner` and `offlineCatchUpMiner` become thin wrappers over the core (8 h cap kept); remove `MAX_LIVE_SWINGS`, resolve/RNG/vein coupling in robot paths
- [x] T033 [P] Add `minerBackpackValue` + `sellMinerOre` (replaces `collectMinerOre`) in `src/engine/autoMiner.ts` per data-model.md §3; swap the store action `{ type: "collectMiner" }` → `{ type: "sellMiner" }` with settle-then-sell ordering (`settleMarket` → `sellMinerOre` → `evaluateShaftUnlocks`) in `src/state/store.ts`
- [x] T034 Run `/frontend-design` gate BEFORE the UI swap (Constitution XII; Charcoal Forge tokens; market sell idiom `Sell · +N cr`; nowrap + flex-wrap so variable button text can't shift layout — R10 lesson)
- [x] T035 [P] Replace Collect with Sell in `src/ui/components/AutoMinerCard.tsx` (Sell button, expected-credits label, empty/full hints) + rename `.eq-miner-pack__collect` → `.eq-miner-pack__sell` in `src/ui/styles.css` (contracts/ui-states.md §1–3)
- [x] T036 [P] Rewrite `tests/unit/autoMiner.test.ts`: continuous-fill assertions (fractional growth over short elapsed, exact saturation at capacity via clamp, gradual resumption after emptying — the no-instant-fill regression), idle-advance semantics, `sellMinerOre` credit math at current prices, no-op-by-reference cases; **CI-only — do not run locally**
- [x] T037 [P] Update spec artifacts (data-model.md §1/§3/§4/§6, contracts/ui-states.md) + Feature Ledger `.specify/memory/roadmap.md` (header, M-014.1 row, Decision Log owner-override entry)
- [x] T038 Confirm `npm run typecheck` + `npm run lint` + `npm run build` green; commit + push branch only — **no PR**

---

## Phase 9: Owner Request 2026-12-17 — Inventory Shows Robots' Backpacks

**Goal**: owner wants to see, in the inventory, both "my inventory" and "my robots' inventories". UI-only; contract `contracts/ui-states.md` §8.

- [x] T039 Run `/frontend-design` gate BEFORE the UI edit (Constitution XII; reuse the Inventory screen's strip/bar/chip language, Charcoal Forge tokens)
- [x] T040 [P] Add `RobotBackpackView` + `Robot backpacks` section to `src/ui/components/Inventory.tsx` (one `.panel-face` strip per owned robot: name, carried/capacity, fill bar, ore chips, full/idle hints) + view-model wiring in `src/ui/screens/InventoryScreen.tsx` (engine helpers `backpackUsed`/`effectiveBackpackCapacity` only) + `.inv-robots`/`.inv-robot__*` styles in `src/ui/styles.css`
- [x] T041 Update `contracts/ui-states.md` (§8) + Feature Ledger row and Decision Log in `.specify/memory/roadmap.md`
- [x] T042 Confirm typecheck + lint + build green; commit + push branch only — **no PR**; tests untouched (CI-only)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Done — verified on retry
- **Foundational (Phase 2)**: BLOCKS all user stories (T005 model change turns typecheck red at every construction site until T006/T009 land)
- **User Stories (Phases 3–6)**: All depend on Foundational; proceed P1 (US1) → P1 (US2) → P2 (US3) → P1 (US4, verification only — can run in parallel with US3 once Foundation is done)
- **Polish (Phase 7)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational — no dependencies on other stories (MVP). T016 (card readout) depends on T012 (capacity helper) + T015 (frontend-design gate)
- **US2 (P1)**: After Foundational; T020 depends on T018/T019 and reuses the T015 gate pass
- **US3 (P2)**: After Foundational; independent of US1/US2 (generic purchase path already exists)
- **US4 (P1)**: Verification of Foundation tasks T006–T008; can proceed in parallel with US1–US3

### Within Each User Story

- Tests (CI only) written first, expected to fail before implementation
- Engine before store wiring before UI
- Story complete before moving to next priority

### Parallel Opportunities

- Phase 2: T003/T004 (content, same file — sequential in practice), T005 (model), T008 (state.ts), T009 (store) touch different files; T006/T007 (save) are one logical unit
- Phase 3–6 test tasks marked [P] all live in `tests/unit/autoMiner.test.ts` except T023/T024 — write sequentially per file to avoid conflicts
- US4 verification runs in parallel with US3

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
2. Complete Phase 3: User Story 1
3. **STOP and VALIDATE**: robot fills own backpack, blocks at capacity, resumes on collect-space
4. Demo if ready

### Incremental Delivery

1. Foundation → robot backpack field + migration ready
2. US1 → fill/block/resume (MVP!)
3. US2 → Collect closes the loop (the feature is only deadlock-free with Collect)
4. US3 → capacity upgrades
5. US4 → legacy-save verification
6. Polish → gates, ledger, commit + push

### Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- **Tests are CI-only** — no local runs per owner policy; verification via CI
- Commit after each task or logical group; push the branch only — **no PR without owner command**
- Stop at any checkpoint to validate a story independently