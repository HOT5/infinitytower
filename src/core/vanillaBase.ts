import type { ContentCatalog } from "./contracts";

export const vanillaBaseCatalog: ContentCatalog = {
  tiers: [
    { tier: 1, name: "Wooden", durability: 59 },
    { tier: 2, name: "Stone", durability: 131 },
    { tier: 3, name: "Iron", durability: 250 },
  ],
  items: [
    { id: "vanilla:dirt", name: "Dirt", stackSize: 64 },
    { id: "vanilla:cobblestone", name: "Cobblestone", stackSize: 64 },
    { id: "vanilla:porkchop", name: "Raw Porkchop", stackSize: 64 },
    { id: "vanilla:ender-pearl", name: "Ender Pearl", stackSize: 16 },
    { id: "vanilla:coal", name: "Coal", stackSize: 64 },
    { id: "vanilla:iron-ore", name: "Iron Ore", stackSize: 64 },
    { id: "vanilla:lapis-lazuli", name: "Lapis Lazuli", stackSize: 64 },
    { id: "vanilla:wooden-pickaxe", name: "Wooden Pickaxe", stackSize: 1, durability: 59, tier: 1 },
    { id: "vanilla:stone-pickaxe", name: "Stone Pickaxe", stackSize: 1, durability: 131, tier: 2 },
    { id: "vanilla:iron-pickaxe", name: "Iron Pickaxe", stackSize: 1, durability: 250, tier: 3 },
  ],
  blocks: [
    { id: "vanilla:dirt", name: "Dirt", hardness: 0.5, requiredTier: 0, drops: [{ item: "vanilla:dirt", min: 1, max: 1 }] },
    { id: "vanilla:stone", name: "Stone", hardness: 1.5, requiredTier: 1, drops: [{ item: "vanilla:cobblestone", min: 1, max: 1 }] },
    { id: "vanilla:coal-ore", name: "Coal Ore", hardness: 3, requiredTier: 2, drops: [{ item: "vanilla:coal", min: 1, max: 1 }] },
    { id: "vanilla:iron-ore", name: "Iron Ore", hardness: 3, requiredTier: 2, drops: [{ item: "vanilla:iron-ore", min: 1, max: 1 }] },
    { id: "vanilla:lapis-ore", name: "Lapis Ore", hardness: 3, requiredTier: 2, drops: [{ item: "vanilla:lapis-lazuli", min: 4, max: 8 }] },
  ],
  mobs: [
    { id: "vanilla:pig", name: "Pig", health: 10, loot: [{ item: "vanilla:porkchop", min: 1, max: 3 }] },
  ],
};