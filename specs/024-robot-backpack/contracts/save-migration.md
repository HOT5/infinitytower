# Contract: Save Migration v12 → v13 (Robot Backpack)

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17
**Binding for**: `src/engine/save/schema.ts`, `src/engine/save/migrate.ts`, `src/engine/state.ts`, `src/engine/model.ts`

---

## 1. Version bump

| | Before | After |
|---|---|---|
| `CURRENT_SAVE_VERSION` (`src/engine/save/schema.ts`) | `12` | **`13`** |
| `VERSION` marker (`src/engine/state.ts`, kept in sync) | `12` | **`13`** |
| New persisted field | — | `OwnedMinerState.inventory: Record<string, Decimal>` (serialized as `Record<string, string>`) |

---

## 2. Serialized shape change

`SerializedOwnedMinerState` gains one optional-on-read field:

```ts
export interface SerializedOwnedMinerState {
  // ...existing fields unchanged...
  /** v13: per-ore-type carried amounts (Decimal → string). Absent in pre-v13
   *  saves — deserialize defaults {} with a warning on malformed input,
   *  never throws (Constitution V). */
  inventory?: Record<string, string>;
}
```

**Serialize** (`schema.ts::serialize`): owned miners must be mapped **explicitly** — the existing `{ ...m }` spread would leak `Decimal` objects into `JSON.stringify` instead of lossless strings:

```ts
ownedMiners: state.mine.ownedMiners.map((m) => ({
  tierId: m.tierId,
  assignedShaftId: m.assignedShaftId,
  upgradeLevels: m.upgradeLevels,
  lastSwingMs: m.lastSwingMs,
  inventory: serializeDecimalMap(m.inventory),
})),
```

**Deserialize** (`schema.ts::deserializeOwnedMiner`): parse `inventory` through the existing `deserializeDecimalMap` inside a try/catch. Malformed (non-object, bad Decimal strings) → `{}` + `console.warn`, never throws (FR-012, US4 scenario 2). Missing → `{}` (the migration seeds it; missing on deserialize only happens for hand-edited saves).

---

## 3. Migration step

```ts
/** v12 → v13: seed every owned miner's robot backpack (024). Forward-only,
 *  lossless — a valid pre-existing inventory map is preserved. */
export function migrateV12toV13(env: RawEnvelope): RawEnvelope {
  if (env.version !== 12) throw new Error(`migrateV12toV13 called with version ${env.version}`);
  // per owned miner: inventory = plain object ? kept : {}
}
```

Registered in the walker:

```ts
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  // ...existing 1..11 unchanged...
  12: migrateV12toV13,   // NEW
};
```

The `migrate()` walker carries every older save to v13 through the chain — v1–v4 still collapse via `discardAndSeed` to a fresh v5 starter mine, then walk v5→…→v12→v13. No earlier step is touched: the v10→v11 step's raw miners (no `inventory` key) are completed by this step.

### Rules

- **Forward-only.** No step ever moves a save backward.
- **Lossless.** Every pre-existing field is preserved verbatim; only `inventory` is added to each owned miner.
- **Idempotent at v13.** Re-running on a v13 envelope is a no-op (walker exits immediately).
- **Guarded.** Throws if called with the wrong input version, matching every existing step.

---

## 4. Legacy-save behavior matrix

| Input save | Expected outcome |
|---|---|
| **v12 with owned miners** | Walks v12→v13; each robot backpack = `{}` (empty); all other data preserved verbatim; no error surfaced (US4 scenario 1). |
| **v12 without owned miners** | Walks v12→v13; nothing to seed. |
| **v10 / v11 / older** | Walk the full chain to v13; miners seeded by v10→v11 then v12→v13. |
| **v1–v4** | `discardAndSeed` collapses to a fresh v5 starter mine, then walks to v13. Unchanged behavior. |
| **v13, miner `inventory` missing** | Deserializes as `{}`; load succeeds. |
| **v13, miner `inventory` malformed** (non-object, bad Decimal strings) | `{}` + `console.warn`; load succeeds — never throws (US4 scenario 2). |
| **Future version (v14+)** | Starts fresh with a `console.warn`. Does not throw. |
| **Corrupt / unparseable JSON** | Starts fresh with a `console.warn`. Does not throw. |

**Binding invariant:** `loadGame()` never throws to the UI. Every row resolves to either a valid state or a fresh start.

---

## 5. Offline catch-up interaction

`loadGame` runs `offlineCatchUpMiner` per owned miner after deserialize. With robot backpacks the catch-up deposits into the **miner's** backpack: full → early return with `lastSwingMs` put (US1 scenario 4); partial → clamped via `depositUpToCapacity`, excess cut (spec edge case mirroring 023). The player backpack is untouched by load-time catch-up (FR-006).

---

## 6. Export / import round-trip

`inventory` serializes as Decimal strings exactly like the player `inventory` channels, so `exportSave` → `importSave` round-trips losslessly (SC-004). No new serialization interface — the field rides inside the existing `SerializedOwnedMinerState`.

---

## 7. Verification (CI only — no local runs, per owner policy)

| Check | Asserts |
|---|---|
| v12 fixture with miners, no `inventory` | Migrates to v13; every miner backpack `{}`; all other fields preserved |
| v1 fixture | Still reaches valid v13 via chain-collapse |
| v13 fixture with malformed `inventory` | Falls back to `{}` + warning; no throw |
| `CURRENT_SAVE_VERSION` | `toBe(13)` (pins updated in `save-migration-v12.test.ts`, `save-migration-v9.test.ts`) |
| Export → import round-trip | Robot backpacks identical |
| `loadGame` on a v12 save with a robot | Robot resumes mining into its own backpack; player inventory unchanged |