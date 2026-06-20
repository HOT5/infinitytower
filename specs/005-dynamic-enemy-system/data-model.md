# Data Model: Dynamic Enemy System

## Enemy Type

**Purpose**: A reusable predefined enemy identity that can appear in multiple zones.

**Fields**:

- `id`: stable string id, unique across enemy types.
- `name`: player-facing display name.
- `archetype`: reference to an existing enemy archetype/role for grouping and balancing language.
- `role`: optional descriptive classification for UI/content authoring (for example grunt, brute, skirmisher).

**Relationships**:

- Referenced by `ZoneEnemyRule.enemyType`.
- May be used by many zones with different ranges.

**Validation Rules**:

- `id` is required, non-empty, and globally unique among enemy types.
- Referenced archetype/role must exist if the implementation keeps archetype templates.
- Names must be non-empty and stable enough for player-facing display.

## Range

**Purpose**: Shared inclusive min-max value pattern.

**Fields**:

- `min`: lower inclusive bound.
- `max`: upper inclusive bound.

**Validation Rules**:

- `min <= max`.
- Quantity ranges use integers and `min >= 1`.
- Combat HP/Attack/Defence use positive values.
- Rewards use non-negative values; if a reward type is meant to always drop, its minimum may be zero only when zero payout is intentionally allowed.
- `min === max` means exact/fixed behavior.

## Zone Enemy Rule

**Purpose**: Defines how one predefined enemy type can appear in a specific zone.

**Fields**:

- `enemyType`: reference to `EnemyType.id`.
- `weight`: optional positive finite selection weight; omitted means neutral/default weight.
- `hp`: Range for generated HP/max HP in this zone.
- `attack`: Range for generated Attack in this zone.
- `defence`: Range for generated Defence in this zone.
- `xpReward`: Range for XP awarded when this generated enemy is defeated.
- `stonesReward`: Range for Spirit Stones awarded when this generated enemy is defeated.

**Relationships**:

- Belongs to exactly one `ZoneEncounterRule`.
- Produces zero or more `GeneratedEnemyInstance` entries in a `ZoneRun`.

**Validation Rules**:

- `enemyType` must reference a predefined enemy type.
- All ranges must be valid.
- `weight`, when present, must be positive and finite.

## Zone Encounter Rule

**Purpose**: Defines a zone's dynamic roster generation behavior.

**Fields**:

- `quantity`: Range for the generated roster size.
- `enemies`: non-empty list of `ZoneEnemyRule` entries.

**Relationships**:

- Stored on a `ZoneDef` alongside existing stable zone id/name.
- Used by roster generation, content validation, progression, and preview selectors.

**Validation Rules**:

- `quantity.min` and `quantity.max` are integers, `quantity.min >= 1`, `quantity.min <= quantity.max`.
- `enemies.length >= 1`.
- Every referenced enemy type exists.
- Exact quantity is allowed with `quantity.min === quantity.max`.

## Generated Enemy Instance

**Purpose**: One concrete enemy in an active zone run.

**Fields**:

- `id`: generated stable id within the active run (for example derived from run id and roster index).
- `enemyType`: reference to `EnemyType.id`.
- `name`: snapshot of player-facing name for stable display during the run.
- `maxHp`: resolved Decimal HP.
- `attack`: resolved Decimal Attack.
- `defence`: resolved Decimal Defence.
- `xpReward`: resolved Decimal XP reward.
- `stonesReward`: resolved Decimal Spirit Stone reward.

**Relationships**:

- Belongs to exactly one `ZoneRun.roster`.
- `ActiveEnemy` is derived from the generated instance at `ZoneRun.enemyIndex` plus current `GameState.enemyHp`.

**Validation Rules**:

- Resolved stats/rewards must be within the source rule's ranges at generation time.
- Serialized Decimal fields are strings in save state.

## Zone Run / Active Run

**Purpose**: The persisted generated roster currently being fought.

**Fields**:

- `runId`: stable id for this generated run.
- `zoneId`: id of the zone whose rules generated the run.
- `floorIndex`: floor index used for current position/reconciliation.
- `zoneIndex`: zone index used for current position/reconciliation.
- `enemyIndex`: index into `roster` for the current generated enemy.
- `roster`: ordered list of `GeneratedEnemyInstance`.

**Relationships**:

- Stored on `GameState.activeRun`.
- Kept in sync with `GameState.position` for compatibility with existing navigation/progress views.
- Cleared/replaced when the player deliberately selects another zone.
- Replaced with a fresh same-zone run after a generated roster is fully defeated and the zone respawns for grinding.

**Validation Rules**:

- `roster.length` is within the source zone quantity range.
- `enemyIndex` is clamped to `0..roster.length - 1` during reconciliation.
- `zoneId` must map to the current content; otherwise reconciliation creates a valid run for the same floor/zone if possible.

**State Transitions**:

1. **Fresh game**: create initial state, seed RNG, generate a run for Floor 0 / Zone 1.
2. **Select unlocked zone**: abandon current run and generate a new run for the selected zone.
3. **Punch defeats non-final enemy**: increment run/position enemy index, set enemy HP to next generated enemy max HP.
4. **Punch defeats final enemy**: mark zone cleared if needed, generate a fresh run for the same zone at enemy index 0 for grinding; newly unlocked zones/floors become selectable.
5. **Player defeated**: keep current floor/zone, regenerate or reset to the first enemy of the current active run based on implementation contract; enemy HP resets to that first generated enemy's max and player heals.
6. **Reload/import**: deserialize active run exactly; reconcile only if content no longer contains its zone/rules.

## RNG State

**Purpose**: Explicit deterministic state for all stochastic engine rolls.

**Fields**:

- `seed`: serializable finite integer/string seed.
- `counter`: serializable finite integer counter or PRNG step state.

**Relationships**:

- Stored on `GameState`.
- Consumed and advanced by pure roster/reward generation.
- Never read from global time/randomness inside engine functions.

**Validation Rules**:

- Must deserialize to a valid RNG state; invalid or missing state is repaired by migration/reconciliation to a valid deterministic default.
- Every function that rolls returns both the rolled value and the next RNG state.

## GameState Changes

**Existing preserved fields**:

- `version`, `spiritStones`, `player`, `position`, `enemyHp`, `clearedZones`, `stats`, `legacy`, `lastTick`.

**New/changed fields**:

- `rng`: RNG state for deterministic generation.
- `activeRun`: persisted `ZoneRun` for the current generated roster.

**Save Version**:

- Bump from v2 to v3.
- v2 saves migrate by preserving progress and creating a valid active run for the saved floor/zone.

## Preview Models

### Zone Range Preview

**Purpose**: Read-only information shown before selecting a zone.

**Fields**:

- `quantity`: min-max generated enemy count.
- `enemyRoster`: one entry per eligible enemy type, including name, possible appearance information, HP/Attack/Defence ranges, XP reward range, and Spirit Stone reward range.
- `expectedDrop`: optional average/expected XP and stones, derived from ranges without consuming RNG.
- `progress`: current zone progress based on active run if it is the current zone, or cleared/uncleared status otherwise.
- `unlocked`: whether the zone is selectable.

**Validation Rules**:

- Preview values must be derived from content rules and active state only.
- Preview must never consume RNG or mutate `GameState`.
