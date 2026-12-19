# Implementation Plan: Tier-Grouped Shafts + Mining Experience

**Branch**: `036-tier-shafts-mining-exp` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

## Summary

Two additive slices on the existing mining stack (Constitution VI):

1. **Content reshape (P1)** — collapse the 17 single-vein shafts of 026 into
   THREE tier-grouped shafts (`tier-1` free starter, `tier-2` at 75 cr earned,
   `tier-5` at 2500 cr earned). Each consolidated shaft hosts its tier's vein
   pool in one pooled node type; every fresh deposit (seeding, auto-regen,
   paid Resurvey) draws ONE body by re-authored spawn weights through the
   EXISTING seeded `selectVein` draw. Vein material content moves verbatim
   (FR-004); no engine path changes (FR-001). Saves migrate v18 → v19:
   17→3 shaft-id remap, fresh site seeding, `miningXp` seeded to 0 (FR-008).
2. **Mining XP feedback layer (P2)** — player swings award XP per extracted
   ore unit (`tuning.miningXpPerUnit`, scale 1 — R1) inside the store's pure
   `reduceSwing`; robots never route through it, so auto-miner/offline XP is
   zero by construction (FR-009). Level derives from persisted XP via the
   RuneScape curve in a new pure module `engine/mining/xp.ts` (R5); level is
   NEVER persisted (FR-013). Mine screen shows a level "survey stamp" + XP bar
   + one-shot level-up toast per the frontend-design gate decision (R8).
   Levels are feedback-only — no gameplay effect anywhere (FR-012).

All tuning decisions (scale factor, spawn weights, shaft identity/bands/
refresh, accrual point, toast behavior, migration table, UI design) are
resolved in [research.md](./research.md) — no NEEDS CLARIFICATION remains.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts` (Constitution III). No new dependencies (ladder rung 4:
existing helpers cover everything — `xpFillPercent`/`formatPair`/`formatInt`
in `src/lib/format.ts`, `float-pop` CSS idiom, `rollFreshRemaining` seeding
helper).

**Storage**: localStorage saves, versioned JSON envelopes
(`src/engine/save/` — `schema.ts` v18 → **v19**, `migrate.ts` walker +
`migrateV18toV19`, `storage.ts` load pipeline unchanged).

**Testing**: Vitest, CI-only (owner policy — tests authored here, never run
locally in workers; CI runs typecheck/lint/test on the PR). Seeded-RNG exact
assertions for the draw path (Constitution IV); curve checkpoints pinned
(level 2 = 83 XP; level 99 = 13,034,431).

**Target Platform**: desktop web (existing game), offline-capable, local-first.

**Project Type**: incremental idle game; layered architecture
`content/ → engine/ → state/ → ui/` (dependencies point downward only).

**Performance Goals**: 60 fps UI unchanged; migration adds ≤ 3 seeded deposit
rolls (bounded); level derivation is a ≤ 99-entry frozen-table scan per render
(trivial); no tick-loop cost added.

**Constraints**: engine purity (no `Math.random`/`Date.now` in engine);
determinism (seeded RNG only); save-forward compatibility (never crash, never
lose credits/inventory — Constitution V); UI design fixed by the frontend-
design gate record (research R8) — implement writes NO unrecorded design.

**Scale/Scope**: 17 shafts → 3; 17 node types → 3 pooled; 49 ore channels
unchanged; 1 save-schema bump; 1 new engine module (`mining/xp.ts`); 1 tuning
field; UI: level stamp + XP bar + toast on one screen.

## Constitution Check

*GATE: passed before Phase 0 (research.md) and re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | spec.md approved (Item 45/46); this plan → tasks → implement. |
| II. Data-Driven Content | ✅ | The reshape IS content: 3 `MineDef` + 3 `NodeTypeDef` entries + one `tuning` knob. Zero new engine mechanics; `selectVein` already consumes weight arrays. |
| III. Decimal | ✅ | `miningXp` is Decimal (persisted string); XP math in Decimal; native `number` only for the bounded display level (1–99) — the repo's bounded-tuning-ratio exemption (`hitsLanded`, `rareFreq`, `tierBand` precedent). Curve thresholds are exact integers ≪ 2^53. |
| IV. Deterministic/Seeded | ✅ | No new randomness: deposits draw through the existing seeded `selectVein`/`rollDeposit`; migration seeding threads the saved `rng`. `xp.ts` is pure (frozen table, no clock/random). SC-006: gameplay numbers bit-identical at any level (XP touches no yield/price/unlock path). |
| V. Save Compatibility | ✅ | v19 + `migrateV18toV19`: id remap, fresh site seeding (deposits = regenerable content state; progress fields ride the spreads), `miningXp` optional-with-graceful-default (bars/furnace/research precedent). Never crashes, never loses credits/inventory/pickaxes/miners/furnace/research. Contract: `contracts/save-migration-v19.md`. |
| VI. Incremental Slices | ✅ | US1 (shafts) ships playable alone; US2 (XP feedback) is additive and independently testable. |
| VII. Player-Respecting | ✅ | Clear level/XP feedback, honest numbers via existing formatters; no dark patterns. |
| VIII. (RETIRED) | n/a | No claude-mem capture required (v3.0.0). |
| IX. Model-Tiered Delegation | ✅ | Implement step routes to the cheapest capable worker; plan/spec authored at coordinator tier. |
| X. Ponytail | ✅ | Skill ACTIVE for implement (Constitution mandate); ladder applied throughout research (reuse: format helpers, `float-pop`, `rollFreshRemaining`, `mine-vein__bar` idiom; no new deps, no new component file); `/ponytail-debt` run post-implementation. |
| XI. Composable Extraction | ✅ | No resolver fork, no per-ore branches: pooling is content; XP is reducer-level accounting outside the resolver; robot path untouched. |
| XII. Frontend-Design Gate | ✅ | `/frontend-design` invoked AT PLAN TIME (2026-12-19); binding design decision recorded in research R8 (survey stamp + reused bar/toast idioms). Implement writes code only per that record. |

**Gates: PASS — no violations; Complexity Tracking stays empty.**

## Project Structure

### Documentation (this feature)

```text
specs/036-tier-shafts-mining-exp/
├── spec.md                          # approved (commit 6774e07)
├── checklists/requirements.md       # specify step (commit 6774e07)
├── plan.md                          # This file
├── research.md                      # Phase 0 — R1…R9 (all decisions resolved)
├── data-model.md                    # Phase 1 — state/content/migration model
├── quickstart.md                    # Phase 1 — validation guide
├── contracts/
│   ├── shaft-consolidation.md       # content reshape contract (pools, weights, ladder)
│   ├── mining-xp.md                 # XP accrual + curve contract
│   └── save-migration-v19.md        # v18 → v19 migration contract
└── tasks.md                         # Phase 2 (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # MODIFY — mines: 17 → 3 consolidated (R3);
│                                    #   nodeTypes: 17 single-vein → 3 pooled
│                                    #   (vein records verbatim, new spawnWeights,
│                                    #   R2); tuning.starterMineId → "tier-1";
│                                    #   tuning.miningXpPerUnit: d(1) (R1);
│                                    #   +1 validator check (miningXpPerUnit > 0).
├── engine/
│   ├── mining/
│   │   └── xp.ts                    # NEW — RuneScape curve: xpForLevel,
│   │                                #   miningLevelFromXp, xpProgress (R5). Pure.
│   ├── model.ts                     # MODIFY — MineState.miningXp?: Decimal.
│   ├── state.ts                     # MODIFY — fresh state seeds miningXp d(0);
│   │                                #   (rollFreshRemaining already exported — reused
│   │                                #   by the migration for site seeding, R7).
│   └── save/
│       ├── schema.ts                # MODIFY — CURRENT_SAVE_VERSION 18 → 19;
│       │                            #   SerializedMineState.miningXp?: string;
│       │                            #   deserialize graceful default d(0) + warn.
│       └── migrate.ts               # MODIFY — migrateV18toV19 + MIGRATIONS[18] (R7).
├── state/
│   └── store.ts                     # MODIFY — reduceSwing: miningXp accrual
│                                    #   (scale × Σ result.yields, R4); selectors
│                                    #   unchanged (they read content.mines generically).
└── ui/
    ├── screens/MineScreen.tsx       # MODIFY — level stamp + XP bar in the left
    │                                #   rail, level-up toast (ref-diff pattern, R6/R8).
    └── styles.css                   # MODIFY — ~30 lines: .mine-level* classes on
                                     #   existing tokens/idioms (R8); no other CSS.

# NOT touched (verified — research R9): engine/mining/veins.ts, resolver.ts,
# stages/*, economy.ts, autoMiner.ts, market.ts, storage.ts, VeinPanel.tsx.
```

**Structure Decision**: single-project layout as above. One new file
(`engine/mining/xp.ts`) — the curve is gameplay math and must be pure and
unit-testable (Constitution IV); everything else edits existing files. No new
components, dependencies, or engine seams: the vein-draw seam already supports
pooled multi-vein node types, and the XP seam is the existing pure swing
reducer.

## Complexity Tracking

No Constitution violations — table intentionally empty.