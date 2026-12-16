# Phase 1 Data Model: Backpack Capacity

**Spec**: `specs/023-backpack-capacity/spec.md` · **Date**: 2026-12-16

Derived from `research.md`. Everything here is additive — no existing field changes shape or meaning.

---

## 1. Persisted state (save v12)

### `MineState.backpackCapacity` — NEW

| | |
|---|---|
| **Location** | `src/engine/model.ts` → `MineState` |
| **Type** | `Decimal` (Constitution III) |
| **Serialized** | Decimal → string, like `credits` and every `inventory` channel |
| **Seed** | Authored starter default from `miningContent.tuning` |
| **Mutated by** | Capacity-upgrade purchase only (never decreased) |

Placed on `MineState` alongside `inventory` because capacity is semantically paired with the thing it bounds, and `MineState` already carries player-global fields (`credits`, `inventory`). Rationale and the rejected top-level-slice alternative: `research.md` §R5.

### What is NOT persisted

`used`, `headroom`, `isFull` are **derived**, computed from `inventory` and `backpackCapacity` at read time. Storing them would create a second source of truth that can desync from inventory (e.g. after a migration, an import, or a sell). Never persisted.

---

## 2. Authored content (`src/content/mining.ts`)

### `MiningTuning.backpackStarterCapacity: Decimal` — NEW

The capacity a fresh player starts with. Tuned so the Tier 0 loop (Rusty pickaxe, 1–2 ore per swing) is playable for a meaningful number of swings before the first upgrade.

### `BackpackUpgradeDef` — NEW interface

Mirrors the existing `AutoMinerUpgradeDef` shape (`src/content/mining.ts:136-146`) rather than inventing a new pattern:

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Stable key |
| `displayName` | `string` | UI label |
| `capacityDelta` | `Decimal` | Amount added to `backpackCapacity` on purchase |
| `baseCost` | `Decimal` | Credits at level 0→1 |
| `costGrowth` | `number` | Geometric growth factor per level |
| `maxLevel` | `number` | Ceiling; purchase rejected beyond |

### `MiningContent.backpackUpgrades: BackpackUpgradeDef[]` — NEW

A new top-level array on the content object, ordered by ascending cost. Load-time validation adds the assertion from `research.md` §R7 (top pickaxe `yieldMax` ≤ max achievable capacity).

---

## 3. Resolver context — NOT CHANGED (owner decision 2026-12-16)

~~`ExtractionContext` gains a `backpack` slice~~ **CANCELLED.** The clamp is deposit-side (see §4): the resolver stays byte-identical, `resolve(action, site, content, rng)` keeps its locked signature, and no stage sees backpack state. This also sidesteps the R4 multiplier problem structurally — `tickMiner` multiplies the `adds` record *before* depositing, so the clamp sees the final number without any resolver context move.

---

## 4. Deposit-side clamp (`src/engine/mining/backpack.ts` — NEW)

No pipeline change. Instead, one shared pure helper applied at **all three deposit points**:

```
store.ts::reduceSwing          — manual swing fold
autoMiner.ts::tickMiner        — after effectiveYieldMultiplier is applied to adds
autoMiner.ts::offlineCatchUpMiner — after the O(1) formula produces adds
```

| Helper | Behavior |
|---|---|
| `depositUpToCapacity(inventory, adds, capacity)` | New inventory record = existing inventory + adds, clamped so Σ never exceeds `capacity`. Headroom is allocated across channels in `adds` insertion order (callers build `adds` in authored `oreTypes` order → deterministic). Excess is **cut** (owner decision), not refunded to the vein. Never mutates its inputs. |

Swings are never blocked: a full backpack still decrements the vein, advances `blockProgress` and the RNG (FR-004, owner decision).

---

## 5. Derived helpers

Pure functions in `src/engine/mining/backpack.ts`:

| Helper | Returns | Used by |
|---|---|---|
| `backpackUsed(inventory)` | `Decimal` — Σ over channels | UI, `depositUpToCapacity` |
| `backpackHeadroom(capacity, inventory)` | `Decimal` — `capacity - used`, clamped ≥ 0 | UI |

`backpackUsed` is a one-liner over `Object.values(...).reduce(...)`, matching the idiom already used in `store.ts::isUnlockSatisfied`.

---

## 6. Store actions

| Action | Change |
|---|---|
| `{ type: "buyBackpackUpgrade"; upgradeId: string }` | **NEW.** Deduct credits, raise `backpackCapacity` by `capacityDelta`. Rejected (no-op) when unaffordable or at max level. |
| `{ type: "swing" }` | Unchanged at the action level and inside `resolve()`; the clamp is applied by the store's inventory fold via `depositUpToCapacity`. |
| `{ type: "sellOre" }` / `{ type: "sellAll" }` | Unchanged. Headroom rises as a consequence of inventory falling (FR-021). |

---

## 7. Migration (v11 → v12)

See `contracts/save-migration.md` for the binding contract. Summary: `migrateV11toV12` fills `mine.backpackCapacity` from the authored starter default when absent; registered as `11: migrateV11toV12`; `CURRENT_SAVE_VERSION = 12`. Forward-only, lossless, `loadGame()` never throws.

---

## 8. Invariants

1. `0 <= used`, and `used > capacity` is **permitted only on load** from a legacy save whose inventory already exceeds the starter default (FR-025). No gameplay path may push `used` above `capacity`.
2. `backpackCapacity` is monotonically non-decreasing.
3. Vein `remaining` decreases by the **full roll** regardless of headroom (owner decision: excess is cut, not refunded) — the vein never "refunds" un-taken ore.
4. Swings are never blocked: a zero-headroom swing still advances `blockProgress` and the RNG counter exactly as today (FR-004, owner decision).
5. Capacity arithmetic uses `Decimal` throughout; no native `number` (Constitution III).