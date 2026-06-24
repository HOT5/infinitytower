# Implementation Plan: Ore Tier Unlocks, Pickaxe Thresholds & Mine Restock Economy

**Branch**: `016-ore-tier-unlocks` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-ore-tier-unlocks/spec.md`

## Summary

Implement a full progression rebalance by expanding the ore catalog to 15 real ores, enforcing dual-threshold mining eligibility (hardness + density), introducing a 7-tier pickaxe ladder, constraining mine ore bands by tier, and replacing implicit auto-replenish economy with explicit refresh transactions: Mine 1 refresh stays free/infinite, while Mine 2+ refresh costs 25–30% of mine stock value and is blocked on insufficient funds. Keep all mechanics deterministic and save-compatible.

## Baseline Validation

- `npm run typecheck`: pass
- `npm run lint`: pass
- `npm run test`: pass
- `npm run build`: pass

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18, Vite 5.

**Primary Dependencies**: break_infinity.js for gameplay values, React UI, Vitest + Testing Library.

**Storage**: localStorage versioned save envelope (`CURRENT_SAVE_VERSION` expected to bump 7→8).

**Testing**: Vitest unit + smoke tests; deterministic seeded tests for mining eligibility and restock outcomes.

**Target Platform**: Browser single-player web app (offline-capable, fixed-stage viewport).

**Project Type**: Single-project web application (`src/` + `tests/`).

**Performance Goals**: Preserve current responsive gameplay feel (60fps UI cadence), keep mining eligibility and restock checks O(number of ore channels in active mine), and avoid per-frame heavy recomputation.

**Constraints**: Decimal-only gameplay values, deterministic seeded RNG, mine refresh outcome deterministic for identical inputs, no hidden multipliers, Mine 1 free/unlimited refresh only.

**Scale/Scope**: 15 ore definitions, 7 pickaxe tiers, mine-tier ore bands and refresh-policy updates, new refresh action flow, migration + save persistence updates, and UI feedback for blocked eligibility/refresh.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Spec-Driven Development | ✅ PASS | Plan derived from `specs/016-ore-tier-unlocks/spec.md`. |
| II. Data-Driven Content | ✅ PASS | Ore catalog, pickaxe thresholds, mine bands, and refresh policy authored as content data. |
| III. Decimal Everywhere | ✅ PASS | Ore values, costs, and affordability checks remain Decimal. |
| IV. Deterministic / Seeded | ✅ PASS | Eligibility and refresh calculations remain pure for identical state + seed. |
| V. Save Compatibility | ✅ PASS | Includes preserving migration v7→v8 for new progression/restock state fields. |
| VI. Incremental Slices | ✅ PASS | P1 thresholds + Mine 1/2 rules; P2 restock transactions + gating; P3 economy tuning + UX visibility. |
| VII. Player-Respecting Design | ✅ PASS | Blocking rules and requirements are explicit before action. |
| VIII. Obsidian Knowledge Capture | ⏳ DEFERRED | Covered by optional post-plan/post-implement hooks. |
| IX. Model-Tiered Delegation | ✅ PASS | Planning done in high-reasoning pass with mechanical validation delegated to CLI checks. |
| X. Ponytail Minimalism | ✅ PASS | Extends existing content/state/save seams, no new dependency planned. |
| XI. Composable Extraction | ✅ PASS | Resolver remains generic; threshold logic is additive stage/content validation. |
| XII. Frontend-Design Gate | ⚠️ REQUIRED BEFORE UI IMPLEMENTATION | UI requirement/affordability indicators require `/frontend-design` before implementation. |

**Post-Phase-1 Re-check**: PASS for planning. Principle XII remains a mandatory pre-implementation gate.

## Project Structure

### Documentation (this feature)

```text
specs/016-ore-tier-unlocks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── mining-thresholds-and-eligibility.md
│   ├── mine-refresh-economy.md
│   └── save-migration-v8.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                       # EDIT: 15-ore catalog, 7 pickaxes, tiered mine bands, refresh policies
├── engine/
│   ├── model.ts                        # EDIT: owned pickaxes + mine refresh/depletion state fields
│   ├── economy.ts                      # EDIT: refresh cost math + affordability checks
│   ├── state.ts                        # EDIT: initial mine stock/restock seed logic with Mine 1 special rule
│   ├── mining/
│   │   ├── resolver.ts                 # EDIT: include threshold-aware ore eligibility path
│   │   └── stages/extract.ts           # EDIT: block ineligible ores, emit requirement feedback payload
│   └── save/
│       ├── schema.ts                   # EDIT: version 8 serialization for new progression/restock fields
│       └── migrate.ts                  # EDIT: v7→v8 preserving migration
├── state/
│   └── store.ts                        # EDIT: refresh action, guard rails, mine-level affordability state
└── ui/
    ├── screens/MineScreen.tsx          # EDIT: mine composition visibility + refresh CTA and blocked state
    ├── screens/EquipmentScreen.tsx     # EDIT: threshold visibility and unlock progression feedback
    ├── components/VeinPanel.tsx        # EDIT: per-ore requirement display and blocked indicators
    ├── components/ToolPanel.tsx        # EDIT: pickaxe threshold rows and next-unlock signaling
    └── styles.css                      # EDIT: visual states for blocked mining and refresh affordability

tests/
├── unit/mining/                        # ADD/EDIT: threshold gating, mine-band constraints, refresh-cost/insufficient-funds tests
├── unit/ui/                            # ADD/EDIT: requirement messaging + refresh blocking surface tests
└── smoke/app.test.tsx                  # EDIT: end-to-end progression + refresh behavior
```

**Structure Decision**: Keep the current single-project architecture and extend existing content/engine/state/UI seams instead of introducing new subsystems.

## Complexity Tracking

No constitution violations requiring exception.
