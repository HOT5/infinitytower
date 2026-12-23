/**
 * Domain model — the typed surface for the v6 mining game.
 *
 * This module is data-only (no logic). All gameplay numbers are `Decimal`
 * (Constitution III); the sole `break_infinity.js` importer is
 * `src/lib/decimal.ts`. `RngState` lives here so the kept-verbatim
 * `src/engine/rng.ts` can keep its `import type { RngState } from "./model"`
 * (Constitution IV — pure seeded PRNG threaded through state). Content types
 * live in `src/content/mining.ts`; runtime context types for the resolver
 * pipeline live in `src/engine/mining/extractable.ts`.
 *
 * v6: `KeyedYield` widens to a keyed map over `OreType.id` (Principle XI seam
 * exercised); `SiteState.remaining` becomes the same shape with an additional
 * `regenCount` counter; new `MarketState` top-level slice tracks periodic
 * sell prices. Native `number` is permitted ONLY for counters with a
 * safe-int ceiling (`regenCount`, `tickCount`) and time anchors
 * (`lastTickMs`, `lastTick`) per research §R9. See data-model.md §1.
 */
import type { Decimal } from "../lib/decimal";

// ============================================================================
// RNG (re-exported for engine consumers; defined here so rng.ts stays
// import-only; see contracts/save-migration.md + data-model.md §1)
// ============================================================================

/** Seeded PRNG state — `seed` is opaque text, `counter` advances on every draw. */
export interface RngState {
  seed: string;
  counter: number;
}

// ============================================================================
// State (persisted — see data-model.md §1 + contracts/save-migration.md §3)
// ============================================================================

/**
 * Yield-channel map: shared between resolver output and player inventory so a
 * swing's `yields` merges into `inventory` field-by-field. v6: keyed per
 * `OreType.id`; every authored channel has an entry (zero is explicit `d(0)`,
 * never absent — the channel-key completeness invariant; see
 * contracts/save-migration.md §3.1).
 */
export type KeyedYield = Record<string, Decimal>;

/** Per-site mutable state — per-channel remaining + lifetime regen counter. */
export interface SiteState {
  /** Ore left in this vein, KEYED per `OreType.id`. Keys are the hit
   *  materials of the selected `VeinDef` (025 vein model; subset of the
   *  node type's `veinMaterialIds`). Clamped ≥ 0 by the extract stage per
   *  channel (FR-007). */
  remaining: Record<string, Decimal>;
  /** Lifetime count of regenerations this site has undergone (bumped by
   *  `ensureRegen`). Starts at 0 on a fresh vein. Native `number` (R9 —
   *  counter, not a gameplay quantity). */
  regenCount: number;
  /** Currently-targeted ore block (020 hit-based mining). `null` = no block
   *  in progress; next swing picks one. `hitsLanded` is native `number` (R9 —
   *  bounded counter, threshold ≤ tier × hitsPerDensityTier ≤ ~64). */
  blockProgress: { oreId: string; hitsLanded: number } | null;
}

/** Top-level periodic-market state (NEW in v6). */
export interface MarketState {
  /** Current per-channel sell price, KEYED per `OreType.id`. Re-rolled by
   *  `settleMarket` on every tick. */
  prices: Record<string, Decimal>;
  /** Wall-clock anchor of the LAST settled tick (epoch ms). Bumped by
   *  exactly `ticks × tickIntervalMs` per `settleMarket` call (NOT to
   *  `nowMs` — preserves the tick grid; research §R3). Native `number`. */
  lastTickMs: number;
  /** Total number of ticks ever settled into this market. Native `number`
   *  (R9 — counter, ≤ Number.MAX_SAFE_INTEGER for 57+ years at 30-min ticks). */
  tickCount: number;
}

/** One purchased auto miner instance (021 — replaces scalar autoMinerTierId). */
export interface OwnedMinerState {
  /** References an AutoMinerTier.id in content. */
  tierId: string;
  /** The shaft (mine id) this miner is working. null = idle. */
  assignedShaftId: string | null;
  /** Per-upgrade current level. Key = AutoMinerUpgradeDef.id. */
  upgradeLevels: Record<string, number>;
  /** Epoch ms anchor for the continuous backpack fill: the robot accumulates
   *  `rate × window` per tick / offline catch-up, where the 061 uniform cap
   *  guard bounds the credited window at min(elapsed, 8 h). Advanced by the
   *  FULL real elapsed per pass-through (061 — the cap bounds production,
   *  not clock consumption; producing and idle paths alike); blocked time
   *  is never banked as backlog (owner override 2026-12-17). Native number
   *  (R9 — time anchor). */
  lastSwingMs: number;
  /** 024: robot backpack — per-ore-type carried amounts, keyed per
   *  `OreType.id` (subset; absent key = zero). Separate from the player
   *  backpack (`MineState.inventory`, FR-006): fills continuously while the
   *  robot mines, empties via `sellMinerOre` (converted to credits at
   *  current market prices — owner override 2026-12-17, replaces Collect).
   *  Seeded `{}` on purchase and migration. */
  inventory: Record<string, Decimal>;
}

/** One queued/running smelt batch (029 — data-model §2). */
export interface QueuedBatch {
  /** Stable identity: `${recipeId}-${queueSeq}`. */
  uid: string;
  /** References a `SmeltRecipeDef.id` in content. */
  recipeId: string;
  /** Epoch ms when this batch STARTED smelting. 0 = still pending (waiting
   *  for a free furnace slot). Native `number` (R9 — time anchor). */
  startMs: number;
  /** Total smelt duration, frozen at queue time from
   *  `recipe.durationMs × furnaceSpeedFactor(levelAtQueueTime)` (R6).
   *  Native `number` (R9 — bounded ms, ≤ 15 min per recipe). */
  durationMs: number;
}

/** Furnace slice of `MineState` (029). Seeded `{ level: 0, queue: [] }`. */
export interface FurnaceState {
  /** Current furnace rung index into `FurnaceLevelDef[]`. Native `number`
   *  (R9 — bounded level, ≤ rungs authored). */
  level: number;
  /** Queue in insertion order; running batches are the head of the queue
   *  (`startMs > 0`), pending batches follow. */
  queue: QueuedBatch[];
}

/** Research progression (030 — FR-001/FR-008; data-model §2.1). OPTIONAL on
 *  `MineState` so legacy fixtures and hand-edited saves degrade gracefully
 *  (029 furnace/bars precedent); every runtime path seeds it. */
export interface ResearchState {
  /** Persistent research-point balance (FR-001, Constitution III). */
  points: Decimal;
  /** Ids of researched nodes — at most once each (FR-005). Strings, bounded
   *  by the authored node count; not Decimal (identity set, not a quantity). */
  researchedNodeIds: string[];
}

/** Prestige state (056). Bounded integer pool (bounded-count precedent). */
export interface PrestigeState {
  points: number;
  ownedUpgradeIds: string[];
  hasPrestiged: boolean;
}

/**
 * 062 power slice (data-model §2.1). OPTIONAL on `MineState` like
 * `furnace`/`prestige`/`miningXp` (FR-008): absent = graceful default; every
 * runtime path seeds it (fresh state, deserialize). Read idiom:
 * `state.mine.power?.generatorCount ?? content.tuning.starterGenerators`.
 * `science` (064) is the slice's first Decimal field; no time anchor
 * (settlement rides `MiningState.lastTick`), no power stock, no cumulative
 * total — power is a FLOW this row (row 066 is cumulative's first consumer).
 */
export interface PowerState {
  /** Generators owned (bounded native counter, R9 precedent: `regenCount`,
   *  prestige points). ≥ 1 after seed; purchase-only increment this row. */
  generatorCount: number;
  drillCount?: number;
  labCount?: number;
  science?: Decimal;
  labSharePercent?: number;
  researchedIds?: string[];
}

/** Player-side mine state — inventory, credits, equipped tool, per-site remaining. */
export interface MineState {
  /** Currently-active mine id (matches `MineDef.id`). v6: "abandoned-mine". */
  activeMineId: string;
  /** Player-selected shaft id (same id space as mines). */
  activeShaftId: string;
  /** Unlocked shaft ids in authored order; starter always included. */
  unlockedShaftIds: string[];
  /** Per-site mutable state keyed by `SiteDef.id`. v6: one entry. */
  sites: Record<string, SiteState>;
  /** Equipped pickaxe tier id (matches `PickaxeTier.id`). 028 starter: "wood". */
  equippedPickaxeId: string;
  /** Purchased pickaxes (starter always included). */
  ownedPickaxeIds?: string[];
  /** 028: Durability per owned pickaxe id. Absent key = FULL durability
   *  (graceful default; Constitution V). Decremented by `wearPerBlock` per
   *  mined-out block (059); restored to `durabilityMax` by repair. Invariants
   *  (data-model §2): keys ⊆ owned ∪ {equipped}; values ∈ [0, durabilityMax]. */
  pickaxeDurability?: Record<string, Decimal>;
  /** Resource inventory — KEYED per `OreType.id`; every authored channel
   *  has an entry. v6: { copper, tin, "iron-ore" }. */
  inventory: Record<string, Decimal>;
  /** Soft currency. v6: stays a single Decimal (multi-channel currency is
   *  a Tier 2+ prestige concern; out of scope for this spec). */
  credits: Decimal;
  /** Last computed refresh cost per mine id for UI transparency. */
  lastRefreshCostByMine?: Record<string, Decimal>;
  /** Owned auto miner instances (021 — one per purchased tier). */
  ownedMiners: OwnedMinerState[];
  /** Backpack carry capacity (023). Deposits clamp to headroom; excess is cut.
   *  Raised only by `buyBackpackUpgrade`; never decreased. */
  backpackCapacity: Decimal;
  /** 029: furnace slice — level + batch queue. OPTIONAL for graceful old-save
   *  degradation (Constitution V): absent = `{ level: 0, queue: [] }`. */
  furnace?: FurnaceState;
  /** 029: smelted-bar stock, KEYED per `BarDef.id` (zero explicit `d(0)`;
   *  NOT subject to the ore channel-key completeness invariant). OPTIONAL on
   *  the TYPE like `pickaxeDurability` (028 precedent) so legacy fixtures and
   *  hand-edited saves degrade gracefully; every runtime path seeds it —
   *  fresh game, `migrateV16toV17`, and deserialize always write `{}` or a
   *  parsed map. Reads use `state.mine.bars ?? {}`. */
  bars?: Record<string, Decimal>;
  /** 030: research slice — balance + researched node ids. OPTIONAL for
   *  graceful old-save degradation (research R1): absent = the seeded empty
   *  slice; every runtime path seeds it (fresh game, `migrateV17toV18`, and
   *  deserialize). Reads use `state.mine.research ?? seeded`. */
  research?: ResearchState;
  /** 056: prestige slice — unspent points + owned automation-tree upgrades.
   *  OPTIONAL (bars/furnace/research precedent): absent = empty slice. */
  prestige?: PrestigeState;
  /** 062: power slice — generator count. OPTIONAL (prestige/furnace
   *  precedent): absent = the seeded default
   *  `content.tuning.starterGenerators`; every runtime path seeds it. */
  power?: PowerState;
  /** 036 (data-model §1.1): total XP earned by PLAYER swings only. OPTIONAL
   *  (bars/furnace/research precedent): absent = d(0); every runtime path
   *  seeds it — fresh state writes d(0), `migrateV18toV19` writes "0",
   *  deserialize defaults d(0) with a console.warn. Reads use
   *  `state.mine.miningXp ?? ZERO`. Invariants: never decreased (accrual
   *  adds only); NEVER used by gameplay math — feedback-only (FR-012). The
   *  display level is DERIVED (`engine/mining/xp.ts`) and never persisted. */
  miningXp?: Decimal;
}

/** The top-level v6 game state (saved verbatim via `src/engine/save/schema.ts`). */
export interface MiningState {
  /** Schema version; always === CURRENT_SAVE_VERSION for live state. */
  version: number;
  /** Seeded PRNG state — threaded through every randomized engine call.
   *  NOT advanced by `settleMarket` (R3 — market PRNG reseeds from a string). */
  rng: RngState;
  /** All mine + player domain state. */
  mine: MineState;
  /** Top-level periodic-market state (NEW in v6). Independent of `mine`
   *  because Tier 2+ may sell multiple mines into one market. */
  market: MarketState;
  /** Last engine-tick anchor; reserved for Tier 1 automation. */
  lastTick: number;
}
