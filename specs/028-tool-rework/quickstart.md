# Quickstart — validation guide (M-004.1 Tool rework)

**Feature**: `028-tool-rework` | **Date**: 2026-12-17

Prerequisites: `npm install` (npm — NEVER pnpm; owner policy). Tests are
CI-only per owner policy: run them locally ONLY via CI; local gates are
typecheck + lint.

## Static gates (local)

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
```

Content validation runs at module load (`validateMiningContent`) — a content
typo throws in dev on import, so `npm run dev` booting cleanly IS the
validator smoke test.

## Unit tests (CI — GitHub Actions on PR push)

New/updated tests, mapped to acceptance scenarios:

| Test file | Covers |
|---|---|
| `tests/unit/mining/economy.tool-craft.test.ts` (new) | craft accept/reject paths (§1), repair accept/reject (§2), no-materials-consumed-on-failure (US3 sc.5, SC-004) |
| `tests/unit/mining/economy.test.ts` (update) | `buyUpgrade` REMOVED — delete its suite; sellAll/sellOre untouched |
| `tests/unit/mining/hitExtract.test.ts` (update) | penalty: worn throughput < full, still yields at 0 durability (US3 sc.2, SC-003); full-durability hits unchanged |
| `tests/unit/mining/toolWear.test.ts` (new) | wear decrements equipped only, clamps at 0, no-op at 0, robots never wear (FR-005/FR-010) |
| `tests/unit/mining/save-migration-v16.test.ts` (new) | the 7 scenarios in [contracts/save-migration-v16.md §4](./contracts/save-migration-v16.md) (US1 sc.2, SC-005) |
| `tests/unit/mining/resolver.test.ts` (update) | `toolDurability` action field; effectiveHits seam |
| `tests/unit/content/mining-content.test.ts` (new or extend existing validator suite) | FR-012 invariants (data-model §4): starter-no-recipe, non-starter-recipe, unknown ore channel, qty ≤ 0, bounds |
| `tests/unit/ui/ToolPanel.test.tsx` (update) | Craft/Repair enablement + missing-materials display; NO Buy control (SC-002/SC-006) |

## Manual scenarios (`npm run dev`)

1. **US1 starter**: fresh game → Wooden Pickaxe equipped; mine all four
   starter veins (Copper, Lignite Coal, Coal, Copper-Tin); ladder shows no
   rusty row (SC-001).
2. **US2 crafting**: with chalcopyrite/coal stock, craft Iron → owned,
   materials consumed, Equip works; craft without prerequisites/stock →
   visibly unavailable, nothing consumed; no Buy-with-credits control on any
   tier (SC-002).
3. **US3 durability**: mine ~200+ swings with wood → durability drops, worn
   band shows reduced hits (measurable), ore still yields; Repair with
   materials → back to max; Repair without materials → nothing consumed
   (SC-003/SC-004).
4. **Migration**: load a v15 fixture save with rusty owned+equipped and
   iron…quantum owned → wood replaces rusty, high tiers preserved at full
   durability, credits/inventory/veins unchanged (SC-005).
5. **Auto-miners**: Crawler Drone still swings on its shaft after the retarget;
   robot mining never touches player durability (FR-010).

## Constitution gates for the implement step

- Ponytail skill ACTIVE for all code (Principle X); `/ponytail-debt` run and
  resolved after implementation (gate #6).
- `/frontend-design` invoked BEFORE any UI task (Principle XII, research R11).
- Feature Ledger (`.specify/memory/roadmap.md`) row M-004.1 updated to
  ✅ Implemented (gate #4).
- CI green before the PR is reported ready (owner policy: tests in CI only).