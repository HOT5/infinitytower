# Phase 1 — Data Model: Mining Pivot MVP

**Feature**: `012-mining-pivot` · **Date**: 2026-06-21

This document specifies the **typed surface** the engine and content layer expose for
the MVP. It is the source of truth for `src/engine/model.ts`,
`src/engine/mining/extractable.ts`, and `src/content/mining.ts`. Field-level
narration explains *why* each field exists; the contracts in `./contracts/`
specify *how* each is consumed.

All `Decimal` values use the wrapper in `src/lib/decimal.ts` (Constitution III).
Native `number` is permitted only for tier indices and content sizing (e.g.
`startingRemaining` may be authored as a number and lifted to `Decimal` once at
content build time).

## 1. Runtime state (persisted)

```ts
/** The top-level GameState in v5. Saved verbatim (Decimals → strings) by schema.ts. */
export interface MiningState {
  /** Schema version; always equals CURRENT_SAVE_VERSION (= 5) for live state. */
  version: number;
  /** Seeded PRNG state — reused verbatim from src/engine/rng.ts. */
  rng: RngState;
  /** All mine-side player state. Grouping keeps the save shape additive — Tier 1
   *  multi-mine support extends this object without touching the envelope. */
  mine: MineState;
  /** Last engine tick anchor (informational; reserved for Tier 1 automation). */
  lastTick: number;
}

/** All persistent mine + player state for the MVP. */
export interface MineState {
  /** The currently-active mine. MVP: always "abandoned-mine". */
  activeMineId: string;
  /** Per-site mutable state, keyed by site id (matches MineDef.sites[i].id).
   *  MVP has one entry: { "depleted-ore-vein": { remaining: Decimal(...) } }. */
  sites: Record<string, SiteState>;
  /** Currently-equipped pickaxe tier id (matches PickaxeTier.id). MVP starts at "rusty". */
  equippedPickaxeId: string;
  /** Resource inventory. Shares shape with KeyedYield so a swing's yield merges
   *  field-by-field. MVP: { ore: Decimal }. */
  inventory: KeyedYield;
  /** Soft currency balance. MVP: 1 channel only (credits). */
  credits: Decimal;
}

/** Per-site mutable state. The only field that mutates per swing is `remaining`. */
export interface SiteState {
  /** Ore left in this vein, in Decimal units. Clamped ≥ 0; never negative. */
  remaining: Decimal;
}

/** Yield-channel map: shared shape between resolver output and player inventory.
 *  Additive — Tier 1+ resources are new optional keys (gas?, crystal?, isotope?). */
export interface KeyedYield {
  ore: Decimal;
}

/** Re-exported from src/engine/rng.ts unchanged. */
export interface RngState {
  seed: string;
  counter: number;
}
```

**Why this shape**:
- `version` + `rng` + `lastTick` are envelope-adjacent; `mine` is the entire
  domain state. Grouping `mine: MineState` keeps the v6+ save migration trivial
  (one field to wrap or extend).
- `sites: Record<string, SiteState>` keys by content site id — adding a second
  site type in Tier 1 is one new key, not a schema change.
- `inventory: KeyedYield` (not `inventory: { ore: Decimal }`) reuses the
  resolver's output shape so `addYield(inventory, swing.yields)` is a one-line
  reducer.
- `credits: Decimal` is flat (not wrapped in a `currencies` map) because MVP
  has exactly one soft currency; Tier 1 prestige introduces a higher-order
  currency that *will* warrant a keyed map, owned by that spec.

## 2. Authored content (declarative, immutable at runtime)

```ts
/** The whole authoring surface for Tier 0 mining content. */
export interface MiningContent {
  tuning: MiningTuning;
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];
}

/** Global authoring knobs that span multiple content entries. */
export interface MiningTuning {
  /** Credits per unit of ore at the sell desk. MVP: 1. */
  sellPrice: Decimal;
  /** Default starter pickaxe id (must match a PickaxeTier.id). MVP: "rusty". */
  starterPickaxeId: string;
  /** Default active mine id (must match a MineDef.id). MVP: "abandoned-mine". */
  starterMineId: string;
}

/** A mine = a container of one or more sites. MVP authors one mine. */
export interface MineDef {
  id: string;                  // e.g. "abandoned-mine"
  displayName: string;
  sites: SiteDef[];
}

/** A site = a specific extractable instance in a mine, referencing a node type. */
export interface SiteDef {
  id: string;                  // e.g. "depleted-ore-vein"
  nodeTypeId: string;          // references a NodeTypeDef.id
  /** Starting `remaining` for this site. Lifted to Decimal at content build. */
  startingRemaining: Decimal;
}

/** A node type = the declarative template a SiteDef instantiates. MVP authors one. */
export interface NodeTypeDef {
  id: string;                  // e.g. "ore-vein"
  displayName: string;
  /** Future hazards / depletion modifiers attach here as additive fields (Tier 1+). */
}

/** A pickaxe tier = one rung of the upgrade ladder. MVP authors three. */
export interface PickaxeTier {
  id: string;                  // e.g. "rusty", "iron", "steel"
  displayName: string;
  /** Inclusive yield range per swing, in ore units. */
  yieldMin: Decimal;
  yieldMax: Decimal;
  /** Cost in credits to buy this tier. Absent for the starter tier ("rusty"). */
  upgradeCost?: Decimal;
  /** The tier whose ownership unlocks this one. Absent for the starter tier. */
  prereqTierId?: string;
}
```

**Why this shape**:
- `MiningTuning` collects the cross-cutting numbers so a balance change is one
  edit (mirrors feature 003's `tuning.ts`).
- `MineDef` / `SiteDef` / `NodeTypeDef` is a three-level shape because Tier 1
  needs *multiple sites per mine* (deeper shafts) and *multiple mines* (surface
  / orbital / asteroid). MVP authors one of each, but the shape is the seam.
- `PickaxeTier` carries `prereqTierId` (not an index) so reordering or
  inserting a tier doesn't renumber the chain (data-driven Principle II).
- `yieldMin` / `yieldMax` are `Decimal` because Tier 2+ exotic yields will
  exceed `number` safety.

## 3. Runtime view (assembled per swing — not persisted)

```ts
/** What the resolver actually operates on for one swing. Built from (state, content). */
export interface Extractable {
  /** Mutable per-site state. The resolver returns a new copy with `remaining` decremented. */
  site: SiteState;
  /** Authored node type metadata. Read-only inside stages. */
  nodeType: NodeTypeDef;
  /** Equipped tool. Read-only inside stages. */
  pickaxe: PickaxeTier;
}

/** The immutable context one swing's stages fold over. */
export interface ExtractionContext {
  extractable: Extractable;
  /** Accumulator: yields produced so far this swing. Starts at { ore: d(0) }. */
  yields: KeyedYield;
  /** Current RNG; advanced by stages that draw randomness. */
  rng: RngState;
}

/** A pure stage in the resolver pipeline. */
export type EffectStage =
  (ctx: ExtractionContext, content: MiningContent) => ExtractionContext;
```

**Why this shape**:
- `Extractable` colocates the three things a stage needs to read (`site`,
  `nodeType`, `pickaxe`) so a stage signature stays small.
- `ExtractionContext` is the **immutable input** to each stage; stages return a
  new context (same shape) so the resolver is a pure fold.
- `yields` starts at `{ ore: d(0) }` and is the accumulator; the final value is
  what gets merged into inventory at the call boundary.
- `rng` threads through the context so a stage that doesn't roll just returns
  the rng unchanged.

## 4. Action surface (state layer)

```ts
/** The intent union dispatched by the UI. */
export type Action =
  | { type: "swing" }
  | { type: "sellAll" }
  | { type: "buyUpgrade" }
  | { type: "tick" }       // inert in MVP (R8)
  | { type: "reset" };
```

**Why this shape**:
- `swing` triggers one `resolve` invocation. No payload — the equipped pickaxe
  and active site are read from state.
- `sellAll` and `buyUpgrade` are intents handled by `economy.ts` reducers.
- `tick` is the inert forward-compat seam (R8).
- `reset` clears the save (existing behavior; UI wraps with `window.confirm`).

## 5. Serialization rules (`src/engine/save/schema.ts`)

- `Decimal` → `string` via `value.toString()`; parsed back with `d(string)` and
  validated for finite mantissa/exponent (existing `parseDecimal` helper pattern).
- `Record<string, SiteState>` → JSON object; keys preserved.
- `RngState` → `{ seed: string; counter: number }` directly (already JSON-safe).
- The envelope shape is unchanged from spec 001:
  `{ version: number; savedAt: number; state: SerializedMiningState }`.

## 6. Authored MVP content values (illustrative — tuned in implementation)

| Entity | Field | Value | Spec link |
|--------|-------|-------|-----------|
| `tuning.sellPrice` | — | `d(1)` | FR-008 |
| `tuning.starterPickaxeId` | — | `"rusty"` | FR-008 |
| `tuning.starterMineId` | — | `"abandoned-mine"` | FR-008 |
| `MineDef("abandoned-mine").sites[0]` | `startingRemaining` | `d(150)` (tunes to deplete in ~50–100 rusty swings) | FR-008, SC-004 |
| `PickaxeTier("rusty")` | `yieldMin` / `yieldMax` | `d(1)` / `d(2)` | spec Key Entities |
| `PickaxeTier("iron")` | `yieldMin` / `yieldMax` / `upgradeCost` / `prereqTierId` | `d(3)` / `d(5)` / `d(10)` / `"rusty"` | spec Key Entities |
| `PickaxeTier("steel")` | `yieldMin` / `yieldMax` / `upgradeCost` / `prereqTierId` | `d(8)` / `d(12)` / `d(30)` / `"iron"` | spec Key Entities, SC-007 (ratio 3.0) |

These are illustrative MVP starting points — final tuning happens in
implementation under the spec's quantitative bounds (50–100 rusty swings to
deplete, ratio in `[2.0, 3.0]`, sell price 1c/ore). The shape above does not
change.

## 7. Initial-state factory (`createInitialMiningState`)

Given `(content, nowMs)`:

```ts
export function createInitialMiningState(content: MiningContent, nowMs: number): MiningState {
  const rng = createRng(`mine-${nowMs}`);
  const mineDef = content.mines.find(m => m.id === content.tuning.starterMineId)!;
  const sites: Record<string, SiteState> = {};
  for (const site of mineDef.sites) sites[site.id] = { remaining: site.startingRemaining };
  return {
    version: CURRENT_SAVE_VERSION,  // = 5
    rng,
    mine: {
      activeMineId: mineDef.id,
      sites,
      equippedPickaxeId: content.tuning.starterPickaxeId,
      inventory: { ore: ZERO },
      credits: ZERO,
    },
    lastTick: nowMs,
  };
}
```

**Why this shape**: deterministic seed (`"mine-${nowMs}"`) makes a fresh-state
RNG reproducible across machines for the same `nowMs`. `nowMs` is an *input*,
never read from a clock inside the engine (Principle IV).
