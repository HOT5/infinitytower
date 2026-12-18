---
description: "Task list for feature 031 Furnace bars in Inventory + Market Bars tab"
---

# Tasks: Furnace Bars in Inventory + Market Bars Tab

**Input**: Design documents from `/specs/031-furnace-market-bars/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: INCLUDED — TDD is the owner's Linear flow rule (constitution → TDD → PR). Tests run in **CI only** (owner policy: no local test runs); local gates are `npm run typecheck` + lint green.

**Organization**: Tasks are grouped by user story (US1 Market selling → US2 Inventory visibility → US3 Furnace cleanup). US3 ships only after US1 (Furnace sell-all removal must never take selling away).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths included in every description

## Path Conventions

Single web project at repo root: `src/`, `tests/`. Branch: `031-furnace-market-bars` (work in the existing main checkout at `C:/Users/danii/orca/infinitytower` — stacked branches are checked out there; do NOT create a new worktree).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify the working state before any code change. No new dependencies (plan: ladder rung 4 — nothing new needed).

- [X] T001 Verify branch `031-furnace-market-bars` is at plan commit `95d3dcd` and in sync with origin; run `npm install` if `node_modules` is missing (npm — pnpm is not installed on this machine); confirm baseline `npm run typecheck` and lint are green before any edit

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Binding design decisions for every UI surface before any UI task runs.

**⚠️ CRITICAL**: Constitution XII — the `/frontend-design` gate MUST complete before T006, T007, T008, T009 (all UI tasks). Its output is binding. T002–T005 (engine, store, tests) may proceed in parallel with the gate.

- [X] T002 Invoke the `/frontend-design` skill for the three UI surfaces of this feature — Market Ores/Bars tab strip, Inventory held-bars chip strip, Furnace sell-all removal — per contracts/market-bars-ui.md and research.md R3/R4/R5; record the binding design decisions (tab-strip placement/spacing, chip treatment, emphasis) at the top of the implement PR description

**Checkpoint**: Foundation ready — engine tasks (T003–T005) and UI tasks (after T002) can proceed.

---

## Phase 3: User Story 1 - Sell bars from the Market (Priority: P1) 🎯 MVP

**Goal**: After smelting, the player sells bars from the Market — per-type Sell and Sell everything — at fixed prices shown per row.

**Independent Test**: Smelt one batch to completion, open Market → Bars tab, sell that bar type; credits rise by held × fixed price and the held amount drops to zero. Works without the inventory display or furnace changes.

### Tests for User Story 1 (TDD — written FIRST; CI runs them)

> **NOTE: Write these tests before the implementation. Do NOT run them locally (owner policy); CI is the only runner.**

- [X] T003 [P] [US1] Extend tests/unit/mining/sell-bars.test.ts with per-type `sellBar` cases per contracts/bar-sales.md §4: (a) held 3 × sellPrice 45 → credits +135, that type `d(0)`, all other bar types and `inventory` reference-equal to before; (b) unknown `barId` → `next === state` (same reference); (c) zero holding → `next === state`; (d) existing `sellBars` sell-everything cases stay green (regression, contracts/bar-sales.md §2)

### Implementation for User Story 1

- [X] T004 [US1] Implement `sellBar(state, content, barId)` in src/engine/furnace.ts next to `sellBars`, per contracts/bar-sales.md §1: price is flat `BarDef.sellPrice` (data-model.md Entity `BarDef.sellPrice` — Decimal, > 0, NEVER varies with market ticks, FR-007); `state.market` is never read, no settle step; success = `credits' = credits + held × sellPrice`, `bars'[barId] = d(0)`, all other entries carried through unchanged (shallow spread); same-reference rejects for unknown `barId` and held ≤ 0 (data-model.md Entity `state.mine.bars` — `Record<string, Decimal>`, never negative, reads use `bars ?? {}`); pure — no `Date.now()`, no `Math.random()`, no I/O
- [X] T005 [US1] Add store action `{ type: "sellBar"; barId: string }` in src/state/store.ts per contracts/bar-sales.md §3: case dispatches `sellBar(state, content, action.barId)` with NO `settleMarket` call (flat prices — contrast the ore sells' settle-then-sell ordering, which exists only for dynamic ore prices); existing `{ type: "sellBars" }`, `{ type: "sellOre"; oreId }`, `{ type: "sellAll" }` actions stay untouched (SC-006)
- [ ] T006 [US1] Implement Market tabs + Bars rows in src/ui/screens/MarketScreen.tsx per contracts/market-bars-ui.md §1 and the T002 design decision: tab state `useState<"ores" | "bars">` defaulting to `"ores"` (data-model.md Entity 1.3 — transient, never dispatched, never persisted); Ores branch renders `<MarketPanel>` with the exact same props as today and MarketPanel.tsx is NOT edited (FR-003, SC-006); Bars branch iterates `content.bars` — content-driven row count (9 today, NEVER hardcoded, Principle II); each row shows held amount, flat `formatInt(bar.sellPrice)` + " cr", per-type Sell button dispatching `{ type: "sellBar", barId }` (label `Sell · +<held × price> cr` when held > 0, else disabled plain "Sell" per FR-009), `aria-label` `Sell all <displayName>`; one Sell-everything button (`mkt-sellall` idiom) dispatching the existing `{ type: "sellBars" }`, disabled when nothing held anywhere; tab controls are real buttons with `aria-pressed`; reuse existing `mkt-row` / `mkt-row__sell` classes; header (countdown + haul value) unchanged

**Checkpoint**: US1 fully functional — bars sellable from the Market, independently testable. MVP complete here.

---

## Phase 4: User Story 2 - Bars visible in the Inventory (Priority: P2)

**Goal**: Held bar types appear in the Inventory alongside ores, with correct amounts, without touching backpack accounting.

**Independent Test**: Complete a smelt batch, open the Inventory screen; a bar entry with the correct held amount appears while backpack used/capacity figures stay unchanged.

### Implementation for User Story 2

- [ ] T007 [P] [US2] Add optional `bars?: { id: string; displayName: string; amount: Decimal }[]` prop and a "Bars" chip strip after the ore grid in src/ui/components/Inventory.tsx per contracts/market-bars-ui.md §2 and research.md R4: one chip per entry (`displayName` + `formatInt(amount)`), reusing the `inv-robot__chip` idiom; NO `OreIcon`, NO rarity class, NO market-value line
- [ ] T008 [US2] Derive and pass the held-bars view in src/ui/screens/InventoryScreen.tsx per contracts/market-bars-ui.md §2 and data-model.md Entity 1.4: map `content.bars` to `{ id, displayName, amount: bars[bar.id] ?? d(0) }` (data-model.md Entity `state.mine.bars` — optional-typed, reads degrade gracefully), filter to `amount > 0` (FR-001 scenario 3: no entries when nothing held), pass as the T007 prop; `used`/`capacity` props and all backpack math stay ore-only — bars contribute nothing to capacity (FR-002)

**Checkpoint**: US1 AND US2 both work independently — bars sellable from Market AND visible in Inventory.

---

## Phase 5: User Story 3 - Furnace stops selling (Priority: P3)

**Goal**: The Furnace screen becomes a pure production view — sell-all control removed; queue, recipes, passive held-bars display unchanged. Ships ONLY after US1 is live.

**Independent Test**: With US1 shipped, open the Furnace screen: no sell-all-bars control remains; queue progress, recipe list, and held-bars display behave as before.

### Implementation for User Story 3

- [ ] T009 [US3] Delete the sell-all footer button and the `sellTotal` accumulation in src/ui/screens/FurnaceScreen.tsx (`heldRows` computation STAYS — the passive Bars display uses it), and delete the now-dead `.furn-sellall` CSS rules in src/ui/styles.css, per contracts/market-bars-ui.md §3 and research.md R5; engine `sellBars` reducer and store `sellBars` action REMAIN (Market Sell everything uses them); queue panel, recipe list, and held-bars display untouched (FR-008, SC-004)

**Checkpoint**: All user stories independently functional; selling lives only in the Market.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T010 Run local quality gates: `npm run typecheck` and lint green (NO local test runs — owner policy; tests execute in CI only)
- [ ] T011 Run `/ponytail-debt` and resolve every `ponytail:` comment (Constitution X; the plan mandates this post-implementation step)
- [ ] T012 Verify the scenarios in specs/031-furnace-market-bars/quickstart.md against the running app — programmatic checks first (owner visual policy; dev server, if needed, starts detached per the owner's WMI rule, never as an agent background task)
- [ ] T013 Commit and push, then open the PR per the owner's Linear flow (PR creation is pre-approved in-flow); track CI until green and report checks status

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (T002)**: BLOCKS all UI tasks (T006, T007, T008, T009) — Constitution XII gate; engine/test tasks T003–T005 do NOT wait on it
- **US1 (Phase 3)**: After Setup; internal order T003 (tests first) → T004 → T005 → T006 (UI, needs T002)
- **US2 (Phase 4)**: After Setup + T002; may run in parallel with US1 UI work only if different files — in practice sequential after US1 for one worker
- **US3 (Phase 5)**: STRICTLY after US1 is live (removing the furnace control before Market selling exists would take selling away)
- **Polish (Phase 6)**: After all stories complete

### Within Each User Story

- Tests (T003) written BEFORE the implementation (T004); not run locally — CI is the runner
- Reducer before store action before UI
- Story complete before moving to the next priority (US1 → US2 → US3)

### Parallel Opportunities

- T003 (test file) and T002 (design gate) touch nothing overlapping — run together
- T004 and T005 touch different files (`furnace.ts` vs `store.ts`) but T005 needs T004's export — sequential
- T007 and T008 touch different files (`Inventory.tsx` vs `InventoryScreen.tsx`) but the prop contract ties them — sequential (T007 then T008)

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 Setup → T002 design gate (parallel with T003)
2. T003 tests → T004 reducer → T005 store → T006 Market UI
3. **STOP and VALIDATE**: bars sellable from the Market, Ores tab byte-identical
4. PR-ready checkpoint (SC-001, SC-002, SC-006 verifiable)

### Incremental Delivery

1. US1 → validate → next
2. US2 → validate (capacity math unchanged) → next
3. US3 → validate (furnace is production-only) → T010–T013 polish, CI green

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- Ponytail skill (full intensity) is ACTIVE for every code task (Constitution X); mark deliberate simplifications with `ponytail:` comments; `/ponytail-debt` (T011) resolves them
- Ores surface is sacred: MarketPanel.tsx is never edited (FR-003 / SC-006)
- Bar row count is content-driven — never hardcode 9 (spec Assumptions, Principle II)
- Commit after each task or logical group; push the branch at T013