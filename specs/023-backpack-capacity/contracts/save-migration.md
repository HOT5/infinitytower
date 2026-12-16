# Contract: Save Migration v11 → v12 (Backpack Capacity)

**Spec**: `specs/023-backpack-capacity/spec.md` · **Date**: 2026-12-16
**Binding for**: `src/engine/save/schema.ts`, `src/engine/save/migrate.ts`, `src/engine/model.ts`

---

## 1. Version bump

| | Before | After |
|---|---|---|
| `CURRENT_SAVE_VERSION` (`src/engine/save/schema.ts:28`) | `11` | **`12`** |
| New persisted field | — | `MineState.backpackCapacity: Decimal` (serialized as string) |

> `CLAUDE.md` states "Save schema v6" and is **stale** on this point. The authoritative value is `CURRENT_SAVE_VERSION` in `src/engine/save/schema.ts`, which is `11` today. The Feature Ledger header (`.specify/memory/roadmap.md`) correctly says 11.

---

## 2. Serialized shape change

`SerializedMineState` gains one optional-on-read, required-on-write field:

```ts
export interface SerializedMineState {
  // ...existing fields unchanged...
  /** v12: backpack carry capacity (Decimal → string). */
  backpackCapacity: string;
}
```

Deserialization MUST tolerate a **missing** `backpackCapacity` by falling back to the authored starter default with a `console.warn`, never by throwing (FR-024). This is belt-and-braces: the migration should already have filled it, but a hand-edited or partially-written v12 envelope must not crash the load boundary.

---

## 3. Migration step

```ts
/** v11 → v12: add backpackCapacity (023 backpack capacity). */
export function migrateV11toV12(env: RawEnvelope): RawEnvelope {
  if (env.version !== 11) throw new Error(`migrateV11toV12 called with version ${env.version}`);
  // set mine.backpackCapacity to the authored starter default when absent/invalid
}
```

Registered in the walker:

```ts
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  // ...existing 1..10 unchanged...
  10: migrateV10toV11,
  11: migrateV11toV12,   // NEW
};
```

The existing `migrate()` walker (`while (current.version < CURRENT_SAVE_VERSION)`) then carries every older save to v12 through the chain without a parallel path — v1–v4 still collapse via `discardAndSeed` to a fresh v5 starter mine, then walk v5→…→v11→v12.

### Rules

- **Forward-only.** No step ever moves a save backward.
- **Lossless.** Every pre-existing field is preserved byte-for-byte. Only `backpackCapacity` is added.
- **Idempotent at v12.** Re-running migration on a v12 envelope is a no-op (the walker exits immediately since `version === CURRENT_SAVE_VERSION`).
- **Guarded.** Throws if called with the wrong input version, matching every existing step.

---

## 4. Legacy-save behavior matrix

| Input save | Expected outcome |
|---|---|
| **v11, all fields valid** | Migrates to v12; `backpackCapacity` = authored starter default; everything else identical. |
| **v11, inventory already > starter capacity** | Migrates to v12; capacity = starter default; **inventory preserved as-is** (loads over-capacity). NOT truncated — truncation destroys progress (Constitution V, FR-025). Deposits clamp to zero headroom until the player sells below capacity. |
| **v10** | Walks v10→v11→v12. |
| **v5–v9** | Walks the full chain to v12. |
| **v1–v4** | `discardAndSeed` collapses to a fresh v5 starter mine, then walks to v12. Unchanged from today's behavior. |
| **v12, `backpackCapacity` missing** | Falls back to the authored starter default + `console.warn`. Does not throw. |
| **v12, `backpackCapacity` malformed** (non-string, non-finite) | Same fallback + warning. Does not throw. |
| **Future version (v13+)** | Starts fresh with a `console.warn`. Does not throw. |
| **Corrupt / unparseable JSON** | Starts fresh with a `console.warn`. Does not throw. |

**Binding invariant:** `loadGame()` never throws to the UI. Every row above resolves to either a valid state or a fresh start.

---

## 5. ⚠️ Auto-miner interaction (FR-017 / FR-018)

The migration itself is trivial, but the feature's correctness depends on two `021` code paths that **bypass the resolver** and would otherwise defeat the cap:

### 5.1 Yield-bonus multiplier applied post-resolution

`src/engine/autoMiner.ts::tickMiner` does:

```ts
const add = (result.yields[ore.id] ?? ZERO).mul(yieldMul);
inventory[ore.id] = (inventory[ore.id] ?? ZERO).add(add);
```

`yieldMul` scales the yield **after** `resolve()` returns. With resolver-stage clamping this would let the multiplier push the total past capacity.

**Resolved by the deposit-side design (owner decision).** There are no resolver stages. `tickMiner` builds the `adds` record, applies `yieldMul` to it, and then deposits via `depositUpToCapacity` — the clamp sees the final boosted number by construction. SC-005 must still be demonstrated with a yield-bonus upgrade active.

### 5.2 Offline catch-up never calls `resolve()`

`offlineCatchUpMiner` uses an O(1) average-yield formula capped at 8 hours and deposits directly into inventory. It routes through the same `depositUpToCapacity` helper, bounded by remaining headroom (FR-018).

---

## 6. Export / import round-trip

`backpackCapacity` serializes as a Decimal string exactly like `credits` and the `inventory` channels, so export/import round-trips losslessly (FR-026). No new serialization interface is introduced — the field rides inside the existing `SerializedMineState`.

---

## 7. Verification (CI only — no local runs, per owner policy)

| Check | Asserts |
|---|---|
| v11 fixture without `backpackCapacity` | Migrates to v12 with the starter default; all other fields preserved |
| v1 fixture | Still reaches valid v12 via chain-collapse |
| v12 fixture with malformed capacity | Falls back to default + warning; no throw |
| Future-version fixture | Fresh start; no throw |
| Export → import round-trip | `backpackCapacity` identical |
| Inventory above starter capacity | Preserved, not truncated |