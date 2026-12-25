# Implementation Plan: Steam Age MVP (085)

**Branch**: `HOT5/steam-age-t1-catalog` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)
**Active slice**: T1 only (catalog and reachable gates). T2–T6 follow the owner package plan in later slices.

## Summary

T1 lands the declarative Steam catalog beside the mining content: contract types from design D4–D6 (`SteamContent`, `SourceDef`, `RecipeDef`, `MachineDef`, `GoalDef`, the `Requirement` union, stable string-ID aliases, Decimal `AmountMap`s), the authored `steamContent` exactly per the catalog document (8 sources, 10 recipes, 4 machines, the `steam` utility, 12 goals), and `validateSteamContent` — a pure, deterministic validator that compiles the gate/utility adjacency in catalog order and rejects duplicates, unknown references, negative/nonfinite amounts, zero-duration machine recipes, circular gates and cyclic utility conversion, each problem naming the offending ID. Legacy aliases are accepted only as `legacy-access` terms naming exactly `coal`, `iron`, `copper`, `gold`. No engine, store, save or UI behavior changes: T2/T3 own the reducer, T4 owns persistence, T5/T6 own the surface.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict, `noUnusedLocals`) · no new dependencies (Ponytail rung 4)

**Numbers**: `break_infinity.js` via `src/lib/decimal.ts` only (Constitution III). Finiteness of an authored amount is checked with `Number.isFinite(q.toNumber())` — catalog amounts are small integers, so a finite Decimal whose `toNumber()` overflows cannot occur in authored content; upgrade to a mantissa check only if content ever authors ≥1e308 amounts.

**Determinism**: `validateSteamContent` is pure — no `Date.now()`, no `Math.random()`, no I/O (Constitution IV). Problems are emitted iterating definitions in catalog (array) order, so messages are deterministic.

**Testing**: Vitest. This dispatch runs `npx vitest run tests/unit/content/steam-content.test.ts` per instruction; local gates are `typecheck` + `lint` (the standing owner policy keeps the full suite CI-only).

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven Development | ✅ This directory: spec.md → plan.md → tasks.md before code. |
| II. Data-Driven, Open-Ended Content | ✅ Everything is declarative data in `src/content/steam.ts`; adding a source/recipe/machine/goal is one entry, no engine edit. |
| III. Arbitrary-Precision Numbers Everywhere | ✅ All amounts/rates are `Decimal` via `src/lib/decimal.ts`; IDs and tick counts are plain data. |
| IV. Deterministic, Seedable, Testable Engine | ✅ Pure validator; no engine code touched in T1; no RNG, no clock reads. |
| V. Save Compatibility & Versioned State | ✅ Not touched — save stays v21, no migration (T4 owns v22). |
| VI. Incremental, Independently-Shippable Slices | ✅ T1 ships alone: catalog + validator + tests, zero behavior change. |
| VII. Player-Respecting Design | ✅ Objectives stay visible data (goals catalog); nothing buried; no combat vocabulary anywhere. |
| VIII. Project Knowledge Capture | RETIRED — n/a. |
| IX. Model-Tiered Agent Delegation | ✅ Executed as a dispatched worker on the owner's task package; no escalation. |
| X. Ponytail Minimalism | ✅ Two new files + two re-export edits; no abstractions beyond the contract; no `ponytail:` markers needed; no code comments per the dispatch rule (stricter than the marker convention, 084 precedent). |
| XI. Composable, Data-Driven Extraction / No Combat | ✅ No resolver change; utility declarations are data groundwork for the T3 allocation seam; no combat code. |
| XII. Frontend-Design Skill Gate | ✅ Skipped — data-only change, no visual/interactive surface touched. |
| XIII. Power Is Allocated, Not Accumulated | ✅ The `steam` utility is declared as an allocated supply (D5 groundwork); no accumulation or pressure simulation in T1. |

## Project Structure

### Documentation (this feature)

```
specs/085-steam-age-mvp/
├── spec.md
├── plan.md            (this file)
└── tasks.md
```

### Source Code (repository root)

```
src/content/steam.ts                    (new — types, steamContent, validateSteamContent)
src/content/index.ts                    (edit — re-export steam catalog + type)
src/engine/model.ts                     (edit — re-export steam contract types for T2 imports)
tests/unit/content/steam-content.test.ts (new — catalog + fixture tests)
```

## Design decisions for T1

- **D1 · Requirement union.** Design D4–D6 propose `{ kind: "fact"; id }` plus `{ kind: "all" | "any"; terms }`. The catalog needs two more gate shapes it cannot express with goals alone — "furnace installed" / "both steam machines installed" (no goal exists for furnace installation) and "compatible v21 copper access" (legacy). The union gains `{ kind: "installed"; stationId }` and `{ kind: "legacy-access"; oreId }`. Empty `all` is true; empty `any` is invalid (design rule kept).
- **D2 · Install events name the station.** Design says events record "craft/installation recipe"; the catalog wording ("Install steam-boiler") reads naturally as a station, and the engine records installs when a recipe with `installsStationId` completes. `GoalEvent` install terms carry `stationId` (never `hand`).
- **D3 · Duration rules.** "Zero ticks for instant install or craft. Machine recipes are positive" is encoded as: integer ≥ 0; `hand` recipes must be 0; recipes that install a station or emit facts (installs/crafts) may be 0; every other recipe must be ≥ 1. This flags a zero-duration `smelt-copper`-style mutation while keeping `craft-stone-pick` at 0.
- **D4 · Adjacency and cycles.** The validator compiles one dependency graph over `goal:`/`source:`/`recipe:`/`station:`/`machine:` nodes (edges: prerequisite facts, event targets, requirement facts, installing recipes) and runs a deterministic DFS in catalog order; a back edge reports the circular gate naming the IDs on the chain. Utility conversion gets its own graph (`from → to` edges from `conversion` machines); a cycle reports the utility IDs. `emitsFactIds` are outputs, not dependencies, so a goal's own recipe emitting its fact is not a cycle.
- **D5 · Reachability.** A fixpoint from empty (legacy-access false) proves every goal, every machine (via an installing recipe) and every recipe (runnable: requirement provable + station reachable). Unreachable definitions are problems. Legacy-only sources (`mine-gold`) are intentionally unreachable on a fresh profile and are not flagged — only goals, machines and recipes are required reachable.
- **D6 · Machine cross-check.** A machine's `allowedRecipeIds` must match exactly the recipes authored on its station (prevents disconnected recipe/machine pairs). `maxCount` is a positive integer; `supply` machines declare fuel alternatives (resource, amount, paid ticks ≥ 1) and utility output; rates and per-tick inputs are finite and > 0.
- **D7 · model.ts update.** `src/engine/model.ts` re-exports the steam contract types (no `SteamState` yet — T2 adds it). A plain unused import would fail `noUnusedLocals`; the re-export gives the engine a stable type entry and satisfies the dispatch's "update model.ts for type imports".

## Complexity Tracking

No violation table entries: T1 adds one content module, one test module, and two re-export lines. The validator is the deliberate complexity (the design mandates rejection of unreachable/circular content); everything else is data.