# Phase 1 — Data Model: Multi-Ore Veins & Periodic Market

**Feature**: `013-ore-veins-market` · **Date**: 2026-06-21

This document specifies the **typed surface** the engine and content layer expose
for the Tier 1 multi-ore + market slice. It is the source of truth for
`src/engine/model.ts`, `src/engine/mining/extractable.ts`, and `src/content/mining.ts`.
Field-level narration explains *why* each field exists; the contracts in
`./contracts/` specify *how* each is consumed.

All gameplay quantities use the `Decimal` wrapper in `src/lib/decimal.ts`
(Principle III). Native `number` is permitted only for counters with a safe-int
ceiling (`regenCount`, `tickCount`) and time anchors (`lastTickMs`, `lastTick`).
Saves persist Decimals as strings (Principle V).

## 1. Runtime state (persisted, v6)

```ts
/** The top-level GameState in v6. Saved verbatim (Decimals → strings) by schema.ts. */
export interface MiningState {
  /** Schema version; always equals CURRENT_SAVE_VERSION (= 6) for live state. */
  version: number;
  /** Seeded PRNG state — reused verbatim from src/engine/rng.ts. Threaded through
   *  every randomized engine call (extract pipeline). NOT advanced by settleMarket
   *  (R3 — market PRNG is reseeded from string, not from state.rng). */
  rng: RngState;
  /** All mine + player domain state. Grouping keeps the save shape additive. */
  mine: MineState;
  /** Top-level market state. NEW in v6. Independent of mine because in Tier 2+
   *  there may be multiple mines selling on the same market. */
  market: MarketState;
  /** Last engine tick anchor (informational; reserved for Tier 1 automation). */
  lastTick: number;
}

/** All persistent mine + player state for v6. */
export interface MineState {
  /** The currently-active mine. v6: still "abandoned-mine" (Tier 1 M-011 expands). */
  activeMineId: string;
  /** Per-site mutable state, keyed by site id. v6: one entry: { "depleted-ore-vein": {…} }. */
  sites: Record<string, SiteState>;
  /** Currently-equipped pickaxe tier id (matches PickaxeTier.id). v6 starts at "rusty". */
  equippedPickaxeId: string;
  /** Resource inventory — KEYED per OreType.id. v6: { copper: Decimal, tin: Decimal,
   *  "iron-ore": Decimal }. ALL authored channels have an entry; zero-balance is
   *  explicit `d(0)`, never absent. (Reasoning: serializer + UI iterate
   *  `content.oreTypes` so a missing key is a content/state desync bug.) */
  inventory: Record<string, Decimal>;
  /** Soft currency balance. UNCHANGED from v5 — credits stay a single Decimal
   *  (multi-channel currency is a Tier 2+ prestige concern; out of scope per spec). */
  credits: Decimal;
}

/** Per-site mutable state. v6: per-channel remaining + regen counter. */
export interface SiteState {
  /** Ore left in this vein, KEYED per OreType.id. v6: every authored channel
   *  has an entry; zero-remaining channels are present with `d(0)`. The keys
   *  MUST be the same set as `MineState.inventory` (both follow content.oreTypes). */
  remaining: Record<string, Decimal>;
  /** Lifetime count of regenerations this site has undergone. Bumped by
   *  `ensureRegen`. Starts at 0 on a fresh vein. Native number (R9 — counter,
   *  not gameplay value). */
  regenCount: number;
}

/** Top-level market state — NEW in v6. */
export interface MarketState {
  /** Current per-channel sell price, KEYED per OreType.id. Re-rolled by
   *  `settleMarket` on every tick. Decimal (Principle III — gameplay quantity). */
  prices: Record<string, Decimal>;
  /** Wall-clock anchor of the LAST tick that was settled into `prices`. Native
   *  number (R9 — epoch ms). Bumped by exactly `ticks × tickIntervalMs` per
   *  settleMarket call (NOT to nowMs — preserves the tick grid; R3). */
  lastTickMs: number;
  /** Total number of ticks that have ever been settled into this market. Native
   *  number (R9 — counter, ≤ Number.MAX_SAFE_INTEGER for 57+ years of real time
   *  at 30-min ticks). Starts at 0 on a fresh game. */
  tickCount: number;
}

/** Re-exported from src/engine/rng.ts unchanged. */
export interface RngState {
  seed: string;
  counter: number;
}
```

**Why this shape**:
- **`market` at the top level**, NOT nested under `mine`: in Tier 2+ multiple
  mines will sell on the same market (a global price is the simplest economy
  model). Grouping the market with `mine` would force a refactor when the second
  mine appears. The cost today is one envelope field; the benefit is no future
  refactor.
- **`MineState.inventory: Record<oreTypeId, Decimal>`** instead of `KeyedYield`
  (with `ore` hardcoded): the v5 `KeyedYield` was the *seam* for this — the
  hardcoded `{ ore }` was a single-channel placeholder. The keyed-map shape is
  generic over oreTypeId; adding a fourth ore is one content entry.
- **`SiteState.remaining: Record<oreTypeId, Decimal>` + `regenCount: number`** —
  per-channel remaining is the entire point of multi-channel veins; `regenCount`
  is the persistent badge value the player sees in the panel ("resurveyed × 4").
- **Every authored channel has an explicit entry in both `inventory` and
  `remaining`** (zero balances are `d(0)`, not absent). This invariant
  simplifies the serializer (iterate `content.oreTypes`, expect every key to be
  present), the UI (one render row per oreType, never "missing"), and the channel
  pick (no need to default-zero an absent key). The migration enforces this
  invariant; the validator (FR-004) re-asserts it on load.
- **`credits: Decimal` stays flat** — multi-channel currency is explicitly out of
  scope (spec § Overview). Tier 2+ prestige owns that change.
- **`MarketState.lastTickMs: number`** not Decimal — it's an epoch ms; safe-int
  ceiling is year 287,396 (R9).

## 2. Authored content (declarative, immutable at runtime)

```ts
/** Global tuning knobs that span multiple content entries. */
export interface MiningTuning {
  /** Default starter pickaxe id (must match a `PickaxeTier.id`). */
  starterPickaxeId: string;
  /** Default active mine id (must match a `MineDef.id`). */
  starterMineId: string;
  // REMOVED in v6: `sellPrice: Decimal` — the static MVP price is gone.
  //                Per-channel prices live on OreType + MarketState (FR-003).
}

/** NEW in v6 — a declarative ore type. */
export interface OreType {
  /** Stable id. Used as the key in `inventory`, `remaining`, `prices`,
   *  `regenMix`. Matches `/^[a-z][a-z0-9-]*$/` (lowercase kebab; matches
   *  `MineDef.id` convention). */
  id: string;
  /** Human-readable name for the UI ("Copper", "Iron Ore"). */
  displayName: string;
  /** Inclusive lower bound on the per-tick sell price (credits per unit).
   *  P1 ships sellPriceMin == sellPriceMax (static price); P3 widens the range. */
  sellPriceMin: Decimal;
  /** Inclusive upper bound. Must be ≥ sellPriceMin. */
  sellPriceMax: Decimal;
}

/** A mine = container of one or more sites. v6: still one (starter). */
export interface MineDef {
  id: string;
  displayName: string;
  sites: SiteDef[];
}

/** A site = a specific extractable instance in a mine, referencing a node type. */
export interface SiteDef {
  id: string;
  /** Must reference a `NodeTypeDef.id`. */
  nodeTypeId: string;
  // REMOVED in v6: `startingRemaining: Decimal` (single Decimal) — the
  //                per-channel starting amount now derives from the node type's
  //                regenMix (one PRNG draw per channel on first init / on each
  //                regen). Single source of truth (R6).
}

/** Declarative template a `SiteDef` instantiates. v6 adds per-channel regen mix. */
export interface NodeTypeDef {
  id: string;
  displayName: string;
  /** Per-channel regeneration bounds. The keys MUST be a subset of
   *  `MiningContent.oreTypes[*].id` (FR-004.b validates). On first init AND on
   *  every regen, each channel's starting amount is drawn inclusively in
   *  `[startMin, startMax]` from the seeded PRNG. The set of keys defines what
   *  channels this node type *can* yield — a channel absent from `regenMix` is
   *  never present in this site's `remaining`. */
  regenMix: Record<string, { startMin: Decimal; startMax: Decimal }>;
}

/** One rung of the pickaxe upgrade ladder. UNCHANGED from v5. */
export interface PickaxeTier {
  id: string;
  displayName: string;
  yieldMin: Decimal;
  yieldMax: Decimal;
  upgradeCost?: Decimal;
  prereqTierId?: string;
}

/** NEW in v6 — market-wide tuning. */
export interface MarketTuning {
  /** Real-time interval between price re-rolls, in milliseconds. MUST equal
   *  1_800_000 (= 30 minutes) per FR-003. Authored so a future spec can flip
   *  it (e.g. 1-hour mid-game ticks) by changing one value. */
  tickIntervalMs: number;
  /** Content-authored string mixed into per-channel price-PRNG reseeding so the
   *  market walk doesn't coincidentally collide with the extraction PRNG walk
   *  (R3 — settleMarket reseeds from `(seed, tickCount, channelId, salt)`).
   *  MUST be a non-empty string (FR-004.c). */
  seedSalt: string;
}

/** The whole authoring surface for v6 mining content. */
export interface MiningContent {
  tuning: MiningTuning;
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];
  /** NEW in v6 — authored ore types. MUST have ≥ 1 entry; MVP authors 3
   *  (copper, tin, iron-ore). The list defines the universe of channels the
   *  engine acknowledges; every other content shape (regenMix keys, market
   *  prices keys, inventory keys, remaining keys) MUST be a subset of these ids. */
  oreTypes: OreType[];
  /** NEW in v6 — market-wide tuning. */
  marketTuning: MarketTuning;
}
```

**Why this shape**:
- **`tuning.sellPrice` is REMOVED**: the MVP had one static price across one
  channel; v6 has per-channel prices that vary per tick. The single global
  field is gone; the per-channel `OreType.sellPriceMin/Max` + the dynamic
  `MarketState.prices` together replace it. The migration (R7) seeds
  `MarketState.prices` from one synthetic tick.
- **`SiteDef.startingRemaining` is REMOVED**: starter remainders now derive from
  the node type's `regenMix` (one PRNG draw per channel on first init). Same
  authored ranges drive both first-spawn and regen — no drift (R6).
- **`oreTypes` at `MiningContent` top level**, not nested under any single mine:
  the ore universe is a *global* concept (the market trades all ores, not per-mine).
  In Tier 2 a "gas-only mine" still references the same global ore universe.
- **`marketTuning` at `MiningContent` top level**: `tickIntervalMs` and `seedSalt`
  are global market parameters; nesting them inside `tuning` is fine in
  authoring but the explicit field name `marketTuning` makes content reads
  greppable.

## 3. Runtime extraction context (assembled per swing, never persisted)

```ts
/**
 * The triple a stage needs to read: the mutable site state, the authored node-type
 * metadata for the site, and the equipped pickaxe. v6 adds NO new fields here —
 * the channel keying lives in `site.remaining`'s shape, not in a new context field.
 */
export interface Extractable {
  /** Mutable per-site state; resolver returns a new copy with `remaining` (per
   *  channel) decremented and possibly `regenCount` bumped. */
  site: SiteState;
  /** Authored node-type metadata. Read-only inside stages. */
  nodeType: NodeTypeDef;
  /** Equipped tool tier. Read-only inside stages. */
  pickaxe: PickaxeTier;
}

/**
 * The immutable context one swing's stages fold over. Each stage returns a new
 * context (same shape); the resolver is a pure left-to-right fold.
 *
 * v6 change vs. v5: `yields: Record<string, Decimal>` (NOT KeyedYield's hardcoded
 * `{ ore }`). The picked channel of a swing is the only key with a non-zero
 * value; all other oreTypeIds default-zero. The store reducer merges this map
 * field-by-field into `MineState.inventory`.
 */
export interface ExtractionContext {
  extractable: Extractable;
  /** Yields produced so far this swing; accumulator over the stage list. Every
   *  authored OreType.id is present; the picked channel has a positive value,
   *  the rest default to `d(0)`. */
  yields: Record<string, Decimal>;
  /** Current RNG; advanced by any stage that draws randomness. */
  rng: RngState;
}

/**
 * A pure stage in the resolver pipeline. NEW mechanics are *additive* — write a
 * new EffectStage and append it to `actionStages` in `./resolver.ts`; never edit
 * the resolver itself (Principle XI).
 */
export type EffectStage = (
  ctx: ExtractionContext,
  content: MiningContent,
) => ExtractionContext;
```

**Why this shape**:
- **`yields: Record<string, Decimal>`** is the same shape as `MineState.inventory`,
  so the store reducer's merge is a single loop: `for each oreId: inventory[oreId] =
  inventory[oreId].add(yields[oreId])`. The v5 `KeyedYield { ore }` hardcoded one
  channel; v6 generalizes to all authored oreTypes.
- **`Extractable.site` carries the new `regenCount` field** — the `ensureRegen`
  stage bumps it; the extract stage doesn't touch it. The whole `SiteState` is
  passed through so the resolver returns the post-swing site with **both**
  regen and extract effects applied.
- **No new context field for "picked channel"** — the picked channel is implicit
  in the `yields` map (the channel with a positive entry). The store's
  swing-receipt builder (which formats "+N CHANNEL") finds the picked channel by
  scanning `yields` for the positive entry; this is O(C) per swing, fine for
  C = 3.

## 4. Authored content (binding for v6 MVP)

```ts
export const miningContent: MiningContent = {
  tuning: {
    starterPickaxeId: "rusty",
    starterMineId: "abandoned-mine",
  },
  oreTypes: [
    // P1 ships sellPriceMin == sellPriceMax (static); P3 widens the ranges.
    { id: "copper",   displayName: "Copper",   sellPriceMin: d(1), sellPriceMax: d(1) },
    { id: "tin",      displayName: "Tin",      sellPriceMin: d(2), sellPriceMax: d(2) },
    { id: "iron-ore", displayName: "Iron Ore", sellPriceMin: d(5), sellPriceMax: d(5) },
  ],
  mines: [
    {
      id: "abandoned-mine",
      displayName: "Abandoned Mine",
      sites: [
        { id: "depleted-ore-vein", nodeTypeId: "ore-vein" },
        // startingRemaining REMOVED — derived from nodeType.regenMix
      ],
    },
  ],
  nodeTypes: [
    {
      id: "ore-vein",
      displayName: "Ore Vein",
      regenMix: {
        // Sum of midpoints ≈ 60 + 40 + 25 = 125, well inside the MVP 150
        // ballpark so rusty pickaxe (1–2 yield, avg 1.5) depletes in ~83 swings
        // → satisfies SC-004 50–100 band.
        "copper":   { startMin: d(40), startMax: d(80) },
        "tin":      { startMin: d(20), startMax: d(60) },
        "iron-ore": { startMin: d(10), startMax: d(40) },
      },
    },
  ],
  pickaxes: [
    { id: "rusty", displayName: "Rusty Pickaxe", yieldMin: d(1), yieldMax: d(2) },
    { id: "iron",  displayName: "Iron Pickaxe",  yieldMin: d(3),  yieldMax: d(5),
      upgradeCost: d(10), prereqTierId: "rusty" },
    { id: "steel", displayName: "Steel Pickaxe", yieldMin: d(8),  yieldMax: d(12),
      upgradeCost: d(30), prereqTierId: "iron" },
  ],
  marketTuning: {
    tickIntervalMs: 1_800_000, // 30 minutes (FR-003)
    seedSalt: "v6-market",     // any non-empty string (FR-004.c)
  },
};
```

**P1 / P3 difference**: P3 widens the `OreType.sellPriceMin/Max` ranges so prices
move tick-to-tick:

```ts
// P3 widening (Slice 3):
{ id: "copper",   sellPriceMin: d(0.5),  sellPriceMax: d(1.5)  },
{ id: "tin",      sellPriceMin: d(1.5),  sellPriceMax: d(3.5)  },
{ id: "iron-ore", sellPriceMin: d(3.5),  sellPriceMax: d(8.5)  },
```

The same MarketState, same settleMarket call, same sellAll reducer — only the
authored bounds change. No engine edit (R4).

## 5. Validators (FR-004 — three new invariants on top of MVP's eight)

`validateMiningContent` (in `src/content/mining.ts`) gains three checks in v6:

1. **At least one OreType is defined**: `content.oreTypes.length ≥ 1`. (FR-001 says
   ≥ 2 for the active starter content but the schema permits 1 — a "single-channel
   tutorial node" is a legitimate future content shape.)
2. **Every regenMix key references a real OreType.id**: for every `nodeType` in
   `content.nodeTypes`, every key in `nodeType.regenMix` MUST appear in
   `content.oreTypes[*].id`.
3. **MarketTuning sanity**: `content.marketTuning.tickIntervalMs > 0` AND
   `content.marketTuning.seedSalt` is a non-empty string.

Additionally, every OreType MUST satisfy:
- `sellPriceMin > 0` (a free ore breaks the economy; spec FR-001 binds).
- `sellPriceMin ≤ sellPriceMax` (a degenerate range is fine, an inverted one is
  not).

Every `regenMix` channel bound MUST satisfy:
- `startMin > 0` (a zero-start channel is indistinguishable from a non-mix entry).
- `startMin ≤ startMax` (same reasoning).

Behavior: dev builds throw on any violation; prod logs and continues (matching the
existing MVP pattern in `validateMiningContent`).

## 6. Save shape (v6 — serialized form)

```ts
/** Decimals as strings; everything JSON-safe. v6 NEW + EDITED fields below. */
export interface SerializedV6State {
  rng: { seed: string; counter: number };                       // UNCHANGED
  mine: {
    activeMineId: string;                                       // UNCHANGED
    sites: Record<string, {
      remaining: Record<string, string>;                        // EDITED: keyed per oreTypeId
      regenCount: number;                                       // NEW
    }>;
    equippedPickaxeId: string;                                  // UNCHANGED
    inventory: Record<string, string>;                          // EDITED: keyed per oreTypeId
    credits: string;                                            // UNCHANGED
  };
  market: {                                                     // NEW top-level field
    prices: Record<string, string>;                             // keyed per oreTypeId
    lastTickMs: number;
    tickCount: number;
  };
  lastTick: number;                                             // UNCHANGED
}

export interface SaveEnvelope {
  version: number;                                              // = 6 for live saves
  savedAt: number;                                              // epoch ms (informational)
  state: SerializedV6State;
}
```

**Invariants preserved on the envelope**:
- The envelope shape itself doesn't change (existing `validateEnvelope` works).
- The `version` field lives on the envelope, not inside `state`.
- All Decimals (per-channel `remaining`, per-channel `inventory`, per-channel
  `prices`, `credits`) are persisted as strings; the (de)serializer uses the
  existing `parseDecimal` helper for malformed-input safety.

## 7. Migration v5 → v6 (preserving lift; R7)

Input (v5):

```ts
interface SerializedV5State {
  rng: { seed: string; counter: number };
  mine: {
    activeMineId: string;
    sites: Record<string, { remaining: string }>;        // single Decimal
    equippedPickaxeId: string;
    inventory: { ore: string };                          // single Decimal
    credits: string;
  };
  lastTick: number;
}
```

Lift (one pure function, R7):

```ts
function migrateV5toV6(env: RawEnvelope): RawEnvelope {
  const v5 = env.state as SerializedV5State;
  const firstOreId = miningContent.oreTypes[0].id;           // "copper" in MVP

  // Lift per-site remaining: old single Decimal → first-channel slot;
  // every other authored channel zero-inits; regenCount = 0.
  const sites: Record<string, SerializedV6State["mine"]["sites"][string]> = {};
  for (const [id, site] of Object.entries(v5.mine.sites)) {
    const remaining: Record<string, string> = { [firstOreId]: site.remaining };
    for (const ore of miningContent.oreTypes.slice(1)) remaining[ore.id] = "0";
    sites[id] = { remaining, regenCount: 0 };
  }

  // Lift inventory: same first-channel-lift rule.
  const inventory: Record<string, string> = { [firstOreId]: v5.mine.inventory.ore };
  for (const ore of miningContent.oreTypes.slice(1)) inventory[ore.id] = "0";

  // Seed market: run one synthetic tick from the saved RNG + savedAt anchor.
  // This is equivalent to (a) constructing a fresh MarketState with
  // lastTickMs = savedAt and tickCount = 0, then (b) calling settleMarket with
  // nowMs = savedAt + tickIntervalMs to produce tickCount = 1 prices that
  // reflect "what the market would have been at the player's last save".
  // The lift produces prices keyed for every authored OreType.
  const market = seedMarketAtMigration(v5.rng, env.savedAt, miningContent);

  return {
    version: 6,
    savedAt: env.savedAt,
    state: {
      rng: v5.rng,                                              // preserved
      mine: {
        activeMineId: v5.mine.activeMineId,                     // preserved
        sites,                                                  // lifted
        equippedPickaxeId: v5.mine.equippedPickaxeId,           // preserved
        inventory,                                              // lifted
        credits: v5.mine.credits,                               // preserved
      },
      market,                                                   // seeded
      lastTick: v5.lastTick,                                    // preserved
    } satisfies SerializedV6State,
  };
}
```

Preserved fields: `rng`, `credits`, `equippedPickaxeId`, `activeMineId`,
`lastTick`. Lifted fields: `inventory.ore` → `inventory[firstOreId]`;
`site.remaining` → `site.remaining[firstOreId]`. Initialized fields:
`site.regenCount = 0`, every other channel's `inventory` and `remaining` = `"0"`,
`market.tickCount = 0`, `market.lastTickMs = env.savedAt`, `market.prices`
seeded by one synthetic tick.

Pre-v5 saves (v1/v2/v3/v4) chain-collapse to v5 via the existing
`discardAndSeed` then walk through `migrateV5toV6` in the same `migrate` loop —
no per-version v1→v6 shortcut needed (FR-019).

## 8. Engine invariants — what the model guarantees and what it does not

**The model guarantees** (encoded as types or runtime invariants the validator +
serializer + migration enforce):

- Every authored OreType.id appears as a key in:
  - `MineState.inventory` (zero balances are explicit `d(0)`).
  - Every `SiteState.remaining` of every site whose node type's `regenMix`
    references that ore. (Channels absent from a node's `regenMix` are absent
    from that site's `remaining`.)
  - `MarketState.prices`.
- `Σremaining` per site is non-negative (per-channel clamp in `extract` prevents
  negative; the regen draws are inclusive in `[startMin > 0, startMax]` so a
  freshly-regenerated mix is strictly positive).
- `regenCount: number ≥ 0`; bumped only by `ensureRegen` on actual regen events.
- `market.tickCount: number ≥ 0`; bumped only by `settleMarket` when `ticks > 0`.
- `market.lastTickMs: number ≥ 0`; bumped only by `ticks × tickIntervalMs`;
  clock-regression (`nowMs < lastTickMs`) is a no-op (FR-016).
- `market.prices[oreId]` is in `[OreType.sellPriceMin, OreType.sellPriceMax]` for
  every authored ore (`rollDecimal` clamps).

**The model does NOT guarantee** (these are the contracts' responsibility,
asserted by tests):

- **Determinism**: same `(state, action-sequence, seed)` → byte-identical state.
  Enforced by stage purity (`mining-resolver.md` §1.3) + `settleMarket` purity
  (`market.md` §2.3).
- **Channel-pick probability ∝ remaining**: enforced by `extract`'s partial-sum
  scan (`mining-resolver.md` §3).
- **Reseed equivalence (1 × N == N × 1)**: enforced by `settleMarket`'s reseed
  from `(seed, tickCount, channelId, salt)` (`market.md` §2.2).
- **No combat references**: enforced by the smoke test 8 regex gate (FR-028 /
  SC-012).
