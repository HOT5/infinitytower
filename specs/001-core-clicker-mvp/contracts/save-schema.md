# Contract: Save Schema & Persistence

**Feature**: `001-core-clicker-mvp` · **Phase**: 1 · **Layer**: `src/engine/save/`

Defines the on-disk save format, the load/save pipeline, and the migration contract.
Player progress is sacred (Constitution V): loads MUST never crash or silently destroy a
valid save. Only `storage.ts` performs I/O; `schema.ts` and `migrate.ts` are pure.

## Constants

```ts
export const SAVE_KEY = "infinity-tower/save";
export const CURRENT_SAVE_VERSION = 1;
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
  essence: string;
  ownedGenerators: Record<string, string>;
  unlockedSkills: string[];
  lastTick: number;
  stats: { totalEssenceEarned: string; totalClicks: number };
}
```

Example:

```jsonc
{
  "version": 1,
  "savedAt": 1739491200000,
  "state": {
    "essence": "1.2345e10",
    "ownedGenerators": { "spark-floor": "12", "ember-floor": "3" },
    "unlockedSkills": ["focused-mind"],
    "lastTick": 1739491200000,
    "stats": { "totalEssenceEarned": "9.9e12", "totalClicks": 415 }
  }
}
```

## Pure API (schema.ts / migrate.ts)

```ts
/** GameState -> SerializedState (Decimal.toString()). */
export function serialize(state: GameState): SerializedState;

/** SerializedState -> GameState (new Decimal(...)). Throws on malformed input. */
export function deserialize(s: SerializedState): GameState;

/** Wrap current state into an envelope ready to persist. */
export function toEnvelope(state: GameState, nowMs: number): SaveEnvelope;

/** Structural validation; returns typed result, never throws. */
export function validateEnvelope(raw: unknown): { ok: true; value: SaveEnvelope } | { ok: false; error: string };

/**
 * Apply ordered migration steps until version === CURRENT_SAVE_VERSION.
 * Pure. Unknown/missing version is treated as 0 (legacy) and migrated forward.
 * MVP has no steps (v1 is baseline); each future bump adds one pure step + test.
 */
export function migrate(env: SaveEnvelope): SaveEnvelope;

/**
 * Drop unknown generator/skill ids and dedup skills against current content,
 * so retired/renamed content can't corrupt a load. Pure.
 */
export function reconcileWithContent(state: GameState, content: GameContent): GameState;
```

## Impure API (storage.ts — the ONLY I/O)

```ts
/** Read + parse + validate + migrate + deserialize + reconcile. On ANY failure, returns a
 *  fresh initial state and logs a warning — never throws to the UI, never overwrites yet. */
export function loadGame(content: GameContent, nowMs: number): GameState;

/** Serialize + write to localStorage under SAVE_KEY. Returns success boolean. */
export function saveGame(state: GameState, nowMs: number): boolean;

/** Start autosave: persists every `intervalMs` and on `visibilitychange`/`pagehide`.
 *  Returns a disposer. The ONLY place wall-clock + DOM events are read. */
export function startAutosave(getState: () => GameState, intervalMs?: number): () => void;

/** Player-controlled actions. */
export function resetGame(): void;                 // clears SAVE_KEY (with confirm in UI)
export function exportSave(state: GameState): string;   // base64 of envelope (optional, MAY defer)
export function importSave(text: string, content: GameContent): GameState; // inverse of export
```

## Load pipeline (exact order)

```
raw = localStorage.getItem(SAVE_KEY)
  └─ null?            → createInitialState()                 (first run)
parse JSON
  └─ throws?          → fresh + warn                          (corrupt — FR-013)
validateEnvelope(parsed)
  └─ !ok?             → fresh + warn
migrate(envelope)      (version → CURRENT)
deserialize(state)
  └─ throws?          → fresh + warn
reconcileWithContent(state, content)   (drop unknown ids, dedup)
→ valid GameState
```

**Never** call `saveGame` during a failed load — a still-readable-but-rejected blob must
not be clobbered before the player/dev can recover (Constitution V).

## Guarantees (map to spec)

| Guarantee | Spec ref |
|-----------|----------|
| State persists and restores across reload | FR-011, SC-005 |
| Autosave on interval + tab hide | FR-012 |
| `version` present; invalid/unknown → graceful fresh, no crash | FR-013, edge cases |
| Decimals round-trip losslessly via strings | Constitution III/V |
| Reset action available | FR-015 |

## Testing (tests/unit/migrate.test.ts)

- Round-trip: `deserialize(serialize(s))` deep-equals `s` for representative + huge values.
- `validateEnvelope` rejects: missing `version`, non-object, bad field types.
- `migrate` is idempotent at current version; (placeholder) future-step test scaffold.
- `reconcileWithContent` drops an unknown generator id and a duplicate skill id.
- `loadGame` with corrupt JSON returns a fresh state and does **not** write to storage.
