# Implementation Plan: GTNH Vein Rework — 17 Overworld Veins as Shafts, GTNH Material Ore Universe

**Branch**: `026-gtnh-vein-rework` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the current 4 shafts / 15 fantasy ore channels with the **17 GTNH base
Overworld veins** (`docs/gtnh-ore-veins-tool-requirements.csv` roster — see
research R1) as 17 player-facing shafts, one vein per shaft, and switch the ore
universe to the **49 distinct GTNH materials** of those veins' slot cells
(research R3). The 025 vein engine (`src/engine/mining/veins.ts`) is untouched:
a one-vein `NodeTypeDef` simply always draws its vein (FR-007). The work is a
**content edit + save migration (v14→v15) + additive UI widening**:

- `src/content/mining.ts`: 49 `OreType`s, 17 `MineDef`s / 17 single-vein
  `NodeTypeDef`s with GTNH slot semantics, retuned shaft unlock rules,
  validator ore-count 15 → 49.
- `src/engine/save/`: `CURRENT_SAVE_VERSION = 15`, `migrateV14toV15` —
  deposit re-seed + ore remap/value-preserve + shaft-unlock re-evaluation
  (contract `contracts/save-migration-v15.md`).
- `docs/gtnh-2.9.3-ore-reference.md` §5: roster reconciliation + per-vein
  authored notes for the new content (FR-009 traceability).
- UI widening (17-shaft selector, 49 ore rows/market cards) reusing the
  Charcoal Forge idiom — `/frontend-design` gate runs **before** any UI edit
  (Principle XII).

No resolver, engine-stage, RNG or state-shape change. Pickaxe ladder
shape/costs unchanged (research R6).

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, Vite (shipped stack — roadmap ADR 2026-06-14)

**Primary Dependencies**: `break_infinity.js` (`Decimal` wrapper `src/lib/decimal.ts`); no new dependencies

**Storage**: localStorage save envelope, versioned + migratable (`src/engine/save/`); current schema v14 → v15

**Testing**: vitest, CI-only (owner policy — no local test runs); 36 test files on disk

**Target Platform**: desktop browser (offline, single-player); Windows dev

**Project Type**: web game (SPA), content-driven engine

**Performance Goals**: unchanged (pure resolve, O(oreTypes) market settle — 49 channels is trivially within budget)

**Constraints**: Constitution I–XII (content=data; all gameplay numbers `Decimal`; seeded RNG; versioned migratable saves; no resolver edits; `/frontend-design` gate before UI; `/ponytail-debt` post-implementation); no PR without owner approval; roadmap ledger updated at feature end (quality gate 4)

**Scale/Scope**: ~910-line content module rewritten in place (data only), one new migration step, ~6 UI files widened additively; 49 ore channels, 17 shafts

## Constitution Check

*GATE evaluated pre-Phase 0 and post-Phase 1 — both PASS, no violations, Complexity Tracking empty.*

| Principle | Verdict |
|---|---|
| I. Spec-Driven | ✅ spec approved (owner decisions item 21/22); this plan implements its FRs |
| II. Data-Driven Content | ✅ every new number is authored data in `src/content/mining.ts`; zero engine branches per ore/shaft (FR-007) |
| III. Decimal Everywhere | ✅ prices, material bands, capacities, credits are `Decimal`; native `number` only for bounded tuning ratios (`spawnWeight`, `rareFreq`, tier codes) per the 025/024 precedent |
| IV. Deterministic Seeded Engine | ✅ deposits drawn via existing `selectVein`/`rollDeposit`; migration threads the save's own RNG; no `Math.random`/`Date.now` under `src/engine/` |
| V. Save Compatibility | ✅ forward migration v14→v15; progress preserved 1:1 or value-preserved (remap table, research R5); never throws; malformed degrades gracefully |
| VI. Incremental Slice | ✅ one shippable vertical slice: content + migration + UI widening; M-004.1 tool rework explicitly out (FR-013) |
| VII. Player-Respecting | ✅ nothing silently lost on migration (research R5); starter shaft minable with starter pickaxe (SC-006) |
| VIII. RETIRED | n/a (claude-mem retired 2026-12-17) |
| IX. Model-Tiered Delegation | ✅ code work goes to a worker; planning done in this chat |
| X. Ponytail | ✅ skill active for implementation; reuse-first: existing vein engine, existing content schema, existing migration walker; legacy price constants in the migration carry a `ponytail:` comment (one-shot legacy table); `/ponytail-debt` run post-implementation |
| XI. Composable Extraction | ✅ no resolver/`actionStages` edits; keyed channels widen additively exactly as 013/018/021/023/024 did |
| XII. Frontend-Design Gate | ✅ tasks.md sequences `/frontend-design` BEFORE any UI edit (17-shaft selector, ore rows, market cards) |

Development Workflow quality gates (spec acceptance, CI-green typecheck/lint/test,
migration tests, roadmap ledger update, ponytail + debt sweep, frontend gate) are
all reflected as tasks in the next SDD step.

## Project Structure

### Documentation (this feature)

```text
specs/026-gtnh-vein-rework/
├── plan.md              # This file
├── research.md          # Phase 0 — roster, tier mapping, prices, unlocks, migration, ladder decisions
├── data-model.md        # Phase 1 — authored tables (49 ores, 17 veins/shafts, remap table)
├── quickstart.md        # Phase 1 — validation guide (CI scenarios)
├── contracts/
│   └── save-migration-v15.md  # binding migration algorithm + preservation table
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts            # REWRITTEN DATA: 49 oreTypes, 17 mines/nodeTypes/veins,
│                            #   unlock rules, validator ore-count 15→49 (schema types unchanged)
├── engine/
│   ├── save/
│   │   ├── schema.ts        # CURRENT_SAVE_VERSION 14 → 15
│   │   └── migrate.ts       # + migrateV14toV15, MIGRATIONS[14]
│   └── mining/veins.ts      # UNCHANGED (FR-007 — one-vein node type works as-is)
├── state/
│   └── store.ts             # UNCHANGED (evaluateShaftUnlocks is content-generic)
├── ui/                      # ADDITIVE widening only, AFTER /frontend-design gate:
│   ├── components/          #   ShaftSelector (17 items), ore rows / market cards /
│   │                        #   undiscovered strip render N channels generically
│   └── screens/             #   verify no 4-shaft/15-ore hardcoding leaks
docs/
├── gtnh-2.9.3-ore-reference.md   # §5: roster reconciliation + new per-vein notes (FR-009)
.specify/memory/roadmap.md        # ledger row M-017.2 → ✅ at feature end (quality gate 4)
tests/
└── unit/mining/                  # CI-only: migration v15, vein content, economy widening
```

**Structure Decision**: existing single-project layout; no new files outside
`contracts/` + `save-migration-v15.md`. The feature adds no engine module —
the 025 vein helpers already express every needed shape.

## Complexity Tracking

No Constitution violations — table intentionally empty.

Notes on deliberate scope discipline (not violations):
- The pickaxe ladder is NOT retuned (research R6): its shape already covers the
  new ore tier range; FR-005's retune lands on ore gates, prices and shaft
  unlocks, which is where the universe switch actually bites.
- The admin panel (`HOT5/feat-admin-panel`, pending branch) hardcodes the old
  15-ore/4-shaft grant lists; it is out of scope here — noted as a merge-time
  follow-up in tasks, not pre-built.