# Quickstart Validation Guide — Ore Tier Unlocks & Mine Restock Economy (016)

## Prerequisites

- Node 20+
- Install deps: `npm install`
- Read feature docs: [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

## Validation Pipeline

From repo root:

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

All commands must pass before manual validation.

## End-to-End Validation Scenarios

1. **Tier-1 restriction (FR-005)**
   - Equip Rusty Pickaxe.
   - Confirm coal/tin mine successfully and iron+ are blocked with requirement message.

2. **Dual-threshold enforcement (FR-002/003/004/006)**
   - For multiple pickaxe tiers, attempt ores at/beyond thresholds.
   - Confirm both hardness and density must pass.

3. **Mine band constraints (FR-007)**
   - Inspect Mine 1 ore list and verify all are tier 1–2 eligible.
   - Inspect Mine 2+ and verify at least one tier 3+ ore appears.

4. **Refresh economy behavior (FR-008/009/010/011)**
   - Deplete Mine 1 and refresh repeatedly: always free/succeeds.
   - Deplete Mine 2+ and refresh with enough credits: charged 25–30% and restocked same mine.
   - Repeat with insufficient credits: blocked, no state change.

5. **Progression pacing sanity (FR-012, BP-001..004)**
   - Run balancing play loop and validate approximate unlock timing bands between pickaxe tiers.

6. **Visibility of decision data (FR-013)**
   - Before mining or refresh, verify ore thresholds, pickaxe thresholds, and refresh cost/affordability are visible.

7. **Save/load preservation (FR-015)**
   - Save after upgrades/depletion states.
   - Reload and verify owned/equipped pickaxe, mine depletion, and refresh affordability remain consistent.

## Validation Run Notes (2026-06-24)

- ✅ `npm run typecheck`
- ✅ `npm run lint`
- ✅ `npm run test`
- ✅ `npm run build`
