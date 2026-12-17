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
  /** INTERNAL ONLY — never rendered (FR-011: vein identity is hidden). */
  displayName: string;
  /** Relative spawn weight for the vein-pick draw; > 0 (validated). Scaled
   *  from GTNH per-vein `weight` (docs §1) — bounded tuning ratio. */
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
  /** The shaft's hosted vein set (025). ≥ 1 vein (validated); authored ≥ 2
   *  per shaft is a US3 test constraint, not a validator rule. Every fresh
   *  deposit selects one vein by `spawnWeight` through the seeded PRNG and
   *  draws its materials per slot semantics (contracts/vein-generation.md). */
  veins: VeinDef[];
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
// 025: starter-shaft vein deposit totals (Σ midpoints of always-present
// materials, spawn-weight averaged ≈ 134) keep the rusty pickaxe inside the
// SC-004 50–100 swing depletion band, matching the pre-025 ~125-ore pacing
// (FR-006). Per-vein derivation lives in the docs §5 adaptation notes.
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
  // 025 vein content — every spawnWeight / material band / rareFreq traces to
  // docs/gtnh-2.9.3-ore-reference.md (§1 vein table / §5 adaptation notes).
  // Authoring constraints (data-model §1.2): per-vein deposit total (Σ
  // midpoints of always-present materials) stays within the shaft's depletion
  // band (starter ~125 ore, FR-006 pacing); primary ≈ 55–75% of the vein
  // total; sporadic rareFreq ≤ 25 (SC-002). Per-shaft material union === the
  // pre-025 regenMix key set (FR-011: the UI ore-row surface is unchanged).
  nodeTypes: [
    {
      id: "ore-vein",
      displayName: "Shallow Vein",
      veins: [
        {
          id: "surface-copper",
          displayName: "Surface Copper Body", // internal only (FR-011)
          spawnWeight: 8,
          materials: [
            { oreId: "copper", slot: "primary", startMin: d(70), startMax: d(100) },
            { oreId: "iron-ore", slot: "secondary", startMin: d(18), startMax: d(34) },
            { oreId: "tin", slot: "in-between", startMin: d(12), startMax: d(24) },
          ],
        },
        {
          id: "surface-tin",
          displayName: "Surface Tin Body",
          spawnWeight: 5,
          materials: [
            { oreId: "tin", slot: "primary", startMin: d(55), startMax: d(85) },
            { oreId: "copper", slot: "secondary", startMin: d(24), startMax: d(42) },
            { oreId: "iron-ore", slot: "in-between", startMin: d(10), startMax: d(20) },
          ],
        },
        {
          id: "surface-iron",
          displayName: "Surface Iron Body",
          spawnWeight: 6,
          materials: [
            { oreId: "iron-ore", slot: "primary", startMin: d(70), startMax: d(110) },
            { oreId: "copper", slot: "secondary", startMin: d(30), startMax: d(54) },
            { oreId: "tin", slot: "in-between", startMin: d(16), startMax: d(30) },
          ],
        },
      ],
    },
    {
      id: "deep-ore-vein",
      displayName: "Iron Vein",
      veins: [
        {
          id: "hollow-iron",
          displayName: "Hollow Magnetite Body",
          spawnWeight: 8,
          materials: [
            { oreId: "iron-ore", slot: "primary", startMin: d(70), startMax: d(110) },
            { oreId: "tin", slot: "secondary", startMin: d(32), startMax: d(52) },
            { oreId: "silver", slot: "in-between", startMin: d(14), startMax: d(26) },
            { oreId: "gold", slot: "sporadic", startMin: d(8), startMax: d(16), rareFreq: 15 },
          ],
        },
        {
          id: "hollow-tin",
          displayName: "Hollow Tin Body",
          spawnWeight: 5,
          materials: [
            { oreId: "tin", slot: "primary", startMin: d(62), startMax: d(94) },
            { oreId: "iron-ore", slot: "secondary", startMin: d(36), startMax: d(56) },
            { oreId: "gold", slot: "in-between", startMin: d(10), startMax: d(20) },
            { oreId: "titanium", slot: "sporadic", startMin: d(5), startMax: d(11), rareFreq: 10 },
          ],
        },
        {
          id: "hollow-silver",
          displayName: "Hollow Silver-Gold Body",
          spawnWeight: 4,
          materials: [
            { oreId: "silver", slot: "primary", startMin: d(26), startMax: d(44) },
            { oreId: "iron-ore", slot: "secondary", startMin: d(40), startMax: d(64) },
            { oreId: "tin", slot: "in-between", startMin: d(22), startMax: d(38) },
            { oreId: "gold", slot: "sporadic", startMin: d(10), startMax: d(18), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "abyssal-ore-vein",
      displayName: "Abyssal Vein",
      veins: [
        {
          id: "abyssal-platinum",
          displayName: "Abyssal Platinum Body",
          spawnWeight: 6,
          materials: [
            { oreId: "platinum", slot: "primary", startMin: d(50), startMax: d(82) },
            { oreId: "uranium", slot: "secondary", startMin: d(24), startMax: d(40) },
            { oreId: "gold", slot: "in-between", startMin: d(18), startMax: d(34) },
            { oreId: "obsidian", slot: "sporadic", startMin: d(8), startMax: d(16), rareFreq: 25 },
          ],
        },
        {
          id: "abyssal-iron-uranium",
          displayName: "Abyssal Iron-Uranium Body",
          spawnWeight: 5,
          materials: [
            { oreId: "iron-ore", slot: "primary", startMin: d(70), startMax: d(110) },
            { oreId: "uranium", slot: "secondary", startMin: d(30), startMax: d(50) },
            { oreId: "platinum", slot: "in-between", startMin: d(16), startMax: d(30) },
            { oreId: "palladium", slot: "sporadic", startMin: d(6), startMax: d(12), rareFreq: 15 },
          ],
        },
        {
          id: "abyssal-obsidian",
          displayName: "Abyssal Obsidian Body",
          spawnWeight: 4,
          materials: [
            { oreId: "obsidian", slot: "primary", startMin: d(40), startMax: d(66) },
            { oreId: "uranium", slot: "secondary", startMin: d(28), startMax: d(46) },
            { oreId: "gold", slot: "in-between", startMin: d(14), startMax: d(28) },
            { oreId: "platinum", slot: "sporadic", startMin: d(8), startMax: d(16), rareFreq: 20 },
          ],
        },
      ],
    },
    {
      id: "astral-ore-vein",
      displayName: "Astral Ore Vein",
      veins: [
        {
          id: "astral-naquadah",
          displayName: "Astral Iridium Body",
          spawnWeight: 5,
          materials: [
            { oreId: "iridium", slot: "primary", startMin: d(40), startMax: d(64) },
            { oreId: "osmium", slot: "secondary", startMin: d(20), startMax: d(36) },
            { oreId: "mythril", slot: "in-between", startMin: d(16), startMax: d(30) },
            { oreId: "voidstone", slot: "sporadic", startMin: d(8), startMax: d(16), rareFreq: 15 },
          ],
        },
        {
          id: "astral-heavy",
          displayName: "Astral Heavy Body",
          spawnWeight: 4,
          materials: [
            { oreId: "osmium", slot: "primary", startMin: d(36), startMax: d(60) },
            { oreId: "iridium", slot: "secondary", startMin: d(24), startMax: d(40) },
            { oreId: "adamantite", slot: "in-between", startMin: d(14), startMax: d(26) },
            { oreId: "uranium", slot: "sporadic", startMin: d(10), startMax: d(18), rareFreq: 20 },
          ],
        },
        {
          id: "astral-mythic",
          displayName: "Astral Mythic Body",
          spawnWeight: 3,
          materials: [
            { oreId: "mythril", slot: "primary", startMin: d(34), startMax: d(56) },
            { oreId: "adamantite", slot: "secondary", startMin: d(24), startMax: d(40) },
            { oreId: "voidstone", slot: "in-between", startMin: d(12), startMax: d(24) },
            { oreId: "palladium", slot: "sporadic", startMin: d(10), startMax: d(20), rareFreq: 25 },
          ],
        },
      ],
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
