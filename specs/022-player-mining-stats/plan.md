# Implementation Plan: Player Base Stats & Upgrade Bonuses

**Branch**: `022-player-mining-stats` | **Date**: 2026-07-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/022-player-mining-stats/spec.md`

## Summary

Invert the mining model. Today the equipped **pickaxe is the stats** — `hitExtract`
reads `pickaxe.hitsPerSwing / yieldMin / yieldMax` and `buildExtractable` reads
`pickaxe.maxHardnessTier / maxDensityTier`. This feature introduces authored
**base stats** for the player and turns every upgrade (pickaxes **and** a new
non-pickaxe stat-upgrade source) into **modifiers** that stack on the base.
Effective ability = `base + Σ active modifiers`, computed by one pure function and
threaded to the resolver so extraction reads **effective stats**, never a single
source's raw numbers. A **Luck** stat biases the yield roll toward the top of its
range (wiring the already-present, currently-unused `luck` param on
`rollDecimal`).

Technical approach: a pure `computePlayerStats(content, sources) → PlayerStats`
(generic modifier fold) computed at the **store boundary** and passed to the
resolver via `MiningAction.stats`. The resolver **fold is unchanged** (Principle
XI) — only the runtime `Extractable` seam swaps `pickaxe` for `stats`. Pickaxe
tiers and the new stat upgrades carry declarative `StatModifier[]` (Principle II).
Save bumps **v11 → v12** with a forward migration that adds an empty
`statUpgradeLevels` map (Principle V). Auto-miners adapt to the new
stats-carrying action, which lets us **delete** the existing inline
pickaxe-patch `ponytail:` hack.

## Technical Context

**Language/Version**: TypeScript (strict) — existing project standard.

**Primary Dependencies**: React 18 + Vite; `break_infinity.js` via the sole wrapper
`src/lib/decimal.ts`. No new dependencies (ponytail rung 4 — luck already exists in
`rng.ts`).

**Storage**: Local-first versioned JSON save (`localStorage`); current
`CURRENT_SAVE_VERSION = 11` → **12**.

**Testing**: Vitest (`npm run test`) — unit (resolver/stages/economy/migration/rng)
+ smoke (`tests/smoke/app.test.tsx`, includes the combat-regex gate).

**Target Platform**: Web (fixed 1280×720 fit-to-window viewport).

**Project Type**: Single-project idle/incremental game — four layers
`content/ → engine/ → state/ → ui/`.

**Performance Goals**: 60 fps click loop; `computePlayerStats` runs per swing at the
store boundary — O(#modifiers), negligible.

**Constraints**: Determinism (no `Math.random()` / `Date.now()` under `engine/`);
Decimal for unbounded gameplay quantities; forward-only save migration; no combat.

**Scale/Scope**: Single-player, offline-capable. This feature touches
`content/mining.ts`, `engine/model.ts`, `engine/mining/{resolver,extractable,stages/*}.ts`,
a new `engine/mining/stats.ts`, `engine/save/{schema,migrate}.ts`, `engine/autoMiner.ts`,
`state/store.ts`, and the equipment/stat UI (design-gated).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Verdict | Notes |
|---|-----------|---------|-------|
| I | Spec-Driven Development | ✅ | `spec.md` approved; clarification resolved (ship non-pickaxe source). |
| II | Data-Driven, Open-Ended Content | ✅ | Base stats, pickaxe modifiers, and stat upgrades are declarative content. Adding a source/modifier is a data entry (SC-005/FR-009). |
| III | Decimal Everywhere | ✅ | `yieldMin/Max` and `luck` are `Decimal`; `hitPower`, `hardnessCap`, `densityCap` stay bounded `number` counters (R9 exception, unchanged from today's `hitsPerSwing`/tier ints). Modifier `value` is `Decimal`. |
| IV | Deterministic Engine | ✅ | `computePlayerStats` is pure; luck bias uses the seeded `rollDecimal`; no clock/RNG outside seeded state. Same seed + same effective stats → identical outcome (FR-011/SC-007). |
| V | Save Versioning | ✅ | v11 → v12 forward migration adds `statUpgradeLevels: {}`; preserves all prior progress; `loadGame` never throws (FR-010/SC-006). |
| VI | Independently-Shippable Slices | ✅ | P1 base baseline → P1 pickaxe-as-bonus → P2 luck → P3 non-pickaxe source. P1 alone is a viable MVP. |
| VII | Player-Respecting Design | ✅ | Honest base/bonus/effective display (FR-008/SC-008); no dark patterns. |
| VIII | Knowledge in claude-mem | ✅ | Plan-stage decisions logged to claude-mem before implementation; `after_plan` optional hook available. |
| IX | Model-Tiered Delegation | ✅ | Orchestrator plans; Sonnet implements engine/content/UI against this plan; Haiku runs typecheck/lint/test. |
| X | Ponytail Minimalism | ✅ | Reuse existing `rollDecimal(luck)` (no new RNG); one small generic fold; **delete** the auto-miner inline pickaxe-patch hack. No speculative stats beyond those the spec consumes. |
| XI | Composable, Data-Driven Extraction | ⚠️ Justified | The resolver **fold is byte-identical**. The `Extractable` seam swaps `pickaxe → stats` in `buildExtractable` (a helper, not the fold) — a *seam improvement* the constitution explicitly wants ("if adding a normal mechanic forces editing the resolver, fix the seam generically"), not a per-mechanic fork. No combat introduced; the combat-regex smoke gate stays green. See Complexity Tracking. |
| XII | Frontend-Design Skill Gate | ⚠️ Gate pending | The base/bonus/effective stat panel and the stat-upgrade purchase UI are visual/interactive surface changes → `/frontend-design` MUST run before any UI implementation begins. Engine/content/state slices proceed without it. |

**Result**: PASS with two flagged items — the XI seam change is justified below;
the XII gate is a required pre-UI step recorded in tasks, not a violation.

## Project Structure

### Documentation (this feature)

```text
specs/022-player-mining-stats/
├── plan.md              # This file
├── research.md          # Phase 0 — design decisions
├── data-model.md        # Phase 1 — types, state, content, migration
├── quickstart.md        # Phase 1 — runnable validation guide
├── contracts/
│   ├── player-stats.md          # computePlayerStats + combination rules + luck
│   └── save-migration-v12.md    # v11 → v12 forward migration
├── checklists/
│   └── requirements.md  # Spec quality checklist (all pass)
└── tasks.md             # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                     # + baseStats, PickaxeTier.modifiers, statUpgrades, StatModifier; validators
├── engine/
│   ├── model.ts                      # + MineState.statUpgradeLevels
│   ├── rng.ts                        # unchanged (luck already supported)
│   ├── mining/
│   │   ├── stats.ts                  # NEW — PlayerStats + computePlayerStats (pure fold)
│   │   ├── resolver.ts               # MiningAction gains `stats`; buildExtractable reads stats (fold unchanged)
│   │   ├── extractable.ts            # Extractable.pickaxe → Extractable.stats
│   │   └── stages/
│   │       ├── hitExtract.ts         # read stats.hitPower / yieldMin/Max / luck
│   │       └── extract.ts            # read stats (pickChannel kept)
│   ├── autoMiner.ts                  # compute miner PlayerStats; delete inline pickaxe-patch hack
│   └── save/
│       ├── schema.ts                 # + statUpgradeLevels (de)serialize; CURRENT_SAVE_VERSION = 12
│       └── migrate.ts                # + migrateV11toV12
├── state/
│   └── store.ts                      # compute stats at swing boundary; buyStatUpgrade action; selectors
└── ui/
    ├── screens/EquipmentScreen.tsx   # base/bonus/effective panel (design-gated)
    ├── components/ToolPanel.tsx      # pickaxe modifier deltas (design-gated)
    └── components/StatUpgrades.tsx   # NEW — non-pickaxe stat-upgrade shop (design-gated)

tests/
└── unit/mining/
    ├── stats.test.ts                 # NEW — combination rules, floors, stacking, capability best-of
    ├── stats.luck.test.ts            # NEW — luck bias within bounds (SC-004)
    ├── save-migration-v12.test.ts    # NEW — v11 → v12 preserves progress
    ├── hitExtract.test.ts            # updated — stats-driven
    └── resolver.test.ts              # updated — stats-driven
```

**Structure Decision**: Single-project, existing four-layer architecture. The new
concept lives in one new engine file (`engine/mining/stats.ts`) plus data in
`content/mining.ts`; every other change adapts an existing seam. No new top-level
directories, no new dependencies.

## Complexity Tracking

> Only the two ⚠️ Constitution items need justification.

| Item | Why needed | Simpler alternative rejected because |
|------|-----------|--------------------------------------|
| `Extractable.pickaxe → stats` (Principle XI seam edit to `buildExtractable`) | Extraction must read **effective** stats (base + all sources), not one tool's raw fields (FR-004). The stat block cannot be derived from the pickaxe alone. | Keeping `pickaxe` and reading its raw fields cannot represent base + multiple stacked sources (fails FR-001/002/003). Passing a *synthetic "effective pickaxe"* was considered but has no home for `luck` and blocks "new stat = data" (SC-005). The fold itself stays byte-identical — only the context's carried data changes, which is the seam the constitution says to fix generically. |
| `PickaxeTier` stat fields → generic `modifiers: StatModifier[]` | FR-002/FR-009 require every source to *contribute modifiers* and a new modifier/source to be **data-only**; SC-005 requires a new source to take effect with no engine change. A generic modifier list is the seam that delivers this. | Retaining named pickaxe fields (`yieldMin`, `hitsPerSwing`, …) forces per-field engine handling and fails "new stat/source = data-only." The churn (UI + auto-miner) is unavoidable because those consumers already read the raw fields; migrating them to the stat block is the rebuild the spec asks for, not added complexity. Saves are unaffected (they store `equippedPickaxeId`, not stats). |
