# Contract: Dynamic Preview Selectors

## Scope

Defines read-only selectors used by the Tower/Zone preview UI after zones move from fixed enemy lists to dynamic encounter rules.

## Public Selector

```ts
interface ZoneRangePreview {
  quantity: { min: number; max: number };
  roster: ZoneEnemyRangePreview[];
  expectedDrop: {
    xp: { min: Decimal; max: Decimal; average: Decimal };
    stones: { min: Decimal; max: Decimal; average: Decimal };
  };
  progress: ZoneProgress;
  unlocked: boolean;
}

function zonePreview(
  state: GameState,
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): ZoneRangePreview;
```

## Enemy Range Entry

```ts
interface ZoneEnemyRangePreview {
  enemyType: string;
  name: string;
  weight?: number;
  hp: { min: Decimal; max: Decimal };
  attack: { min: Decimal; max: Decimal };
  defence: { min: Decimal; max: Decimal };
  xpReward: { min: Decimal; max: Decimal };
  stonesReward: { min: Decimal; max: Decimal };
}
```

## Progress Rules

- If the zone is cleared, progress reads `defeated = total`, `remaining = 0`, where `total` is the active/generated total only for the current run or the zone quantity max/min display otherwise.
- If the zone is current and has an active run, `total = activeRun.roster.length`, `defeated = activeRun.enemyIndex`, and `remaining = total - defeated`.
- If the zone is not current and not cleared, progress shows no defeated count and uses the quantity range for planning display.
- Defeated + remaining must never exceed the active generated total.

## Range Rules

- Preview selectors read authored ranges directly; they do not roll, mutate state, or advance RNG.
- Decimal output wraps numeric range bounds for formatting consistency.
- Locked zones may return full preview data while `unlocked = false`.
- Exact ranges are displayed as a single value by UI formatting if desired, but the selector still returns min/max.

## Expected Drop Rules

- `expectedDrop.xp.min` is the lowest possible XP reward among eligible enemy rules.
- `expectedDrop.xp.max` is the highest possible XP reward among eligible enemy rules.
- `expectedDrop.stones.min` and `max` follow the same pattern.
- `average` is advisory only and must be computed from range midpoints and enemy weights without consuming RNG.
- Luck is not consumed by preview; if future UI shows luck-adjusted expectations, it must be derived deterministically from current player luck and still stay within min/max.

## UI Contract

Tower/Zone preview UI MUST communicate:

- possible generated enemy count;
- every eligible predefined enemy type;
- HP/Attack/Defence min-max range for each type;
- XP and Spirit Stone reward min-max range for each type or aggregate expected drop;
- locked/unlocked/selectable state.

UI MUST NOT:

- generate rosters;
- call RNG helpers;
- compute combat or reward math independently of selectors;
- imply exact outcomes before a run starts.
