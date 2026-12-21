# Implementation Plan: Mining XP Purpose — Research Level Gates + Prestige

**Branch**: `HOT5/056-mining-xp-research` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Three additive slices on the existing mining stack (Constitution VI):

1. **Research level gates (P1)** — `ResearchNodeDef.minMiningLevel` (optional,
   validated 1–99); pinned gates: `efficient-mining` none, `gold-smelting` 8,
   `deep-drilling` 10, `redstone-smelting` 15, `neutronium-forging` 20.
   `buyResearchNode` inserts the level check between prereqs and cost;
   `researchNodeViews` exposes `requiredLevel` / `levelBlocked` with the
   pinned reason text.
2. **Prestige (P1)** — explicit action at mining level ≥ 25: `miningXp` resets
   to `ZERO` (level → 1), Prestige Points `floor((level − 20) / 5)` granted
   (25 → 1, 30 → 2, 50 → 6). Everything else untouched. Save schema bumps
   **v19 → v20** (see research R1 — the task's "v6 → v7" is stale; the repo
   is already at v19).
3. **Automation tree (P2)** — first prestige unlocks three one-time upgrades
   (authored data, `MiningContent.automationUpgrades`): `auto-sell` cost 1,
   `speed` cost 1 (interval × 0.75), `yield` cost 2 (× 1.5). Effects hook
   into the existing continuous-fill core (`effectiveSwingIntervalMs`,
   `effectiveYieldMultiplier`, sell-when-full via `sellMinerOre` pricing).
   Robots still grant no mining XP.

Ascendancy is FUTURE, out of scope. The RuneScape XP curve is untouched.

All design decisions are resolved in [research.md](./research.md) — no
NEEDS CLARIFICATION remains except the v19 → v20 confirmation (research R1).

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts` (Constitution III). No new dependencies — existing
helpers cover everything (`miningLevelFromXp`, `sellMinerOre` pricing,
`validateMiningContent`).

**Storage**: localStorage saves, versioned JSON envelopes
(`src/engine/save/` — `schema.ts` v19 → **v20**, `migrate.ts` walker +
`migrateV19toV20`, `storage.ts` load pipeline unchanged).

**Testing**: Vitest, CI-only (owner policy — tests authored here, never run
locally in workers; CI runs typecheck/lint/test on the PR). Playwright
probes against the live dev server for UI reasons and the prestige flow;
no screenshots.

**Target Platform**: desktop web (existing game), offline-capable, local-first.

**Project Type**: incremental idle game; layered architecture
`content/ → engine/ → state/ → ui/` (dependencies point downward only).

**Performance Goals**: 60 fps UI unchanged; level derivation is the existing
≤ 99-entry frozen-table scan; auto-miner modifiers are O(1) checks in the
existing fill core.

**Constraints**: engine purity (no `Math.random`/`Date.now` in engine);
determinism (seeded RNG only); save-forward compatibility (never crash,
never lose progress — Constitution V); prestige point pool is a bounded
integer (bounded-count precedent); UI work must clear the frontend-design
gate (Principle XII) before implementation.

**Scale/Scope**: 1 content field + 1 content array; 1 new engine module
(`src/engine/prestige.ts`); 2 store actions; 1 migration step; UI: level
reasons on the research screen + prestige button + automation tree panel.

## Constitution Check

*GATE: passed before Phase 0 (research.md) and re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | spec.md approved (commit fbca462); this plan → tasks → implement. |
| II. Data-Driven Content | ✅ | Gates are a field on `ResearchNodeDef`; tree upgrades are `AutomationUpgradeDef` entries in `mining.ts`; costs/effects validated by `validateMiningContent`. Adding a tree upgrade is a data entry. |
| III. Decimal | ✅ | `miningXp` stays Decimal; prestige points are a bounded integer pool (bounded-count precedent). No native `number` for gameplay quantities beyond the bounded display level. |
| IV. Deterministic/Seeded | ✅ | Pure reducers only; level derived via `miningLevelFromXp`; no clock/random added. Robots grant no XP by construction (unchanged). |
| V. Save Compatibility | ✅ | v19 → v20 + `migrateV19toV20`: seeds `mine.prestige` empty, preserves every other field; deserialize degrades malformed `prestige` gracefully. Contract: `contracts/save-migration-v20.md`. |
| VI. Incremental Slices | ✅ | Gates (Story 1) ship alone; prestige (Story 2) next; tree (Story 3) last. Each independently testable. |
| VII. Player-Respecting | ✅ | Explicit prestige action (no accidental reset); button shows the grant; honest level reasons. |
| VIII. (RETIRED) | n/a | No claude-mem capture required (v3.0.0). |
| IX. Model-Tiered Delegation | ✅ | Plan authored by orchestrator tier; implementation routed to implementation tier per tasks. |
| X. Ponytail | ✅ | Reuse `miningLevelFromXp`, `sellMinerOre` pricing, existing fill core; no new abstractions. Ponytail skill engaged during implementation; `/ponytail-debt` run after. |
| XI. Composable Extraction | ✅ | No resolver fork: speed/yield modify the existing `robotFillRates` inputs; auto-sell reuses `sellMinerOre`. No combat code anywhere. |
| XII. Frontend-Design Gate | ✅ (gate recorded) | Research screen reason text and prestige/tree UI must clear `/frontend-design` before implementation writes UI code. |

## Project Structure

### Documentation (this feature)

```text
specs/056-mining-xp-purpose/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # research-gates.md, prestige-and-automation-tree.md, save-migration-v20.md
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created by this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts            # ADD ResearchNodeDef.minMiningLevel, AutomationUpgradeDef,
│                            #   automationUpgrades array + pinned values, validator rules
├── engine/
│   ├── research.ts          # buyResearchNode level check; NodeView requiredLevel/levelBlocked
│   ├── prestige.ts          # NEW: prestigePointsForLevel, prestige, buyAutomationUpgrade,
│   │                        #   automationViews
│   ├── autoMiner.ts         # effective* accept prestige modifiers; auto-sell on full
│   ├── model.ts             # MineState.prestige?: PrestigeState
│   └── save/
│       ├── schema.ts        # CURRENT_SAVE_VERSION 20; SerializedMineState.prestige
│       └── migrate.ts       # migrateV19toV20 + walker registration
├── state/
│   └── store.ts             # actions: prestige, buyAutomationUpgrade
└── ui/
    ├── screens/ResearchScreen.tsx   # level reason rendering
    └── components/                  # prestige button + automation tree panel
tests/unit/                        # research gates, prestige, tree, migration, auto-miner modifiers
```

**Structure Decision**: existing four-layer layout; the only new module is
`src/engine/prestige.ts` (mirrors `src/engine/research.ts`). No new
dependencies, no new screens — the tree lives as a panel beside the
existing research/automation surfaces.

## Complexity Tracking

None — no constitution violations. The only deviation from the task's
binding inputs is the save-version numbering (v6 → v7 in the task vs.
v19 → v20 in the repo, research R1); it is a correction of fact, not a
design decision, and is flagged as an open item for the owner.

## Open Questions for the Owner

1. Confirm the save bump is **v19 → v20** (the repo is at v19; the task's
   "v6 → v7" predates the v7–v19 migrations).
2. Confirm the pinned tree values: auto-sell 1 pt, speed 1 pt (interval
   × 0.75), yield 2 pts (× 1.5), sell-when-full semantics.
