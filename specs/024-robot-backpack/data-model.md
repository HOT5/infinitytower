# Phase 1 Data Model: Robot Backpack

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17

Derived from `research.md`. Everything here is additive — no existing field changes shape or meaning; the resolver stays byte-identical.

> **Owner override 2026-12-17**: (1) robot fill is now CONTINUOUS (rate × elapsed through one shared core) — the chunked/backlog-credit architecture was the instant-fill bug; (2) manual Collect is REPLACED by Sell (`sellMinerOre` converts backpack → credits at current market prices). Sections below reflect the revised design; §1–§2 authored content is unchanged except the sizing note.

---

## 1. Persisted state (save v13)

### `OwnedMinerState.inventory` — NEW

| | |
|---|---|
| **Location** | `src/engine/model.ts` → `OwnedMinerState` |
| **Type** | `Record<string, Decimal>` — per-ore-type carried amounts, subset of authored `oreTypes` keys (absent key = zero, same convention as `SiteState.remaining`) |
| **Serialized** | `SerializedOwnedMinerState.inventory?: Record<string, string>` (Decimal → string via `serializeDecimalMap`); optional on read, defaults `{}` |
| **Seed** | `{}` — new robots start empty (FR-013); migrated robots start empty (v12→v13) |
| **Mutated by** | `advanceRobotMiner` shared core (via `tickMiner` / `offlineCatchUpMiner`: continuous deposits, clamped) and `sellMinerOre` (empties to credits) only |
| **Malformed on load** | `{}` + `console.warn`, never throws (FR-012, Constitution V) |

Separation invariant (FR-006, strengthened): robot ore NEVER touches `MineState.inventory` / `MineState.backpackCapacity` — not through mining (no vein spend), not through selling (converted to credits instead of transferred into the player backpack). The player backpack is touched only by manual swings (023) and manual selling (unchanged).

### What is NOT persisted

`effectiveBackpackCapacity`, `carried`, `headroom`, `isFull` are **derived** at read time (R2). Storing them would desync against `upgradeLevels` / `inventory`. Never persisted.

---

## 2. Authored content (`src/content/mining.ts`)

### `AutoMinerTier.baseBackpackCapacity: Decimal` — NEW (required field)

The capacity every owned robot of this tier starts with. Sizing rationale (R8, revised by the continuous-fill override): capacity is now paced by the fill rate, not swing count — the crawler's authored rate (rusty pickaxe on the starter shaft, ≈ 3.52e-5 ore/ms) fills 50 in ≈ 24 min; each tier out-carries the previous.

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

### `effectiveBackpackCapacity(miner, tier): Decimal` — unchanged

`tier.baseBackpackCapacity + Σ (level × capacityPerLevel)` over the tier's `backpack` upgrade def. Pure; beside the existing `effective*` helpers.

### `robotFillRates(miner, tier, nodeType, pickaxe, content): Record<string, Decimal>` — NEW (private)

Derives per-channel ore/ms from authored content alone: for each eligible `oreTypes` entry (regen-mix channel + pickaxe hardness/density gates), `rate[c] = midYield[c] × yieldMul × (mid[c] / totalWeight) / windowMs`, where `windowMs = swingsPerBreak × swingIntervalMs` and `swingsPerBreak = weightedHits / totalWeight` (weighted hits = mid × densityTier × `hitsPerDensityTier`). This is the SAME derivation as 021's offline average-yield formula — production per elapsed time is preserved, pacing is now continuous. Returns `{}` on any degenerate guard.

### `advanceRobotMiner(miner, elapsedMs, content): OwnedMinerState` — NEW (private shared core)

The ONE fill path both `tickMiner` and `offlineCatchUpMiner` route through (owner override — the chunked/backlog architecture was the instant-fill bug). Idle-advance semantics: unassigned miner / missing definitions / zero rate / zero headroom → `{ ...miner, lastSwingMs: lastSwingMs + elapsedMs }` — the clock advances but nothing is produced and blocked time is NEVER banked as backlog. Otherwise `creditedMs = fullMs >= elapsedMs ? elapsedMs : ceil(fullMs)` (ceiling keeps the clock integral and makes saturation land exactly at capacity via the clamp), per-channel `adds = rate × creditedMs`, deposit via `depositUpToCapacity`. Robot mining never touches vein, RNG, or `state` — consistent with shipped 021 offline semantics in both paths.

### `tickMiner(state, miner, nowMs, content)` — thin wrapper

`nowMs <= lastSwingMs` → same references (clock regression no-op). Otherwise `advanceRobotMiner(miner, nowMs − lastSwingMs, content)`; `state` is returned by reference unchanged.

### `offlineCatchUpMiner(state, miner, nowMs, content)` — thin wrapper

Same guard; `elapsed = min(nowMs − lastSwingMs, OFFLINE_CAP_MS)` (8 h cap); same shared core. No separate formula — one rate, one path (overrides the FR-005 "timestamp put" clause: blocked time idles the clock instead of banking a backlog, owner override 2026-12-17).

### `minerBackpackValue(state, content, minerTierId): Decimal` — NEW (pure)

`Σ miner.inventory[ore.id] × state.market.prices[ore.id]` over authored `oreTypes` order; ZERO for an unknown miner. Single source for both the Sell-button preview and the sell math.

### `sellMinerOre(state, content, minerTierId): MiningState` — NEW (pure; replaces `collectMinerOre`, owner override)

No-op by reference when: miner unknown, tier definition missing, or backpack value ≤ 0. Otherwise `miner.inventory` emptied (fresh `{}`) and `credits += minerBackpackValue`. The player backpack is never involved.

---

## 4. Store (`src/state/store.ts`)

| Action | Change |
|---|---|
| `{ type: "sellMiner"; minerTierId: string }` | **NEW (replaced `collectMiner`, owner override).** Reducer runs `settleMarket` FIRST (binding settle-then-sell ordering), then `sellMinerOre`, then `evaluateShaftUnlocks` — mirrors the `sellAll` precedent. |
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
2. A sell converts exactly: `credits' = credits + Σ robotInv[c] × currentPrice[c]`, backpack emptied (owner override replaces the ore-conservation Collect invariant).
3. A blocked robot consumes zero RNG and zero vein (FR-005) — it never reaches a vein/resolve path at all; blocked time idles the clock (`lastSwingMs` advances), never banked as backlog.
4. Robot mining and robot selling never touch the player backpack (FR-006) — selling converts to credits, not player inventory.
5. All capacity/carried arithmetic is `Decimal`; native `number` only for levels/counters/time anchors (Constitution III/IV).
6. Capacity is derived, never stored (R2) — no second source of truth.