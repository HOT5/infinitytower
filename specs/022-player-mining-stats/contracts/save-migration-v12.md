# Contract: Save Migration v11 → v12

**Modules**: `src/engine/save/schema.ts`, `src/engine/save/migrate.ts`
(pure, Constitution V — forward-only, lossless, never throws to the UI).

## 1. Version bump

`CURRENT_SAVE_VERSION`: `11 → 12`.

## 2. New persisted field

`SerializedMineState.statUpgradeLevels: Record<string, number>` — level per
non-pickaxe stat upgrade (key = `StatUpgradeDef.id`). Fresh state seeds `{}`.

- `serialize`: write `state.mine.statUpgradeLevels` verbatim (`{}` when empty).
- `deserialize` (`deserializeMine`): read it; when absent or malformed, default to
  `{}` (belt-and-braces so a stray v11-shaped payload still parses). Values are
  coerced with the existing `asInt` guard; negative levels rejected.

No other serialized shape changes.

## 3. Migration step

```ts
export function migrateV11toV12(env: RawEnvelope): RawEnvelope; // registered as MIGRATIONS[11]
```

Behavior:
- Assert `env.version === 11` (throws otherwise → caller starts fresh).
- Shallow-copy `env.state.mine`, add `statUpgradeLevels: {}` if not already present.
- Return `{ version: 12, savedAt: env.savedAt, state: { …, mine: { …, statUpgradeLevels } } }`.
- **Preserve verbatim**: `rng`, `credits`, `equippedPickaxeId`, `ownedPickaxeIds`,
  `inventory`, `sites` (incl. `blockProgress`), `activeMineId`, `activeShaftId`,
  `unlockedShaftIds`, `lastRefreshCostByMine`, `ownedMiners`, `market`, `lastTick`.

## 4. Chain integrity

`MIGRATIONS` gains `11: migrateV11toV12`; the walker exits at
`version === 12`. Pre-v5 saves still collapse via `discardAndSeed` then walk
forward through every step to v12. A future v13 adds one `MIGRATIONS[12]` entry.

## 5. Non-interference with the content rebalance

Pickaxe stat fields move into `modifiers` in **content**, not in the save. Saves
persist `equippedPickaxeId` (a string), so a migrated player keeps their equipped
tier; its effective stats are recomputed by `computePlayerStats` under the new
content. No save data references the removed pickaxe fields → no migration needed
for them (SC-006).

## 6. Required checks

`tests/unit/mining/save-migration-v12.test.ts`:
- A synthetic v11 envelope (with credits, inventory, an equipped non-starter
  pickaxe, unlocked shafts, an owned miner) migrates to v12 with **all** those
  fields intact and `statUpgradeLevels === {}` (SC-006 / FR-010).
- `deserialize` of the migrated state succeeds and yields a live `MiningState`.
- A v12 save with populated `statUpgradeLevels` round-trips
  (serialize → deserialize) equal.
