import type { ContentCatalog } from "./contracts";

export const vanillaBaseCatalog: ContentCatalog = {
  items: [
    { id: "vanilla:dirt", name: "Dirt", stackSize: 64 },
    { id: "vanilla:cobblestone", name: "Cobblestone", stackSize: 64 },
    { id: "vanilla:porkchop", name: "Raw Porkchop", stackSize: 64 },
    { id: "vanilla:ender-pearl", name: "Ender Pearl", stackSize: 16 },
    { id: "vanilla:wooden-pickaxe", name: "Wooden Pickaxe", stackSize: 1, durability: 59 },
  ],
  blocks: [
    { id: "vanilla:dirt", name: "Dirt", hardness: 0.5, drops: [{ item: "vanilla:dirt", min: 1, max: 1 }] },
    { id: "vanilla:stone", name: "Stone", hardness: 1.5, drops: [{ item: "vanilla:cobblestone", min: 1, max: 1 }] },
  ],
  mobs: [
    { id: "vanilla:pig", name: "Pig", health: 10, loot: [{ item: "vanilla:porkchop", min: 1, max: 3 }] },
  ],
};