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
 * tier (owner decision, design-notes.md Revision R10). Tier-based mapping
 * left a gap: no ore sits at pickaxe tier 2, so "uncommon" never rendered.
 *
 * ponytail: plain threshold table; tuning source is sellPriceMin in
 * src/content/mining.ts — retune these bounds if prices shift so no
 * rarity step goes empty. Upgrade path: derive from content if prices
 * become player-facing data.
 */
export function oreRarity(ore: OreType): RarityId {
  const price = ore.sellPriceMin.toNumber();
  if (price < 5) return "common"; // Copper 0.5, Tin 1, Iron 3
  if (price < 10) return "uncommon"; // Silver 5, Gold 7
  if (price < 25) return "rare"; // Titanium 10
  if (price < 40) return "epic"; // Platinum 25
  if (price < 85) return "legendary"; // Obsidian 40, Uranium 60
  return "mythic"; // Palladium 85 and up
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