/**
 * Authored mining content (Constitution II + XI) — v6.
 *
 * Adding a new pickaxe tier, mine, node type, or yield channel is a data-only
 * edit in this file (or a sibling content file Tier 1+ may introduce). The
 * engine consumes this content via generic handlers keyed by `OreType.id`;
 * per-channel or per-resource bespoke engine branches are FORBIDDEN.
 *
 * v6 changes vs v5: `OreType[]` is the new universe of channels (FR-001);
 * `NodeTypeDef.regenMix` is per-channel starting/regen bounds (FR-004 / R6);
 * `MarketTuning` parameterises `settleMarket` (FR-003). The v5
 * `tuning.sellPrice` field is GONE — replaced by `OreType.sellPriceMin/Max`
 * driving `state.market.prices` (R4 — same engine data path between P1 and P3).
 * `SiteDef.startingRemaining` is also gone — first-init draws from the same
 * `regenMix` bounds the regen does (R6 — single source of truth).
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
  /** Default starter pickaxe id (must match a `PickaxeTier.id`). */
  starterPickaxeId: string;
  /** Default active mine id (must match a `MineDef.id`). */
  starterMineId: string;
  /** Multiplier: hits to break a block = ore.densityTier × hitsPerDensityTier (020). */
  hitsPerDensityTier: number;
  /** Backpack carry capacity for a fresh player (023). Must be > 0. */
  backpackStarterCapacity: Decimal;
}

/**
 * A single ore channel the game knows about (NEW in v6 — the universe of
 * channels). Used as the key in every per-channel map (`inventory`,
 * `site.remaining`, `market.prices`, `regenMix`). MVP authors three; adding
 * a fourth is one entry here + one entry on the relevant `NodeTypeDef.regenMix`.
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
  //     from `nodeType.regenMix` (R6 — single source of truth).
}

/** Declarative template a `SiteDef` instantiates. v6: gains `regenMix`. */
export interface NodeTypeDef {
  id: string;
  displayName: string;
  /** Per-channel regeneration bounds (NEW in v6). Keys MUST be a subset of
   *  `content.oreTypes[*].id` (validator 12). On first init AND every regen,
   *  each channel's starting amount is drawn inclusively in
   *  `[startMin, startMax]` from the seeded PRNG. The set of keys defines
   *  what channels this node type *can* yield — a channel absent from
   *  `regenMix` is absent from this site's `remaining`. */
  regenMix: Record<string, { startMin: Decimal; startMax: Decimal }>;
}

/** One rung of the pickaxe upgrade ladder. Chain is by `prereqTierId`. */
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
  /** Cost in credits to buy this tier. Absent for the starter tier. */
  upgradeCost?: Decimal;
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
}

// ============================================================================
// v6 MVP authored content (contracts/mining-content.md §3–7)
//
// P1 ships collapsed-range prices (sellPriceMin === sellPriceMax) → static
// per-tick prices. P3 widens the ranges (see T036) to enable dynamic prices.
// Same engine data path; the flip is content-only (R4).
//
// `regenMix` midpoints (60 + 40 + 25 = 125) keep the rusty pickaxe (1–2
// yield avg 1.5) inside the SC-004 50–100 swing depletion band: 125 / 1.5
// ≈ 83 swings. (Edges: best-case Σ = 70 → 47 swings; worst Σ = 180 → 120
// swings — both plausibly out-of-band, so the empirical test fixes a seed
// rather than asserting a band statistic.)
// ============================================================================

export const miningContent: MiningContent = {
  tuning: {
    starterPickaxeId: "rusty",
    starterMineId: "abandoned-mine",
    hitsPerDensityTier: 3,
    // 023: ~60–80 rusty swings to fill (vein ≈ 125 ore, avg yield 1.5).
    backpackStarterCapacity: d(100),
  },
  oreTypes: [
    { id: "copper",    displayName: "Copper",    sellPriceMin: d(0.5), sellPriceMax: d(1),   hardnessTier: 1, densityTier: 1, earliestPickaxeTier: 1 },
    { id: "tin",       displayName: "Tin",       sellPriceMin: d(1),   sellPriceMax: d(2),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "iron-ore",  displayName: "Iron",      sellPriceMin: d(3),   sellPriceMax: d(5),   hardnessTier: 2, densityTier: 2, earliestPickaxeTier: 1 },
    { id: "silver",    displayName: "Silver",    sellPriceMin: d(5),   sellPriceMax: d(8),   hardnessTier: 4, densityTier: 3, earliestPickaxeTier: 3 },
    { id: "gold",      displayName: "Gold",      sellPriceMin: d(7),   sellPriceMax: d(12),  hardnessTier: 4, densityTier: 4, earliestPickaxeTier: 3 },
    { id: "titanium",  displayName: "Titanium",  sellPriceMin: d(10),  sellPriceMax: d(16),  hardnessTier: 5, densityTier: 4, earliestPickaxeTier: 4 },
    { id: "platinum",  displayName: "Platinum",  sellPriceMin: d(25),  sellPriceMax: d(40),  hardnessTier: 5, densityTier: 5, earliestPickaxeTier: 4 },
    { id: "obsidian",  displayName: "Obsidian",  sellPriceMin: d(40),  sellPriceMax: d(65),  hardnessTier: 6, densityTier: 5, earliestPickaxeTier: 5 },
    { id: "uranium",   displayName: "Uranium",   sellPriceMin: d(60),  sellPriceMax: d(95),  hardnessTier: 6, densityTier: 6, earliestPickaxeTier: 5 },
    { id: "palladium", displayName: "Palladium", sellPriceMin: d(85),  sellPriceMax: d(130), hardnessTier: 7, densityTier: 6, earliestPickaxeTier: 6 },
    { id: "iridium",   displayName: "Iridium",   sellPriceMin: d(150), sellPriceMax: d(230), hardnessTier: 7, densityTier: 7, earliestPickaxeTier: 6 },
    { id: "osmium",    displayName: "Osmium",    sellPriceMin: d(200), sellPriceMax: d(300), hardnessTier: 8, densityTier: 7, earliestPickaxeTier: 7 },
    { id: "mythril",   displayName: "Mythril",   sellPriceMin: d(270), sellPriceMax: d(400), hardnessTier: 8, densityTier: 8, earliestPickaxeTier: 7 },
    { id: "adamantite",displayName: "Adamantite",sellPriceMin: d(350), sellPriceMax: d(520), hardnessTier: 8, densityTier: 8, earliestPickaxeTier: 7 },
    { id: "voidstone", displayName: "Voidstone", sellPriceMin: d(480), sellPriceMax: d(720), hardnessTier: 8, densityTier: 8, earliestPickaxeTier: 7 },
  ],
  mines: [
    {
      id: "abandoned-mine",
      displayName: "Crumbling Quarry",
      sites: [{ id: "depleted-ore-vein", nodeTypeId: "ore-vein" }],
      summary: { richnessTier: "Surface", dominantOreIds: ["copper", "tin", "iron-ore"] },
      tierBand: { minPickaxeTier: 1, maxPickaxeTier: 2 },
      refreshPolicy: "free-unlimited",
    },
    {
      id: "fractured-depths",
      displayName: "Iron Hollow",
      sites: [{ id: "fractured-vein", nodeTypeId: "deep-ore-vein" }],
      unlockRule: { kind: "credits-earned", threshold: d(10) },
      summary: { richnessTier: "Rich", dominantOreIds: ["iron-ore", "silver", "gold"], unlockHint: "Earn 10 cr to unlock" },
      tierBand: { minPickaxeTier: 2, maxPickaxeTier: 4 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.25),
    },
    {
      id: "molten-chasm",
      displayName: "Molten Chasm",
      sites: [{ id: "molten-vein", nodeTypeId: "abyssal-ore-vein" }],
      unlockRule: { kind: "pickaxe-tier", threshold: "steel" },
      summary: { richnessTier: "Deep Rich", dominantOreIds: ["platinum", "obsidian", "uranium"], unlockHint: "Own a steel pickaxe to unlock" },
      tierBand: { minPickaxeTier: 3, maxPickaxeTier: 6 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.28),
    },
    {
      id: "astral-rift",
      displayName: "Astral Rift",
      sites: [{ id: "astral-vein", nodeTypeId: "astral-ore-vein" }],
      unlockRule: { kind: "pickaxe-tier", threshold: "diamond" },
      summary: { richnessTier: "Mythic", dominantOreIds: ["iridium", "mythril", "voidstone"], unlockHint: "Own a diamond pickaxe to unlock" },
      tierBand: { minPickaxeTier: 5, maxPickaxeTier: 7 },
      refreshPolicy: "percent-of-value",
      refreshPercent: d(0.3),
    },
  ],
  nodeTypes: [
    {
      id: "ore-vein",
      displayName: "Shallow Vein",
      regenMix: {
        copper: { startMin: d(55), startMax: d(90) },
        tin: { startMin: d(35), startMax: d(70) },
        "iron-ore": { startMin: d(15), startMax: d(30) },
      },
    },
    {
      id: "deep-ore-vein",
      displayName: "Iron Vein",
      regenMix: {
        tin: { startMin: d(20), startMax: d(40) },
        "iron-ore": { startMin: d(40), startMax: d(65) },
        silver: { startMin: d(24), startMax: d(48) },
        gold: { startMin: d(18), startMax: d(36) },
        titanium: { startMin: d(12), startMax: d(28) },
      },
    },
    {
      id: "abyssal-ore-vein",
      displayName: "Abyssal Vein",
      regenMix: {
        "iron-ore": { startMin: d(22), startMax: d(40) },
        gold: { startMin: d(18), startMax: d(32) },
        platinum: { startMin: d(20), startMax: d(38) },
        obsidian: { startMin: d(14), startMax: d(28) },
        uranium: { startMin: d(12), startMax: d(24) },
        palladium: { startMin: d(8), startMax: d(18) },
      },
    },
    {
      id: "astral-ore-vein",
      displayName: "Astral Ore Vein",
      regenMix: {
        uranium: { startMin: d(12), startMax: d(20) },
        palladium: { startMin: d(12), startMax: d(20) },
        iridium: { startMin: d(12), startMax: d(22) },
        osmium: { startMin: d(10), startMax: d(20) },
        mythril: { startMin: d(10), startMax: d(18) },
        adamantite: { startMin: d(8), startMax: d(16) },
        voidstone: { startMin: d(6), startMax: d(14) },
      },
    },
  ],
  pickaxes: [
    { id: "rusty", displayName: "Rusty Pickaxe", tier: 1, maxHardnessTier: 2, maxDensityTier: 2, yieldMin: d(1), yieldMax: d(2), hitsPerSwing: 1 },
    {
      id: "iron",
      displayName: "Iron Pickaxe",
      tier: 2,
      maxHardnessTier: 3,
      maxDensityTier: 3,
      yieldMin: d(3),
      yieldMax: d(5),
      hitsPerSwing: 2,
      upgradeCost: d(15),
      prereqTierId: "rusty",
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
      upgradeCost: d(300),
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
      upgradeCost: d(4000),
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
      upgradeCost: d(60000),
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
      upgradeCost: d(1000000),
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
      upgradeCost: d(20000000),
      prereqTierId: "plasma",
    },
  ],
  marketTuning: {
    tickIntervalMs: 1_800_000, // 30 min, FR-003
    seedSalt: "v6-market",
  },
  autoMiners: [
    {
      id: "crawler", displayName: "Crawler Drone", swingIntervalMs: 10_000, pickaxeId: "rusty",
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
  // (4) yieldMin ≤ yieldMax per tier; (5) upgradeCost > 0 when present
  for (const tier of content.pickaxes) {
    if (tier.yieldMin.gt(tier.yieldMax)) {
      problems.push(`pickaxes[${tier.id}] yieldMin > yieldMax`);
    }
    if (tier.upgradeCost && tier.upgradeCost.lte(0)) {
      problems.push(`pickaxes[${tier.id}].upgradeCost must be > 0 when present`);
    }
    if (tier.tier < 1 || tier.maxHardnessTier < 1 || tier.maxDensityTier < 1) {
      problems.push(`pickaxes[${tier.id}] tier thresholds must be >= 1`);
    }
    if (!Number.isInteger(tier.hitsPerSwing) || tier.hitsPerSwing < 1) {
      problems.push(`pickaxes[${tier.id}].hitsPerSwing must be an integer >= 1`);
    }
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
  // (7) adjacent upgradeCosts monotonic increasing with ratio >= 4 (SC-007).
  for (let i = 1; i < chain.length; i++) {
    const prev = chain[i - 1];
    const curr = chain[i];
    if (prev.upgradeCost && curr.upgradeCost) {
      if (curr.upgradeCost.lte(prev.upgradeCost)) {
        problems.push(
          `pickaxes[${curr.id}].upgradeCost must exceed pickaxes[${prev.id}].upgradeCost (monotone)`,
        );
      }
      const ratio = curr.upgradeCost.div(prev.upgradeCost).toNumber();
      if (ratio < 4) {
        problems.push(
          `cost ratio ${prev.id}→${curr.id} = ${ratio} is below 4.0 (SC-007)`,
        );
      }
    }
  }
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
  if (content.oreTypes.length !== 15) {
    problems.push(`oreTypes must contain exactly 15 entries (got ${content.oreTypes.length})`);
  }
  // (12) NodeType.regenMix keys reference real ore ids
  for (const node of content.nodeTypes) {
    for (const oreId of Object.keys(node.regenMix)) {
      if (!oreTypeIds.has(oreId)) {
        problems.push(`nodeTypes[${node.id}].regenMix key "${oreId}" not in oreTypes`);
      }
    }
    // (13) NodeType.regenMix bounds well-formed
    for (const [oreId, bounds] of Object.entries(node.regenMix)) {
      if (bounds.startMin.lte(0)) {
        problems.push(`nodeTypes[${node.id}].regenMix[${oreId}].startMin must be > 0`);
      }
      if (bounds.startMin.gt(bounds.startMax)) {
        problems.push(`nodeTypes[${node.id}].regenMix[${oreId}].startMin > startMax`);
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
