# Implementation Plan: RPG Tower Progression (Attributes, Combat & Content Restructure)

**Branch**: `003-rpg-tower-progression` | **Date**: 2026-06-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-rpg-tower-progression/spec.md`

## Summary

Rework Infinity Tower from a passive Essence-clicker into a **character-driven combat climb**.
The player is a lone **dao** with three **primary attributes** (STR/AGI/INT) that drive four
**derived stats** (Max HP / Max MP / Attack / Defence) through documented, example-backed
formulas. The core loop becomes **active combat**: **Punch** an enemy (player hit → surviving
enemy counter-hit), defeat it to earn **XP** and **Spirit Stones** (the renamed Essence
currency, loot-only this feature), **level up** to gain **+5 allocatable attribute points**, and
**climb** a **Floors → Zones → Enemies** hierarchy whose enemy stats and rewards scale with
floor/zone/level. Content is fully **data-driven** (any floor → any number of zones; any zone →
any number of enemies) and authored without touching the engine. Saves bump **v1 → v2** with a
forward migration (essence → Spirit Stones; legacy generators/skills parked). The technical
approach is validated in [research.md](./research.md); formulas are frozen in
[contracts/formulas.md](./contracts/formulas.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)

**Primary Dependencies**: React 18, Vite 5, break_infinity.js (`Decimal`); dev: Vitest +
@testing-library/react + jsdom. **No new runtime dependency.** The whiteboard theme from spec
002 (CSS design tokens + SVG roughen filter + self-hosted font) is **retained** and applied to
the new combat/character UI.

**Storage**: Browser `localStorage`, single versioned JSON `SaveEnvelope`. **Schema bumps to
version 2**; a pure `migrate` step upgrades v1 saves (rename `essence` → `spiritStones`, park
legacy generator/skill counts, seed a fresh level‑1 dao).

**Testing**: Vitest. New pure-function suites for stats, combat, leveling, progression, content
validation, and the v1→v2 migration; UI smoke test updated to "punch reduces enemy HP / awards
XP". Every formula in [contracts/formulas.md](./contracts/formulas.md) gets a table-driven unit
test (satisfies SC-002).

**Target Platform**: Modern evergreen browsers (desktop + mobile web).

**Project Type**: Single-project web app (frontend only; no backend).

**Performance Goals**: 60 fps UI; combat resolves synchronously per click in O(1); content
lookups O(1) via id→index maps built once at load; no per-frame simulation required (active
combat is event-driven). Engine tick retained as a pure **seam** for future idle auto-attack.

**Constraints**: Offline-capable (no network, no accounts, no tracking). **All unbounded
gameplay numbers are `Decimal`** (Constitution III) — attributes, derived stats, HP/MP, XP,
Spirit Stones, enemy stats, damage, and **player level**; only authored content constants and
**position indices** (floor/zone/enemy) are native `number`. The engine is **pure and
deterministic** (Constitution IV): no RNG, no `Date.now()` inside engine functions — combat is a
deterministic function of state + content. Save load never crashes or silently wipes progress
(Constitution V).

**Scale/Scope**: Seed content ≈ Floors 0–2 (Floor 0 with Zones 1–5 of escalating enemies; a few
archetypes) to exercise multi-floor unlock gating; synthetic content fixtures cover cardinality
edge cases (1-zone vs 7-zone floors; 2-enemy vs 30-enemy zones). Numbers valid well beyond
`1e15`; architecture absorbs hundreds of floors/zones/enemies without engine changes.

## Constitution Check

*GATE: must pass before Phase 0 research (done) and re-checked after Phase 1 design.*

| # | Principle | How this plan complies |
|---|-----------|------------------------|
| I | Spec-Driven Development | Spec written and **clarified (5 Qs)** before this plan; tasks will derive from the prioritized user stories (US1→US4) |
| II | Data-Driven, Open-Ended Content | Tower (`floors → zones → enemies`), enemy archetypes, and **all** balancing constants live in `content/` as typed data; the engine derives effective stats/rewards generically from position + level. Adding content = data entry, **zero** engine changes (FR-015–FR-021) |
| III | Arbitrary-Precision Numbers | Every unbounded value is `Decimal` (incl. player **level**, XP, attributes, HP/MP, enemy stats, damage, Spirit Stones); only `src/lib/decimal.ts` imports break_infinity.js; UI formats for display only |
| IV | Deterministic, Testable Engine | `stats`/`combat`/`leveling`/`progression` are pure functions; **no RNG**; combat is `f(state, content)`; time is an input; `tick(state, dt, content)` stays pure (reserved for future auto-attack) |
| V | Save Compatibility & Versioning | `CURRENT_SAVE_VERSION = 2` with a pure v1→v2 `migrate` step; `validateEnvelope` + `reconcileWithContent` clamp position, drop stale ids, restore enemy HP; load never throws/wipes (FR-026/027) |
| VI | Incremental, Independently-Shippable Slices | US1 (punch → XP) is a viable MVP; US2 (level-up/allocation), US3 (climb/scaling), US4 (data authoring) layer on top; each independently testable |
| VII | Player-Respecting Design | Single-player, offline, honest formula-exact numbers, **forgiving defeat** (no progression loss), no dark patterns; no monetization |
| VIII | Project Knowledge in Obsidian | Plan/decisions logged to `kb/click-kb` via the `obsidian-mind` `after_plan` hook (surfaced post-run); per-story vault updates continue at implement time |

**Result**: PASS. No deviations; Complexity Tracking not required.

> **Noted (non-gating) tension**: the constitution's *Purpose & Vision* prose centers on
> *Essence* and passive generators. This rework re-themes the core loop to combat while keeping
> **every architectural principle (I–VIII) intact**. Reconciling the vision narrative (and the
> future Spirit-Stones spend economy) is **out of scope** here and may warrant a separate
> constitution amendment — it is not a Constitution Check violation.

## Project Structure

### Documentation (this feature)

```text
specs/003-rpg-tower-progression/
├── spec.md              # Feature spec (clarified)
├── plan.md              # This file
├── research.md          # Phase 0: decisions + rationale (math, content, migration, numbers)
├── data-model.md        # Phase 1: entities + validation + save schema v2 + migration
├── quickstart.md        # Phase 1: run + verify, mapped to acceptance scenarios
├── contracts/           # Phase 1: authoritative surfaces
│   ├── formulas.md      # FROZEN math: derived stats, XP curve, enemy scaling, damage, rewards
│   ├── engine-api.md    # Pure engine types + function signatures
│   ├── content-schema.md# Tower/zone/enemy/archetype/tuning data shapes + authoring rules
│   └── save-schema.md   # SaveEnvelope v2 + (de)serialize + v1→v2 migration contract
└── tasks.md             # Phase 2 (/speckit.tasks output — NOT created here)
```

### Source Code (repository root)

```text
src/
├── lib/
│   ├── decimal.ts            # UNCHANGED — sole break_infinity.js wrapper (Constitution III)
│   └── format.ts             # extended — number → display (HP/XP/Stones, big numbers)
├── content/
│   ├── tuning.ts             # NEW — all balancing constants (FR-015): stat coeffs, XP curve,
│   │                         #       enemy/reward scaling, damage const, points/level, base attrs
│   ├── archetypes.ts         # NEW — EnemyArchetype[] (named base-stat templates, FR-020)
│   ├── tower.ts              # NEW — FloorDef[] → ZoneDef[] → EnemyDef[] (seed content)
│   └── index.ts              # GameContent aggregate (tuning + archetypes + tower)
├── engine/
│   ├── model.ts              # NEW — domain types (replaces economy.ts type hub)
│   ├── stats.ts              # NEW — deriveStats, xpRequired, damage (pure)
│   ├── combat.ts             # NEW — enemy effective stats, enemyXp, stonesDrop, resolvePunch (pure)
│   ├── leveling.ts           # NEW — applyXp (multi-level), allocatePoint, autoAllocate (pure)
│   ├── progression.ts        # NEW — unlock predicates, selectZone, ascend, advance/clear/respawn (pure)
│   ├── validate.ts           # NEW — validateTower(content): unique ids, no empty floor/zone (FR-021)
│   ├── state.ts              # createInitialState (new dao model)
│   ├── tick.ts               # pure tick seam — no-op for income now; future auto-attack home (FR-007)
│   ├── actions.ts            # punch / allocate / autoAllocate / selectZone / ascend (pure reducers)
│   └── save/
│       ├── schema.ts         # v2 SaveEnvelope + (de)serialize + validateEnvelope
│       ├── migrate.ts        # v1→v2 step + reconcileWithContent (clamp/restore)
│       └── storage.ts        # localStorage I/O (mostly unchanged; offline anchor retained)
├── state/
│   └── store.ts              # updated Action union; event-driven dispatch; autosave retained
├── ui/
│   ├── App.tsx               # recomposed layout (character + combat + tower map)
│   ├── components/
│   │   ├── SpiritStonesCounter.tsx   # NEW — currency display
│   │   ├── CharacterPanel.tsx        # NEW — level, HP/MP bars, attributes, derived stats, XP bar
│   │   ├── AttributeAllocator.tsx    # NEW — spend points + one-tap auto/even-split
│   │   ├── CombatView.tsx            # NEW — current enemy card, enemy HP, Punch button, feedback
│   │   └── TowerMap.tsx              # NEW — floor/zone selection w/ lock states + Ascend
│   └── styles.css            # extended — whiteboard tokens (002) applied to new components
└── main.tsx                  # UNCHANGED

tests/
├── unit/
│   ├── stats.test.ts         # derive stats, xpRequired, damage — table-driven (formulas.md)
│   ├── combat.test.ts        # enemy effective stats, xp/stones rewards, punch exchange,
│   │                         #   counterattack, defeat→heal+zone-restart
│   ├── leveling.test.ts      # XP thresholds, multi-level cross, +5 award, allocate, auto-split
│   ├── progression.test.ts   # sequential unlock gating, selectZone, ascend, clear→respawn,
│   │                         #   cardinality (1 vs 7 zones; 2 vs 30 enemies)
│   ├── content.test.ts       # validateTower: dup/missing ids, empty floor/zone, level > 0
│   └── migrate.test.ts       # v1→v2 (essence→stones, legacy parked), reconcile, round-trip
└── smoke/
    └── app.test.tsx          # renders; Punch reduces enemy HP and awards XP

# Removed (obsolete after rework — parked as migratable save data only):
#   src/content/generators.ts, src/content/skills.ts
#   src/engine/economy.ts            (split into model.ts + stats.ts + combat.ts)
#   src/ui/components/{EssenceCounter,ClickTower,FloorList,SkillList}.tsx
#   tests/unit/economy.test.ts       (replaced by stats/combat/leveling tests)
```

**Structure Decision**: Single-project web app with the constitution's strict downward layering
(`content → engine → state → ui`) preserved. The former monolithic `economy.ts` is split into a
**type hub** (`model.ts`) plus **focused pure-math modules** (`stats`, `combat`, `leveling`,
`progression`) so each formula family is independently unit-testable and the engine stays
framework-free. All balancing lives in `content/tuning.ts`, so re-tuning never touches engine
code (Constitution II). The combat loop is **event-driven** (a `punch` intent), while
`engine/tick.ts` remains a pure, currently-inert seam that a future idle **auto-attack** upgrade
can drive through the **same** deterministic resolution (Q2 / FR-007).

## Phase Breakdown

- **Phase 0 — Research** (done): stat math system & curves, enemy/reward scaling, damage model,
  content hierarchy + archetypes, number-type policy, currency rename + migration, combat-cadence
  seam, unlock-frontier representation, file restructure — see [research.md](./research.md).
- **Phase 1 — Design** (this output): [contracts/formulas.md](./contracts/formulas.md),
  [contracts/engine-api.md](./contracts/engine-api.md),
  [contracts/content-schema.md](./contracts/content-schema.md),
  [contracts/save-schema.md](./contracts/save-schema.md), [data-model.md](./data-model.md),
  [quickstart.md](./quickstart.md).
- **Phase 2 — Tasks** (`/speckit.tasks`): tasks.md grouped by user story (US1→US2→US3→US4),
  tests-first per the formula tables.
- **Phase 3 — Implement** (`/speckit.implement`): land US1 (punch → XP) end-to-end first, then
  US2, US3, US4; update the Feature Ledger and Obsidian vault after each story.

## Complexity Tracking

> Not required — Constitution Check passed with no violations.
