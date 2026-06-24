# Tasks: Individual Resource Selling

**Input**: Design documents from `specs/018-individual-resource-sell/`

**Branch**: `019-individual-resource-sell`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No new infrastructure needed — this feature touches 4 existing files only.

- [X] T001 Verify dev server runs and existing tests are green (`npm run test`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Engine function and store action — both UI stories depend on these.

**⚠️ CRITICAL**: No UI story work can begin until this phase is complete.

- [X] T002 Add `sellOre(state, content, oreId)` pure function to `src/engine/economy.ts` — mirrors `sellAll` scoped to one ore ID; returns same reference on no-op (zero balance, unknown oreId, zero price)
- [X] T003 Add `{ type: "sellOre"; oreId: string }` to the `Action` union in `src/state/store.ts` and add the reducer case: settle market then call `sellOre`
- [X] T004 Add `sellOre` unit tests to `tests/unit/mining/economy.sellOre.test.ts`: (1) correct single-channel sell, (2) other channels unchanged, (3) no-op on zero balance, (4) no-op on unknown oreId, (5) per-ore sequence equals `sellAll` at same prices

**Checkpoint**: Engine layer complete — `sellOre` tested and wired in store. UI phases can begin.

---

## Phase 3: User Story 1 — Sell a Single Ore Type (Priority: P1) 🎯 MVP

**Goal**: Per-ore sell button appears on each market card with stock; clicking sells that ore only.

**Independent Test**: Market screen with ≥2 ore types in stash → click Sell on one → only that balance goes to 0, others unchanged, credits increase by `qty × price`.

**Constitution gate**: `/frontend-design` MUST be invoked before T005–T006 (Principle XII — UI surface change).

- [X] T005 [US1] Add `onSellOre: (oreId: string) => void` prop to `MarketPanel` and render a per-card sell button inside `.mkt-card` in `src/ui/components/MarketPanel.tsx` — button label `"Sell · +{gain} cr"`, disabled when stock is 0 (per `contracts/sell-ore.md` UI button contract)
- [X] T006 [US1] Wire `onSellOre` in `src/ui/screens/MarketScreen.tsx` — dispatch `{ type: "sellOre", oreId }` to store

**Checkpoint**: User Story 1 fully functional — per-ore sell works end-to-end, zero-stock button disabled.

---

## Phase 4: User Story 2 — Sell All Remains Available (Priority: P2)

**Goal**: Existing "Sell All" button continues to function correctly alongside the new per-ore buttons.

**Independent Test**: Stash with multiple ore types → click "Sell All" → all balances 0, credits reflect full combined payout.

- [X] T007 [US2] Regression-verify `sellAll` dispatch path in `src/ui/screens/MarketScreen.tsx` is unchanged and coexists with `onSellOre` wiring from T006
- [X] T008 [P] [US2] Run full test suite (`npm run test`) and confirm all 75+ existing tests still pass

**Checkpoint**: Both user stories functional — per-ore sell and sell-all coexist without regression.

---

## Phase 5: Polish & Quality Gates

- [X] T009 [P] Run `npm run typecheck && npm run lint` — fix any type or lint errors
- [X] T010 Run `npm run test` — confirm all tests green (existing + new economy tests)
- [ ] T011 Manual validation per `quickstart.md` scenarios 1–4
- [X] T012 Update Feature Ledger at `.specify/memory/roadmap.md`
- [X] T013 Run `/ponytail-debt` — resolve all `ponytail:` comments introduced in T002–T006

---

## Dependencies & Execution Order

- **Phase 1**: No dependencies — start immediately
- **Phase 2 (T002–T004)**: Depends on Phase 1 — **blocks all UI phases**
- **Phase 3 (T005–T006)**: Depends on Phase 2 + `/frontend-design` gate cleared
- **Phase 4 (T007–T008)**: Depends on Phase 3 (T006 wiring must exist for coexistence check)
- **Phase 5**: Depends on Phase 4

### Within Phase 2

- T002 (`economy.ts`) and T003 (`store.ts`) can run in parallel — different files
- T004 (tests) depends on T002

### Within Phase 3

- T005 (`MarketPanel.tsx`) and T006 (`MarketScreen.tsx`) can run in parallel after `/frontend-design` gate, but T006 must read the prop signature from T005

---

## Parallel Example: Phase 2

```
Parallel:
  T002 — add sellOre() to src/engine/economy.ts
  T003 — add sellOre action + reducer to src/state/store.ts

Then:
  T004 — extend tests/unit/economy.test.ts (depends on T002)
```

---

## Implementation Strategy

### MVP (User Story 1 only)

1. T001 — verify baseline
2. T002 + T003 (parallel) — engine + store
3. T004 — unit tests
4. Invoke `/frontend-design` gate
5. T005 + T006 — UI wiring
6. **Validate**: manual scenario 1 from `quickstart.md`

### Full Delivery

Continue with Phase 4 (T007–T008) then Phase 5 polish.

---

## Notes

- No new files, no new dependencies, no save migration (D5 from plan.md)
- `sellOre` in `economy.ts` is ~10 lines mirroring `sellAll` — ponytail rung 4 (reuse installed dep pattern)
- `/frontend-design` gate (Principle XII) is mandatory before T005; do not write component code before it runs
- Settle-then-sell ordering (D2 from plan.md / `contracts/sell-ore.md §Ordering`) is enforced in the store reducer, not in `sellOre` itself
