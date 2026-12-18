# Implementation Plan: Smelting — furnace queue, bars from raw ore

**Branch**: `029-smelting` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Add a **furnace with a real-time batch queue**: the player queues a
single-metal smelting recipe (input ore consumed at queue time), batches run
against elapsed engine time and complete offline (bounded, O(queue) catch-up),
and deliver bars into a **new keyed bar inventory** distinct from the mining
inventory. Bars sell for credits at a fixed authored price strictly above the
input ore's market value (validator-enforced, FR-010). The furnace is
**upgradeable** through an authored 3-rung ladder (queue capacity + speed
factor). Ship a **v16 → v17** save migration seeding furnace + bars. All new
content is declarative data validated at load; the queue handler is generic
(FR-007) — adding a recipe is a data entry with zero engine changes.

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

**Performance Goals**: 60 fps UI; queue settle is O(Q) per pass (Q = queue
length); offline catch-up ONE pass — no elapsed replay (research R5)

**Constraints**: Constitution I–XII (v3.0.0); stacked branch — `029-smelting`
starts at `028-tool-rework` head `c374902` (PR #38 open/in review; do NOT
rebase onto main); npm only; no claude-mem (Principle VIII retired)

**Scale/Scope**: 7 bar channels, 7 smelting recipes, 3 furnace rungs — one
content file section, ~4 engine/state files (+1 small new engine module),
1 new UI screen + nav entry, styles

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — no violations, so
Complexity Tracking stays empty.*

| Principle | Status | How |
|---|---|---|
| I. Spec-driven | ✅ | This plan implements the committed spec `specs/029-smelting/spec.md` (8352115); behavior changes trace to FR-001…FR-013 |
| II. Data-driven content | ✅ | Recipes, bars, furnace ladder are authored content in `mining.ts`; the queue handler is generic over recipe data — adding/retuning a recipe is a data edit (FR-007/SC-005) |
| III. Decimal everywhere | ✅ | `inputQty`, `outputQty`, `sellPrice`, `speedFactor`, `upgradeCost` are Decimal; native `number` only for bounded values: `durationMs`/`startMs` (time anchors — R9 precedent), `queueCapacity`/`level` (bounded counters), ms arithmetic |
| IV. Deterministic engine | ✅ | Queue settle + completion are pure arithmetic on engine-input `nowMs`; NO new RNG draws (smelting has no stochastic element); reducers keep the same-reference reject convention; no `Date.now()` inside engine functions — the store passes `nowMs` |
| V. Save compatibility | ✅ | v16 → v17 additive seed (contracts/save-migration-v17.md); deserialize degrades gracefully (warn + seed), never throws; SC-004 zero-delta preservation |
| VI. Independent slices | ✅ | US1 (queue → bars) + US2 (sell bars > ore) are P1 and playable without US3; US3 (furnace upgrade) is P2 additive |
| VII. Player-respecting | ✅ | Batch progress + remaining time visible; unavailable recipes/upgrades visibly disabled; nothing silently consumed on a rejected action; offline progress credited honestly (no lost batches) |
| VIII. Knowledge capture | ✅ RETIRED | No claude-mem anywhere (Constitution v3.0.0); durable knowledge lives in the Feature Ledger + this feature's artifacts |
| IX. Model-tiered delegation | ✅ | Implement step routes to a Sonnet-tier worker in its workspace; orchestrator (this chain) keeps judgment |
| X. Ponytail | ✅ ACTIVE | Implementation engages the ponytail skill (full); reuse over addition (BackpackUpgrade ladder shape, sellAll/sellMinerOre sell pattern, robot lastSwingMs anchor); `/ponytail-debt` run + resolved after implementation (quality gate #6) |
| XI. Composable extraction | ✅ | Bars are a keyed channel map (additive — research R3); smelting is a new generic handler over recipe data, not a mining-loop fork; the resolver, stages, and `resolve` fold are untouched; bars never enter the backpack math |
| XII. Frontend-design gate | ✅ REQUIRED | New `FurnaceScreen` + `App.tsx` nav + `styles.css` → `/frontend-design` MUST run before any UI task (research R11); engine/content tasks skip the gate |

## Project Structure

### Documentation (this feature)

```text
specs/029-smelting/
├── spec.md                          # committed (8352115)
├── plan.md                          # this file
├── research.md                      # Phase 0 — decisions R1–R12
├── data-model.md                    # Phase 1 — content/state/save model + tuning table
├── quickstart.md                    # Phase 1 — validation guide
├── contracts/
│   ├── save-migration-v17.md        # binding migration algorithm + test scenarios
│   ├── furnace-engine.md            # queue settle/queue/sell/upgrade contracts + UI contract
├── checklists/requirements.md       # committed (8352115)
└── tasks.md                         # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # ADD BarDef/SmeltRecipeDef/FurnaceLevelDef types +
│                                    #   bars/smeltRecipes/furnaceLevels content (7/7/3 entries,
│                                    #   research R7); MiningContent gains the 3 arrays;
│                                    #   validator: §4 invariants (FR-010 + SC-003 margin rule)
├── engine/
│   ├── model.ts                     # ADD QueuedBatch, FurnaceState; MineState.furnace?,
│                                    #   MineState.bars
│   ├── furnace.ts                   # NEW (small): settleFurnace (complete + start, one pass),
│                                    #   queueBatch, sellBars, upgradeFurnace, derived helpers
│                                    #   (capacity, speedFactor, batch progress) — contracts §1–4
│   ├── state.ts                     # createInitialMiningState seeds furnace {level:0, queue:[]}
│                                    #   + bars {}
│   └── save/
│       ├── schema.ts                # CURRENT_SAVE_VERSION 17; serialize/deserialize furnace +
│       │                            #   bars (graceful seed, contracts §3)
│       └── migrate.ts               # migrateV16toV17 + MIGRATIONS[16] (contracts §2)
├── state/
│   └── store.ts                     # ADD actions: queueBatch / sellBars / upgradeFurnace /
│                                    #   settleFurnace (tick wiring); tick dispatch fans out to
│                                    #   furnace settle alongside the miner loop
└── ui/
    ├── App.tsx                      # nav entry "Furnace" + screen switch
    ├── screens/FurnaceScreen.tsx    # NEW: furnace header (level, effects, upgrade), queue rows
    │                                #   (progress, remaining), recipe list (affordability),
    │                                #   bar inventory + Sell all (contracts §6)
    └── styles.css                   # furnace styles (AFTER /frontend-design gate)

tests/unit/
├── mining/
│   ├── furnace.test.ts              # NEW: queue accept/reject (capacity, stock), completion
│   │                                #   timing, offline catch-up bounded (quickstart table)
│   ├── sell-bars.test.ts            # NEW (or folded into furnace.test.ts): sellAll-bars value,
│   │                                #   zero-bars no-op
│   ├── save-migration-v17.test.ts   # NEW: scenarios in contracts/save-migration-v17.md §4
│   └── economy.test.ts              # untouched (sellAll/sellOre semantics unchanged)
├── content/mining-content.test.ts   # extend: §4 validator invariants incl. SC-003 margin
└── ui/FurnaceScreen.test.tsx        # NEW: nav entry, queue rows, affordability, sell enablement
```

**Structure Decision**: single-project layout unchanged. The diff is surgical:
one content file (three new arrays + types + validator section), two engine
files + one small new `furnace.ts`, save schema + migration, one store action
set, one new screen + nav + styles, tests mirroring the existing
`tests/unit/mining/` + `tests/unit/content/` + `tests/unit/ui/` layout. No new
directories, no new dependencies, no resolver fork, no market changes.

## Complexity Tracking

No Constitution Check violations — this table stays empty.