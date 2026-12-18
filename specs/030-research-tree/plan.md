# Implementation Plan: Research tree — research points, nodes, and effects

**Branch**: `030-research-tree` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Add a **dedicated research-points currency** earned only by converting
credits at an authored fixed bundle (10,000 cr → 25 RP), spent on
**declarative research nodes** (5 authored: two extraction bonuses, two
recipe unlocks, one tool-tier unlock, forming a branch-and-converge tree).
Node effects land additively: extraction bonuses fold through the mining
pipeline as a NEW appended `researchBonus` stage (0 RNG draws, factor travels
action → context like 028's `toolDurability`); recipe unlocks append a bar +
recipe to the existing smelting set; the tool unlock appends a tier-8
`neutronium` pickaxe to the (still linear) craft chain. Research state is an
optional `MineState.research` slice persisted via a **v17 → v18** migration
with graceful seeding. Existing crafting (028), smelting (029), auto-miners,
and market flows are untouched (FR-009); no hazard content (FR-011, deferred
to M-015). One new `ResearchScreen` + nav pill + wallet chip (after the
`/frontend-design` gate); adding a node is a content-data-only change (SC-004).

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

**Performance Goals**: 60 fps UI; the research bonus stage is O(channels) per
break, 0 RNG draws; node views O(nodes × prereqs) with ≤ dozens of nodes
(inline scan, no index — research R12)

**Constraints**: Constitution I–XII (v3.0.0); stacked branch —
`030-research-tree` starts at `029-smelting` head `26e8762` (PR #39 open / in
review; do NOT rebase onto main, do NOT touch 027/028/029 branches or PRs
#38/#39); npm only; no claude-mem (Principle VIII retired); the OreIcon
snapshot test stays red by owner waiver (out of scope for 030)

**Scale/Scope**: 5 research nodes, 1 new tool tier, 2 bars + 2 recipes, one
tuning entry, ~5 engine/state/content files (+1 small new engine module +1
new stage file), 1 new UI screen + nav entry + wallet chip, styles

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — no violations, so
Complexity Tracking stays empty.*

| Principle | Status | How |
|---|---|---|
| I. Spec-driven | ✅ | This plan implements the committed spec `specs/030-research-tree/spec.md` (6eb734c); behavior changes trace to FR-001…FR-012 |
| II. Data-driven content | ✅ | Nodes, effects, the new tier/bars/recipes are authored data in `mining.ts`; the node engine is generic over `ResearchNodeDef` — adding a node is a data entry with zero core edits (FR-003/SC-004); validator invariants pin references, acyclicity, costs |
| III. Decimal everywhere | ✅ | `points`, `cost`, `multiplier`, `creditsCost`, `pointsGain`, bar `sellPrice`, recipe qtys are Decimal; native `number` only where the repo already allows it (recipe `durationMs`, R9 precedent); no new bounded-counter fields beyond `researchedNodeIds: string[]` |
| IV. Deterministic engine | ✅ | Reducers are pure, same-reference rejects; the `researchBonus` stage draws 0 RNG (counter accounting unchanged); the factor is a pure function of (researched set, content); no `Math.random()`/`Date.now()` anywhere in the new code; replay byte-identical per state+seed (FR-007/R4) |
| V. Save compatibility | ✅ | v17 → v18 additive seed (contracts/save-migration-v18.md); `parseResearch` degrades gracefully (seed + warn, unknown node ids dropped), never throws; older saves chain through the walker; SC-002 round-trip tested |
| VI. Independent slices | ✅ | US1 (conversion) + US2 (buy + extraction effect) are P1 and playable alone; US3 (tool/recipe unlocks) and US4 (tree screen) are P2 additive — the screen is shippable after the engine |
| VII. Player-respecting | ✅ | Balance + conversion visible next to credits; disabled affordances mirror reducer predicates; rejected actions consume nothing and show why; no passive accrual (US1 sc.3); locked nodes name missing prerequisites (no dark patterns) |
| VIII. Knowledge capture | ✅ RETIRED | No claude-mem anywhere (Constitution v3.0.0); durable knowledge lives in the Feature Ledger + this feature's artifacts |
| IX. Model-tiered delegation | ✅ | Implement step routes to a Sonnet-tier worker in its workspace; orchestrator (this chain) keeps judgment |
| X. Ponytail | ✅ ACTIVE | Implementation engages the ponytail skill (full); reuse over addition (029 optional-slice + graceful-parse checklist, 028 action-enrichment + effective-value seam, 029 nav-widening precedent, `buyBackpackUpgrade` reject shape); `/ponytail-debt` run + resolved after implementation (quality gate #6) |
| XI. Composable extraction | ✅ | The bonus is a NEW stage file appended to the `actionStages.swing` registry — the sanctioned seam; the fold loop and existing stages are untouched (one-line context widen = v6 precedent); no resolver fork, no per-node branches; auto-miner path untouched (R7); yields stay a keyed channel map |
| XII. Frontend-design gate | ✅ REQUIRED | `ResearchScreen` + `App.tsx` nav/chip + `styles.css` + gated-row filtering → `/frontend-design` MUST run before any UI task (research R10); engine/content tasks skip the gate |

## Project Structure

### Documentation (this feature)

```text
specs/030-research-tree/
├── spec.md                          # committed (6eb734c)
├── plan.md                          # this file
├── research.md                      # Phase 0 — decisions R1–R12
├── data-model.md                    # Phase 1 — content/state/save model + tuning table
├── quickstart.md                    # Phase 1 — validation guide
├── contracts/
│   ├── save-migration-v18.md        # binding migration algorithm + test scenarios
│   ├── research-engine.md           # reducer/helper/stage/gate contracts + UI contract
├── checklists/requirements.md       # committed (6eb734c)
└── tasks.md                         # Phase 2 output (/speckit-tasks — NOT by this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # ADD ResearchNodeDef/ResearchEffect types + tuning.
│                                    #   researchConversion; researchNodes[] (5 entries,
│                                    #   research R8); neutronium pickaxe tier appended
│                                    #   (chain stays linear); gold-bars/redstone-bars +
│                                    #   smelt-gold/smelt-redstone appended; validator
│                                    #   §5 invariants (refs resolve, acyclic, costs > 0)
├── engine/
│   ├── model.ts                     # ADD ResearchState; MineState.research? (optional,
│   │                                #   029 precedent)
│   ├── research.ts                  # NEW (small): convertCreditsToResearch,
│   │                                #   buyResearchNode, researchYieldFactor,
│   │                                #   researchUnlockState, researchNodeViews —
│   │                                #   contracts/research-engine.md §1–3
│   ├── mining/
│   │   ├── resolver.ts              # WIDEN ONLY: MiningAction.researchYieldFactor?,
│   │                                #   one-line pass into buildExtractable, append
│   │                                #   researchBonus to actionStages.swing (fold
│   │                                #   untouched — v6/028 precedent)
│   │   ├── extractable.ts           # ADD Extractable.researchYieldFactor: Decimal
│   │   └── stages/
│   │       └── researchBonus.ts     # NEW stage: multiply yielded channels by the
│   │                                #   factor, 0 RNG draws, ctx unchanged when ×1
│   ├── economy.ts                   # craftPickaxe: reject research-locked tier
│   │                                #   (same-reference; helper from research.ts)
│   ├── furnace.ts                   # queueBatch: reject research-locked recipe
│   │                                #   (same-reference)
│   ├── state.ts                     # createInitialMiningState seeds research
│   │                                #   { points: ZERO, researchedNodeIds: [] }
│   └── save/
│       ├── schema.ts                # CURRENT_SAVE_VERSION 18; serialize research
│       │                            #   explicitly; parseResearch graceful (contracts §3)
│       └── migrate.ts               # migrateV17toV18 + MIGRATIONS[17] (contracts §2)
├── state/
│   └── store.ts                     # ADD actions convertCreditsToResearch /
│                                    #   buyResearchNode{nodeId}; reduceSwing enriches
│                                    #   the action with researchYieldFactor (helper)
└── ui/
    ├── App.tsx                      # local AppScreen widen "| research" (029 precedent),
    │                                #   NAV_ENTRIES pill, conditional render, RP wallet
    │                                #   chip beside credits (FR-010)
    ├── screens/ResearchScreen.tsx   # NEW: balance header, conversion row (affordance
    │                                #   mirror), node list from researchNodeViews
    │                                #   (state badge, missing prereqs named, cost,
    │                                #   effect, Buy) — contracts §6
    ├── components/ToolPanel.tsx     # hide research-locked tier until unlocked (R5)
    ├── screens/EquipmentScreen.tsx  # same gate in the nextPick predicate (R5)
    ├── screens/FurnaceScreen.tsx    # filter research-locked recipe rows (R6)
    └── styles.css                   # research styles (AFTER /frontend-design gate)

tests/unit/
├── mining/
│   ├── research.test.ts             # NEW: convert/buy accept+reject paths, helpers,
│   │                                #   bonus determinism via resolve (0 draws, replay
│   │                                #   identical, ×1.25/×1.5 scaling) — quickstart table
│   ├── save-migration-v18.test.ts   # NEW: scenarios in contracts/save-migration-v18.md §4
│   ├── economy.tool-craft.test.ts   # extend: locked-tier reject, unlocked craft ok
│   └── furnace.test.ts              # extend: locked-recipe reject, unlocked queue ok
├── content/mining-content.test.ts   # extend: §5 research validator invariants
└── ui/
    ├── ResearchScreen.test.tsx      # NEW: nav entry, node states, conversion affordance
    └── research-gating.test.tsx     # NEW (or folded into ToolPanel/FurnaceScreen tests):
                                     #   gated tier/recipe hidden until researched
```

**Structure Decision**: single-project layout unchanged. The diff is surgical:
one content file (types + one array + tuning entry + appended tier/bars/
recipes + validator section), one small new engine module (`research.ts`),
one new stage file + two one-line resolver widens, save schema + migration,
two existing reducers gain a gate check, one store action set, one new screen
+ nav + chip + styles, tests mirroring `tests/unit/mining/` +
`tests/unit/content/` + `tests/unit/ui/`. No new directories, no new
dependencies, no resolver fork, no auto-miner/market changes.

## Complexity Tracking

No Constitution Check violations — this table stays empty.