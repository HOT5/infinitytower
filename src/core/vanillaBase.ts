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
    { id: "vanilla:iron-ingot", name: "Iron Ingot", stackSize: 64 },
    { id: "vanilla:lapis-lazuli", name: "Lapis Lazuli", stackSize: 64 },
    { id: "vanilla:log", name: "Log", stackSize: 64 },
    { id: "vanilla:planks", name: "Planks", stackSize: 64 },
    { id: "vanilla:stick", name: "Stick", stackSize: 64 },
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
  recipes: [
    {
      id: "vanilla:planks-from-log",
      source: "vanilla",
      kind: "shapeless",
      inputs: [{ itemId: "vanilla:log", count: 1 }],
      output: { itemId: "vanilla:planks", count: 4 },
    },
    {
      id: "vanilla:sticks",
      source: "vanilla",
      kind: "shaped",
      pattern: [
        [{ itemId: "vanilla:planks", count: 1 }],
        [{ itemId: "vanilla:planks", count: 1 }],
      ],
      output: { itemId: "vanilla:stick", count: 4 },
    },
    {
      id: "vanilla:wooden-pickaxe",
      source: "vanilla",
      kind: "shaped",
      pattern: [
        [
          { itemId: "vanilla:planks", count: 1 },
          { itemId: "vanilla:planks", count: 1 },
          { itemId: "vanilla:planks", count: 1 },
        ],
        [null, { itemId: "vanilla:stick", count: 1 }, null],
        [null, { itemId: "vanilla:stick", count: 1 }, null],
      ],
      output: { itemId: "vanilla:wooden-pickaxe", count: 1 },
    },
    {
      id: "vanilla:stone-pickaxe",
      source: "vanilla",
      kind: "shaped",
      pattern: [
        [
          { itemId: "vanilla:cobblestone", count: 1 },
          { itemId: "vanilla:cobblestone", count: 1 },
          { itemId: "vanilla:cobblestone", count: 1 },
        ],
        [null, { itemId: "vanilla:stick", count: 1 }, null],
        [null, { itemId: "vanilla:stick", count: 1 }, null],
      ],
      output: { itemId: "vanilla:stone-pickaxe", count: 1 },
    },
  ],
  smelting: [
    { id: "vanilla:iron-ingot-from-iron-ore", input: "vanilla:iron-ore", output: "vanilla:iron-ingot" },
  ],
  fuels: [
    { itemId: "vanilla:coal", burnTicks: 1600 },
    { itemId: "vanilla:planks", burnTicks: 300 },
  ],
};