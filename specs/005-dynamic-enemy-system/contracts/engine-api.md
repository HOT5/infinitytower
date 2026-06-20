# Contract: Dynamic Enemy Engine API

All functions in this contract are pure: no DOM, no React, no wall-clock reads, and no hidden randomness.

## RNG

```ts
interface RngState {
  seed: string;
  counter: number;
}

interface RollResult<T> {
  value: T;
  rng: RngState;
}

function nextRng(rng: RngState): RollResult<number>;
function rollInt(rng: RngState, min: number, max: number): RollResult<number>;
function rollDecimal(rng: RngState, min: Decimal, max: Decimal, luck: Decimal): RollResult<Decimal>;
```

### Requirements

- Same `RngState` and range inputs produce the same result and next state.
- `rollInt` is inclusive and returns integers only.
- `rollDecimal` returns a Decimal within inclusive bounds.
- `luck` is neutral at the feature's initial value and may bias favorable reward outcomes, but never outside bounds.
- Engine code never calls `Math.random()` or `Date.now()`.

## Generate Zone Run

```ts
interface GenerateZoneRunInput {
  state: GameState;
  content: GameContent;
  floorIndex: number;
  zoneIndex: number;
}

interface GenerateZoneRunResult {
  state: GameState;
  run: ActiveZoneRun;
}

function generateZoneRun(input: GenerateZoneRunInput): GenerateZoneRunResult;
```

### Behavior

1. Reject or identity-return for invalid/locked zones at the reducer boundary.
2. Read the zone's `ZoneEncounterRule`.
3. Roll roster length within `quantity.min..quantity.max`.
4. For each roster slot:
   - select a `ZoneEnemyRule` from the eligible pool, respecting weights when implemented;
   - roll HP, Attack, Defence inside that rule's ranges;
   - roll XP and Spirit Stone pending rewards inside reward ranges using neutral luck for this feature;
   - create a `GeneratedEnemyInstance` snapshot.
5. Return updated `GameState` with advanced RNG, `activeRun`, matching `position`, and `enemyHp` set to the first generated enemy's `maxHp`.

### Invariants

- `activeRun.roster.length` is within zone quantity bounds.
- Every roster entry references an eligible enemy type for the zone.
- Every generated stat/reward is within the source ranges.
- Generated rewards are stored with the enemy instance so reload cannot reroll them.

## Active Enemy

```ts
function activeEnemy(state: GameState, content: GameContent): ActiveEnemy | undefined;
```

### Behavior

- Reads the current generated enemy from `state.activeRun.roster[state.activeRun.enemyIndex]`.
- Returns resolved max HP, Attack, Defence, XP reward, and Spirit Stone reward from the generated instance.
- Returns `undefined` when no valid active run/current enemy exists.

## Punch and Advancement

```ts
function applyPunch(state: GameState, content: GameContent): GameState;
function advanceAfterDefeat(state: GameState, content: GameContent): GameState;
function selectZone(state: GameState, content: GameContent, floorIndex: number, zoneIndex: number): GameState;
```

### Behavior

- `applyPunch` uses `activeEnemy` and `resolvePunch` as today.
- On enemy defeat, rewards come from the generated enemy instance.
- If the defeated enemy is not the final generated roster entry, increment active-run and position enemy indices and set `enemyHp` to the next generated enemy's max HP.
- If the defeated enemy is final, mark the zone cleared and generate a fresh same-zone run for grinding at enemy index 0.
- Selecting an unlocked zone deliberately abandons the current run and creates a new run for the selected zone.
- Selecting locked/out-of-range zones returns the same state.

## Player Defeat

On player defeat:

- Preserve level, XP, attributes, Spirit Stones, cleared zones, and generated active run.
- Heal player to full HP/MP.
- Reset to enemy index 0 of the current active run and reset `enemyHp` to that generated enemy's max HP.

## Reconciliation

```ts
function reconcileWithContent(state: GameState, content: GameContent): GameState;
```

### Behavior

- Clamp floor/zone indices to valid content bounds.
- Drop unknown cleared-zone ids.
- Clamp player HP/MP to derived maxima.
- If `activeRun` is valid for the current content, preserve it exactly except for clamped enemy index/HP.
- If `activeRun` is missing or invalid, generate a valid run for the reconciled floor/zone.
- If `enemyHp <= 0` or greater than current generated enemy max HP, restore it to current generated enemy max HP.

## Determinism Test Contract

Given the same serialized `GameState` and same `GameContent`, each of these must produce identical results across repeated runs:

- `activeEnemy`
- `applyPunch`
- `selectZone` for the same selected zone
- `generateZoneRun`
- `reconcileWithContent`
