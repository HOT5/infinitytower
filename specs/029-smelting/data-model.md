# Phase 1 Data Model — M-012 Smelting (furnace queue, bars from raw ore)

**Feature**: `029-smelting` | **Date**: 2026-12-17

## §1. Content model changes (`src/content/mining.ts`)

### 1.1 New types

```ts
/** A single-metal smelting recipe (029 — FR-007/FR-008). */
export interface SmeltRecipeDef {
  /** Unique id; lowercase kebab (validated). */
  id: string;
  displayName: string;
  /** Must reference `content.oreTypes[*].id` (validated, FR-010). */
  inputOreId: string;
  /** Ore units consumed per batch at queue time. Decimal > 0 (validated). */
  inputQty: Decimal;
  /** Must reference `content.bars[*].id` (validated, FR-010). */
  outputBarId: string;
  /** Bars produced per batch. Decimal > 0 (validated). */
  outputQty: Decimal;
  /** Base real-time batch duration in ms (before the furnace speed factor).
   *  > 0 (validated). */
  durationMs: number;
}

/** A bar channel — the smelting output resource (FR-003, research R3). */
export interface BarDef {
  /** Unique id; lowercase kebab (validated). */
  id: string;
  displayName: string;
  /** Flat sell price per bar in credits (research R4 — no market dynamic). */
  sellPrice: Decimal;
}

/** One rung of the furnace upgrade ladder (FR-005, research R6). */
export interface FurnaceLevelDef {
  id: string;
  displayName: string;
  /** Max simultaneously RUNNING batches at this level. Integer ≥ 1
   *  (validated). */
  queueCapacity: number;
  /** Duration factor applied to NEWLY queued batches. Decimal ∈ (0, 1]
   *  (validated). */
  speedFactor: Decimal;
  /** Flat credits to buy THIS rung (level-0 rung is free: cost 0 allowed
   *  ONLY on the first entry; later rungs > 0 — validated). */
  upgradeCost: Decimal;
}
```

### 1.2 `MiningContent` diff

| Field | Change | Notes |
|---|---|---|
| `bars: BarDef[]` | **ADDED** | Bar universe; ≥ 1 entry (validated) |
| `smeltRecipes: SmeltRecipeDef[]` | **ADDED** | ≥ 1 entry (validated); ordered = UI display order |
| `furnaceLevels: FurnaceLevelDef[]` | **ADDED** | ≥ 1 entry, ordered ascending cost (validated); first entry is the free level-0 rung |

### 1.3 Initial authored tuning (research R7 — retunable, FR-007/SC-005)

Bars (7): `copper-bars` 30, `iron-bars` 45, `magnetite-bars` 45,
`cassiterite-bars` 45, `cinnabar-bars` 70, `sulfur-bars` 70, `ruby-bars` 130.

Recipes (7, all single-metal):

| Recipe | Input | Duration | Output | Bar |
|---|---|---|---|---|
| copper-bars | copper × 10 | 60 000 ms | 1 | copper-bars |
| iron-bars | iron × 12 | 90 000 ms | 1 | iron-bars |
| magnetite-bars | magnetite × 12 | 90 000 ms | 1 | magnetite-bars |
| cassiterite-bars | cassiterite × 12 | 90 000 ms | 1 | cassiterite-bars |
| cinnabar-bars | cinnabar × 10 | 120 000 ms | 1 | cinnabar-bars |
| sulfur-bars | sulfur × 10 | 120 000 ms | 1 | sulfur-bars |
| ruby-bars | ruby × 10 | 150 000 ms | 1 | ruby-bars |

Furnace ladder (3 rungs):

| Level | id | Capacity | Speed factor | Upgrade cost |
|---|---|---|---|---|
| 0 | basic | 1 | 1.0 | 0 (free) |
| 1 | improved | 2 | 0.8 | 500 |
| 2 | industrial | 3 | 0.65 | 5 000 |

SC-003 margins (bar value vs input ore at band MAX — research R7 table):
every recipe ≥ +9 credits per batch strictly positive.

## §2. State model changes (`src/engine/model.ts`)

```ts
/** One queued smelting batch (029 — research R1/R2). */
export interface QueuedBatch {
  /** Unique per batch: `${recipeId}-${queueSeq}` — stable identity for the
   *  UI list keys and tests. */
  uid: string;
  /** References `content.smeltRecipes[*].id` (validated at queue time). */
  recipeId: string;
  /** Epoch ms when the batch STARTED (pending batches: 0 — not started).
   *  Native number (R9 time-anchor precedent). */
  startMs: number;
  /** Total duration in ms INCLUDING the furnace speed factor at queue time
   *  (frozen at queue — research R6: no retroactive re-timing). Native
   *  number (ms duration, R9 time-anchor precedent). */
  durationMs: number;
}

/** The player's furnace (029 — research R8). Optional on MineState; absent
 *  = seeded `{ level: 0, queue: [] }` (Constitution V graceful default). */
export interface FurnaceState {
  /** Current furnace level — INDEX into `content.furnaceLevels`. Native
   *  number (bounded small counter, R9 precedent). */
  level: number;
  /** Queued batches in queue order (FIFO start). */
  queue: QueuedBatch[];
}

export interface MineState {
  // ... unchanged fields ...
  /** 029: furnace state. OPTIONAL like `pickaxeDurability`; deserialize
   *  seeds defaults + warns on missing/malformed, never throws. */
  furnace?: FurnaceState;
  /** 029: bar inventory keyed per `BarDef.id` (research R3). NOT subject to
   *  the ore channel-key completeness invariant; never touches the mining
   *  backpack. Missing/malformed → `{}` + warn. */
  bars: Record<string, Decimal>;
}
```

Invariants (enforced by reducers + deserialize, not by the validator):
- `queue.length ≤ furnaceLevels[level].queueCapacity` at every queue action
  (research R2 — capacity counts the whole queue; a level DOWNGRADE is
  impossible, so the invariant holds after upgrades).
- Every batch's `recipeId` ∈ `smeltRecipes` (unknown id → batch dropped with
  a warn on deserialize; dead state degrades gracefully).
- `level` ∈ `[0, furnaceLevels.length − 1]` (out-of-range → clamp to 0 +
  warn).
- `bars` keys ⊆ `BarDef.id` (unknown keys dropped with a warn).

## §3. Save schema v17 (`src/engine/save/schema.ts`)

- `CURRENT_SAVE_VERSION`: 16 → **17**.
- `SerializedMineState` gains:
  - `furnace?: { level: number; queue: Array<{ uid: string; recipeId: string;
    startMs: number; durationMs: number }> }` — optional; `migrateV16toV17`
    always writes it; deserialize seeds `{ level: 0, queue: [] }` + warn on
    missing/malformed (never throws — contracts/save-migration-v17.md §3).
  - `bars?: Record<string, string>` (Decimal → string) — optional;
    `migrateV16toV17` seeds `{}`; deserialize defaults `{}` + warn on
    missing/malformed (v13 robot-backpack precedent).
- `serialize` writes both fields explicitly (the 024 ownedMiners lesson:
  never let Decimal objects leak into JSON).
- Migration: `MIGRATIONS[16] = migrateV16toV17` — binding algorithm in
  [contracts/save-migration-v17.md](./contracts/save-migration-v17.md).

## §4. Validator invariants (added to `validateMiningContent`, FR-010)

1. `bars`: ≥ 1 entry; ids unique, lowercase kebab; `sellPrice > 0`.
2. `smeltRecipes`: ≥ 1 entry; ids unique, lowercase kebab; `inputOreId` ∈
   `oreTypes`; `outputBarId` ∈ `bars`; `inputQty > 0`; `outputQty > 0`;
   `durationMs > 0` finite.
3. SC-003 (research R9): for every recipe,
   `bar.sellPrice × recipe.outputQty > recipe.inputQty × ore.sellPriceMax`
   (ore valued at its band MAX — the strongest ore-side case).
4. `furnaceLevels`: ≥ 1 entry; ids unique; first entry `upgradeCost = 0`;
   later entries `upgradeCost > 0`; ascending cost; `queueCapacity` integer
   ≥ 1; `speedFactor ∈ (0, 1]`.
5. No multi-input shape exists by construction (FR-008) — nothing to reject;
   an alloy recipe would need a schema change and is M-024's job.

**UNCHANGED**: all existing invariants (ore/vein/mine/pickaxe/autominer/
backpack), the channel-key completeness invariant (ore-only, research R3).