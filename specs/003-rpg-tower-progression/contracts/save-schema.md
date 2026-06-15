# Contract: Save Schema & Persistence (v2)

**Feature**: `003-rpg-tower-progression` · **Phase**: 1 · **Layer**: `src/engine/save/`

Defines the v2 on-disk save format and the v1→v2 migration. Player progress is sacred
(Constitution V): loads MUST never crash or silently destroy a valid save. Only `storage.ts`
performs I/O; `schema.ts` and `migrate.ts` are pure. `Decimal`s persist as **strings** for lossless
JSON round-trips.

## Constants

```ts
export const SAVE_KEY = "infinity-tower/save"; // unchanged
export const CURRENT_SAVE_VERSION = 2;          // was 1
```

## SaveEnvelope (persisted JSON)

```ts
export interface SaveEnvelope {
  version: number;     // schema version that wrote this save
  savedAt: number;     // epoch ms (informational)
  state: SerializedState;
}

// Decimals serialized as strings; everything JSON-safe.
export interface SerializedState {
  spiritStones: string;
  player: {
    level: string;
    xp: string;                       // banked toward next level
    attributes: { str: string; agi: string; int: string };
    unspentPoints: string;
    currentHp: string;
    currentMp: string;
  };
  position: { floorIndex: number; zoneIndex: number; enemyIndex: number };
  enemyHp: string;                    // remaining HP of the current enemy
  clearedZones: string[];             // cleared ZoneDef.id set (unlock frontier)
  stats: { totalSpiritStonesEarned: string; totalEnemiesDefeated: number; totalPunches: number };
  legacy?: { ownedGenerators: Record<string, string>; unlockedSkills: string[] }; // parked v1 data
  lastTick: number;
}
```

Example:

```jsonc
{
  "version": 2,
  "savedAt": 1739491200000,
  "state": {
    "spiritStones": "1240",
    "player": {
      "level": "3",
      "xp": "150",
      "attributes": { "str": "16", "agi": "12", "int": "10" },
      "unspentPoints": "0",
      "currentHp": "160",
      "currentMp": "10"
    },
    "position": { "floorIndex": 0, "zoneIndex": 2, "enemyIndex": 1 },
    "enemyHp": "44",
    "clearedZones": ["f0-z1", "f0-z2"],
    "stats": { "totalSpiritStonesEarned": "1240", "totalEnemiesDefeated": 14, "totalPunches": 73 },
    "lastTick": 1739491200000
  }
}
```

## Pure API (schema.ts)

```ts
export function serialize(state: GameState): SerializedState;     // Decimal.toString()
export function deserialize(s: SerializedState): GameState;       // new Decimal(...); throws on malformed
export function toEnvelope(state: GameState, nowMs: number): SaveEnvelope;
export function validateEnvelope(value: unknown): { ok: true; value: SaveEnvelope } | { ok: false; error: string };
```

`validateEnvelope` performs **structural** checks (object shape, required keys, string/number
types, `version` is a known number). It does NOT trust content ids — `reconcileWithContent`
handles those.

## Migration (migrate.ts) — FR-026

```ts
export function migrate(env: SaveEnvelope): SaveEnvelope;                 // applies steps to CURRENT
export function reconcileWithContent(state: GameState, content: GameContent): GameState;
```

### Step v1 → v2 (`MIGRATIONS[1]`)

Input v1 `SerializedState`: `{ essence, ownedGenerators, unlockedSkills, lastTick, stats:{ totalEssenceEarned, totalClicks } }`.

Produces v2:

| v2 field | Source | Rule |
|----------|--------|------|
| `spiritStones` | `essence` | **renamed**, value preserved |
| `player` | — | fresh **level-1 dao**: level 1, xp 0, attributes = tuning base (10/10/10), unspentPoints 0, currentHp = Max HP, currentMp = Max MP |
| `position` | — | `{ 0, 0, 0 }` (Floor 0 / Zone 1 / first enemy) |
| `enemyHp` | — | `"0"` sentinel → set by `reconcileWithContent` to the current enemy's Max HP |
| `clearedZones` | — | `[]` |
| `stats.totalSpiritStonesEarned` | `stats.totalEssenceEarned` | renamed |
| `stats.totalEnemiesDefeated` | — | `0` |
| `stats.totalPunches` | — | `0` (v1 `totalClicks` is a different semantic; not carried) |
| `legacy` | `{ ownedGenerators, unlockedSkills }` | **parked** verbatim (retained, never read — FR-028) |
| `lastTick` | `lastTick` | preserved |

> The migration is **content-free** (no enemy stats computed); `enemyHp` is finalized in
> `reconcileWithContent`, which has `content`.

### reconcileWithContent (runs after deserialize, has `content`)

Makes any loaded state safe against content changes:

1. **Clamp position**: if `floorIndex/zoneIndex/enemyIndex` are out of range (content shrank),
   clamp to the nearest valid floor/zone/enemy (default to `0/0/0`).
2. **Drop stale cleared ids**: remove `clearedZones` entries whose `ZoneDef.id` no longer exists;
   dedupe.
3. **Restore enemy HP**: if `enemyHp ≤ 0` or `> currentEnemy.maxHp` (or sentinel from migration),
   set `enemyHp = activeEnemy(state).maxHp`.
4. **Clamp player pools**: `currentHp ∈ (0, maxHp]`, `currentMp ∈ [0, maxMp]` (recompute Max from
   attributes).
5. Leave `legacy` untouched (opaque).

## Load / save pipeline (storage.ts — only I/O)

`loadGame(content, nowMs)`: read → `JSON.parse` → `validateEnvelope` → `migrate` → `deserialize` →
`reconcileWithContent` → anchor `lastTick = nowMs`. On **any** failure: log a warning and return
`createInitialState(content, nowMs)` — never throw to the UI, never overwrite the rejected save.

`saveGame`, `startAutosave` (interval + `visibilitychange`/`pagehide`), `resetGame`, `exportSave`
(base64), `importSave` — unchanged in behavior from v1; they operate on the v2 envelope.

## Round-trip & compatibility guarantees (SC-005)

- A **v1** save loads into a valid v2 state: currency preserved as Spirit Stones, a fresh dao
  seeded, legacy data parked, no crash.
- A **v2** save round-trips (save → reload) with identical `level`, `xp`, `attributes`,
  `currentHp/Mp`, `spiritStones`, `clearedZones`, and `position`.
- Unknown/corrupt saves degrade to a fresh game with a logged warning (no silent wipe of a *valid*
  save).
