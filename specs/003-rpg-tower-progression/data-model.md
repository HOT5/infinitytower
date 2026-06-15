# Data Model: RPG Tower Progression

**Feature**: `003-rpg-tower-progression` · **Date**: 2026-06-15 · **Phase**: 1 (design)

Entities, fields, relationships, validation rules, and the persisted v2 save schema. **Content**
entities are declarative data (Constitution II); **state** entities are serializable player
progress. All unbounded gameplay numbers are `Decimal` (Constitution III); in saves they serialize
as strings. Math lives in [contracts/formulas.md](./contracts/formulas.md); type signatures in
[contracts/engine-api.md](./contracts/engine-api.md).

## Entity Overview

```
GameContent (static, authored)             GameState (dynamic, per-player)
├── tuning: TuningConfig                    ├── version, lastTick
├── archetypes: EnemyArchetype[]   ◄──ref── │
└── tower: TowerContent                      ├── spiritStones: Decimal
    └── floors: FloorDef[]          ◄──pos── ├── player: PlayerState
        └── zones: ZoneDef[]        ◄──pos── │   ├── level, xp, unspentPoints
            └── enemies: EnemyDef[] ◄──pos── │   ├── attributes {str,agi,int}   (source of truth)
                                             │   └── currentHp, currentMp
                                             ├── position {floorIndex,zoneIndex,enemyIndex}
                                             ├── enemyHp: Decimal   (current enemy remaining)
                                             ├── clearedZones: string[]  (ZoneDef.id set)
                                             ├── stats, legacy?
DerivedStats (computed, never stored) = deriveStats(player.attributes, tuning)
```

Content defines *what exists*; state records *the player's progress*. Effective enemy stats,
rewards, derived player stats, and unlock state are all **computed** = `f(content, state)`.

## Content Entities (declarative data)

### TuningConfig
All balancing constants (FR-015). Fields, types, and starting values:
[content-schema.md](./contracts/content-schema.md#tuningconfig-contenttuningts--fr-015) and
[formulas.md](./contracts/formulas.md#tuning-constants-starting-values). The *shape* is the
contract; the literal numbers are re-tunable.

### EnemyArchetype
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | unique, stable, kebab-case |
| `name` | string | display |
| `hpMul` / `attackMul` / `defenceMul` | number? | > 0, default 1 |

### FloorDef
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | globally unique, stable |
| `name` | string | display |
| `zones` | `ZoneDef[]` | length ≥ 1; **arbitrary** (no fixed count) |

`F` (floor index, 0-based) = position in `tower.floors`.

### ZoneDef
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | globally unique, stable — **persisted** in `clearedZones` |
| `name` | string | display |
| `enemies` | `EnemyDef[]` | length ≥ 1; **arbitrary** |

`Z` (zone index, 1-based) = position in `floor.zones` + 1.

### EnemyDef
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | globally unique, stable |
| `name` | string | display |
| `archetype` | string | MUST reference an `EnemyArchetype.id` |
| `level` | number | integer ≥ 1 (`Le`) |

**Effective stats / rewards** (never stored) derive from `(archetype, F, Z, level)` via
[formulas.md §4–5](./contracts/formulas.md#4-enemy-effective-stats-fr-014).

## State Entity (serializable)

### GameState
| Field | Type | Rules / invariants |
|-------|------|--------------------|
| `version` | number | save schema version; current = **2** |
| `spiritStones` | Decimal | ≥ 0; loot currency (no spender this feature) |
| `player` | `PlayerState` | see below |
| `position` | `{ floorIndex, zoneIndex, enemyIndex }` | 0-based; always valid for current content (reconciled on load) |
| `enemyHp` | Decimal | remaining HP of current enemy; `0 < enemyHp ≤ activeEnemy.maxHp` after reconcile |
| `clearedZones` | `string[]` | unique `ZoneDef.id`s; dedup + drop-unknown on load |
| `stats` | `GameStats` | `{ totalSpiritStonesEarned: Decimal; totalEnemiesDefeated: number; totalPunches: number }` |
| `legacy` | `LegacyV1?` | parked v1 data `{ ownedGenerators, unlockedSkills }`; opaque, never read |
| `lastTick` | number | epoch ms (caller-supplied; seam for future auto-attack) |

### PlayerState
| Field | Type | Rules |
|-------|------|-------|
| `level` | Decimal | ≥ 1 |
| `xp` | Decimal | ≥ 0; banked toward next level; `< xpRequired(level)` after `applyXp` settles |
| `attributes` | `{ str, agi, int }` (Decimal) | each ≥ base; **single source of truth** for derived stats |
| `unspentPoints` | Decimal | ≥ 0; granted `pointsPerLevel` per level-up; spent via allocate |
| `currentHp` | Decimal | `0 < currentHp ≤ maxHp` (heals to `maxHp` on defeat) |
| `currentMp` | Decimal | `0 ≤ currentMp ≤ maxMp` (no consumer yet) |

**Invariants**
- Derived stats are **never** stored; `maxHp/maxMp/attack/defence = deriveStats(attributes)`.
- `currentHp`/`currentMp` clamp to their computed maxima on every transition and on load.
- Every `clearedZones` id is a known `ZoneDef.id`; unknowns dropped on load (graceful, FR-021).
- `position` always addresses an existing floor/zone/enemy after `reconcileWithContent`.

## Derived (computed, never stored)

| Value | Formula (see formulas.md) |
|-------|---------------------------|
| `maxHp / attack` | `STR × 10` / `STR × 2` |
| `defence / maxMp` | `AGI × 1` / `INT × 1` |
| `xpRequired(level)` | `round(100 × level^1.5)` |
| `activeEnemy.maxHp/attack/defence` | enemy effective stats at `F,Z,Le` |
| `activeEnemy.xpReward/stonesReward` | reward formulas at `F,Z,Le` |
| `damage(atk, def)` | `max(1, round(atk × 100 / (100 + def)))` |
| `zoneUnlocked / floorUnlocked / floorCleared` | unlock predicates over `clearedZones` |

## State transitions (pure reducers)

| Intent | Precondition | Effect (new state) |
|--------|--------------|--------------------|
| `applyPunch` | an active enemy exists | enemy `hp −= damage(player.attack, enemy.defence)`; **if defeated** → award XP (`applyXp`, may multi-level) + Stones, `stats.totalEnemiesDefeated++`, `advanceAfterDefeat`, set next `enemyHp`; **else** player `hp −= damage(enemy.attack, player.defence)`, and **if player defeated** → heal to full + respawn at enemy 0 of current zone. `stats.totalPunches++` always |
| `applyAllocate(attr)` | `unspentPoints ≥ 1` | `attributes[attr] += 1`, `unspentPoints −= 1`; HP/MP re-clamped to new maxima (current HP unchanged unless above max) |
| `applyAutoAllocate` | `unspentPoints ≥ 1` | even-split all points across str/agi/int (remainder → str, then agi) |
| `applySelectZone(F,Z)` | `zoneUnlocked(F,Z)` | `position = {F, Z, 0}`; `enemyHp = activeEnemy.maxHp` (player HP/MP kept) |
| `applyAscend` | next floor unlocked | = `selectZone(currentFloor+1, 0)` |

> `advanceAfterDefeat`: if not last enemy in zone → `enemyIndex++`; if **last** → add `zone.id` to
> `clearedZones` and **respawn** the zone (`enemyIndex → 0`) for grinding; the next zone/floor
> becomes selectable (player-confirmed advance). See [formulas.md §7](./contracts/formulas.md#7-progression--unlock-predicates-fr022025).

## Initial state (`createInitialState`)

`level 1`, `xp 0`, attributes `10/10/10`, `unspentPoints 0`, `currentHp = 100`, `currentMp = 10`,
`spiritStones 0`, `position {0,0,0}`, `enemyHp = activeEnemy(Floor0/Zone1/enemy0).maxHp` (= 20 for
the seed grunt L1), `clearedZones []`, `stats` zeroed.

## Save schema & migration

Full v2 envelope, `SerializedState`, `validateEnvelope`, the v1→v2 migration, and
`reconcileWithContent` are specified in [contracts/save-schema.md](./contracts/save-schema.md).
Summary: `CURRENT_SAVE_VERSION = 2`; v1 `essence` → `spiritStones`, fresh dao seeded, legacy data
parked; reconcile clamps position/pools and restores `enemyHp`.
