/**
 * Authored mining content (Constitution II + XI) — v6.
 *
 * Adding a new pickaxe tier, mine, node type, or yield channel is a data-only
 * edit in this file (or a sibling content file Tier 1+ may introduce). The
 * engine consumes this content via generic handlers keyed by `OreType.id`;
 * per-channel or per-resource bespoke engine branches are FORBIDDEN.
 *
 * v6 changes vs v5: `OreType[]` is the new universe of channels (FR-001);
 * `MarketTuning` parameterises `settleMarket` (FR-003). The v5
 * `tuning.sellPrice` field is GONE — replaced by `OreType.sellPriceMin/Max`
 * driving `state.market.prices` (R4 — same engine data path between P1 and P3).
 * `SiteDef.startingRemaining` is also gone — first-init draws from the same
 * bounds the regen does (R6 — single source of truth).
 *
 * 025 changes: `NodeTypeDef.regenMix` is REPLACED by `veins: VeinDef[]` —
 * GTNH-style weighted vein generation (spawn weight → 4-slot material mix,
 * sporadic rare finds). Every authored value traces to
 * `docs/gtnh-2.9.3-ore-reference.md` (§1 vein table, §5 adaptation notes).
 *
 * 026 changes (GTNH vein rework): the fantasy universe is REPLACED by the
 * GTNH base-Overworld universe — 49 material ore channels (data-model §1)
 * and 17 single-vein shafts, one per CSV vein (data-model §2), with the
 * retuned unlock ladder / tier bands / refresh policies (research R7).
 * Engine untouched (FR-007); every authored value traces to
 * `docs/gtnh-ore-veins-tool-requirements.csv` + the reference doc §5
 * adaptation notes.
 *
 * Validation runs at module load (`validateMiningContent` below) and enforces
 * the 14 invariants in `contracts/mining-content.md` §8 (8 inherited + 6 new).
 * Dev builds throw; prod logs (matching the existing pattern).
 */
import { Decimal, d } from "../lib/decimal";

// ============================================================================
// Schema (see contracts/mining-content.md §1–7 + data-model.md §1–2)
// ============================================================================

/** Global tuning knobs that span multiple content entries (v6: `sellPrice` removed). */
export interface MiningTuning {
  /** Default starter pickaxe id (must match a `PickaxeTier.id`). 028: "wood". */
  starterPickaxeId: string;
  /** Default active mine id (must match a `MineDef.id`). */
  starterMineId: string;
  /** Multiplier: hits to break a block = ore.densityTier × hitsPerDensityTier (020). */
  hitsPerDensityTier: number;
  /** Backpack carry capacity for a fresh player (023). Must be > 0. */
  backpackStarterCapacity: Decimal;
  /** 028 durability penalty: active when durability < fraction × durabilityMax.
   *  Native bounded ratio ∈ (0, 1] (precedent `rareFreq`). */
  wornThresholdFraction: number;
  /** 028 durability penalty: effective hits/swing while worn = hitsPerSwing × factor.
   *  Native bounded ratio ∈ (0, 1] — > 0 so mining is never blocked (FR-006). */
  wornHitsFactor: number;
  /** 030: the fixed credits → research-points bundle (research R2 — one
   *  bundle per conversion click; both values > 0, validated). */
  researchConversion: { creditsCost: Decimal; pointsGain: Decimal };
}

/**
 * A single ore channel the game knows about (NEW in v6 — the universe of
 * channels). Used as the key in every per-channel map (`inventory`,
 * `site.remaining`, `market.prices`, and — since 025 — vein material mixes).
 * MVP authors three; adding a fourth is one entry here + one entry in the
 * relevant `NodeTypeDef.veins` material lists.
 */
export interface OreType {
  /** Stable id; lowercase kebab. Matches `/^[a-z][a-z0-9-]*$/`. */
  id: string;
  /** Human-readable name for the UI (e.g. "Copper", "Iron"). */
  displayName: string;
  /** Inclusive lower bound on per-tick sell price (credits per unit). */
  sellPriceMin: Decimal;
  /** Inclusive upper bound on per-tick sell price; must be ≥ `sellPriceMin`. */
  sellPriceMax: Decimal;
  /** Minimum pickaxe hardness capacity required to mine this ore. */
  hardnessTier: number;
  /** Minimum pickaxe density capacity required to mine this ore. */
  densityTier: number;
  /** Balance hint for mine band + unlock messaging. */
  earliestPickaxeTier: number;
}

export type UnlockRule =
  | { kind: "credits-earned"; threshold: Decimal }
  | { kind: "pickaxe-tier"; threshold: string }
  | { kind: "lifetime-extracted"; threshold: Decimal };

export interface ShaftSummary {
  richnessTier: string;
  dominantOreIds: string[];
  unlockHint?: string;
}

/** A mine = container of one or more sites. MVP authors one. */
export interface MineDef {
  id: string;
  displayName: string;
  sites: SiteDef[];
  unlockRule?: UnlockRule;
  summary: ShaftSummary;
  tierBand: { minPickaxeTier: number; maxPickaxeTier: number };
  refreshPolicy: "free-unlimited" | "percent-of-value";
  refreshPercent?: Decimal;
}

/** A site = a specific extractable instance in a mine, referencing a node type. */
export interface SiteDef {
  id: string;
  /** Must reference a `NodeTypeDef.id`. */
  nodeTypeId: string;
  // v6: `startingRemaining` REMOVED — per-channel starting amounts derive
  //     from the vein model (025: `nodeType.veins`, R6 — single source of
  //     truth; originally v6 `regenMix`).
}

/** GTNH 4-slot material-mix category (025 — adapted per docs/gtnh-2.9.3-ore-reference.md §5). */
export type SlotCategory = "primary" | "secondary" | "in-between" | "sporadic";

/** One material entry of a vein's mix (025 — data-model.md §1.2). */
export interface VeinMaterialDef {
  /** Must reference `content.oreTypes[*].id` (validated). */
  oreId: string;
  /** Slot semantics: primary = dominant body (always present, ≥ 1 per vein);
   *  secondary / in-between = smaller authored shares (always present);
   *  sporadic = rare find gated by `rareFreq`. */
  slot: SlotCategory;
  /** Inclusive Decimal band drawn on presence (Constitution III). > 0. */
  startMin: Decimal;
  /** Inclusive upper bound; must be ≥ `startMin`. */
  startMax: Decimal;
  /** SPORADIC ONLY: rare-check percent, 0 < rareFreq ≤ 100 (≤ 25 unless an
   *  adaptation note explicitly authors higher — SC-002). Absent (ignored)
   *  on other slots (validated). Native number = bounded tuning ratio
   *  (plan.md Principle III row). */
  rareFreq?: number;
}

/** An authored ore-body type hosted by a shaft (025 — data-model.md §1.3). */
export interface VeinDef {
  /** Unique within its node type; lowercase kebab (validated). */
  id: string;
  /** The GTNH vein name (docs/gtnh-ore-veins-tool-requirements.csv). 026
   *  FR-010 supersedes 025 FR-011: shafts ARE veins — the name is
   *  player-facing via the shaft's `MineDef.displayName`. */
  displayName: string;
  /** Relative spawn weight for the vein-pick draw; > 0 (validated). 026:
   *  every node type hosts exactly ONE vein (research R2), so the weight is
   *  irrelevant to the draw — authored 1 (bounded tuning ratio). */
  spawnWeight: number;
  /** ≥ 1 entry, ≥ 1 `primary` (validated). */
  materials: VeinMaterialDef[];
}

/** Declarative template a `SiteDef` instantiates. 025: `regenMix` REPLACED
 *  by `veins` (research R3 — single source of truth; the channel-keyed shape
 *  cannot express per-vein slot semantics). */
export interface NodeTypeDef {
  id: string;
  displayName: string;
  /** The shaft's hosted vein set (025). ≥ 1 vein (validated); 026 authors
   *  exactly ONE vein per shaft (research R2 — each vein IS its own shaft).
   *  Every fresh deposit selects one vein by `spawnWeight` through the seeded
   *  PRNG and draws its materials per slot semantics (contracts/vein-generation.md). */
  veins: VeinDef[];
}

/** One material line of a craft recipe or repair cost (028 — research R3). */
export interface OreCost {
  /** Must reference `content.oreTypes[*].id` (validated at load, FR-012). */
  oreId: string;
  /** Amount consumed at craft/repair time. Decimal > 0 (validated). */
  qty: Decimal;
}

/** One rung of the pickaxe upgrade ladder. Chain is by `prereqTierId`.
 *  028: credit purchase is GONE (`upgradeCost` removed) — every non-starter
 *  tier is crafted from `recipe`; durability fields added. */
export interface PickaxeTier {
  id: string;
  displayName: string;
  tier: number;
  maxHardnessTier: number;
  maxDensityTier: number;
  /** Inclusive yield range per swing (in ore units; both `Decimal`). */
  yieldMin: Decimal;
  yieldMax: Decimal;
  /** Hits this pickaxe delivers per swing (020 hit-based mining). */
  hitsPerSwing: number;
  /** 028: materials to craft this tier. ABSENT (validated) for the starter;
   *  ≥ 1 entry for every non-starter (FR-012). */
  recipe?: OreCost[];
  /** 028: FLAT material cost per repair attempt (research R7). Required on
   *  every tier, starter included. */
  repairCost: OreCost[];
  /** 028: full durability. > 0 (validated). */
  durabilityMax: Decimal;
  /** 028: durability lost per PLAYER swing. > 0 (validated). Auto-miners
   *  never wear (FR-010). */
  wearPerSwing: Decimal;
  /** Tier whose ownership unlocks this one. Absent for the starter tier. */
  prereqTierId?: string;
}

/** Periodic-market tuning knobs (NEW in v6). */
export interface MarketTuning {
  /** Real-time interval between price re-rolls, in milliseconds.
   *  MVP: 1_800_000 (30 min) per FR-003. Authored so a future spec can
   *  flip the cadence by changing one value. */
  tickIntervalMs: number;
  /** Content-authored string mixed into per-channel price-PRNG reseeding
   *  so the market walk doesn't coincidentally collide with the extraction
   *  PRNG walk (R3). MUST be a non-empty string. */
  seedSalt: string;
}

/** One purchasable upgrade on an owned auto miner (021). */
export interface AutoMinerUpgradeDef {
  id: string;
  displayName: string;
  /** 024: "backpack" rows carry their effect in `capacityPerLevel` (Decimal);
   *  `effectPerLevel` is unread for this type (authored 0). */
  upgradeType: "swing-speed" | "hits-per-swing" | "yield-bonus" | "backpack";
  /** Effect per level — fractional for "swing-speed" (e.g. 0.15 = 15% interval reduction), integer hits for "hits-per-swing" (e.g. 1 = +1 hit/swing/level). Ignored for "backpack". */
  effectPerLevel: number;
  /** 024: backpack capacity added per level. REQUIRED and > 0 iff
   *  `upgradeType === "backpack"` (load-time validated). Decimal per
   *  Constitution III — capacity is a gameplay quantity. */
  capacityPerLevel?: Decimal;
  baseCost: Decimal;
  /** Geometric cost multiplier: cost(L) = baseCost × costGrowth^L. Must be > 1. */
  costGrowth: number;
  maxLevel: number;
}

/** One rung of the auto miner tier ladder (021: redesigned from credits/s to ore-producing). */
export interface AutoMinerTier {
  id: string;
  displayName: string;
  /** Base time between auto-swings in ms (before speed upgrades). */
  swingIntervalMs: number;
  /** 024: base robot backpack capacity. Effective capacity = this value +
   *  Σ purchased backpack-upgrade levels × capacityPerLevel (derived, never
   *  stored — see specs/024-robot-backpack/research.md §R2). */
  baseBackpackCapacity: Decimal;
  /** References a PickaxeTier.id — used as the miner's tool in resolve(). */
  pickaxeId: string;
  /** Cost to purchase this tier. */
  cost: Decimal;
  /** Tier whose ownership unlocks this one. Absent for the starter tier. */
  prereqTierId?: string;
  upgrades: AutoMinerUpgradeDef[];
}

/** One purchasable backpack-capacity upgrade (023). Mirrors `AutoMinerUpgradeDef`. */
export interface BackpackUpgradeDef {
  id: string;
  displayName: string;
  /** Capacity added to `MineState.backpackCapacity` per level. Must be > 0. */
  capacityDelta: Decimal;
  /** Credits for the first level. */
  baseCost: Decimal;
  /** Geometric cost multiplier: cost(L) = baseCost × costGrowth^L. Must be > 1. */
  costGrowth: number;
  /** Ceiling; purchase rejected beyond. */
  maxLevel: number;
}

/** One smelted bar type — the furnace's output channel (029, data-model §1.1). */
export interface BarDef {
  /** Stable id; lowercase kebab. Matches `/^[a-z][a-z0-9-]*$/`. */
  id: string;
  /** Human-readable name for the UI (e.g. "Copper Bar"). */
  displayName: string;
  /** Credits per unit on sell (029 §4 — flat price, no market walk). > 0. */
  sellPrice: Decimal;
}

/** One smelting recipe — ore in, bar out, timed (029, data-model §1.1). */
export interface SmeltRecipeDef {
  /** Stable id; lowercase kebab. */
  id: string;
  displayName: string;
  /** Must reference `content.oreTypes[*].id` (validated). */
  inputOreId: string;
  /** Ore consumed per batch. Decimal > 0 (validated). */
  inputQty: Decimal;
  /** Must reference `content.bars[*].id` (validated). */
  outputBarId: string;
  /** Bars produced per batch. Decimal > 0 (validated). */
  outputQty: Decimal;
  /** Base smelt duration in ms at speedFactor 1. Native `number` (R9 —
   *  bounded, ≤ 15 min). > 0 finite (validated). */
  durationMs: number;
  /** Pure-A icon-flow row (033; round 4 — every smelting recipe): the row is
   *  one line of ore icon → arrow → tinted ingot icon → title → cost chip.
   *  Absent/false = the classic icon + name + detail layout (kept as the
   *  data seam; no current entry uses it). Display-only; never persisted. */
  iconFlow?: boolean;
}

/** One rung of the furnace upgrade ladder (029, data-model §1.1).
 *  Ordered cheapest-first; `upgradeCost` is 0 on the FIRST entry ONLY. */
export interface FurnaceLevelDef {
  id: string;
  displayName: string;
  /** Concurrent running batches. Native `number` (R9 — bounded, ≥ 1). */
  queueCapacity: number;
  /** Batch-duration multiplier at this rung. Decimal ∈ (0, 1] — lower =
   *  faster (data-model §1.1; validator-enforced). */
  speedFactor: Decimal;
  /** Credits to upgrade INTO this rung (from the previous one). 0 on the
   *  first entry only (validated). */
  upgradeCost: Decimal;
}

/** What a researched node grants (030 — FR-006; data-model §1.1). One effect
 *  per node; the engine interprets each kind generically (research R3/R5/R6). */
export type ResearchEffect =
  | { kind: "extractionBonus"; multiplier: Decimal } // folded via the researchBonus stage
  | { kind: "unlockToolTier"; tierId: string } // must reference content.pickaxes[*].id
  | { kind: "unlockRecipe"; recipeId: string }; // must reference content.smeltRecipes[*].id

/** A declarative research node (030 — FR-003; data-model §1.1). */
export interface ResearchNodeDef {
  /** Unique id; lowercase kebab (validated). */
  id: string;
  displayName: string;
  /** Player-facing effect description shown on the research screen. */
  description: string;
  /** Research-point cost. Decimal > 0 (validated, FR-012). */
  cost: Decimal;
  /** Prerequisite node ids — every one must be researched to buy (FR-004).
   *  Each id must resolve to a declared node; the graph must be acyclic
   *  (validated, FR-012). Empty array = root node. */
  prereqNodeIds: string[];
  effect: ResearchEffect;
}

/** The whole authoring surface for v6 mining content. */
export interface MiningContent {
  tuning: MiningTuning;
  oreTypes: OreType[];
  mines: MineDef[];
  nodeTypes: NodeTypeDef[];
  pickaxes: PickaxeTier[];
  marketTuning: MarketTuning;
  autoMiners: AutoMinerTier[];
  /** Backpack capacity upgrades (023), ordered by ascending cost. */
  backpackUpgrades: BackpackUpgradeDef[];
  /** 029: smelted bar types. ≥ 1 (validated). */
  bars: BarDef[];
  /** 029: smelting recipes. ≥ 1 (validated). */
  smeltRecipes: SmeltRecipeDef[];
  /** 029: furnace rungs, cheapest-first. ≥ 1 (validated). */
  furnaceLevels: FurnaceLevelDef[];
  /** 030: declarative research nodes. Ordered = UI display order. */
  researchNodes: ResearchNodeDef[];
}

// ============================================================================
// v6 MVP authored content (contracts/mining-content.md §3–7)
//
// P1 ships collapsed-range prices (sellPriceMin === sellPriceMax) → static
// per-tick prices. P3 widens the ranges (see T036) to enable dynamic prices.
// Same engine data path; the flip is content-only (R4).
//
// 025: starter-shaft vein deposit totals (Σ midpoints of always-present
// materials) keep the starter pickaxe inside the SC-004 50–100 swing depletion
// band. 026: the starter Copper vein totals ≈ 128 (template A midpoint),
// matching the ~125-ore pacing (FR-006). Per-vein derivation lives in the
// docs §5 adaptation notes + specs/026-gtnh-vein-rework/data-model.md §2.
// ============================================================================

export const miningContent: MiningContent = {
  tuning: {
    starterPickaxeId: "wood",
    starterMineId: "copper",
    hitsPerDensityTier: 3,
    // 023: ~60–80 starter swings to fill (vein ≈ 125 ore, avg yield 1.5).
    backpackStarterCapacity: d(100),
    // 028 durability penalty knobs (data-model §1.5 — first-pass tuning).
    wornThresholdFraction: 0.25,
    wornHitsFactor: 0.5,
    // 030 (research R2/R8): one bundle per conversion click — 400 cr per RP.
    researchConversion: { creditsCost: d(10_000), pointsGain: d(25) },
  },
  // 026 — the GTNH material universe: the 49 distinct materials of the 17
  // base Overworld veins' slot cells (data-model.md §1; every row traces to
  // docs/gtnh-ore-veins-tool-requirements.csv + docs/gtnh-2.9.3-ore-reference.md
  // §1/§5). Tier mapping (research R4): CSV slot tier {1,2,3,4} → game H/D
  // {2,3,4,6}, max over slot occurrences; earliestPickaxeTier = game tier
  // admitting that hardness (H2→1, H3→2, H4→3, H6→5). Price bands (R8): base
  // by tier, ×2 sporadic-only premium (Copper, Cinnabar, Sulfur, Opal, Gold).
  oreTypes: [
    { id: "lignite",               displayName: "Lignite",               sellPriceMin: d(0.5), sellPriceMax: d(1),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "coal",                  displayName: "Coal",                  sellPriceMin: d(0.5), sellPriceMax: d(1),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "chalcopyrite",          displayName: "Chalcopyrite",          sellPriceMin: d(0.5), sellPriceMax: d(1),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "copper",                displayName: "Copper",                sellPriceMin: d(1),   sellPriceMax: d(2),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "iron",                  displayName: "Iron",                  sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "pyrite",                displayName: "Pyrite",                sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "magnetite",             displayName: "Magnetite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "rock-salt",             displayName: "Rock Salt",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "salt",                  displayName: "Salt",                  sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "lepidolite",            displayName: "Lepidolite",            sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "spodumene",             displayName: "Spodumene",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "cinnabar",              displayName: "Cinnabar",              sellPriceMin: d(2),   sellPriceMax: d(6),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "soapstone",             displayName: "Soapstone",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "talc",                  displayName: "Talc",                  sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "glauconite",            displayName: "Glauconite",            sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "pentlandite",           displayName: "Pentlandite",           sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "oilsands",              displayName: "Oilsands",              sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "vermiculite",           displayName: "Vermiculite",           sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "cassiterite",           displayName: "Cassiterite",           sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "alunite",               displayName: "Alunite",               sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "basaltic-mineral-sand", displayName: "Basaltic Mineral Sand", sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "granitic-mineral-sand", displayName: "Granitic Mineral Sand", sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "fullers-earth",         displayName: "Fullers Earth",         sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "gypsum",                displayName: "Gypsum",                sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "cassiterite-sand",      displayName: "Cassiterite Sand",      sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "garnet-sand",           displayName: "Garnet Sand",           sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "asbestos",              displayName: "Asbestos",              sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "diatomite",             displayName: "Diatomite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "kaolinite",             displayName: "Kaolinite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "zeolite",               displayName: "Zeolite",               sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "glauconite-sand",       displayName: "Glauconite Sand",       sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "kyanite",               displayName: "Kyanite",               sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "mica",                  displayName: "Mica",                  sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "pollucite",             displayName: "Pollucite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "dolomite",              displayName: "Dolomite",              sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "wollastonite",          displayName: "Wollastonite",          sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "trona",                 displayName: "Trona",                 sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "andradite",             displayName: "Andradite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "magnesite",             displayName: "Magnesite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "sulfur",                displayName: "Sulfur",                sellPriceMin: d(2),   sellPriceMax: d(6),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "opal",                  displayName: "Opal",                  sellPriceMin: d(2),   sellPriceMax: d(6),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "brown-limonite",        displayName: "Brown Limonite",        sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "yellow-limonite",       displayName: "Yellow Limonite",       sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "banded-iron",           displayName: "Banded Iron",           sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "malachite",             displayName: "Malachite",             sellPriceMin: d(1),   sellPriceMax: d(3),   hardnessTier: 3, densityTier: 3, earliestPickaxeTier: 2 },
    { id: "vanadium-magnetite",    displayName: "Vanadium Magnetite",    sellPriceMin: d(6),   sellPriceMax: d(12),  hardnessTier: 4, densityTier: 4, earliestPickaxeTier: 3 },
    { id: "ruby",                  displayName: "Ruby",                  sellPriceMin: d(6),   sellPriceMax: d(12),  hardnessTier: 4, densityTier: 4, earliestPickaxeTier: 3 },
    { id: "gold",                  displayName: "Gold",                  sellPriceMin: d(80),  sellPriceMax: d(160), hardnessTier: 6, densityTier: 6, earliestPickaxeTier: 5 },
    { id: "redstone",              displayName: "Redstone",              sellPriceMin: d(40),  sellPriceMax: d(80),  hardnessTier: 6, densityTier: 6, earliestPickaxeTier: 5 },
  ],
  // 026 — 17 shafts, one per GTNH base Overworld vein (data-model.md §2;
  // roster = docs/gtnh-ore-veins-tool-requirements.csv, research R1). Authored
  // order = the unlock ladder = the UI selector order (research R7): starter
  // Copper first, T1 bulk at 10/25/50 cr, then the Stone-band bodies on an
  // ascending credits ladder ordered by CSV vein weight (documented deviations:
  // Gold gates last-of-bulk at 2 500; Redstone gates on the diamond pickaxe —
  // the CSV's own note). tierBand = min pickaxe tier admitting the primary
  // material, max with headroom (validator-checked band); refreshPercent by
  // rarity rank (0.25 common bulk / 0.28 mid-rare / 0.30 rare bodies).
  mines: [
    {
      id: "copper",
      displayName: "Copper Vein",
      sites: [{ id: "copper-site", nodeTypeId: "copper-vein" }],
      summary: { richnessTier: "Surface", dominantOreIds: ["chalcopyrite", "copper"] },
      tierBand: { minPickaxeTier: 1, maxPickaxeTier: 2 },
      refreshPolicy: "free-unlimited",
    },
    {
      id: "lignite-coal",
      displayName: "Lignite Coal Vein",
      sites: [{ id: "lignite-coal-site", nodeTypeId: "lignite-coal-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(10) },
      summary: { richnessTier: "Surface", dominantOreIds: ["lignite"], unlockHint: "Earn 10 cr to unlock" },
      tierBand: { minPickaxeTier: 1, maxPickaxeTier: 2 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "coal",
      displayName: "Coal Vein",
      sites: [{ id: "coal-site", nodeTypeId: "coal-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(25) },
      summary: { richnessTier: "Surface", dominantOreIds: ["coal"], unlockHint: "Earn 25 cr to unlock" },
      tierBand: { minPickaxeTier: 1, maxPickaxeTier: 2 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "copper-tin",
      displayName: "Copper-Tin Vein",
      sites: [{ id: "copper-tin-site", nodeTypeId: "copper-tin-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(50) },
      summary: { richnessTier: "Surface", dominantOreIds: ["chalcopyrite", "cassiterite"], unlockHint: "Earn 50 cr to unlock" },
      tierBand: { minPickaxeTier: 1, maxPickaxeTier: 2 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "magnetite",
      displayName: "Magnetite Vein",
      sites: [{ id: "magnetite-site", nodeTypeId: "magnetite-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(75) },
      summary: { richnessTier: "Rich", dominantOreIds: ["magnetite"], unlockHint: "Earn 75 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 4 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "iron",
      displayName: "Iron Vein",
      sites: [{ id: "iron-site", nodeTypeId: "iron-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(100) },
      summary: { richnessTier: "Rich", dominantOreIds: ["brown-limonite", "banded-iron"], unlockHint: "Earn 100 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 4 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "europa",
      displayName: "Europa Vein",
      sites: [{ id: "europa-site", nodeTypeId: "europa-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(150) },
      summary: { richnessTier: "Rich", dominantOreIds: ["magnesite", "banded-iron"], unlockHint: "Earn 150 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "mineral-sand",
      displayName: "Mineral Sand Vein",
      sites: [{ id: "mineral-sand-site", nodeTypeId: "mineral-sand-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(250) },
      summary: { richnessTier: "Rich", dominantOreIds: ["basaltic-mineral-sand", "granitic-mineral-sand"], unlockHint: "Earn 250 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "garnet-tin",
      displayName: "Garnet Tin Vein",
      sites: [{ id: "garnet-tin-site", nodeTypeId: "garnet-tin-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(350) },
      summary: { richnessTier: "Rich", dominantOreIds: ["cassiterite-sand", "garnet-sand"], unlockHint: "Earn 350 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "kaolinite-zeolite",
      displayName: "Kaolinite Zeolite Vein",
      sites: [{ id: "kaolinite-zeolite-site", nodeTypeId: "kaolinite-zeolite-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(500) },
      summary: { richnessTier: "Rich", dominantOreIds: ["kaolinite", "zeolite"], unlockHint: "Earn 500 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.28),
    },
    {
      id: "salts",
      displayName: "Salts Vein",
      sites: [{ id: "salts-site", nodeTypeId: "salts-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(700) },
      summary: { richnessTier: "Rich", dominantOreIds: ["rock-salt", "salt"], unlockHint: "Earn 700 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.28),
    },
    {
      id: "soapstone",
      displayName: "Soapstone Vein",
      sites: [{ id: "soapstone-site", nodeTypeId: "soapstone-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(900) },
      summary: { richnessTier: "Rich", dominantOreIds: ["soapstone", "talc"], unlockHint: "Earn 900 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.28),
    },
    {
      id: "oil-sand",
      displayName: "Oil Sand Vein",
      sites: [{ id: "oil-sand-site", nodeTypeId: "oil-sand-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(1_100) },
      summary: { richnessTier: "Rich", dominantOreIds: ["oilsands"], unlockHint: "Earn 1100 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.28),
    },
    {
      id: "dolomite",
      displayName: "Dolomite Vein",
      sites: [{ id: "dolomite-site", nodeTypeId: "dolomite-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(1_400) },
      summary: { richnessTier: "Deep Rich", dominantOreIds: ["dolomite", "wollastonite"], unlockHint: "Earn 1400 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.3),
    },
    {
      id: "mica",
      displayName: "Mica Vein",
      sites: [{ id: "mica-site", nodeTypeId: "mica-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(1_800) },
      summary: { richnessTier: "Deep Rich", dominantOreIds: ["kyanite", "mica"], unlockHint: "Earn 1800 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 3 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.3),
    },
    {
      id: "gold",
      displayName: "Gold Vein",
      sites: [{ id: "gold-site", nodeTypeId: "gold-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(2_500) },
      summary: { richnessTier: "Deep Rich", dominantOreIds: ["magnetite", "gold"], unlockHint: "Earn 2500 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 6 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.3),
    },
    {
      id: "redstone",
      displayName: "Redstone Vein",
      sites: [{ id: "redstone-site", nodeTypeId: "redstone-vein" }],
      unlockRule: { kind: "pickaxe-tier", threshold: "diamond" },
      summary: { richnessTier: "Late", dominantOreIds: ["redstone", "ruby"], unlockHint: "Own a diamond pickaxe to unlock" },
      tierBand: { minPickaxeTier: 5, maxPickaxeTier: 6 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.3),
    },
  ],
  // 026 vein content — every shaft IS one GTNH vein (research R2; per-vein
  // material tables = data-model.md §2). Band templates (R2/R7): A (4 distinct
  // materials) primary 65–90 / secondary 26–38 / in-between 13–21 / sporadic
  // 6–12; B (duplicate-slot merge: LigniteCoal, Coal, OilSand) primary
  // 108–132; C (P/S merged: Magnetite, Gold, Redstone) primary 85–110 /
  // in-between 16–24 / sporadic 6–12 (Gold sporadic 8–16). Always-present
  // totals ≈ 117–128 keep the 025 depletion pacing (§5 rule 4). rareFreq rule
  // (025 SC-002, all ≤ 25): 25 common bulk swaps (the Coal↔Lignite pair),
  // 20 standard sporadic, 15 rare/precious finds (VanadiumMagnetite, Gold,
  // Pollucite). Single-vein node types: spawnWeight is irrelevant to the draw
  // but must stay > 0 (validator). Vein displayName = the GTNH vein name
  // (player-facing via the shaft name, FR-010 supersedes 025 FR-011).
  nodeTypes: [
    {
      id: "copper-vein",
      displayName: "Copper",
      veins: [
        {
          id: "copper-body",
          displayName: "Copper",
          spawnWeight: 1,
          materials: [
            { oreId: "chalcopyrite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "iron", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "pyrite", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "copper", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "lignite-coal-vein",
      displayName: "Lignite Coal",
      veins: [
        {
          id: "lignite-coal-body",
          displayName: "LigniteCoal",
          spawnWeight: 1,
          materials: [
            { oreId: "lignite", slot: "primary", startMin: d(108), startMax: d(132) },
            { oreId: "coal", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 25 },
          ],
        },
      ],
    },
    {
      id: "coal-vein",
      displayName: "Coal",
      veins: [
        {
          id: "coal-body",
          displayName: "Coal",
          spawnWeight: 1,
          materials: [
            { oreId: "coal", slot: "primary", startMin: d(108), startMax: d(132) },
            { oreId: "lignite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 25 },
          ],
        },
      ],
    },
    {
      id: "copper-tin-vein",
      displayName: "Copper-Tin",
      veins: [
        {
          id: "copper-tin-body",
          displayName: "CopperTin",
          spawnWeight: 1,
          materials: [
            { oreId: "chalcopyrite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "vermiculite", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "cassiterite", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "alunite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "magnetite-vein",
      displayName: "Magnetite",
      veins: [
        {
          id: "magnetite-body",
          displayName: "Magnetite",
          spawnWeight: 1,
          materials: [
            { oreId: "magnetite", slot: "primary", startMin: d(85), startMax: d(110) },
            { oreId: "iron", slot: "in-between", startMin: d(16), startMax: d(24) },
            { oreId: "vanadium-magnetite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 15 },
          ],
        },
      ],
    },
    {
      id: "iron-vein",
      displayName: "Iron",
      veins: [
        {
          id: "iron-body",
          displayName: "Iron",
          spawnWeight: 1,
          materials: [
            { oreId: "brown-limonite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "yellow-limonite", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "banded-iron", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "malachite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "europa-vein",
      displayName: "Europa",
      veins: [
        {
          id: "europa-body",
          displayName: "Europa",
          spawnWeight: 1,
          materials: [
            { oreId: "magnesite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "banded-iron", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "sulfur", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "opal", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "mineral-sand-vein",
      displayName: "Mineral Sand",
      veins: [
        {
          id: "mineral-sand-body",
          displayName: "MineralSand",
          spawnWeight: 1,
          materials: [
            { oreId: "basaltic-mineral-sand", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "granitic-mineral-sand", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "fullers-earth", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "gypsum", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "garnet-tin-vein",
      displayName: "Garnet Tin",
      veins: [
        {
          id: "garnet-tin-body",
          displayName: "GarnetTin",
          spawnWeight: 1,
          materials: [
            { oreId: "cassiterite-sand", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "garnet-sand", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "asbestos", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "diatomite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "kaolinite-zeolite-vein",
      displayName: "Kaolinite Zeolite",
      veins: [
        {
          id: "kaolinite-zeolite-body",
          displayName: "KaoliniteZeolite",
          spawnWeight: 1,
          materials: [
            { oreId: "kaolinite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "zeolite", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "fullers-earth", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "glauconite-sand", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "salts-vein",
      displayName: "Salts",
      veins: [
        {
          id: "salts-body",
          displayName: "Salts",
          spawnWeight: 1,
          materials: [
            { oreId: "rock-salt", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "salt", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "lepidolite", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "spodumene", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "soapstone-vein",
      displayName: "Soapstone",
      veins: [
        {
          id: "soapstone-body",
          displayName: "Soapstone",
          spawnWeight: 1,
          materials: [
            { oreId: "soapstone", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "talc", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "glauconite", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "pentlandite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "oil-sand-vein",
      displayName: "Oil Sand",
      veins: [
        {
          id: "oil-sand-body",
          displayName: "OilSand",
          spawnWeight: 1,
          materials: [
            { oreId: "oilsands", slot: "primary", startMin: d(108), startMax: d(132) },
          ],
        },
      ],
    },
    {
      id: "dolomite-vein",
      displayName: "Dolomite",
      veins: [
        {
          id: "dolomite-body",
          displayName: "Dolomite",
          spawnWeight: 1,
          materials: [
            { oreId: "dolomite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "wollastonite", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "trona", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "andradite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "mica-vein",
      displayName: "Mica",
      veins: [
        {
          id: "mica-body",
          displayName: "Mica",
          spawnWeight: 1,
          materials: [
            { oreId: "kyanite", slot: "primary", startMin: d(65), startMax: d(90) },
            { oreId: "mica", slot: "secondary", startMin: d(26), startMax: d(38) },
            { oreId: "cassiterite", slot: "in-between", startMin: d(13), startMax: d(21) },
            { oreId: "pollucite", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 15 },
          ],
        },
      ],
    },
    {
      id: "gold-vein",
      displayName: "Gold",
      veins: [
        {
          id: "gold-body",
          displayName: "Gold",
          spawnWeight: 1,
          materials: [
            { oreId: "magnetite", slot: "primary", startMin: d(85), startMax: d(110) },
            { oreId: "vanadium-magnetite", slot: "in-between", startMin: d(16), startMax: d(24) },
            { oreId: "gold", slot: "sporadic", startMin: d(8), startMax: d(16), rareFreq: 15 },
          ],
        },
      ],
    },
    {
      id: "redstone-vein",
      displayName: "Redstone",
      veins: [
        {
          id: "redstone-body",
          displayName: "Redstone",
          spawnWeight: 1,
          materials: [
            { oreId: "redstone", slot: "primary", startMin: d(85), startMax: d(110) },
            { oreId: "ruby", slot: "in-between", startMin: d(16), startMax: d(24) },
            { oreId: "cinnabar", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 20 },
          ],
        },
      ],
    },
  ],
  // 028 tool rework (data-model.md §1.5 — first-pass tuning, retunable without
  // engine changes per FR-013): the wood pickaxe is the free tier-1 starter
  // (no recipe); every non-starter tier is CRAFTED from mined materials
  // (credit purchase removed — FR-003). Pacing rules: a recipe's materials are
  // mineable by the PREREQUISITE tier; repair ≈ ⅓ of the craft recipe, rounded.
  pickaxes: [
    {
      id: "wood", displayName: "Wooden Pickaxe", tier: 1, maxHardnessTier: 2, maxDensityTier: 2, yieldMin: d(1), yieldMax: d(2), hitsPerSwing: 1,
      repairCost: [{ oreId: "lignite", qty: d(5) }],
      durabilityMax: d(200), wearPerSwing: d(1),
    },
    {
      id: "iron",
      displayName: "Iron Pickaxe",
      tier: 2,
      maxHardnessTier: 3,
      maxDensityTier: 3,
      yieldMin: d(3),
      yieldMax: d(5),
      hitsPerSwing: 2,
      recipe: [
        { oreId: "chalcopyrite", qty: d(30) },
        { oreId: "coal", qty: d(15) },
      ],
      repairCost: [
        { oreId: "copper", qty: d(10) },
        { oreId: "coal", qty: d(5) },
      ],
      durabilityMax: d(400), wearPerSwing: d(1),
      prereqTierId: "wood",
    },
    {
      id: "steel",
      displayName: "Steel Pickaxe",
      tier: 3,
      maxHardnessTier: 4,
      maxDensityTier: 4,
      yieldMin: d(8),
      yieldMax: d(12),
      hitsPerSwing: 3,
      recipe: [
        { oreId: "iron", qty: d(40) },
        { oreId: "coal", qty: d(25) },
      ],
      repairCost: [
        { oreId: "iron", qty: d(15) },
        { oreId: "coal", qty: d(8) },
      ],
      durabilityMax: d(600), wearPerSwing: d(1),
      prereqTierId: "iron",
    },
    {
      id: "tungsten",
      displayName: "Tungsten Pickaxe",
      tier: 4,
      maxHardnessTier: 5,
      maxDensityTier: 5,
      yieldMin: d(14),
      yieldMax: d(20),
      hitsPerSwing: 4,
      recipe: [
        { oreId: "magnetite", qty: d(40) },
        { oreId: "vanadium-magnetite", qty: d(20) },
      ],
      repairCost: [
        { oreId: "magnetite", qty: d(15) },
        { oreId: "vanadium-magnetite", qty: d(8) },
      ],
      durabilityMax: d(800), wearPerSwing: d(1),
      prereqTierId: "steel",
    },
    {
      id: "diamond",
      displayName: "Diamond Pickaxe",
      tier: 5,
      maxHardnessTier: 6,
      maxDensityTier: 6,
      yieldMin: d(24),
      yieldMax: d(32),
      hitsPerSwing: 5,
      recipe: [
        { oreId: "ruby", qty: d(40) },
        { oreId: "vanadium-magnetite", qty: d(40) },
      ],
      repairCost: [
        { oreId: "ruby", qty: d(15) },
        { oreId: "vanadium-magnetite", qty: d(15) },
      ],
      durabilityMax: d(1000), wearPerSwing: d(1),
      prereqTierId: "tungsten",
    },
    {
      id: "plasma",
      displayName: "Plasma Pickaxe",
      tier: 6,
      maxHardnessTier: 7,
      maxDensityTier: 7,
      yieldMin: d(40),
      yieldMax: d(52),
      hitsPerSwing: 6,
      recipe: [
        { oreId: "gold", qty: d(30) },
        { oreId: "redstone", qty: d(30) },
      ],
      repairCost: [
        { oreId: "gold", qty: d(12) },
        { oreId: "redstone", qty: d(12) },
      ],
      durabilityMax: d(1200), wearPerSwing: d(1),
      prereqTierId: "diamond",
    },
    {
      id: "quantum",
      displayName: "Quantum Pickaxe",
      tier: 7,
      maxHardnessTier: 8,
      maxDensityTier: 8,
      yieldMin: d(64),
      yieldMax: d(80),
      hitsPerSwing: 7,
      recipe: [
        { oreId: "gold", qty: d(80) },
        { oreId: "redstone", qty: d(80) },
      ],
      repairCost: [
        { oreId: "gold", qty: d(30) },
        { oreId: "redstone", qty: d(30) },
      ],
      durabilityMax: d(1500), wearPerSwing: d(1),
      prereqTierId: "plasma",
    },
    {
      // 030: research-gated (neutronium-forging) — hidden from the craftable
      // set until the node is researched (contracts/research-engine.md §3.2).
      id: "neutronium",
      displayName: "Neutronium Pickaxe",
      tier: 8,
      maxHardnessTier: 8,
      maxDensityTier: 8,
      yieldMin: d(96),
      yieldMax: d(120),
      hitsPerSwing: 8,
      recipe: [
        { oreId: "gold", qty: d(100) },
        { oreId: "redstone", qty: d(100) },
      ],
      repairCost: [
        { oreId: "gold", qty: d(40) },
        { oreId: "redstone", qty: d(40) },
      ],
      durabilityMax: d(2000), wearPerSwing: d(1),
      prereqTierId: "quantum",
    },
  ],
  marketTuning: {
    tickIntervalMs: 1_800_000, // 30 min, FR-003
    seedSalt: "v6-market",
  },
  autoMiners: [
    {
      id: "crawler", displayName: "Crawler Drone", swingIntervalMs: 10_000, pickaxeId: "wood",
      cost: d(50),
      // 024: fills in ≈ 33 swings ≈ 5.5 min at 10s/swing (research §R8).
      baseBackpackCapacity: d(50),
      upgrades: [
        { id: "swing-speed", displayName: "Faster Drill",   upgradeType: "swing-speed",   effectPerLevel: 0.15, baseCost: d(25),    costGrowth: 2.5, maxLevel: 5 },
        { id: "yield-bonus", displayName: "Power Strike",   upgradeType: "hits-per-swing", effectPerLevel: 1,    baseCost: d(50),    costGrowth: 2.5, maxLevel: 3 },
        { id: "ore-yield",   displayName: "Deep Scoop",     upgradeType: "yield-bonus",    effectPerLevel: 0.20, baseCost: d(75),    costGrowth: 2.5, maxLevel: 3 },
        { id: "backpack",    displayName: "Backpack",       upgradeType: "backpack",       effectPerLevel: 0,    capacityPerLevel: d(25), baseCost: d(40),    costGrowth: 2.5, maxLevel: 10 },
      ],
    },
    {
      id: "mining-bot", displayName: "Mining Bot", swingIntervalMs: 6_000, pickaxeId: "iron",
      cost: d(500), prereqTierId: "crawler",
      baseBackpackCapacity: d(150),
      upgrades: [
        { id: "swing-speed", displayName: "Faster Drill",   upgradeType: "swing-speed",   effectPerLevel: 0.15, baseCost: d(150),   costGrowth: 2.5, maxLevel: 5 },
        { id: "yield-bonus", displayName: "Power Strike",   upgradeType: "hits-per-swing", effectPerLevel: 1,    baseCost: d(300),   costGrowth: 2.5, maxLevel: 3 },
        { id: "ore-yield",   displayName: "Deep Scoop",     upgradeType: "yield-bonus",    effectPerLevel: 0.20, baseCost: d(450),   costGrowth: 2.5, maxLevel: 3 },
        { id: "backpack",    displayName: "Backpack",       upgradeType: "backpack",       effectPerLevel: 0,    capacityPerLevel: d(75), baseCost: d(250),   costGrowth: 2.5, maxLevel: 10 },
      ],
    },
    {
      id: "industrial", displayName: "Industrial Rig", swingIntervalMs: 3_000, pickaxeId: "steel",
      cost: d(6000), prereqTierId: "mining-bot",
      baseBackpackCapacity: d(400),
      upgrades: [
        { id: "swing-speed", displayName: "Faster Drill",   upgradeType: "swing-speed",   effectPerLevel: 0.15, baseCost: d(2000),  costGrowth: 2.5, maxLevel: 5 },
        { id: "yield-bonus", displayName: "Power Strike",   upgradeType: "hits-per-swing", effectPerLevel: 1,    baseCost: d(4000),  costGrowth: 2.5, maxLevel: 3 },
        { id: "ore-yield",   displayName: "Deep Scoop",     upgradeType: "yield-bonus",    effectPerLevel: 0.25, baseCost: d(6000),  costGrowth: 2.5, maxLevel: 3 },
        { id: "backpack",    displayName: "Backpack",       upgradeType: "backpack",       effectPerLevel: 0,    capacityPerLevel: d(200), baseCost: d(3000), costGrowth: 2.5, maxLevel: 10 },
      ],
    },
    {
      id: "quantum", displayName: "Quantum Array", swingIntervalMs: 1_500, pickaxeId: "quantum",
      cost: d(100_000), prereqTierId: "industrial",
      baseBackpackCapacity: d(1_000),
      upgrades: [
        { id: "swing-speed", displayName: "Faster Drill",   upgradeType: "swing-speed",   effectPerLevel: 0.20, baseCost: d(30_000), costGrowth: 3, maxLevel: 5 },
        { id: "yield-bonus", displayName: "Power Strike",   upgradeType: "hits-per-swing", effectPerLevel: 2,    baseCost: d(60_000), costGrowth: 3, maxLevel: 3 },
        { id: "ore-yield",   displayName: "Deep Scoop",     upgradeType: "yield-bonus",    effectPerLevel: 0.30, baseCost: d(90_000), costGrowth: 3, maxLevel: 3 },
        { id: "backpack",    displayName: "Backpack",       upgradeType: "backpack",       effectPerLevel: 0,    capacityPerLevel: d(500), baseCost: d(45_000), costGrowth: 3, maxLevel: 10 },
      ],
    },
  ],
  backpackUpgrades: [
    // 023: max capacity = 100 + 20×150 = 3100 — comfortably above the quantum
    // pickaxe yieldMax (80), so the player can never be stuck full-and-unmineable (FR-011).
    { id: "backpack-capacity", displayName: "Backpack Capacity", capacityDelta: d(150), baseCost: d(75), costGrowth: 2.5, maxLevel: 20 },
  ],
  // 029 — smelting: 7 bars / 7 recipes / 3 furnace rungs (data-model §1.3).
  // SC-003 margin holds against the ore band MAX for every recipe, e.g.
  // copper: 30 × 1 > 10 × 2; ruby: 130 × 1 > 10 × 12 (validator-enforced).
  bars: [
    { id: "copper-bars",     displayName: "Copper Bar",     sellPrice: d(30) },
    { id: "iron-bars",       displayName: "Iron Bar",       sellPrice: d(45) },
    { id: "magnetite-bars",  displayName: "Magnetite Bar",  sellPrice: d(45) },
    { id: "cassiterite-bars", displayName: "Cassiterite Bar", sellPrice: d(45) },
    { id: "cinnabar-bars",   displayName: "Cinnabar Bar",   sellPrice: d(70) },
    { id: "sulfur-bars",     displayName: "Sulfur Bar",     sellPrice: d(70) },
    { id: "ruby-bars",       displayName: "Ruby Bar",       sellPrice: d(130) },
    { id: "gold-bars",       displayName: "Gold Bar",       sellPrice: d(1700) },
    { id: "redstone-bars",   displayName: "Redstone Bar",   sellPrice: d(850) },
  ],
  // Round 4 (owner review): every smelting recipe is an icon-flow row — the
  // classic layout stays only as the data seam. Gating untouched: gold /
  // redstone remain research-locked; the flow applies once a row is shown.
  smeltRecipes: [
    { id: "smelt-copper",      displayName: "Copper",            inputOreId: "copper",      inputQty: d(10), outputBarId: "copper-bars",     outputQty: d(1), durationMs: 60_000, iconFlow: true },
    { id: "smelt-iron",        displayName: "Iron",              inputOreId: "iron",        inputQty: d(12), outputBarId: "iron-bars",        outputQty: d(1), durationMs: 90_000, iconFlow: true },
    { id: "smelt-magnetite",   displayName: "Magnetite",         inputOreId: "magnetite",   inputQty: d(12), outputBarId: "magnetite-bars",   outputQty: d(1), durationMs: 90_000, iconFlow: true },
    { id: "smelt-cassiterite", displayName: "Cassiterite",       inputOreId: "cassiterite", inputQty: d(12), outputBarId: "cassiterite-bars", outputQty: d(1), durationMs: 90_000, iconFlow: true },
    { id: "smelt-cinnabar",    displayName: "Cinnabar",          inputOreId: "cinnabar",    inputQty: d(10), outputBarId: "cinnabar-bars",    outputQty: d(1), durationMs: 120_000, iconFlow: true },
    { id: "smelt-sulfur",      displayName: "Sulfur",            inputOreId: "sulfur",      inputQty: d(10), outputBarId: "sulfur-bars",      outputQty: d(1), durationMs: 120_000, iconFlow: true },
    { id: "smelt-ruby",        displayName: "Ruby",              inputOreId: "ruby",        inputQty: d(10), outputBarId: "ruby-bars",        outputQty: d(1), durationMs: 150_000, iconFlow: true },
    // 030: research-gated (gold-smelting / redstone-smelting) — hidden until researched.
    { id: "smelt-gold",        displayName: "Gold",              inputOreId: "gold",        inputQty: d(10), outputBarId: "gold-bars",        outputQty: d(1), durationMs: 150_000, iconFlow: true },
    { id: "smelt-redstone",    displayName: "Redstone",          inputOreId: "redstone",    inputQty: d(10), outputBarId: "redstone-bars",    outputQty: d(1), durationMs: 150_000, iconFlow: true },
  ],
  furnaceLevels: [
    { id: "basic",      displayName: "Basic Furnace",      queueCapacity: 1, speedFactor: d(1),   upgradeCost: d(0) },
    { id: "improved",   displayName: "Improved Furnace",   queueCapacity: 2, speedFactor: d(0.8), upgradeCost: d(500) },
    { id: "industrial", displayName: "Industrial Furnace", queueCapacity: 3, speedFactor: d(0.65), upgradeCost: d(5_000) },
  ],
  // 030: ordered = UI display order (data-model.md §1.3: EM, GS, DD, RS, NF).
  researchNodes: [
    {
      id: "efficient-mining",
      displayName: "Efficient Mining",
      description: "Sharper techniques pay off — every swing yields 25% more ore.",
      cost: d(25),
      prereqNodeIds: [],
      effect: { kind: "extractionBonus", multiplier: d(1.25) },
    },
    {
      id: "gold-smelting",
      displayName: "Gold Smelting",
      description: "Unlock the Gold furnace recipe — gold bars sell far above raw ore.",
      cost: d(50),
      prereqNodeIds: ["efficient-mining"],
      effect: { kind: "unlockRecipe", recipeId: "smelt-gold" },
    },
    {
      id: "deep-drilling",
      displayName: "Deep Drilling",
      description: "Reinforced shafts reach richer seams — extraction +50%.",
      cost: d(60),
      prereqNodeIds: ["efficient-mining"],
      effect: { kind: "extractionBonus", multiplier: d(1.5) },
    },
    {
      id: "redstone-smelting",
      displayName: "Redstone Smelting",
      description: "Unlock the Redstone furnace recipe — redstone bars for the late chain.",
      cost: d(80),
      prereqNodeIds: ["gold-smelting"],
      effect: { kind: "unlockRecipe", recipeId: "smelt-redstone" },
    },
    {
      id: "neutronium-forging",
      displayName: "Neutronium Forging",
      description: "Forge the Neutronium Pickaxe — the strongest tool the shaft has ever seen.",
      cost: d(150),
      prereqNodeIds: ["deep-drilling", "gold-smelting"],
      effect: { kind: "unlockToolTier", tierId: "neutronium" },
    },
  ],
};

// ============================================================================
// Human-readable threshold labels (019 — Equipment UI Polish, FR-006/FR-007).
// Single authoring point; ToolPanel reads these to display words in place of
// `H1/D1` codes. ponytail: 8 slots covers shipped tier max 7 + 1 headroom;
// add tier 9 here when the chain extends.
// ============================================================================

export const HARDNESS_LABELS: Record<number, string> = {
  1: "Soft",
  2: "Firm",
  3: "Hard",
  4: "Stony",
  5: "Rocky",
  6: "Dense",
  7: "Compact",
  8: "Adamant",
};

export const DENSITY_LABELS: Record<number, string> = {
  1: "Loose",
  2: "Packed",
  3: "Heavy",
  4: "Solid",
  5: "Cored",
  6: "Massive",
  7: "Leaden",
  8: "Plumb",
};

// ============================================================================
// Validation (contracts/mining-content.md §8 — 14 invariants total)
// ============================================================================

/** Return a list of human-readable invariant violations; empty list = valid. */
export function validateMiningContent(content: MiningContent): string[] {
  const problems: string[] = [];

  const pickaxeIds = new Set(content.pickaxes.map((p) => p.id));
  const mineIds = new Set(content.mines.map((m) => m.id));
  const nodeTypeIds = new Set(content.nodeTypes.map((n) => n.id));
  const oreTypeIds = new Set(content.oreTypes.map((o) => o.id));

  // (1) starter pickaxe id references a real tier
  if (!pickaxeIds.has(content.tuning.starterPickaxeId)) {
    problems.push(`tuning.starterPickaxeId "${content.tuning.starterPickaxeId}" not in pickaxes`);
  }
  // (2) starter mine id references a real mine
  if (!mineIds.has(content.tuning.starterMineId)) {
    problems.push(`tuning.starterMineId "${content.tuning.starterMineId}" not in mines`);
  }
  // (3) every SiteDef.nodeTypeId references a real node type
  for (const mine of content.mines) {
    if (!mine.summary?.richnessTier) {
      problems.push(`mines[${mine.id}].summary.richnessTier is required`);
    }
    if (!Array.isArray(mine.summary?.dominantOreIds) || mine.summary.dominantOreIds.length < 1) {
      problems.push(`mines[${mine.id}].summary.dominantOreIds must contain ≥ 1 ore id`);
    } else {
      for (const oreId of mine.summary.dominantOreIds) {
        if (!oreTypeIds.has(oreId)) {
          problems.push(`mines[${mine.id}].summary.dominantOreIds contains unknown ore "${oreId}"`);
        }
      }
    }
    if (mine.id !== content.tuning.starterMineId && !mine.unlockRule) {
      problems.push(`mines[${mine.id}] must declare an unlockRule`);
    }
    if (mine.unlockRule) {
      if (mine.unlockRule.kind === "pickaxe-tier" && !pickaxeIds.has(mine.unlockRule.threshold)) {
        problems.push(`mines[${mine.id}].unlockRule.threshold "${mine.unlockRule.threshold}" not in pickaxes`);
      }
      if (
        (mine.unlockRule.kind === "credits-earned" || mine.unlockRule.kind === "lifetime-extracted") &&
        mine.unlockRule.threshold.lte(0)
      ) {
        problems.push(`mines[${mine.id}].unlockRule.threshold must be > 0`);
      }
    }
    if (
      mine.tierBand.minPickaxeTier < 1 ||
      mine.tierBand.maxPickaxeTier < mine.tierBand.minPickaxeTier
    ) {
      problems.push(`mines[${mine.id}].tierBand is invalid`);
    }
    if (mine.refreshPolicy === "percent-of-value") {
      if (!mine.refreshPercent) {
        problems.push(`mines[${mine.id}] percent-of-value policy requires refreshPercent`);
      } else if (mine.refreshPercent.lt(0.25) || mine.refreshPercent.gt(0.3)) {
        problems.push(`mines[${mine.id}].refreshPercent must be within [0.25, 0.30]`);
      }
    }
    for (const site of mine.sites) {
      if (!nodeTypeIds.has(site.nodeTypeId)) {
        problems.push(
          `mines[${mine.id}].sites[${site.id}].nodeTypeId "${site.nodeTypeId}" not in nodeTypes`,
        );
      }
    }
  }
  // (4) yieldMin ≤ yieldMax per tier. 028 (FR-012): recipe/repairCost entries
  //      resolve + qty > 0; starter carries NO recipe; every non-starter has a
  //      recipe; durabilityMax/wearPerSwing > 0. (Old invariants (5) upgradeCost
  //      and (7) credit-cost monotonic/ratio REMOVED with the field — research R9.)
  for (const tier of content.pickaxes) {
    if (tier.yieldMin.gt(tier.yieldMax)) {
      problems.push(`pickaxes[${tier.id}] yieldMin > yieldMax`);
    }
    if (tier.tier < 1 || tier.maxHardnessTier < 1 || tier.maxDensityTier < 1) {
      problems.push(`pickaxes[${tier.id}] tier thresholds must be >= 1`);
    }
    if (!Number.isInteger(tier.hitsPerSwing) || tier.hitsPerSwing < 1) {
      problems.push(`pickaxes[${tier.id}].hitsPerSwing must be an integer >= 1`);
    }
    // FR-012 (1): the starter tier has NO craft recipe.
    if (!tier.prereqTierId && tier.recipe !== undefined) {
      problems.push(`pickaxes[${tier.id}] starter tier must not declare a recipe`);
    }
    // FR-012 (2): every non-starter tier has a recipe with ≥ 1 entry.
    if (tier.prereqTierId && (!tier.recipe || tier.recipe.length < 1)) {
      problems.push(`pickaxes[${tier.id}] non-starter tier requires a recipe with ≥ 1 entry`);
    }
    // FR-012 (3): every recipe/repairCost entry references a known ore channel
    //             with qty > 0.
    for (const [field, entries] of [
      ["recipe", tier.recipe ?? []],
      ["repairCost", tier.repairCost],
    ] as const) {
      for (const entry of entries) {
        if (!oreTypeIds.has(entry.oreId)) {
          problems.push(`pickaxes[${tier.id}].${field} oreId "${entry.oreId}" not in oreTypes`);
        }
        if (entry.qty.lte(0)) {
          problems.push(`pickaxes[${tier.id}].${field}[${entry.oreId}].qty must be > 0`);
        }
      }
    }
    // FR-012 (4): durability bounds.
    if (tier.durabilityMax.lte(0)) {
      problems.push(`pickaxes[${tier.id}].durabilityMax must be > 0`);
    }
    if (tier.wearPerSwing.lte(0)) {
      problems.push(`pickaxes[${tier.id}].wearPerSwing must be > 0`);
    }
  }
  // FR-012 (5): penalty knobs are bounded ratios ∈ (0, 1].
  if (!(content.tuning.wornThresholdFraction > 0) || content.tuning.wornThresholdFraction > 1) {
    problems.push(`tuning.wornThresholdFraction must be within (0, 1]`);
  }
  if (!(content.tuning.wornHitsFactor > 0) || content.tuning.wornHitsFactor > 1) {
    problems.push(`tuning.wornHitsFactor must be within (0, 1]`);
  }
  // hitsPerDensityTier tuning sanity
  if (!Number.isInteger(content.tuning.hitsPerDensityTier) || content.tuning.hitsPerDensityTier < 1) {
    problems.push(`tuning.hitsPerDensityTier must be an integer >= 1`);
  }
  // (16) backpack (023): starter capacity > 0; upgrade fields sane
  if (content.tuning.backpackStarterCapacity.lte(0)) {
    problems.push(`tuning.backpackStarterCapacity must be > 0`);
  }
  for (const upg of content.backpackUpgrades) {
    if (upg.capacityDelta.lte(0)) problems.push(`backpackUpgrades[${upg.id}].capacityDelta must be > 0`);
    if (upg.baseCost.lte(0)) problems.push(`backpackUpgrades[${upg.id}].baseCost must be > 0`);
    if (upg.costGrowth <= 1) problems.push(`backpackUpgrades[${upg.id}].costGrowth must be > 1`);
    if (upg.maxLevel < 1) problems.push(`backpackUpgrades[${upg.id}].maxLevel must be >= 1`);
  }
  // (17) FR-011: top pickaxe yieldMax ≤ max achievable capacity — otherwise the
  //      player can fill the backpack and never bank another ore.
  const topYieldMax = content.pickaxes.reduce((m, p) => (p.yieldMax.gt(m) ? p.yieldMax : m), d(0));
  const maxCapacity = content.backpackUpgrades.reduce(
    (cap, u) => cap.add(u.capacityDelta.mul(u.maxLevel)),
    content.tuning.backpackStarterCapacity,
  );
  if (topYieldMax.gt(maxCapacity)) {
    problems.push(
      `top pickaxe yieldMax ${topYieldMax} exceeds max achievable backpack capacity ${maxCapacity} (FR-011)`,
    );
  }
  // (6) tier chain is linear: exactly one starter (prereq undefined), the rest
  //     form a single chain via prereqTierId, no cycles, no orphans.
  const starters = content.pickaxes.filter((t) => t.prereqTierId === undefined);
  if (starters.length !== 1) {
    problems.push(`exactly one starter tier required (got ${starters.length})`);
  }
  const chain: PickaxeTier[] = [];
  if (starters.length === 1) {
    const seen = new Set<string>();
    let cur: PickaxeTier | undefined = starters[0];
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.push(cur);
      cur = content.pickaxes.find((t) => t.prereqTierId === cur!.id);
    }
    if (cur) problems.push(`cycle detected in pickaxe chain at "${cur.id}"`);
    if (chain.length !== content.pickaxes.length) {
      const missing = content.pickaxes.filter((t) => !seen.has(t.id)).map((t) => t.id);
      problems.push(`orphan pickaxe tiers not in chain: ${missing.join(",")}`);
    }
  }
  // (7) [REMOVED in 028 — was: adjacent upgradeCosts monotonic + ratio ≥ 4 (SC-007);
  //      credit purchase is gone, the field no longer exists. Research R9.]
  // (8) [REMOVED in v6 — was: every SiteDef.startingRemaining > 0; subsumed by validator 13.]

  // (9) at least one OreType authored
  if (content.oreTypes.length < 1) {
    problems.push(`oreTypes must contain ≥ 1 entry (got 0)`);
  }
  // (10) OreType id uniqueness
  if (oreTypeIds.size !== content.oreTypes.length) {
    problems.push(`oreTypes contains duplicate ids`);
  }
  // (11) OreType price bounds well-formed
  for (const ore of content.oreTypes) {
    if (ore.sellPriceMin.lte(0)) {
      problems.push(`oreTypes[${ore.id}].sellPriceMin must be > 0`);
    }
    if (ore.sellPriceMin.gt(ore.sellPriceMax)) {
      problems.push(`oreTypes[${ore.id}].sellPriceMin > sellPriceMax`);
    }
    if (ore.hardnessTier < 1 || ore.densityTier < 1 || ore.earliestPickaxeTier < 1) {
      problems.push(`oreTypes[${ore.id}] threshold tiers must be >= 1`);
    }
  }
  // 026: exactly 49 GTNH material channels — the distinct materials of the 17
  // base Overworld veins' slot cells (derivation: specs/026-gtnh-vein-rework/
  // data-model.md §1; FR-006). Was "exactly 15" for the fantasy universe.
  if (content.oreTypes.length !== 49) {
    problems.push(`oreTypes must contain exactly 49 entries (got ${content.oreTypes.length})`);
  }
  // (12) NodeTypeDef.veins: non-empty set (spec edge case: empty vein set is
  //      rejected), vein ids unique within the node type (025 / data-model §5.7–8).
  for (const node of content.nodeTypes) {
    if (node.veins.length < 1) {
      problems.push(`nodeTypes[${node.id}].veins must contain ≥ 1 vein (empty vein set rejected)`);
    }
    const veinIdSet = new Set<string>();
    for (const vein of node.veins) {
      if (veinIdSet.has(vein.id)) {
        problems.push(`nodeTypes[${node.id}].veins contains duplicate id "${vein.id}"`);
      }
      veinIdSet.add(vein.id);
      // (13) vein invariants (025 / data-model §5.1–6): spawnWeight > 0;
      //      ≥ 1 material with ≥ 1 primary; material ids resolve; bands
      //      well-formed; sporadic rareFreq ∈ (0,100] and sporadic-only.
      if (!(vein.spawnWeight > 0)) {
        problems.push(`nodeTypes[${node.id}].veins[${vein.id}].spawnWeight must be > 0`);
      }
      if (vein.materials.length < 1) {
        problems.push(`nodeTypes[${node.id}].veins[${vein.id}].materials must contain ≥ 1 entry`);
      }
      let primaries = 0;
      for (const mat of vein.materials) {
        if (!oreTypeIds.has(mat.oreId)) {
          problems.push(`nodeTypes[${node.id}].veins[${vein.id}].materials oreId "${mat.oreId}" not in oreTypes`);
        }
        if (mat.slot === "primary") primaries++;
        if (mat.slot === "sporadic") {
          if (mat.rareFreq === undefined || !(mat.rareFreq > 0) || mat.rareFreq > 100) {
            problems.push(
              `nodeTypes[${node.id}].veins[${vein.id}].materials[${mat.oreId}] sporadic rareFreq must be present and within (0, 100]`,
            );
          }
        } else if (mat.rareFreq !== undefined) {
          problems.push(
            `nodeTypes[${node.id}].veins[${vein.id}].materials[${mat.oreId}] rareFreq is allowed on sporadic materials only`,
          );
        }
        if (mat.startMin.lte(0)) {
          problems.push(`nodeTypes[${node.id}].veins[${vein.id}].materials[${mat.oreId}].startMin must be > 0`);
        }
        if (mat.startMin.gt(mat.startMax)) {
          problems.push(`nodeTypes[${node.id}].veins[${vein.id}].materials[${mat.oreId}].startMin > startMax`);
        }
      }
      if (primaries < 1) {
        problems.push(`nodeTypes[${node.id}].veins[${vein.id}] must contain ≥ 1 primary material`);
      }
    }
  }
  // (14) MarketTuning sanity
  if (!Number.isFinite(content.marketTuning.tickIntervalMs) || content.marketTuning.tickIntervalMs <= 0) {
    problems.push(`marketTuning.tickIntervalMs must be > 0`);
  }
  if (typeof content.marketTuning.seedSalt !== "string" || content.marketTuning.seedSalt.length === 0) {
    problems.push(`marketTuning.seedSalt must be a non-empty string`);
  }
  // (15) autoMiners: costs > 0, linear chain, 021 fields valid
  if (content.autoMiners.length < 1) {
    problems.push(`autoMiners must contain ≥ 1 entry`);
  }
  const autoMinerIds = new Set(content.autoMiners.map((a) => a.id));
  for (const tier of content.autoMiners) {
    if (tier.cost.lte(0)) problems.push(`autoMiners[${tier.id}].cost must be > 0`);
    if (tier.swingIntervalMs <= 0) problems.push(`autoMiners[${tier.id}].swingIntervalMs must be > 0`);
    if (!pickaxeIds.has(tier.pickaxeId)) problems.push(`autoMiners[${tier.id}].pickaxeId "${tier.pickaxeId}" not found in pickaxes`);
    if (tier.prereqTierId && !autoMinerIds.has(tier.prereqTierId)) {
      problems.push(`autoMiners[${tier.id}].prereqTierId "${tier.prereqTierId}" not in autoMiners`);
    }
    // 024: robot backpack capacity sane; backpack upgrades carry a Decimal gain.
    if (tier.baseBackpackCapacity.lte(0)) problems.push(`autoMiners[${tier.id}].baseBackpackCapacity must be > 0`);
    for (const upg of tier.upgrades) {
      if (upg.costGrowth <= 1) problems.push(`autoMiners[${tier.id}].upgrades[${upg.id}].costGrowth must be > 1`);
      if (upg.maxLevel < 1) problems.push(`autoMiners[${tier.id}].upgrades[${upg.id}].maxLevel must be >= 1`);
      if (upg.upgradeType === "backpack" && (!upg.capacityPerLevel || upg.capacityPerLevel.lte(0))) {
        problems.push(`autoMiners[${tier.id}].upgrades[${upg.id}].capacityPerLevel must be present and > 0 for upgradeType "backpack"`);
      }
    }
  }

  // 029 — smelting (data-model §4 invariants 1–4).
  const barIds = new Set(content.bars.map((b) => b.id));
  if (content.bars.length < 1) problems.push(`bars must contain ≥ 1 entry`);
  for (const bar of content.bars) {
    if (!/^[a-z][a-z0-9-]*$/.test(bar.id)) problems.push(`bars[${bar.id}].id must be lowercase kebab`);
    if (bar.sellPrice.lte(0)) problems.push(`bars[${bar.id}].sellPrice must be > 0`);
  }
  if (barIds.size !== content.bars.length) problems.push(`bars ids must be unique`);

  if (content.smeltRecipes.length < 1) problems.push(`smeltRecipes must contain ≥ 1 entry`);
  const recipeIds = new Set(content.smeltRecipes.map((r) => r.id));
  for (const recipe of content.smeltRecipes) {
    if (!/^[a-z][a-z0-9-]*$/.test(recipe.id)) problems.push(`smeltRecipes[${recipe.id}].id must be lowercase kebab`);
    if (!oreTypeIds.has(recipe.inputOreId)) problems.push(`smeltRecipes[${recipe.id}].inputOreId "${recipe.inputOreId}" not found in oreTypes`);
    if (!barIds.has(recipe.outputBarId)) problems.push(`smeltRecipes[${recipe.id}].outputBarId "${recipe.outputBarId}" not found in bars`);
    if (recipe.inputQty.lte(0)) problems.push(`smeltRecipes[${recipe.id}].inputQty must be > 0`);
    if (recipe.outputQty.lte(0)) problems.push(`smeltRecipes[${recipe.id}].outputQty must be > 0`);
    if (!Number.isFinite(recipe.durationMs) || recipe.durationMs <= 0) problems.push(`smeltRecipes[${recipe.id}].durationMs must be > 0 finite`);
    // SC-003 (research R9): the bar must out-earn the ore at its band MAX —
    // the strongest ore-side case, so smelting is never value-destructive.
    const ore = content.oreTypes.find((o) => o.id === recipe.inputOreId);
    const bar = content.bars.find((b) => b.id === recipe.outputBarId);
    if (ore && bar && bar.sellPrice.mul(recipe.outputQty).lte(recipe.inputQty.mul(ore.sellPriceMax))) {
      problems.push(`smeltRecipes[${recipe.id}]: SC-003 margin violated (bar value ≤ ore value at band max)`);
    }
  }
  if (recipeIds.size !== content.smeltRecipes.length) problems.push(`smeltRecipes ids must be unique`);

  if (content.furnaceLevels.length < 1) problems.push(`furnaceLevels must contain ≥ 1 entry`);
  const levelIds = new Set(content.furnaceLevels.map((l) => l.id));
  for (const [i, rung] of content.furnaceLevels.entries()) {
    if (rung.upgradeCost.lt(0)) problems.push(`furnaceLevels[${rung.id}].upgradeCost must be ≥ 0`);
    if (i === 0 && rung.upgradeCost.gt(0)) problems.push(`furnaceLevels[0].upgradeCost must be 0`);
    if (i > 0 && rung.upgradeCost.lte(0)) problems.push(`furnaceLevels[${rung.id}].upgradeCost must be > 0`);
    if (i > 0 && rung.upgradeCost.lt(content.furnaceLevels[i - 1].upgradeCost)) {
      problems.push(`furnaceLevels[${rung.id}].upgradeCost must ascend`);
    }
    if (!Number.isInteger(rung.queueCapacity) || rung.queueCapacity < 1) {
      problems.push(`furnaceLevels[${rung.id}].queueCapacity must be an integer ≥ 1`);
    }
    if (rung.speedFactor.lte(0) || rung.speedFactor.gt(1)) {
      problems.push(`furnaceLevels[${rung.id}].speedFactor must be in (0, 1]`);
    }
  }
  if (levelIds.size !== content.furnaceLevels.length) problems.push(`furnaceLevels ids must be unique`);

  // 030 — research tree (data-model §1.4 invariants 1–7).
  const researchNodeIds = new Set(content.researchNodes.map((n) => n.id));
  if (researchNodeIds.size !== content.researchNodes.length) {
    problems.push(`researchNodes contains duplicate ids`);
  }
  for (const node of content.researchNodes) {
    // (1) lowercase kebab id.
    if (!/^[a-z][a-z0-9-]*$/.test(node.id)) {
      problems.push(`researchNodes[${node.id}].id must be lowercase kebab`);
    }
    // (2) cost > 0 (FR-012).
    if (node.cost.lte(0)) problems.push(`researchNodes[${node.id}].cost must be > 0`);
    // (3) prereq refs resolve; no self-prerequisite.
    for (const prereqId of node.prereqNodeIds) {
      if (prereqId === node.id) {
        problems.push(`researchNodes[${node.id}] must not list itself as a prerequisite`);
      } else if (!researchNodeIds.has(prereqId)) {
        problems.push(`researchNodes[${node.id}].prereqNodeIds "${prereqId}" not a declared node`);
      }
    }
    // (5) effect refs resolve to existing tools / recipes.
    if (node.effect.kind === "unlockToolTier" && !pickaxeIds.has(node.effect.tierId)) {
      problems.push(`researchNodes[${node.id}].effect.tierId "${node.effect.tierId}" not in pickaxes`);
    }
    if (node.effect.kind === "unlockRecipe" && !recipeIds.has(node.effect.recipeId)) {
      problems.push(`researchNodes[${node.id}].effect.recipeId "${node.effect.recipeId}" not in smeltRecipes`);
    }
    // (6) extraction bonus multiplier > 0.
    if (node.effect.kind === "extractionBonus" && node.effect.multiplier.lte(0)) {
      problems.push(`researchNodes[${node.id}].effect.multiplier must be > 0`);
    }
  }
  // (4) the prerequisite graph is acyclic (DFS — a cycle fails loudly at load).
  {
    const GRAY = 1, BLACK = 2;
    const color = new Map<string, number>();
    const visit = (id: string): boolean => {
      if (color.get(id) === GRAY) return false; // cycle
      if (color.get(id) === BLACK) return true;
      color.set(id, GRAY);
      const node = content.researchNodes.find((n) => n.id === id);
      if (!node) return true; // unresolved refs already reported in (3)
      for (const prereqId of node.prereqNodeIds) {
        if (!visit(prereqId)) return false;
      }
      color.set(id, BLACK);
      return true;
    };
    for (const n of content.researchNodes) {
      if (!visit(n.id)) {
        problems.push(`researchNodes prerequisite graph contains a cycle`);
        break;
      }
    }
  }
  // (7) conversion bundle values > 0.
  if (content.tuning.researchConversion.creditsCost.lte(0)) {
    problems.push(`tuning.researchConversion.creditsCost must be > 0`);
  }
  if (content.tuning.researchConversion.pointsGain.lte(0)) {
    problems.push(`tuning.researchConversion.pointsGain must be > 0`);
  }

  return problems;
}

// Inline validation at module load — surfaces typos before they ship.
const __problems = validateMiningContent(miningContent);
if (__problems.length > 0) {
  const message = `Invalid mining content:\n - ${__problems.join("\n - ")}`;
  const isDev = (import.meta as { env?: { DEV?: boolean } }).env?.DEV ?? false;
  if (isDev) throw new Error(message);
  else console.error(`[content] ${message}`);
}
