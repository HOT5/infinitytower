# Contract: Dynamic Enemy Content Schema

This contract describes authored content consumed by the generic engine. It is intentionally declarative: adding enemies/zones should be a data edit plus tests, not bespoke engine code.

## Enemy Types

Reusable enemies are defined separately from zone rules.

```ts
interface EnemyTypeDef {
  id: string;
  name: string;
  archetype: string;
  role?: string;
}
```

### Rules

- `id` is stable and unique. Do not rename or reuse once shipped.
- `name` is the player-facing enemy name.
- `archetype` references an existing `EnemyArchetype.id` unless the implementation folds archetype into the enemy type.
- Enemy type definitions do not carry zone-specific HP/Attack/Defence/reward numbers.

## Inclusive Ranges

```ts
interface IntRange {
  min: number;
  max: number;
}

interface NumberRange {
  min: number;
  max: number;
}
```

### Rules

- Ranges are inclusive.
- `min === max` means exact fixed behavior.
- `min > max` is invalid.
- Quantity ranges are integer-only and `min >= 1`.
- Combat stat ranges are positive finite values.
- Reward ranges are finite and non-negative unless a future reward type explicitly requires positive-only values.

## Zone Enemy Rules

```ts
interface ZoneEnemyRule {
  enemyType: string;
  weight?: number;
  hp: NumberRange;
  attack: NumberRange;
  defence: NumberRange;
  xpReward: NumberRange;
  stonesReward: NumberRange;
}
```

### Rules

- `enemyType` references `EnemyTypeDef.id`.
- `weight` defaults to `1`; when present it must be positive and finite.
- Stat/reward ranges are zone-specific. The same enemy type may use different ranges in different zones.
- Reward ranges are the bounds used by neutral luck and future luck-biased rolls.

## Zone Encounter Rule

```ts
interface ZoneEncounterRule {
  quantity: IntRange;
  enemies: ZoneEnemyRule[];
}

interface ZoneDef {
  id: string;
  name: string;
  encounter: ZoneEncounterRule;
}
```

### Rules

- `ZoneDef.id` remains the stable save key used by `clearedZones`.
- `encounter.enemies` must contain at least one eligible enemy rule.
- Generated roster length must be within `quantity`.
- Every generated enemy must come from `encounter.enemies`.

## Fixed Encounter Compatibility

Existing fixed encounters can be expressed as dynamic rules by using exact ranges:

- `quantity.min === quantity.max` for fixed roster length.
- HP/Attack/Defence exact ranges for each enemy type.
- XP/Stones exact ranges for fixed payouts.

If strict ordering is required during migration, the implementation may support an explicit fixed sequence as a compatibility helper, but the target authoring model is range-based encounter rules.

## Validation Contract

`validateTower(content)` MUST report authoring problems for:

- duplicate ids for floors/zones/enemy types where ids must be unique;
- empty tower/floor/zone or empty encounter pool;
- unknown enemy type or archetype references;
- invalid quantity range (`min > max`, non-integer, `min < 1`);
- invalid stat range (`min > max`, non-finite, or non-positive);
- invalid reward range (`min > max`, non-finite, or negative where not allowed);
- invalid weight (non-finite or `<= 0`).

A valid content set must be playable without runtime clamping hiding authoring mistakes.
