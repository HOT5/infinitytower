# Phase 1 Data Model: Robot Backpack

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17

Derived from `research.md`. Everything here is additive — no existing field changes shape or meaning; the resolver stays byte-identical.

---

## 1. Persisted state (save v13)

### `OwnedMinerState.inventory` — NEW

| | |
|---|---|
| **Location** | `src/engine/model.ts` → `OwnedMinerState` |
| **Type** | `Record<string, Decimal>` — per-ore-type carried amounts, subset of authored `oreTypes` keys (absent key = zero, same convention as `SiteState.remaining`) |
| **Serialized** | `SerializedOwnedMinerState.inventory?: Record<string, string>` (Decimal → string via `serializeDecimalMap`); optional on read, defaults `{}` |
| **Seed** | `{}` — new robots start empty (FR-013); migrated robots start empty (v12→v13) |
| **Mutated by** | `tickMiner` / `offlineCatchUpMiner` (deposits, clamped) and `collectMinerOre` (drains into the player backpack) only |
| **Malformed on load** | `{}` + `console.warn`, never throws (FR-012, Constitution V) |

Separation invariant (FR-006): robot mining never reads or writes `MineState.inventory` / `MineState.backpackCapacity`. The player backpack is touched by robot ore only through `collectMinerOre` (FR-007) and by manual swings (023, unchanged).

### What is NOT persisted

`effectiveBackpackCapacity`, `carried`, `headroom`, `isFull` are **derived** at read time (R2). Storing them would desync against `upgradeLevels` / `inventory`. Never persisted.

---

## 2. Authored content (`src/content/mining.ts`)

### `AutoMinerTier.baseBackpackCapacity: Decimal` — NEW (required field)

The capacity every owned robot of this tier starts with. Sizing rationale (R8): crawler fills in ≈ 33 swings ≈ 5.5 min; each tier out-carries the previous.

| Tier | baseBackpackCapacity |
|---|---|
| crawler | 50 |
| mining-bot | 150 |
| industrial | 400 |
| quantum | 1 000 |

### `AutoMinerUpgradeDef` — widened

- `upgradeType` union gains `"backpack"`: `"swing-speed" | "hits-per-swing" | "yield-bonus" | "backpack"`.
- NEW optional field `capacityPerLevel?: Decimal` — required (and `> 0`) iff `upgradeType === "backpack"` (load-time validation); capacity is a gameplay quantity → `Decimal` (Constitution III), so it cannot ride the native `effectPerLevel: number`.
- `effectPerLevel` stays required; backpack rows author `0` and no engine code reads it for this type (R3 — minimal diff).

### One `backpack` upgrade def per tier — NEW authored rows

| Tier | capacityPerLevel | baseCost | costGrowth | maxLevel | max capacity |
|---|---|---|---|---|---|
| crawler | 25 | 40 | 2.5 | 10 | 300 |
| mining-bot | 75 | 250 | 2.5 | 10 | 900 |
| industrial | 200 | 3 000 | 2.5 | 10 | 2 400 |
| quantum | 500 | 45 000 | 3 | 10 | 6 000 |

Costs sit inside the existing per-tier upgrade band (R8). Because the row lives in `tier.upgrades`, `buyMinerUpgrade` and the `AutoMinerCard` upgrade-row renderer handle it with zero new code (FR-009, FR-011).

### Load-time validation — extended (`validateMiningContent`, section 15)

- `autoMiners[${tier.id}].baseBackpackCapacity must be > 0`.
- For every upgrade with `upgradeType === "backpack"`: `capacityPerLevel` present and `> 0`.

---

## 3. Engine (`src/engine/autoMiner.ts`)

### `effectiveBackpackCapacity(miner, tier): Decimal` — NEW

`tier.baseBackpackCapacity + Σ (level × capacityPerLevel)` over the tier's `backpack` upgrade def. Pure; beside the existing `effective*` helpers.

### `tickMiner` — deposit target swap (structure unchanged)

Guard: `backpackHeadroom(minerCapacity, minerInventory) ≤ 0` → break **before** `resolve()` (no vein spend, no RNG, FR-005). Deposit: `depositUpToCapacity(minerInventory, adds, minerCapacity)` with `adds` built in authored `oreTypes` order after `yieldMul` (023's multiplier-before-clamp invariant kept). Returned `miner` = `{ ...miner, inventory: minerInventory, lastSwingMs: miner.lastSwingMs + taken × intervalMs }`. `state.mine.inventory` untouched.

### `offlineCatchUpMiner` — deposit target swap (formula unchanged)

Full robot backpack → early return, `lastSwingMs` put (backlog survives). Partial → O(1) formula clamped via `depositUpToCapacity` into the robot backpack; excess cut; `lastSwingMs` advances by the existing formula (023 semantics mirrored exactly, R5).

### `collectMinerOre(state, content, minerTierId): MiningState` — NEW (pure)

No-op by reference when: miner unknown, tier definition missing, robot backpack empty, or player headroom zero (FR-008). Otherwise `depositUpToCapacity(state.mine.inventory, miner.inventory, state.mine.backpackCapacity)` for the player side; per-channel remainder `miner.inventory[c] − (playerInv'[c] − playerInv[c])` stays on the robot. Conservation exact by construction (R4). Does not re-run `evaluateShaftUnlocks` (R5 note).

---

## 4. Store (`src/state/store.ts`)

| Action | Change |
|---|---|
| `{ type: "collectMiner"; minerTierId: string }` | **NEW.** Reducer delegates to `collectMinerOre`. |
| `{ type: "buyAutoMiner" }` | New `OwnedMinerState` seeds `inventory: {}` (FR-013). |
| `{ type: "tick" }` | **Unchanged** — `tickMiner` now returns the carried inventory inside `result.miner`; the existing `tierId`-keyed map-back already persists it. |
| `buyMinerUpgrade` | **Unchanged** — generic path covers the `backpack` type (R3). |

---

## 5. Save (schema / migrate / state marker)

- `CURRENT_SAVE_VERSION`: 12 → **13**; `src/engine/state.ts` `VERSION` constant: 12 → **13** (kept-in-sync marker).
- `serialize`: owned miners mapped explicitly — the `{ ...m }` spread would leak `Decimal` objects into JSON (R6).
- `migrateV12toV13`: seeds `inventory: {}` per owned miner unless a plain-object map is already present; registered as `12: migrateV12toV13`. Full contract: `contracts/save-migration.md`.

---

## 6. Invariants

1. `carried ≤ capacity` is maintained by every deposit path (`depositUpToCapacity`); only a hand-edited save can exceed it, and `backpackHeadroom` clamps at zero.
2. Collect conserves total ore exactly: `Σ playerInv' + Σ robotInv' = Σ playerInv + Σ robotInv` per collect (SC-002).
3. A blocked robot consumes zero RNG and zero vein (FR-005) — the loop breaks before `resolve()`.
4. Robot mining never touches the player backpack (FR-006).
5. All capacity/carried arithmetic is `Decimal`; native `number` only for levels/counters/time anchors (Constitution III/IV).
6. Capacity is derived, never stored (R2) — no second source of truth.