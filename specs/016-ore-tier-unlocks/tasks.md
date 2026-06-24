# Tasks: Ore Tier Unlocks, Pickaxe Thresholds & Mine Restock Economy

**Input**: Design documents from `/specs/016-ore-tier-unlocks/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare shared fixtures and validation seams used by all stories.

- [X] T001 Create shared ore/pickaxe threshold fixtures in tests/unit/mining/ore-tier-unlocks.fixtures.ts
- [X] T002 [P] Create refresh-cost assertion helpers in tests/unit/mining/refresh-economy.helpers.ts
- [X] T003 [P] Add v7/v8 save payload fixtures for migration tests in tests/unit/mining/save-v8.fixtures.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Ship core data/state contracts that all user stories depend on.

- [X] T004 Expand authored ore and pickaxe catalogs (15 ores, 7 tiers, threshold metadata) in src/content/mining.ts
- [X] T005 Add threshold and refresh-policy runtime types to mining state models in src/engine/model.ts
- [X] T006 Add deterministic mine depletion/stock bootstrap fields in src/engine/state.ts
- [X] T007 Bump save schema version and serialize new progression/refresh fields in src/engine/save/schema.ts
- [X] T008 Implement idempotent v7→v8 migration preserving progression state in src/engine/save/migrate.ts
- [X] T009 Add migration regression coverage for v7→v8 preservation contract in tests/unit/mining/save-migration-v8.test.ts

**Checkpoint**: Foundation complete — user stories can now be implemented independently.

---

## Phase 3: User Story 1 - Unlock stronger pickaxes for tougher ores (Priority: P1) 🎯 MVP

**Goal**: Enforce dual-threshold mining eligibility and show clear requirement feedback.
**Independent Test**: With each pickaxe tier, only ores meeting both hardness+density thresholds are mineable and blocked attempts show missing requirement tiers.

### Tests for User Story 1

- [X] T010 [P] [US1] Add dual-threshold resolver eligibility tests in tests/unit/mining/resolver.thresholds.test.ts
- [X] T011 [P] [US1] Add blocked-extraction requirement payload tests in tests/unit/mining/extract.stage.thresholds.test.ts
- [X] T012 [P] [US1] Add requirement-visibility UI tests for blocked ores in tests/unit/ui/vein-thresholds.test.tsx

### Implementation for User Story 1

- [X] T013 [US1] Enforce hardness+density ore filtering in src/engine/mining/resolver.ts
- [X] T014 [US1] Emit missing-threshold feedback details from extraction stage in src/engine/mining/stages/extract.ts
- [X] T015 [US1] Surface blocked ore requirement messaging in src/ui/components/VeinPanel.tsx
- [X] T016 [US1] Show pickaxe threshold caps and next-unlock hints in src/ui/components/ToolPanel.tsx
- [X] T017 [US1] Display equipped-pickaxe threshold summary on equipment screen in src/ui/screens/EquipmentScreen.tsx

**Checkpoint**: US1 works independently with deterministic allow/deny behavior and feedback.

---

## Phase 4: User Story 2 - Progress through mines with tier-constrained resources (Priority: P1)

**Goal**: Constrain mine ore bands by intended pickaxe tiers and keep mixed-threshold mines understandable.
**Independent Test**: Mine 1 exposes only tier 1–2 ore bands; Mine 2+ introduces tier 3+ ores; mixed mines allow only eligible extraction per equipped pickaxe.

### Tests for User Story 2

- [X] T018 [P] [US2] Add mine-band catalog validation tests for tier constraints in tests/unit/mining/mine-band-constraints.test.ts
- [X] T019 [P] [US2] Add mixed-threshold extraction behavior tests by equipped tier in tests/unit/mining/mixed-threshold-extraction.test.ts
- [X] T020 [P] [US2] Add mine-composition visibility UI tests in tests/unit/ui/mine-composition-visibility.test.tsx

### Implementation for User Story 2

- [X] T021 [US2] Author mine-to-ore threshold band mappings for Mine 1..4+ in src/content/mining.ts
- [X] T022 [US2] Enforce active-mine ore eligibility projection in mine resolver path in src/engine/mining/resolver.ts
- [X] T023 [US2] Expose tier-band composition metadata selectors in state layer in src/state/store.ts
- [X] T024 [US2] Render per-mine ore threshold composition before mining actions in src/ui/screens/MineScreen.tsx
- [X] T025 [US2] Surface mine-band progression cues in equipment context panel in src/ui/screens/EquipmentScreen.tsx

**Checkpoint**: US2 is independently testable with visible, tier-constrained mine composition.

---

## Phase 5: User Story 3 - Manage restock economy and refresh gating (Priority: P2)

**Goal**: Implement explicit refresh transactions with free Mine 1 and paid/blocked Mine 2+ behavior.
**Independent Test**: Mine 1 refresh is always free when depleted; Mine 2+ charges 25–30% of stock value when affordable and blocks with no side effects when unaffordable.

### Tests for User Story 3

- [X] T026 [P] [US3] Add refresh policy/cost range unit tests for mine tiers in tests/unit/mining/refresh-policy-costs.test.ts
- [X] T027 [P] [US3] Add insufficient-funds no-side-effect refresh tests in tests/unit/mining/refresh-insufficient-funds.test.ts
- [X] T028 [P] [US3] Add MineScreen refresh affordability/blocked-state UI tests in tests/unit/ui/mine-refresh-affordability.test.tsx
- [X] T029 [P] [US3] Extend end-to-end progression + refresh smoke coverage in tests/smoke/app.test.tsx

### Implementation for User Story 3

- [X] T030 [US3] Implement deterministic refresh cost computation and affordability checks in src/engine/economy.ts
- [X] T031 [US3] Add `refreshMine` action reducer with blocked/success transitions in src/state/store.ts
- [X] T032 [US3] Implement same-mine deterministic restock transition in src/engine/state.ts
- [X] T033 [US3] Add refresh CTA states (free/paid/blocked/not-depleted) in src/ui/screens/MineScreen.tsx
- [X] T034 [US3] Add blocked/affordable refresh styling tokens in src/ui/styles.css

**Checkpoint**: US3 refresh economy is deterministic, transparent, and independently verifiable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final balancing, validation, and cross-story hardening.

- [X] T035 Rebalance pickaxe costs and ore value curves to target BP-001 pacing bands in src/content/mining.ts
- [X] T036 [P] Run full quickstart validation checklist and document pass/fail notes in specs/016-ore-tier-unlocks/quickstart.md
- [X] T037 [P] Add regression coverage for save/load of refresh affordability + equipped pickaxe state in tests/unit/mining/save-migration-v8.test.ts
- [X] T038 Run `/ponytail-debt` cleanup and remove resolved `ponytail:` comments in src/engine/ and src/ui/

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 → Phase 2 → Phase 3/4/5 → Phase 6
- User stories start only after Phase 2 completes.

### User Story Dependencies

- **US1 (P1)**: Depends on Phase 2 only.
- **US2 (P1)**: Depends on Phase 2; reuses US1 threshold enforcement seams but remains independently testable.
- **US3 (P2)**: Depends on Phase 2 and can proceed without completing US2 UI work.

### Story Completion Order (Dependency Graph)

1. **US1** (MVP core gating)
2. **US2** (mine composition progression)
3. **US3** (refresh economy transaction flow)

---

## Parallel Execution Examples

### User Story 1

- Run T010, T011, T012 in parallel (different test files).

### User Story 2

- Run T018, T019, T020 in parallel (different test files).

### User Story 3

- Run T026, T027, T028, T029 in parallel (different test files).

### Cross-Story (after Phase 2)

- One developer on US1 engine/UI tasks (T013–T017) while another starts US2 tests (T018–T020).

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Phase 1 and Phase 2.
2. Deliver US1 (T010–T017).
3. Validate US1 independent test criteria before expanding scope.

### Incremental Delivery

1. Add US2 after US1 validation.
2. Add US3 refresh economy after US2 composition visibility is stable.
3. Finish with Phase 6 polish and full quickstart validation.

