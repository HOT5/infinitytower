# Implementation Plan: Tool rework — wood starter pickaxe, crafted tiers, durability

**Branch**: `028-tool-rework` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the rusty starter with a free **wood pickaxe** (tier 1, same stats);
remove credit purchase for tool tiers entirely — every non-starter tier is
**crafted from mined materials** (`OreCost[]` recipes); add **durability**
(Decimal, per owned tool) with a soft worn penalty (global threshold fraction
+ hits factor, applied through the resolver's `effectiveHitsPerSwing` seam)
and flat-cost material **repair**. Ship a **v15 → v16** save migration that
remaps rusty → wood and seeds durability. All new data is declarative content
validated at load (FR-012). Modifiers are deferred (owner decision).

## Technical Context

**Language/Version**: TypeScript (strict) on the web; React 18 + Vite

**Primary Dependencies**: break_infinity.js `Decimal` via `src/lib/decimal.ts`
(the sole importer); NO new dependencies (ponytail rung 4)

**Storage**: local-first localStorage saves — versioned JSON, pure
serialize/migrate (`src/engine/save/`)

**Testing**: Vitest — **CI-only per owner policy** (never run locally in
workers); local gates `npm run typecheck` + `npm run lint`

**Target Platform**: modern browsers; single-player, offline-capable

**Project Type**: single web app; layered `content/ → engine/ → state/ → ui/`
(dependencies point downward only)

**Performance Goals**: 60 fps UI; pure engine tick; migration O(authored
content) — one pass over owned ids

**Constraints**: Constitution I–XII (v3.0.0); stacked branch — `028-tool-rework`
starts at `027-unique-ore-icons` head `8e08736` (one line on GitHub); no PRs
from plan/tasks steps; npm only

**Scale/Scope**: 7 pickaxe tiers, 49 ore channels, 17 shafts, 4 auto-miner
tiers — one content file, ~6 engine/state files, 2 UI surfaces

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — no violations, so
Complexity Tracking stays empty.*

| Principle | Status | How |
|---|---|---|
| I. Spec-driven | ✅ | This plan implements the committed spec `specs/028-tool-rework/spec.md` (0d70be7); behavior changes trace to FR-001…FR-013 |
| II. Data-driven content | ✅ | Recipes, repair costs, durability numbers, penalty knobs are authored content in `mining.ts`; engine reads them generically — adding/retuning a tier is a data edit (FR-013) |
| III. Decimal everywhere | ✅ | Durability values + `wearPerSwing` + recipe `qty` are Decimal; native `number` only for bounded tuning ratios (`wornThresholdFraction`, `wornHitsFactor` ∈ (0,1]) and existing bounded counters — precedent: `rareFreq`, `effectPerLevel` |
| IV. Deterministic engine | ✅ | Penalty and wear are pure functions; NO new RNG draws; `hitExtract` change is arithmetic only; reducers keep the same-reference reject convention |
| V. Save compatibility | ✅ | v15 → v16 preserving migration (contracts/save-migration-v16.md); deserialize degrades gracefully (warn + seed), never throws; SC-005 byte-equal preservation |
| VI. Independent slices | ✅ | US1 (wood starter) + US2 (crafting) are P1 and playable without US3; US3 (durability) is P2 additive |
| VII. Player-respecting | ✅ | Worn state visible; craft/repair show what is missing; nothing silently consumed on failure |
| VIII. Knowledge capture | ✅ RETIRED | No claude-mem anywhere (Constitution v3.0.0); durable knowledge lives in the Feature Ledger + this feature's artifacts |
| IX. Model-tiered delegation | ✅ | Implement step routes to a Sonnet-tier worker in its workspace; orchestrator (this chain) keeps judgment |
| X. Ponytail | ✅ ACTIVE | Implementation engages the ponytail skill (full); deletion over addition (`buyUpgrade`, `upgradeCost`, Buy UI removed); `/ponytail-debt` run + resolved after implementation (quality gate #6) |
| XI. Composable extraction | ✅ | Penalty rides the existing seam (`Extractable.effectiveHitsPerSwing`, additive field); wear is a store-side helper following the backpack-clamp precedent; `resolve` fold and stage registry untouched; no resolver fork, no combat |
| XII. Frontend-design gate | ✅ REQUIRED | ToolPanel/EquipmentScreen/styles.css change → `/frontend-design` MUST run before UI tasks (research R11); engine/content tasks skip the gate |

## Project Structure

### Documentation (this feature)

```text
specs/028-tool-rework/
├── spec.md                          # committed (0d70be7)
├── plan.md                          # this file
├── research.md                      # Phase 0 — decisions R1–R11
├── data-model.md                    # Phase 1 — content/state/save model + tuning table
├── quickstart.md                    # Phase 1 — validation guide
├── contracts/
│   ├── save-migration-v16.md        # binding migration algorithm + test scenarios
│   └── tool-economy.md              # craft/repair/wear/penalty contracts + UI contract
├── checklists/requirements.md       # committed (0d70be7)
└── tasks.md                         # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # wood tier replaces rusty; OreCost; recipe/repairCost/
│                                    #   durabilityMax/wearPerSwing on PickaxeTier; tuning knobs;
│                                    #   crawler pickaxeId retarget; validator: drop items 5/7,
│                                    #   add FR-012 invariants (data-model §4)
├── engine/
│   ├── model.ts                     # MineState.pickaxeDurability?: Record<string, Decimal>
│   ├── economy.ts                   # REMOVE buyUpgrade; ADD craftPickaxe, repairPickaxe
│   │                                #   (contracts/tool-economy.md §1–2)
│   ├── mining/
│   │   ├── toolWear.ts              # NEW (small): applyWear + effectiveHits pure helpers (§3–4)
│   │   ├── extractable.ts           # Extractable.effectiveHitsPerSwing field
│   │   ├── resolver.ts              # MiningAction.toolDurability?; buildExtractable computes hits
│   │   └── stages/hitExtract.ts     # one line: use effectiveHitsPerSwing
│   └── save/
│       ├── schema.ts                # CURRENT_SAVE_VERSION 16; pickaxeDurability serialize/
│       │                            #   deserialize (graceful seed, contracts §3)
│       └── migrate.ts               # migrateV15toV16 + MIGRATIONS[15] (contracts §2)
├── state/
│   └── store.ts                     # REMOVE buyUpgrade action; ADD craftPickaxe/repairPickaxe;
│                                    #   reduceSwing passes toolDurability + applies wear;
│                                    #   admin pickaxe grant seeds full durability
└── ui/
    ├── components/ToolPanel.tsx     # Buy → Craft (missing-materials display); durability readout;
    │                                #   Repair button (contracts §6)
    ├── screens/EquipmentScreen.tsx  # next-up card: credits → recipe materials; equipped-card
    │                                #   durability; ladder cards durability for owned tools
    └── styles.css                   # craft/repair/durability styles (after /frontend-design gate)

tests/unit/
├── mining/
│   ├── economy.test.ts              # update: buyUpgrade suite removed
│   ├── economy.tool-craft.test.ts   # NEW: craft/repair accept/reject (quickstart table)
│   ├── toolWear.test.ts             # NEW: wear clamp/no-op/robots-ignored
│   ├── hitExtract.test.ts           # update: penalty throughput + never-blocked
│   ├── resolver.test.ts             # update: toolDurability seam
│   └── save-migration-v16.test.ts   # NEW: 7 scenarios (contracts/save-migration-v16.md §4)
├── content/mining-content.test.ts   # NEW/extend: FR-012 validator invariants
└── ui/ToolPanel.test.tsx            # update: Craft/Repair enablement, no Buy control
```

**Structure Decision**: single-project layout unchanged. The diff is
surgical: one content file, five engine/state files (+ one small new
`toolWear.ts`), two UI surfaces + styles, tests mirroring the existing
`tests/unit/mining/` + `tests/unit/ui/` layout. No new directories, no new
dependencies, no resolver fork.

## Complexity Tracking

No Constitution Check violations — this table stays empty.