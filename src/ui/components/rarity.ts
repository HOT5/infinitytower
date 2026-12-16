/**
 * Presentation-only rarity mapping (spec 022, design-notes.md §1).
 * Derives a loot-grid rarity from AUTHORED content fields — no engine,
 * state, or content changes. Pure functions; components add the returned
 * class to whatever surface they render.
 * The 6-step scale is clamped at both ends; a rarity above mythic would
 * need a new authored content field plus one RARITY_ORDER entry.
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

export function oreRarity(ore: OreType): RarityId {
  return rarityOfTier(ore.earliestPickaxeTier);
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