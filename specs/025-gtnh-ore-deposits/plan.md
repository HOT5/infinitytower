# Implementation Plan: GTNH-Style Ore Deposit Generation

**Branch**: `025-gtnh-ore-deposits` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the flat per-ore `regenMix` deposit generation with GTNH-style
**weighted veins**: each shaft hosts a set of authored vein definitions
(`VeinDef`) selected by spawn weight through the seeded PRNG; each vein
authors a 4-slot material mix (primary / secondary / in-between / sporadic)
with Decimal amount bands derived from GTNH 2.9.3 data. One new pure helper
(`src/engine/mining/veins.ts`) serves every generation call site (initial
seeding, auto-regen, paid Resurvey, robot fill rates, stock quote) — no
resolver rewrite, no new stage, no UI change (vein identity hidden, FR-011).
Save bumps v13→v14 re-seeding transient deposits while preserving all player
progress 1:1. The feature also delivers its pinned reference document
`docs/gtnh-2.9.3-ore-reference.md` (GTNH 2.9.3 + upstream commit 98f5fee,
full research scope: veins, small ores, smelting, alloys, elements) from
which every authored game value traces (FR-009/FR-010).

## Technical Context

**Language/Version**: TypeScript (strict) on React + Vite — existing stack, no change

**Primary Dependencies**: break_infinity.js `Decimal` via `src/lib/decimal.ts` (sole importer); no new dependencies (ponytail ladder rung 4–5: the vein helper is ~60 lines of stdlib arithmetic over the existing `src/engine/rng.ts` PRNG)

**Storage**: localStorage JSON save; schema v13 → **v14** (deposits re-seeded on migration; `SiteState` serialized shape unchanged)

**Testing**: Vitest — **CI only** (owner policy: never run locally); after push, watch GitHub Actions and report. New tests: vein model (determinism, slot semantics, weight shares), migration v13→v14; existing `regenMix`-shaped tests updated (`stages.ensure-regen.test.ts`, `resolver.test.ts`, `migrate.v4tov5.test.ts`)

**Target Platform**: web (desktop browser), single-player offline

**Project Type**: web game (idle/incremental mining)

**Performance Goals**: 60 fps UI; deposit generation is O(veins + materials) per regen — negligible vs. the tick budget

**Constraints**: deterministic seeded RNG only (Constitution IV — no `Math.random`/`Date.now` in engine); Decimal for all amounts (III); content load-time validation (dev throws, prod logs); no progression-gate regression (FR-006/FR-007); no UI surface change (FR-011)

**Scale/Scope**: 4 shafts × ~3–4 veins × 3–6 materials ≈ 40–60 authored material entries; 1 reference doc; ~10 source files touched; 3 test files updated + 2 added

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* — **PASS** (re-checked post-design: see below)

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | Owner-approved spec (2026-12-17, zero open questions); plan → tasks → implement follow |
| II. Data-Driven Content | ✅ | Veins are declarative data in `src/content/mining.ts`; adding a vein = one data entry, zero core-loop changes |
| III. Decimal Everywhere | ✅ (with justified note) | Amount bands `startMin`/`startMax` are `Decimal`. `spawnWeight`/`rareFreq` are native bounded tuning ratios (percentages/relative weights, never grow unboundedly) — same precedent as `costGrowth`, `effectPerLevel`, `hitsPerSwing` (research §R9 of 013). No gameplay *quantity* uses native number |
| IV. Deterministic Engine | ✅ | Vein select + deposit rolls draw only from the seeded PRNG threaded through state; exact draw protocol fixed in contracts/vein-generation.md §4 (research R7); `expectedDeposit` draws none; no `Math.random`/`Date.now` |
| V. Save Compatibility | ✅ | v13→v14 forward migration (`migrateV13toV14`, walker pattern); deposits are transient and re-seeded; inventory/credits/upgrades/unlocks preserved 1:1; never throws (warn + graceful degrade) |
| VI. Incremental Slices | ✅ | US1 (vein model on all shafts) + US2 (reference doc) are P1; US3 (multi-vein variety) is authored content on the same model — P2 ordering respected; validator enforces only the spec's hard edge (empty vein set rejected), ≥2 veins/shaft verified by US3 test |
| VII. Player-Respecting | ✅ | Offline-capable, no network, no dark patterns; re-seed is strictly kinder than zeroing (SC-004: mine again immediately) |
| VIII. (RETIRED) | ✅ | claude-mem not used (constitution v3.0.0); no `memory_add` requirements anywhere in this feature |
| IX. Model-Tiered Delegation | ✅ | Planning/orchestration here (Opus tier); implementation tasks route to Sonnet-tier workers; CI-check reporting is mechanical (Haiku-tier capable) |
| X. Ponytail Active | ✅ | Ponytail `full` engaged for this session and mandated in every implementation task spec; ladder applied (reuse `rng.ts`, `rollDecimal`, walker patterns; ~60-line helper instead of new abstractions); `/ponytail-debt` run post-implementation is a quality gate |
| XI. Composable Extraction | ✅ | **No resolver rewrite**: `actionStages.swing = [ensureRegen, hitExtract]` unchanged; `ensureRegen` keeps its slot and delegates to the shared pure helper; `resolver.ts` gets only the 2 content-shape edits in `buildExtractable` (allowed-set + missingThresholds filter); keyed yield channels untouched; no combat code |
| XII. Frontend-Design Gate | ✅ (not triggered) | Zero UI surface change (FR-011: vein identity hidden; `MineScreen`/`VeinPanel`/`SwingButton` untouched; `selectActiveMineOreRows` keeps its output shape). Data/engine-only change → gate skipped per its own scope clause |

**Architecture invariants (roadmap §4)**: content is data (veins in `content/mining.ts`, load-time validated); one pure `resolve(action, site, content, rng)` — fold untouched; keyed yield channels — unchanged; no combat code.

**Post-design re-check**: design (research R1–R7 → data-model/contracts) introduces no new violation; the only engine-file edits outside `content/` are call-site swaps to the shared helper and the v14 migration — all seam-preserving per Principle XI.

## Project Structure

### Documentation (this feature)

```text
specs/025-gtnh-ore-deposits/
├── spec.md                          # owner-approved (commit 65eda03)
├── plan.md                          # this file
├── research.md                      # Phase 0 output
├── data-model.md                    # Phase 1 output
├── quickstart.md                    # Phase 1 output
├── contracts/
│   ├── vein-generation.md           # content schema + algorithm + RNG protocol + validators
│   └── save-migration.md            # v13→v14 binding algorithm + preservation table
└── tasks.md                         # Phase 2 output (/speckit-tasks — NOT this command)
```

### Source Code (repository root)

```text
docs/
└── gtnh-2.9.3-ore-reference.md      # NEW — pinned GTNH reference doc (FR-009/FR-010 deliverable)

src/
├── content/
│   └── mining.ts                    # MODIFY — VeinDef/VeinMaterialDef types; NodeTypeDef.veins
│                                    #   replaces regenMix; ~40–60 authored material entries;
│                                    #   validators 12/13 replaced by vein invariants
├── engine/
│   ├── mining/
│   │   ├── veins.ts                 # NEW — pure helper: selectVein, rollDeposit,
│   │   │                            #   expectedDeposit, veinMaterialIds (no RNG in the last)
│   │   ├── resolver.ts              # MODIFY — buildExtractable: allowed set +
│   │   │                            #   missingThresholds filter over veinMaterialIds (fold untouched)
│   │   └── stages/
│   │       └── ensure-regen.ts      # MODIFY — delegate fresh-draw to veins.ts helper
│   ├── state.ts                     # MODIFY — rollFreshRemaining internals → vein model; VERSION = 14
│   ├── economy.ts                   # MODIFY — computeMineStockValue weights → expectedDeposit
│   ├── autoMiner.ts                 # MODIFY — robotFillRates weights → expectedDeposit
│   └── save/
│       ├── schema.ts                # MODIFY — CURRENT_SAVE_VERSION = 14 (shape unchanged)
│       └── migrate.ts               # MODIFY — migrateV13toV14 + MIGRATIONS[13] entry
└── state/
    └── store.ts                     # MODIFY — selectActiveMineOreRows: vein material union
                                    #   (output shape unchanged; UI components untouched)

tests/
├── unit/mining/
│   ├── veins.test.ts                # NEW — determinism, slot semantics, weight shares (SC-001/002/003)
│   ├── save-migration-v14.test.ts   # NEW — re-seed + 1:1 preservation (SC-004)
│   ├── stages.ensure-regen.test.ts  # MODIFY — regenMix refs → vein model, draw counts per contract §4
│   ├── resolver.test.ts             # MODIFY — regenMix ref → vein model
│   └── migrate.v4tov5.test.ts       # MODIFY — regenMix refs → vein model
```

**Structure Decision**: Single web project (existing layout). The only new
source file is the pure vein helper; the only new doc file is the pinned
GTNH reference under `docs/` (durable cross-feature reference — research R6).
No new directories under `src/`; `engine/mining/` already hosts stages and
helpers (`backpack.ts` precedent for a sibling pure module).

## Complexity Tracking

No Constitution Check violations requiring justification. The native-number
tuning fields (`spawnWeight`, `rareFreq`) are covered by the Principle III
row above (bounded ratios, existing precedent) — no Complexity Tracking entry
needed.