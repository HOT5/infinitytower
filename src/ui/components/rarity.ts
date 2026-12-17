/**
 * Presentation-only rarity mapping (spec 022, design-notes.md §1).
 * Derives a loot-grid rarity from AUTHORED content fields — no engine,
 * state, or content changes. Pure functions; components add the returned
 * class to whatever surface they render.
 * The 6-step scale is clamped at both ends; a rarity above mythic would
 * need a new authored content field plus one RARITY_ORDER entry.
 * Pickaxe and miner rarities map by tier/ladder position; ore rarity
 * maps by authored sell-price rank (see oreRarity, Revision R10).
 */
import type { OreType } from "../../content/mining";

export type RarityId = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";

export const RARITY_ORDER: RarityId[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
];

/** tier 1 → common … tier 7+ → mythic (clamped both ends). */
export function rarityOfTier(tier: number): RarityId {
  if (tier <= 1) return "common";
  if (tier === 2) return "uncommon";
  if (tier === 3) return "rare";
  if (tier === 4) return "epic";
  if (tier <= 6) return "legendary";
  return "mythic";
}

/**
 * Ore rarity derives from the authored sell-price rank, NOT the pickaxe
 * tier (owner decision, design-notes.md Revision R10). 026 (design-notes
 * D4): bounds retuned to the GTNH price bands — they are a bijection onto
 * the authored priceMin values {0.5, 1, 2, 6, 40, 80}, so every rarity
 * step renders at least one ore.
 *
 * Plain threshold table (deliberate, design-notes D4): tuning source is
 * sellPriceMin in src/content/mining.ts — retune these bounds if prices
 * shift so no rarity step goes empty.
 */
export function oreRarity(ore: OreType): RarityId {
  const price = ore.sellPriceMin.toNumber();
  if (price < 1) return "common"; // 0.5: Lignite, Coal, Chalcopyrite
  if (price < 2) return "uncommon"; // 1: the 39 mid-tier GTNH materials
  if (price < 6) return "rare"; // 2: Cinnabar, Sulfur, Opal
  if (price < 40) return "epic"; // 6: Vanadium Magnetite, Ruby
  if (price < 80) return "legendary"; // 40: Redstone
  return "mythic"; // 80: Gold
}

export function pickaxeRarity(tier: number): RarityId {
  return rarityOfTier(tier);
}

/** Auto-miners have no authored tier: ladder position decides (0..3). */
export function minerRarity(ladderIndex: number): RarityId {
  if (ladderIndex <= 0) return "common";
  if (ladderIndex === 1) return "uncommon";
  if (ladderIndex === 2) return "rare";
  return "epic";
}

export function rarClass(id: RarityId): string {
  return `rar-${id}`;
}