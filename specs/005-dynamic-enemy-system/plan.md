# Implementation Plan: Dynamic Enemy System

**Branch**: `005-dynamic-enemy-system` | **Date**: 2026-06-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-dynamic-enemy-system/spec.md`

## Summary

Replace fixed per-zone enemy lists with **dynamic, bounded zone encounter rules**. Enemy names and
roles become reusable predefined content; each zone declares eligible enemies, an inclusive
enemy-count range, inclusive combat-stat ranges, and inclusive XP / Spirit Stone reward ranges.
Starting or replaying a zone generates one concrete **active run** with a roster of resolved enemy
instances. That active run is persisted so screen switches, refreshes, exports/imports, and reloads
cannot reroll enemies or rewards. The engine remains pure and deterministic by using an explicit
seeded RNG state and storing generated outcomes; saves migrate from v2 to v3 without losing player
progress.

## Technical Context

**Language/Version**: TypeScript 5.5.x (strict mode).

**Primary Dependencies**: React 18, Vite 5, break_infinity.js `Decimal` (existing). **No new
runtime dependency**: implement a tiny pure seeded PRNG in `src/engine/rng.ts` rather than adding a
package.

**Storage**: Browser `localStorage` through the existing save pipeline. This feature changes the
serializable game state and MUST bump `CURRENT_SAVE_VERSION` from 2 to 3. A v2 -> v3 migration
preserves Spirit Stones, level, XP, attributes, current floor/zone, cleared zones, and lifetime
counters, then creates a valid active run for the current zone.

**Testing**: Vitest + @testing-library/react/jsdom. Add unit tests for seeded RNG, dynamic roster
generation, bounded stat/reward rolls, validation, v2 -> v3 migration, active-run stability across
serialize/deserialize/reconcile, progression through generated rosters, and preview range
selectors. Update existing combat/progression/preview tests to the new data shape.

**Target Platform**: Modern evergreen browsers; offline-capable, single-player, local-first.

**Project Type**: Single-project frontend web app.

**Performance Goals**: 60 fps UI; roster generation is O(enemy count) and runs only when a fresh
zone run starts (initial load, deliberate zone selection, same-zone replay after clear). Preview
range derivations are bounded by authored zone rule count and remain cheap for the shipped content.

**Constraints**: Constitution I-VIII. Gameplay quantities use `Decimal` once instantiated; authored
content ranges may be native finite numbers but are lifted into `Decimal` in engine math. Engine
randomness must be explicit, seedable, serializable, and never use `Math.random()` or `Date.now()`.
UI renders state/selectors and dispatches intents only; no combat/reward math in React. Existing
save compatibility is mandatory.

**Scale/Scope**: Content/model/save/engine/state plus preview/UI display touchpoints. Expected source
edits: `src/engine/model.ts`, `combat.ts`, new `rng.ts`, new `encounters.ts`, `progression.ts`,
`actions.ts`, `state.ts`, `validate.ts`, `preview.ts`, `engine/save/schema.ts`,
`engine/save/migrate.ts`, `content/tower.ts`, likely new `content/enemies.ts`, and focused UI
format updates in Tower/Combat preview surfaces. Tests in `tests/unit/*` plus existing smoke tests
if visible labels/counts change.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | How this plan complies |
|---|-----------|------------------------|
| I | Spec-Driven Development | Feature spec and checklist exist under `specs/005-dynamic-enemy-system/`; this plan derives directly from FR-001-FR-022 and user stories P1 -> P2. |
| II | Data-Driven Content | Dynamic enemies are declarative: reusable enemy types + per-zone encounter/range rules. Roster generation is generic over those rules; no per-enemy bespoke code. |
| III | Arbitrary-Precision Numbers | Resolved gameplay stats and rewards are `Decimal`; save serialization persists them as strings. Native numbers remain only for finite authored bounds/weights and indices. |
| IV | Deterministic, Seedable, Testable Engine | Add a pure seeded RNG and persist RNG state + generated active run. No `Math.random()`/`Date.now()` in engine. Tests seed rolls and assert exact outcomes/bounds. |
| V | Save Compatibility & Versioning | Save version bumps to v3 with a forward v2 -> v3 migration and reconciliation that creates a valid same-zone encounter without dropping progress. |
| VI | Incremental Slices | Implementation can ship P1 generated rosters/bounds first, then P2 reload stability/content-author ergonomics and preview polish. Each story has independent tests. |
| VII | Player-Respecting | Ranges are visible before selection, actual rolls stay within displayed bounds, reloads do not reroll, and no network/account/tracking is added. |
| VIII | Knowledge in Obsidian | Planning can be logged via the optional `after_plan` obsidian-mind hook; implementation must update the vault per completed user story. |

**Result**: PASS (initial). No Constitution violations; Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/005-dynamic-enemy-system/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── content-schema.md
│   ├── engine-api.md
│   ├── preview-selectors.md
│   └── save-schema.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output from /speckit.tasks, not created by this command
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── enemies.ts       # NEW: reusable predefined enemy identities (name + role/archetype)
│   ├── tower.ts         # UPDATE: zones use encounter rules instead of fixed enemy lists
│   └── index.ts         # UPDATE if aggregate content gains enemyTypes
├── engine/
│   ├── model.ts         # UPDATE: content ranges, GeneratedEnemy, ActiveZoneRun, RNG/save state
│   ├── rng.ts           # NEW: pure seeded PRNG + bounded integer/decimal helpers
│   ├── encounters.ts    # NEW: generateZoneRun(), activeEnemyFromRun(), range helpers
│   ├── combat.ts        # UPDATE: activeEnemy reads generated run; rewards come from instance
│   ├── progression.ts   # UPDATE: advance by generated roster length; regenerate same zone after clear
│   ├── actions.ts       # UPDATE: punch/select/ascend wire generated runs and persisted rewards
│   ├── state.ts         # UPDATE: initial state creates first active run
│   ├── validate.ts      # UPDATE: validate pools, ranges, weights, enemy type refs
│   ├── preview.ts       # UPDATE: expose quantity/stat/reward ranges from zone encounter rules
│   └── save/
│       ├── schema.ts    # UPDATE: save v3 serialization/deserialization for RNG + activeRun
│       └── migrate.ts   # UPDATE: v2 -> v3 migration and v3 reconciliation
└── ui/
    ├── components/
    │   ├── CombatView.tsx   # UPDATE if current enemy/run count labels change
    │   └── ZonePreview.tsx  # UPDATE to show quantity + stat/reward ranges
    └── screens/
        └── TowerScreen.tsx  # UPDATE defeated/remaining from active generated run/ranges

tests/
├── unit/
│   ├── rng.test.ts
│   ├── encounters.test.ts
│   ├── combat.test.ts
│   ├── progression.test.ts
│   ├── validate.test.ts
│   ├── migrate.test.ts
│   └── preview.test.ts
└── smoke/
    └── app.test.tsx        # Update only if visible shell assertions change
```

**Structure Decision**: Keep the existing single-project React/Vite architecture and downward-only
layering. The feature is engine/content/save-heavy with a small UI display update. Random roster
generation belongs in `engine/encounters.ts` and `engine/rng.ts` because it mutates gameplay state;
preview remains read-only in `engine/preview.ts`; React receives already-derived values.

## Phase Breakdown

- **Phase 0 - Research**: Resolve seeded RNG strategy, persisted active-run shape, dynamic content
  schema, v2 -> v3 migration/reconciliation, preview range rules, validation rules, and testing
  approach. Output: [research.md](./research.md).
- **Phase 1 - Design**: Define data model, content/engine/preview/save contracts, and quickstart
  validation guide. Output: [data-model.md](./data-model.md), [contracts/](./contracts/),
  [quickstart.md](./quickstart.md), and updated agent context.
- **Phase 2 - Tasks** (`/speckit.tasks`): Generate tasks ordered P1 rosters/bounds -> save stability
  -> authoring/preview polish -> migration/regression hardening.
- **Phase 3 - Implement** (`/speckit.implement`): Build in vertical slices, running focused unit
  tests after each engine/save slice and full quality gates before completion.

## Complexity Tracking

> Not required. Constitution Check passed with no violations.

## Post-Design Constitution Re-Check

Re-evaluated after Phase 1 artifacts: **PASS**. The design keeps content declarative, stores all
unbounded generated gameplay values as `Decimal` strings in save v3, introduces explicit seeded RNG
state and a persisted active run for deterministic reloads, provides a v2 -> v3 migration, and keeps
UI math-free by deriving preview/combat values in engine selectors. No Complexity Tracking entries
needed.
