# Contract: Content Schema (Tower / Zones / Enemies / Archetypes / Tuning)

**Feature**: `003-rpg-tower-progression` · **Phase**: 1 · **Layer**: `src/content/`

Game content is **declarative data** consumed by a generic engine (Constitution II). Adding a
floor, zone, or enemy is a **data edit only** — no engine, stat-math, or progression code changes
(FR-019). Authored constants are native `number`; the engine lifts them into `Decimal` (Constitution
III). The math that consumes this data is frozen in [formulas.md](./formulas.md).

## Aggregate

```ts
// content/index.ts
export const content: GameContent = { tuning, archetypes, tower };
```

## TuningConfig (content/tuning.ts) — FR-015

All balancing constants live here so re-tuning never touches engine code. Shape + starting values
are tabulated in [formulas.md](./formulas.md#tuning-constants-starting-values). Rules:

| Field group | Rules |
|-------------|-------|
| `base{Str,Agi,Int}` | ≥ 1; starting attributes (default 10/10/10) |
| `{hpPerStr, attackPerStr, defencePerAgi, mpPerInt}` | > 0; derived-stat coefficients |
| `pointsPerLevel` | ≥ 1 (default 5) |
| `xpBase` | > 0 (default 100) · `xpExponent` > 1 (default 1.5) |
| `mitigationConstant` | > 0 (default 100) |
| `enemyBase{Hp,Atk,Def}` | > 0 (default 20/4/2) |
| `*FloorFactor`, `*ZoneFactor` | ≥ 0; per-step growth (multiplicative) |
| `xpRewardBase`, `stonesRewardBase` | > 0 (default 5 / 2) |

## EnemyArchetype (content/archetypes.ts) — FR-020

A named base-stat template enemies reference. Multipliers default to 1, so an archetype with no
multipliers reproduces the spec's example tables exactly.

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | unique, stable, kebab-case |
| `name` | string | display |
| `hpMul` | number? | > 0, default 1 |
| `attackMul` | number? | > 0, default 1 |
| `defenceMul` | number? | > 0, default 1 |

```ts
export const archetypes: EnemyArchetype[] = [
  { id: "grunt",      name: "Tower Grunt" },                                  // 1/1/1 (matches Table E)
  { id: "brute",      name: "Stone Brute",     hpMul: 1.6, attackMul: 1.2, defenceMul: 1.3 },
  { id: "skirmisher", name: "Swift Skirmisher", hpMul: 0.8, attackMul: 1.4, defenceMul: 0.7 },
];
```

## Tower → Floor → Zone → Enemy (content/tower.ts) — FR-016–020

Ordered, **arbitrary-length** arrays. Floor index `F` = position in `tower.floors` (0-based);
zone index `Z` (1-based) = position in `floor.zones` + 1. Each enemy carries its own `level`.

| Entity | Field | Rules |
|--------|-------|-------|
| `FloorDef` | `id` | globally unique, stable |
| | `name` | display |
| | `zones` | length ≥ 1 (empty floor = authoring error) |
| `ZoneDef` | `id` | globally unique, stable (**persisted** in `clearedZones`) |
| | `name` | display |
| | `enemies` | length ≥ 1 (empty zone = authoring error) |
| `EnemyDef` | `id` | globally unique, stable |
| | `name` | display |
| | `archetype` | MUST match an `EnemyArchetype.id` |
| | `level` | integer ≥ 1 |

```ts
// Illustrative seed (real counts decided at implement time)
export const tower: TowerContent = {
  floors: [
    { id: "floor-0", name: "The Threshold", zones: [
      { id: "f0-z1", name: "Cracked Steps", enemies: [
        { id: "f0-z1-e1", name: "Dust Wisp",  archetype: "grunt", level: 1 },
        { id: "f0-z1-e2", name: "Dust Wisp",  archetype: "grunt", level: 2 },
      ]},
      // … Zones 2–5, each with escalating enemy levels/archetypes …
    ]},
    { id: "floor-1", name: "Ash Landing", zones: [ /* … */ ] },
    { id: "floor-2", name: "Echo Gallery", zones: [ /* … */ ] },
  ],
};
```

> **No fixed cardinality** (FR-017/018, SC-004): a floor may declare 1 zone or 7; a zone may declare
> 2 enemies or 30. Tests use synthetic fixtures to prove both extremes load and play.

## Content validation (engine/validate.ts) — FR-021

`validateTower(content): string[]` returns a list of problems (empty ⇒ valid). It MUST flag:

1. duplicate floor / zone / enemy ids (ids are globally unique);
2. empty `floors`, an empty floor (`zones.length === 0`), or an empty zone (`enemies.length === 0`);
3. an `EnemyDef.archetype` with no matching `EnemyArchetype.id`;
4. an `EnemyDef.level < 1` or non-integer.

The app calls `validateTower` at startup; problems are surfaced (logged/thrown in dev) so a broken
climb never ships silently. A unit test asserts each rule.

## Authoring a new enemy/zone/floor (the "open-ended" guarantee)

1. Add an `EnemyDef` to a `ZoneDef.enemies` array (or a `ZoneDef` to `floor.zones`, or a `FloorDef`
   to `tower.floors`) with unique, stable ids.
2. (Optional) add a new `EnemyArchetype` for new stat flavor.
3. Reload — effective stats and rewards derive automatically from position + level (formulas.md).
   **No engine edits.** (SC-003.)
