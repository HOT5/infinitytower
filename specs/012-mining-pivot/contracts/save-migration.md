# Contract: Save Migration (v4 → v5)

**Module**: `src/engine/save/{schema,migrate,storage}.ts`
**Consumed by**: `src/engine/save/storage.ts` (`loadGame`, `importSave`)
**Constitution**: Principles IV, V, X

This contract defines the v5 envelope shape, the migration chain that walks
any legacy save (v1/v2/v3/v4) to v5 via a single shared discard step, and the
graceful-degradation contract for corrupt / unknown saves.

## 1. Version bump

```ts
export const CURRENT_SAVE_VERSION = 5;   // was 4
```

## 2. Envelope shape (unchanged from spec 001)

```ts
export interface SaveEnvelope {
  version: number;                      // = 5 for live saves
  savedAt: number;                      // epoch ms (informational; used as fresh-state seed)
  state: SerializedMiningState;
}
```

The envelope shape itself does not change; only the inner `state` is rewritten
for v5. This preserves `validateEnvelope`'s existing structural check.

## 3. Serialized v5 state shape

```ts
export interface SerializedMiningState {
  rng: { seed: string; counter: number };
  mine: {
    activeMineId: string;
    sites: Record<string, { remaining: string }>;     // Decimal → string
    equippedPickaxeId: string;
    inventory: { ore: string };                        // Decimal → string
    credits: string;                                   // Decimal → string
  };
  lastTick: number;
}
```

The `version` field lives on the envelope (not in `state`), matching the
existing convention. `(de)serialize` walks `Decimal ↔ string` field-by-field
exactly as the v4 schema did, using the existing `parseDecimal` helper for
malformed-input safety.

## 4. Migration chain

```ts
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  1: discardAndSeed,
  2: discardAndSeed,
  3: discardAndSeed,
  4: discardAndSeed,   // exported as migrateV4toV5 for spec / test reference
};

export const migrateV4toV5 = discardAndSeed;
```

**`discardAndSeed`** ignores the legacy `state` entirely and emits a fresh v5
state seeded deterministically from `env.savedAt`:

```ts
function discardAndSeed(env: RawEnvelope): RawEnvelope {
  return {
    version: 5,
    savedAt: env.savedAt,
    state: serializeFreshMiningState(env.savedAt),  // deterministic
  };
}
```

**`serializeFreshMiningState(savedAt: number)`** returns the result of
`createInitialMiningState(content, savedAt)` passed through `serialize` — i.e.
exactly what a brand-new game would have saved at that timestamp. The seed
material is `"mine-${savedAt}"`, matching the live initial-state factory so a
migrated v1/v2/v3/v4 save and a fresh game with the same `savedAt` are byte-
identical.

**`migrate(env)`** is the existing chain walker:

```ts
while (current.version < CURRENT_SAVE_VERSION) {
  const step = MIGRATIONS[current.version];
  if (!step) throw new Error(`No migration step from version ${current.version}`);
  current = step(current);
}
```

Any legacy version hops directly to 5 in one step (`MIGRATIONS[1..4]` all map
to `discardAndSeed`). A future version (`current.version > 5`) trips the
`throw` and the outer `loadGame` try/catch falls back to a fresh state.

## 5. Graceful degradation (FR-019 / SC-009)

The `loadGame` try/catch boundary in `src/engine/save/storage.ts` is **reused
unchanged**. Failure modes that fall back to `createInitialMiningState`:

| Failure | Where it throws | Outcome |
|---------|-----------------|---------|
| `localStorage.getItem` returns `null` | n/a (early return) | fresh state |
| `JSON.parse` throws (corrupt JSON) | parse | caught → fresh state |
| `validateEnvelope` returns `{ ok: false }` | n/a (returns result) | early return → fresh state |
| `migrate` throws (`version > 5`) | migrate | caught → fresh state |
| `deserialize` throws (malformed Decimal) | deserialize | caught → fresh state |

No error propagates past the load boundary to the UI. `console.warn` is
called for diagnostic visibility.

## 6. Determinism guarantees (SC-010)

- For any `t`, `createInitialMiningState(content, t)` → `serialize` → JSON
  round-trip → `deserialize` is **byte-identical** to the original state.
- For any v4-or-earlier envelope `env`, `migrate(env)` produces an envelope
  whose state equals `serializeFreshMiningState(env.savedAt)` — i.e. two
  saves with the same `savedAt` migrate to the same state.
- For a mid-game v5 state with non-zero RNG counter, mid-inventory,
  mid-credits, mid-tier pickaxe, partially-depleted vein: round-trip
  (`toEnvelope → JSON → loadGame`) preserves every field exactly; the next
  swing yields what it would have yielded had the page not been reloaded.

## 7. What v4 → v5 explicitly discards (FR-017)

All of these legacy v4 fields are **gone** from the live v5 state with no
preservation or carry-over (this is the documented pivot semantics per
Constitution v2.0.0 ADR):

- `spiritStones`
- `player.{level, xp, attributes.{str, agi, int}, unspentPoints, currentHp,
  currentMp}`
- `position.{floorIndex, zoneIndex, enemyIndex}`
- `enemyHp`
- `skills: Record<skillId, SkillProgress>`
- `activeRun.{runId, zoneId, floorIndex, zoneIndex, enemyIndex, roster: [...]}`
- `clearedZones: string[]`
- `stats.{totalSpiritStonesEarned, totalEnemiesDefeated, totalPunches}`
- `legacy.{ownedGenerators, unlockedSkills}` (the pre-rework parking lot)

Only `version` (overwritten to 5) and `savedAt` (used as the fresh-state seed
and re-emitted) survive the migration.

## 8. Required tests (`tests/unit/mining/migrate.v4tov5.test.ts`)

- **Rich v4 → fresh starter** (SC-005): seed a v4 envelope with populated
  `activeRun.roster`, allocated `skills`, `spiritStones: "1e9"`, dao
  attributes, lifetime stats; run `migrate`; assert the resulting v5 state
  deep-equals `serialize(createInitialMiningState(content, env.savedAt))`.
- **v1 / v2 / v3 → same fresh starter**: each version's minimal envelope
  produces the same v5 state as the rich v4 case (with matching `savedAt`).
- **Corrupt JSON → fresh** (SC-009): seed `localStorage` with `"{not json"`;
  `loadGame(content, now)` returns a fresh `MiningState` and emits a
  `console.warn`; no throw past the boundary.
- **Unknown future version → fresh** (SC-009): seed an envelope with
  `version: 99`; same fallback.
- **v5 round-trip byte-identical** (SC-010): build a non-trivial mid-game v5
  state; `toEnvelope → JSON.stringify → JSON.parse → migrate → deserialize`;
  assert deep equality (including the RNG counter).

## 9. Out of scope

- Carrying any legacy combat field forward (explicitly forbidden by FR-017).
- Validating that legacy v4 saves are *structurally* valid v4 — the discard
  step accepts any `state: Record<string, unknown>` shape because it throws
  the input away.
- Re-introducing `reconcileWithContent` (the v4 helper for combat content
  changes) — MVP mining state has no content-coupled invariants to
  reconcile; the deserializer's malformed-Decimal check is the only safety
  net needed.
