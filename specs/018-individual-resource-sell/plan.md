# Implementation Plan: Individual Resource Selling

**Branch**: `019-individual-resource-sell` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/018-individual-resource-sell/spec.md`

## Summary

Add per-ore sell buttons to the Market screen. The player can sell their entire stash of one ore type in one click at the current market price without affecting other ores. "Sell All" remains unchanged. Implementation: one new pure economy function `sellOre`, one new action type in the store, and a per-card button wired through `MarketPanel` + `MarketScreen`.

## Technical Context

**Language/Version**: TypeScript 5.x (strict)

**Primary Dependencies**: React 18, break_infinity.js (via `src/lib/decimal.ts`), Vitest

**Storage**: N/A — no state shape change; no save migration needed

**Testing**: Vitest (`npm run test`)

**Target Platform**: Browser (fixed 1280×720 viewport)

**Project Type**: Idle/incremental browser game

**Performance Goals**: No-op on zero-stock ore (same reference returned); re-render only when credits change.

**Constraints**: All payout arithmetic must use `Decimal`. `sellOre` must be pure — no `Math.random()`, no `Date.now()`. Settle-then-sell ordering from `contracts/market.md §4` applies.

**Scale/Scope**: 4 files touched — `economy.ts`, `store.ts`, `MarketPanel.tsx`, `MarketScreen.tsx`. No new files, no new dependencies, no save migration.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development | ✅ PASS | spec 018 exists |
| II. Data-Driven Content | ✅ PASS | No new content entries; no engine seam changes |
| III. Decimal Everywhere | ✅ PASS | `sellOre` uses Decimal throughout; no native number for payout |
| IV. Deterministic Engine | ✅ PASS | `sellOre` is pure — no `Math.random()`, no `Date.now()`; settle step lives in store dispatch per `sellAll` pattern |
| V. Save Versioning | ✅ PASS | No `MiningState` shape change; no migration needed |
| VI. Composable Resolver | ✅ PASS | Resolver untouched; economy-layer only |
| VIII. claude-mem | ⏳ POST | Update after implementation via `memory_add` |
| IX. Save Compatibility | ✅ PASS | No state changes |
| X. Ponytail Minimalism | ✅ PASS | `sellOre` is ~10 lines mirroring `sellAll`; no abstraction added |
| XI. Composable Extraction Resolver | ✅ PASS | No resolver changes |
| XII. Frontend-Design Gate | ⚠️ GATE | **Must invoke `/frontend-design` before touching `MarketPanel.tsx`** |

**Gate summary**: No violations. Principle XII gate must be cleared before implementation of UI files.

## Project Structure

### Documentation (this feature)

```text
specs/018-individual-resource-sell/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/           ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit-tasks)
```

### Source Code (files touched)

```text
src/engine/economy.ts               ← add sellOre() pure function
src/state/store.ts                  ← add { type: "sellOre"; oreId: string } action + reducer case
src/ui/components/MarketPanel.tsx   ← add onSellOre prop + per-card sell button
src/ui/screens/MarketScreen.tsx     ← wire onSellOre → store.dispatch
tests/unit/economy.test.ts          ← extend with sellOre unit tests
```

**Structure Decision**: Single-project layout (existing). No new directories. No new modules.

---

## Phase 0: Research

### Decision Log

**D1 — `sellOre` as a sibling of `sellAll` in `economy.ts`**
- Decision: Add `sellOre(state, content, oreId)` directly to `economy.ts`.
- Rationale: Identical pattern — pure, Decimal, clock-free. One more export in the same module; no abstraction needed.
- Alternatives considered: Generalise `sellAll` to accept a filter predicate → rejected (over-engineering; `sellAll` callers don't need to know about `sellOre`).

**D2 — Settle-then-sell ordering for `sellOre`**
- Decision: Store `case "sellOre"` settles market first (same as `sellAll`), then calls `sellOre`.
- Rationale: Binding ordering from existing `contracts/market.md §4`; per-ore sell must respect the same invariant.
- Alternatives considered: Settle inside `sellOre` → rejected (breaks pure-function Constitution IV invariant).

**D3 — Full-quantity sell only (no partial)**
- Decision: `sellOre` always sells the entire stash of that ore.
- Rationale: Spec assumption; simplest interaction. Partial sell is a separate story.

**D4 — Button placement inside `mkt-card`**
- Decision: Add a sell button inside the existing `mkt-card` div when `hasStock` is true.
- Rationale: Co-location with ore price/stock is natural; no new layout regions.
- Alternatives considered: Separate column → more layout complexity, no clarity gain.

**D5 — No new state shape, no save migration**
- Decision: `inventory` and `credits` already exist in `MiningState`; `sellOre` only mutates those two fields.

---

## Phase 1: Design & Contracts

See [data-model.md](./data-model.md), [contracts/](./contracts/), and [quickstart.md](./quickstart.md).
