# Contract: Save Schema v3

Feature 005 changes gameplay state, so the save envelope version MUST bump from v2 to v3.

## Envelope

```ts
interface SaveEnvelopeV3 {
  version: 3;
  savedAt: number;
  state: SerializedStateV3;
}
```

## Serialized State v3

Existing v2 fields remain unless noted:

```ts
interface SerializedStateV3 {
  spiritStones: string;
  player: {
    level: string;
    xp: string;
    attributes: { str: string; agi: string; int: string };
    unspentPoints: string;
    currentHp: string;
    currentMp: string;
  };
  position: { floorIndex: number; zoneIndex: number; enemyIndex: number };
  enemyHp: string;
  activeRun: SerializedActiveZoneRun;
  rng: SerializedRngState;
  clearedZones: string[];
  stats: { totalSpiritStonesEarned: string; totalEnemiesDefeated: number; totalPunches: number };
  legacy?: { ownedGenerators: Record<string, string>; unlockedSkills: string[] };
  lastTick: number;
}
```

## RNG State

```ts
interface SerializedRngState {
  seed: string;
  counter: number;
}
```

## Active Run

```ts
interface SerializedActiveZoneRun {
  runId: string;
  zoneId: string;
  floorIndex: number;
  zoneIndex: number;
  enemyIndex: number;
  roster: SerializedGeneratedEnemy[];
}

interface SerializedGeneratedEnemy {
  id: string;
  enemyType: string;
  name: string;
  maxHp: string;
  attack: string;
  defence: string;
  xpReward: string;
  stonesReward: string;
}
```

## Serialization Rules

- All `Decimal` values serialize as strings.
- `position.enemyIndex` and `activeRun.enemyIndex` should match after reducers and reconciliation.
- `activeRun.roster` is serialized fully to prevent reload rerolls.
- Unknown/extra fields are ignored by the strict deserialize path unless a future migration claims them.

## Migration v2 -> v3

Input: current v2 serialized state.

Steps:

1. Preserve all existing progress fields: Spirit Stones, player level/XP/attributes/unspent points/current pools, position, cleared zones, stats, legacy, lastTick.
2. Add a valid deterministic RNG state.
3. Create an `activeRun` for the saved floor/zone using current content rules.
4. Clamp the old `position.enemyIndex` to the generated roster if feasible; otherwise set it to `0`.
5. Set `enemyHp` to the generated current enemy's max HP when the old `enemyHp` is missing, invalid, non-positive, or greater than the generated max HP.
6. Return envelope version `3`.

## Compatibility Guarantees

- A valid v2 save never crashes or wipes progress.
- If the old active enemy cannot be mapped exactly, the player is placed into a valid encounter in the same floor/zone.
- `clearedZones` remains keyed by stable zone ids and is not reset.
- Import/export round-trips preserve `activeRun` exactly.

## Validation/Reconciliation Rules

On load after deserialization:

- Drop unknown cleared zone ids.
- Clamp invalid position indices.
- Preserve active run if its zone still exists and its roster is non-empty.
- Repair missing/invalid `rng` or `activeRun` by creating a deterministic valid replacement.
- Do not reroll a valid active run.
