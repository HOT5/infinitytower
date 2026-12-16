---
description: "Task list for Backpack Capacity (023)"
---

# Tasks: Backpack Capacity

**Input**: Design documents from `/specs/023-backpack-capacity/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/save-migration.md, contracts/ui-states.md

**Tests**: Included per spec (SC-001…SC-010). **CI-only** per owner policy — no task instructs a local test run. Verification is via CI.

**Organization**: Tasks grouped by user story so each can be implemented and tested independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths included in descriptions

## Path Conventions

Single project: `src/`, `tests/` at repository root (web app, four-layer architecture).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Branch + feature-pointer hygiene before any code.

- [ ] T001 Confirm working on branch `HOT5/speckit-backpack-inventory` (already created by speckit.git.create-branch)
- [ ] T002 [P] Update `.specify/feature.json` → `{ "feature_directory": "specs/023-backpack-capacity" }`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Content data, state field, resolver context widen, migration, derived helpers. **⚠️ CRITICAL**: no user-story work until this phase is complete.

- [ ] T003 [P] Add `backpackStarterCapacity: Decimal` to `MiningTuning` and an authored starter value in `src/content/mining.ts`
- [ ] T004 [P] Add `BackpackUpgradeDef` interface (`id`, `displayName`, `capacityDelta`, `baseCost`, `costGrowth`, `maxLevel`) + `MiningContent.backpackUpgrades: BackpackUpgradeDef[]` in `src/content/mining.ts`, mirroring `AutoMinerUpgradeDef`
- [ ] T005 [US5] Add content-load validation in `src/content/mining.ts`: assert top pickaxe `yieldMax` ≤ max achievable capacity (FR-011)
- [ ] T006 [P] Add `backpackCapacity: Decimal` to `MineState` in `src/engine/model.ts`; seed from `backpackStarterCapacity`
- [x] ~~T007~~ **CANCELLED (owner decision)** — no `ExtractionContext` widen and no resolver stages: the clamp lives at the deposit sites, so the resolver stays untouched. Replaced by T010's shared `depositUpToCapacity` helper.
- [ ] T008 [US5] Bump `CURRENT_SAVE_VERSION` 11 → 12 and add `backpackCapacity: string` to `SerializedMineState` in `src/engine/save/schema.ts`
- [ ] T009 [US5] Implement `migrateV11toV12` and register `11: migrateV11toV12` in `src/engine/save/migrate.ts` (per `contracts/save-migration.md`); tolerate missing/malformed capacity with fallback + `console.warn`, never throw
- [ ] T010 [P] Add pure helpers `backpackUsed` + `depositUpToCapacity(inventory, adds, capacity)` in `src/engine/mining/backpack.ts` (data-model.md §5, revised): `depositUpToCapacity` allocates headroom across channels in insertion order of `adds` (callers build `adds` in authored `oreTypes` order → deterministic), cuts the excess, returns a new inventory record
- [ ] T011 [P] Add `buyBackpackUpgrade` to the `Action` union + reducer in `src/state/store.ts`; deduct credits, raise capacity, reject when insufficient/maxed (FR-007…FR-010)

**Checkpoint**: Foundation ready — capacity field, content, migration, and derived helpers in place. User-story work can begin.

---

## Phase 3: User Story 1 — Backpack fills, deposits clamp to headroom (Priority: P1) 🎯 MVP

**Goal**: Every deposit point clamps to headroom; excess is cut. At zero headroom the swing is blocked (owner revision, PR #30 review): no vein spend, no RNG.

**Independent Test**: Small authored capacity → swing until full → Mine control disabled; a dispatched swing leaves inventory, vein, and RNG unchanged. Sell one channel → next swing banks ore.

### Tests for User Story 1 (CI only) ⚠️

- [ ] T012 [P] [US1] Unit test: `depositUpToCapacity` at zero headroom ⇒ adds nothing (SC-001) in `tests/unit/mining/backpack.test.ts`
- [ ] T013 [P] [US1] Unit test: headroom < total adds ⇒ deposits exactly headroom, excess cut, input record not mutated (SC-002)
- [ ] T014 [P] [US1] Unit test: multi-channel adds fill channels in insertion order until headroom exhausted (determinism)

### Implementation for User Story 1

- [x] ~~T015/T016/T017~~ **CANCELLED (owner decision)** — no `backpackGate`/`backpackClamp` resolver stages; the resolver is untouched.
- [x] T018a [US1] **NEW (PR #30 review)** — zero-headroom block upstream of resolve: `reduceSwing` guard returns same state; `tickMiner` breaks before resolve with a `taken` counter so `lastSwingMs` advances only for swings taken; `offlineCatchUpMiner` early-returns unchanged when full
- [ ] T018 [US1] Route `store.ts::reduceSwing`'s inventory fold through `depositUpToCapacity` (and the autominer call paths T033/T034)

**Checkpoint**: US1 functional and independently testable. Deposits stop at capacity; selling resumes them.

---

## Phase 4: User Story 2 — Capacity expanded by a credit upgrade (Priority: P2)

**Goal**: Player buys capacity upgrades with credits; capacity rises, persists, survives reload.

**Independent Test**: Buy an upgrade → capacity += authored delta, credits deducted, persists across reload; rejected when insufficient.

### Tests for User Story 2 (CI only) ⚠️

- [ ] T019 [P] [US2] Unit test: purchase raises capacity, deducts credits; insufficient credits ⇒ no change (SC-004)
- [ ] T020 [P] [US2] Unit test: max-level upgrade rejected; geometric cost growth verified

### Implementation for User Story 2

- [ ] T021 [US2] Wire `buyBackpackUpgrade` reducer (from T011) to the economy: cost = `baseCost × costGrowth^level`, deduct via Decimal, reject atomically (FR-009/FR-010)
- [ ] T022 [P] [US2] Persist upgraded capacity through save v12 round-trip (export/import lossless, FR-026)

**Checkpoint**: US1 + US2 functional.

---

## Phase 5: User Story 3 — Backpack state visible, release valve obvious (Priority: P3)

**Goal**: UI surfaces fill state and points at selling; capacity upgrades purchasable from Shop/Inventory.

**Independent Test**: Fill backpack → Inventory shows full state + "sell to free space"; Mine screen reflects blocked state; selling resumes mining.

> **Constitution XII gate**: run `/frontend-design` BEFORE any task in this phase. Charcoal Forge tokens from `022` are binding. `contracts/ui-states.md` is the state contract.

### Tests for User Story 3 (CI only) ⚠️

- [ ] T023 [P] [US3] Render test: roomy / near-full / full / over states render correct copy + `role="progressbar"` aria values (contracts/ui-states.md §1)
- [ ] T024 [P] [US3] Render test: full state shows sell CTA; over-capacity state shows legacy copy, not full copy

### Implementation for User Story 3

- [ ] T025 [P] [US3] Add capacity meter + fill indicator to `src/ui/components/Inventory.tsx` (used/capacity via `formatInt`, non-colour-only indicator)
- [ ] T026 [US3] Add full/near-full/over call-to-action rows in `src/ui/components/Inventory.tsx` pointing at `018` sell (FR-013)
- [ ] T027 [P] [US3] Pass `used`/`capacity` from `src/ui/screens/InventoryScreen.tsx` into `Inventory` (FR-014: render + dispatch only)
- [x] T028 [US3] **REVIVED (PR #30 review)** — Mine screen blocked state: `SwingButton` gains `full` prop → disabled + `Backpack Full` label + status hint, mirroring the existing "Depleted" disabled treatment
- [x] T029a [US3] **REVISED (PR #30 review)** — backpack upgrade entry lives in `Inventory.tsx` meter row as a compact inline control (name + level + `shop-row__buy` pill), not a full-width `item-card shop-row` card (owner: "выглядит очень плохо")

**Checkpoint**: US1–US3 functional. Player can see the cap and act on it.

---

## Phase 6: User Story 4 — Auto miners & offline catch-up respect the cap (Priority: P4)

**Goal**: Automation deposits into the same backpack and is gated by the same cap. **Must land before the feature is considered shipped.**

**Independent Test**: Assign miner, fill backpack by other means → miner deposits stop at capacity; offline period > 8h cap → deposited ore bounded by headroom.

### Tests for User Story 4 (CI only) ⚠️

- [ ] T030 [P] [US4] Unit test: full backpack ⇒ auto-miner tick deposits zero, vein not consumed (SC-005)
- [ ] T031 [P] [US4] Unit test: yield-bonus multiplier active ⇒ boosted yield clamped to headroom, never past capacity (FR-017, SC-005)
- [ ] T032 [P] [US4] Unit test: 8-hour offline catch-up bounded by remaining headroom (FR-018, SC-006)

### Implementation for User Story 4

- [ ] T033 [US4] Fix the post-resolution leak in `src/engine/autoMiner.ts::tickMiner`: apply `effectiveYieldMultiplier` to the builds `adds` record **before** handing it to `depositUpToCapacity`, so the clamp sees the final boosted number (FR-017, research §R4.1 — deposit-side, no resolver context move needed)
- [ ] T034 [US4] Bound `offlineCatchUpMiner` in `src/engine/autoMiner.ts` by remaining headroom via `depositUpToCapacity` (FR-018, research §R4.2)
- [x] T035 [US4] **REVISED (PR #30 review)** — full backpack pauses ticks: veins/RNG untouched; `lastSwingMs` advances only for taken swings (auto-resume); offline catch-up at full leaves `lastSwingMs` put so the backlog survives (FR-019)

**Checkpoint**: US1–US4 functional. Feature is shippable.

---

## Phase 7: User Story 5 — Save v11 → v12 migration & legacy compat (Priority: P5)

**Goal**: Pre-feature saves load without error and receive the starter capacity. Progress never lost.

**Independent Test**: v11 fixture without capacity → migrates to v12 with starter default, all fields preserved. v1 save → chain-collapse still reaches v12.

### Tests for User Story 5 (CI only) ⚠️

- [ ] T036 [P] [US5] Migration test: v11 fixture without `backpackCapacity` → v12 with starter default, zero field loss (SC-007)
- [ ] T037 [P] [US5] Migration test: v1 fixture still reaches valid v12 via `discardAndSeed` chain (SC-008)
- [ ] T038 [P] [US5] Migration test: v12 with malformed/missing capacity → fallback + warning, no throw; future-version → fresh start, no throw (FR-024)
- [ ] T039 [P] [US5] Migration test: legacy inventory above starter capacity preserved over-capacity, not truncated (FR-025)

### Implementation for User Story 5

- [ ] T040 [US5] Verify `loadGame()` path never throws for any malformed save (Constitution V) — covers all fixtures above

**Checkpoint**: All user stories functional and independently verified.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T041 [P] Hammering test: swings + ticks + yield bonuses + offline catch-up against a tiny capacity never push total inventory above capacity (SC-009)
- [ ] T042 [P] Run `/frontend-design` gate confirmation for all UI changes (Constitution XII) — verify Charcoal Forge tokens respected
- [ ] T043 [P] Run `/ponytail-debt` and resolve all `ponytail:` comments introduced during implementation
- [ ] T044 [P] Update Feature Ledger `.specify/memory/roadmap.md` (Current State header, ledger row, Decision Log entry)
- [ ] T045 [P] Update claude-mem via `memory_add` MCP tool (decisions/patterns/gotchas — NON-NEGOTIABLE post-story)
- [ ] T046 [P] Verify combat-regex smoke gate still passes (SC-010); no forbidden vocabulary leaked into UI
- [ ] T047 Confirm typecheck + lint green (CI); do NOT run tests locally

---

## Phase 9: Conditional — [OPEN QUESTION] Handoff — REJECTED

**Owner decision (2026-12-16)**: no per-tap ceiling, no session budget. This phase is dead — capacity-only MVP ships.

- [x] ~~T048~~ **REJECTED** — per-tap ceiling does not ship.
- [x] ~~T049~~ **REJECTED** — per-session/per-tick budget does not ship.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
- **User Stories (Phases 3–7)**: All depend on Foundational; can proceed in priority order P1→P5 or in parallel if staffed
- **Polish (Phase 8)**: Depends on all desired user stories complete
- **Conditional (Phase 9)**: Depends on owner decision; independent of capacity-only ship

### User Story Dependencies

- **US1 (P1)**: After Foundational — no dependencies on other stories (MVP)
- **US2 (P2)**: After Foundational — integrates with US1 but independently testable
- **US3 (P3)**: After Foundational — integrates with US1/US2; requires `/frontend-design` gate first
- **US4 (P4)**: After Foundational — integrates with US1 (resolver stages) and `021` autominer; **must ship before feature is done**
- **US5 (P5)**: After Foundational — migration is mechanical; foundational tasks T008/T009 already cover the core, this phase verifies

### Within Each User Story

- Tests (CI only) written first, expected to fail before implementation
- Models/content before services; services before UI
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- Phase 1 [P] tasks run in parallel
- Phase 2 [P] tasks run in parallel (different files: content, model, extractable, schema, store)
- Within each story, [P] test tasks run in parallel; [P] implementation tasks on different files run in parallel
- US1–US5 can be worked in parallel by different team members once Foundational is done

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: test US1 independently (mining stops at capacity, selling resumes it)
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 → test independently → demo (MVP!)
3. US2 → test independently → demo
4. US3 → test independently → demo (requires `/frontend-design`)
5. US4 → test independently → demo (automation gated)
6. US5 → test independently → demo (legacy saves safe)
7. Polish + conditional phases as directed

### Parallel Team Strategy

With multiple developers:
1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: US1 (resolver stages)
   - Developer B: US2 (upgrade economy) + US3 (UI, after `/frontend-design`)
   - Developer C: US4 (autominer integration) + US5 (migration verification)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story independently completable and testable
- **Tests are CI-only** — no local runs per owner policy; verification via CI
- Commit after each task or logical group (via speckit.git.commit-push after implement — **do NOT push or open a PR without owner command**)
- Stop at any checkpoint to validate a story independently
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence
- The `[OPEN QUESTION]` is **RESOLVED**: no per-tap ceiling (Phase 9 rejected); deposits clamp to headroom with excess cut — implemented at the deposit sites, not as resolver stages. **PR #30 review revision**: at zero headroom the swing/tick is blocked upstream (no vein, no RNG), and the Mine control is disabled with a hint