# Implementation Plan: Furnace Bars in Inventory + Market Bars Tab

**Branch**: `031-furnace-market-bars` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Make furnace-produced bars a first-class selling surface: the Market gains an
**Ores / Bars** tab pair (Ores untouched; Bars lists every `content.bars` type
with held amount, flat fixed price, per-type Sell, and Sell everything), the
Inventory lists held bar types alongside ores without touching backpack
accounting, and the Furnace screen loses its sell-all button (passive held-bars
display stays). Technically: one new pure reducer `sellBar(state, content, barId)`
in `src/engine/furnace.ts` mirroring `economy.sellOre`, one new store action
`{ type: "sellBar"; barId }`, and UI changes confined to `MarketScreen.tsx`,
`Inventory.tsx`/`InventoryScreen.tsx`, `FurnaceScreen.tsx`, and `styles.css`.
No save migration, no new dependencies, no new state fields.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (web).

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts`; React; no new dependencies (ladder rung 4 — nothing new
is needed).

**Storage**: localStorage JSON saves (versioned, migratable). This feature
changes NOTHING in the save schema — `state.mine.bars` already exists (v17,
029) and holdings load as-is (FR-010).

**Testing**: Vitest (`tests/unit/**`). Owner policy: **no local test runs** —
tests execute in CI only (GitHub Actions). Local quality gates: `typecheck` +
`lint` green.

**Target Platform**: desktop browsers (local-first, offline-capable).

**Project Type**: web game (idle/incremental), layered architecture
`content/ → engine/ → state/ → ui/`.

**Performance Goals**: 60 fps UI; the Bars tab adds ≤ 9 rows (content-driven),
negligible render cost.

**Constraints**: engine stays pure and clock-free (no `Date.now()`, no
`Math.random()` in reducers); same-reference no-op convention preserved;
Ores-tab behavior byte-identical (FR-003 / SC-006).

**Scale/Scope**: 9 bar types today (row count is content-driven, never
hardcoded); 3 user stories shipped in P1 → P2 → P3 order.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ | Spec approved at `b2a02ec` (`specs/031-furnace-market-bars/spec.md`); plan derives every change from an FR. |
| II. Data-Driven Content | ✅ | Bars tab rows iterate `content.bars` (9 types today) — zero hardcoded row counts or per-bar branches; a 10th bar type appears automatically. |
| III. Decimal Everywhere | ✅ | Bar prices (`BarDef.sellPrice`) and holdings are `Decimal`; `sellBar` uses `mul`/`add`/`lte` only; UI formats via `formatInt`. |
| IV. Deterministic Engine | ✅ | `sellBar` is a pure reducer (no clock, no RNG, no I/O); the store case is clock-free (flat prices — no settle-then-sell ordering needed); unit tests assert exact outcomes. |
| V. Save Compatibility | ✅ | No schema change, no migration; `state.mine.bars` slice already shipped in v17 and loads unchanged (FR-010). |
| VI. Incremental Slices | ✅ | P1 (Market bars selling) is a viable MVP; P2 (Inventory visibility) and P3 (Furnace cleanup) ship independently; P3 explicitly requires P1. |
| VII. Player-Respecting | ✅ | Disabled Sell controls when nothing held (FR-009), honest fixed prices shown per row, no dark patterns. |
| VIII. Knowledge Capture | ✅ (RETIRED) | claude-mem retired (constitution v3.0.0); knowledge lives in spec/plan/tasks + Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan authored at Opus tier (this chat); implementation routed to the Sonnet-tier implement worker per the routing matrix. |
| X. Ponytail | ✅ | Ponytail skill **active for every implementation task** (full intensity); shortest-diff approach chosen throughout (inline Bars tab in MarketScreen, reuse of `mkt-*` classes, deletion of the furnace sell footer + dead CSS); `/ponytail-debt` **must run post-implementation** and resolve all `ponytail:` comments. |
| XI. Composable Extraction | ✅ | No mining-loop or resolver change; the change extends the existing furnace/economy seams with one small pure function (the sanctioned pattern). |
| XII. Frontend-Design Gate | ✅ | UI surface changes (Market tabs, Inventory bars strip, Furnace footer removal) → `/frontend-design` **MUST be invoked before any UI implementation task** and its output is binding; recorded as the first task gate in tasks order. |

**Gate result: PASS** — no violations, no Complexity Tracking entries needed.

Post-Phase-1 re-check: design introduces no new state, no new dependency, no
engine-architecture change; gates still pass (see `research.md` decisions and
`contracts/`).

## Project Structure

### Documentation (this feature)

```text
specs/031-furnace-market-bars/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── bar-sales.md     # engine + store contract (sellBar / sellBars)
│   └── market-bars-ui.md# UI contract (Market tabs, Inventory strip, Furnace removal)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── engine/
│   └── furnace.ts            # MODIFY: add sellBar(state, content, barId) next to sellBars
├── state/
│   └── store.ts              # MODIFY: add { type: "sellBar"; barId } action + case
├── ui/
│   ├── screens/
│   │   ├── MarketScreen.tsx  # MODIFY: Ores/Bars tab state; Bars rows inline (MarketPanel untouched)
│   │   ├── InventoryScreen.tsx # MODIFY: pass held bars view to Inventory
│   │   └── FurnaceScreen.tsx # MODIFY: delete sell-all footer + sellTotal math; keep held-bars display
│   ├── components/
│   │   └── Inventory.tsx     # MODIFY: optional bars strip (held > 0 only), chips beside ore grid
│   └── styles.css            # MODIFY: tab-strip styles; DELETE dead .furn-sellall rules
tests/
└── unit/
    └── mining/
        └── sell-bars.test.ts # MODIFY: per-type sellBar cases (CI-only runs)
```

**Structure Decision**: single web project, existing layers. The engine change
is one pure function in the file that already owns bar economics (`furnace.ts`);
the UI change stays inside the three screens that own the affected surfaces.
No new files except feature docs — `MarketPanel.tsx` is deliberately untouched
so the Ores tab cannot drift (FR-003).

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |