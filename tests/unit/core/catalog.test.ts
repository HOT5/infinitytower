import { describe, expect, it } from "vitest";
import { validateCatalog } from "../../../src/core/catalog";
import type { ContentCatalog } from "../../../src/core/contracts";
import { vanillaBaseCatalog } from "../../../src/core/vanillaBase";

function baseCatalog(): ContentCatalog {
  return {
    tiers: [],
    items: [{ id: "vanilla:dirt", name: "Dirt", stackSize: 64 }],
    blocks: [{ id: "vanilla:dirt", name: "Dirt", hardness: 0.5, requiredTier: 0, drops: [{ item: "vanilla:dirt", min: 1, max: 1 }] }],
    mobs: [],
  };
}

describe("content catalog validator", () => {
  it("accepts the committed vanilla base catalog", () => {
    expect(validateCatalog(vanillaBaseCatalog)).toEqual([]);
  });

  it("accepts a minimal valid catalog", () => {
    expect(validateCatalog(baseCatalog())).toEqual([]);
  });

  it("rejects unknown item references in block drop tables", () => {
    const catalog = baseCatalog();
    catalog.blocks[0].drops = [{ item: "vanilla:missing", min: 1, max: 1 }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "blocks[0].drops[0].item")).toBe(true);
  });

  it("rejects mob loot tables referencing missing items", () => {
    const catalog = baseCatalog();
    catalog.mobs = [{ id: "vanilla:pig", name: "Pig", health: 10, loot: [{ item: "vanilla:ghost-meat", min: 1, max: 1 }] }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "mobs[0].loot[0].item")).toBe(true);
  });

  it("rejects duplicate conflicting entries", () => {
    const catalog = baseCatalog();
    catalog.items.push({ id: "vanilla:dirt", name: "Soil", stackSize: 16 });
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "items[1].id" && e.message.includes("duplicate"))).toBe(true);
  });

  it("rejects out-of-range stack sizes", () => {
    const catalog = baseCatalog();
    catalog.items = [
      { id: "vanilla:a", name: "A", stackSize: 0 },
      { id: "vanilla:b", name: "B", stackSize: 200 },
      { id: "vanilla:c", name: "C", stackSize: 2.5 },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.filter((e) => e.path.endsWith(".stackSize"))).toHaveLength(3);
  });

  it("rejects negative hardness and inverted drop ranges", () => {
    const catalog = baseCatalog();
    catalog.blocks = [{ id: "vanilla:bad", name: "Bad", hardness: -1, requiredTier: 0, drops: [{ item: "vanilla:dirt", min: 3, max: 1 }] }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "blocks[0].hardness")).toBe(true);
    expect(errors.some((e) => e.path === "blocks[0].drops[0]" && e.message.includes("max"))).toBe(true);
  });

  it("rejects non-namespaced ids and zero health", () => {
    const catalog = baseCatalog();
    catalog.items = [{ id: "dirt", name: "Dirt", stackSize: 64 }];
    catalog.mobs = [{ id: "vanilla:zombie", name: "Zombie", health: 0, loot: [] }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "items[0].id")).toBe(true);
    expect(errors.some((e) => e.path === "mobs[0].health")).toBe(true);
  });

  it("rejects a malformed catalog shape", () => {
    const errors = validateCatalog({ tiers: [], items: [], blocks: null as unknown as [], mobs: [] });
    expect(errors.some((e) => e.path === "catalog")).toBe(true);
  });

  it("rejects negative required tiers on blocks", () => {
    const catalog = baseCatalog();
    catalog.blocks = [{ id: "vanilla:bad", name: "Bad", hardness: 1, requiredTier: -1, drops: [] }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "blocks[0].requiredTier")).toBe(true);
  });

  it("rejects items referencing an unknown pickaxe tier", () => {
    const catalog = baseCatalog();
    catalog.tiers = [{ tier: 1, name: "Wooden", durability: 59 }];
    catalog.items = [{ id: "vanilla:pick", name: "Pick", stackSize: 1, durability: 59, tier: 9 }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "items[0].tier")).toBe(true);
  });

  it("rejects tiered items whose durability mismatches the tier table", () => {
    const catalog = baseCatalog();
    catalog.tiers = [{ tier: 1, name: "Wooden", durability: 59 }];
    catalog.items = [{ id: "vanilla:pick", name: "Pick", stackSize: 1, durability: 60, tier: 1 }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "items[0].durability")).toBe(true);
  });

  it("rejects a tiered item with no durability", () => {
    const catalog = baseCatalog();
    catalog.tiers = [{ tier: 1, name: "Wooden", durability: 59 }];
    catalog.items = [{ id: "vanilla:pick", name: "Pick", stackSize: 1, tier: 1 }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "items[0].durability" && e.message.includes("require durability"))).toBe(true);
  });

  it("rejects duplicate tier numbers", () => {
    const catalog = baseCatalog();
    catalog.tiers = [
      { tier: 1, name: "Wooden", durability: 59 },
      { tier: 1, name: "Stone", durability: 131 },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "tiers[1].id" && e.message.includes("duplicate"))).toBe(true);
  });

  it("accepts a catalog with tiers and matching tiered tools", () => {
    const catalog = baseCatalog();
    catalog.tiers = [{ tier: 1, name: "Wooden", durability: 59 }];
    catalog.items = [{ id: "vanilla:pick", name: "Pick", stackSize: 1, durability: 59, tier: 1 }];
    catalog.blocks = [{ id: "vanilla:stone", name: "Stone", hardness: 1.5, requiredTier: 1, drops: [{ item: "vanilla:pick", min: 1, max: 1 }] }];
    expect(validateCatalog(catalog)).toEqual([]);
  });
});

describe("content catalog validator recipes", () => {
  function recipeCatalog(): ContentCatalog {
    const catalog = baseCatalog();
    catalog.recipes = [
      {
        id: "vanilla:compacted-dirt",
        source: "vanilla",
        kind: "shaped",
        pattern: [[{ itemId: "vanilla:dirt", count: 1 }], [{ itemId: "vanilla:dirt", count: 1 }]],
        output: { itemId: "vanilla:dirt", count: 1 },
      },
      {
        id: "vanilla:dirt-ball",
        source: "gtnh",
        kind: "shapeless",
        inputs: [{ itemId: "vanilla:dirt", count: 2 }],
        output: { itemId: "vanilla:dirt", count: 1 },
      },
    ];
    return catalog;
  }

  it("accepts valid shaped and shapeless recipes", () => {
    expect(validateCatalog(recipeCatalog())).toEqual([]);
  });

  it("rejects recipes referencing unknown items in pattern, inputs, and output", () => {
    const catalog = recipeCatalog();
    catalog.recipes = [
      {
        id: "vanilla:bad",
        source: "vanilla",
        kind: "shaped",
        pattern: [[{ itemId: "vanilla:missing", count: 1 }]],
        output: { itemId: "vanilla:missing-out", count: 1 },
      },
      {
        id: "vanilla:bad-2",
        source: "vanilla",
        kind: "shapeless",
        inputs: [{ itemId: "vanilla:missing-in", count: 1 }],
        output: { itemId: "vanilla:dirt", count: 1 },
      },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[0].pattern[0][0].itemId")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[0].output.itemId")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[1].inputs[0].itemId")).toBe(true);
  });

  it("rejects non-integer or non-positive recipe counts", () => {
    const catalog = recipeCatalog();
    catalog.recipes = [
      {
        id: "vanilla:bad",
        source: "vanilla",
        kind: "shapeless",
        inputs: [{ itemId: "vanilla:dirt", count: 0 }],
        output: { itemId: "vanilla:dirt", count: 2.5 },
      },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[0].inputs[0].count")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[0].output.count")).toBe(true);
  });

  it("rejects patterns larger than 3x3", () => {
    const catalog = recipeCatalog();
    const dirt = { itemId: "vanilla:dirt", count: 1 };
    catalog.recipes = [
      { id: "vanilla:rows", source: "vanilla", kind: "shaped", pattern: [[dirt], [dirt], [dirt], [dirt]], output: { itemId: "vanilla:dirt", count: 1 } },
      { id: "vanilla:cols", source: "vanilla", kind: "shaped", pattern: [[dirt, dirt, dirt, dirt]], output: { itemId: "vanilla:dirt", count: 1 } },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[0].pattern")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[1].pattern[0]")).toBe(true);
  });

  it("rejects empty shaped patterns and empty shapeless inputs", () => {
    const catalog = recipeCatalog();
    catalog.recipes = [
      { id: "vanilla:empty", source: "vanilla", kind: "shaped", pattern: [[null, null], [null, null]], output: { itemId: "vanilla:dirt", count: 1 } },
      { id: "vanilla:empty-2", source: "vanilla", kind: "shapeless", inputs: [], output: { itemId: "vanilla:dirt", count: 1 } },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[0].pattern")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[1].inputs")).toBe(true);
  });

  it("rejects unknown source and kind tags", () => {
    const catalog = recipeCatalog();
    catalog.recipes = [
      {
        id: "vanilla:bad",
        source: "forge" as unknown as "vanilla",
        kind: "fusion" as unknown as "shaped",
        inputs: [{ itemId: "vanilla:dirt", count: 1 }],
        output: { itemId: "vanilla:dirt", count: 1 },
      },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[0].source")).toBe(true);
    expect(errors.some((e) => e.path === "recipes[0].kind")).toBe(true);
  });

  it("rejects duplicate recipe ids", () => {
    const catalog = recipeCatalog();
    catalog.recipes = [
      { id: "vanilla:dup", source: "vanilla", kind: "shapeless", inputs: [{ itemId: "vanilla:dirt", count: 1 }], output: { itemId: "vanilla:dirt", count: 1 } },
      { id: "vanilla:dup", source: "gtnh", kind: "shapeless", inputs: [{ itemId: "vanilla:dirt", count: 2 }], output: { itemId: "vanilla:dirt", count: 1 } },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "recipes[1].id" && e.message.includes("duplicate"))).toBe(true);
  });

  it("accepts a catalog without a recipes field", () => {
    expect(validateCatalog(baseCatalog())).toEqual([]);
  });
});

describe("content catalog validator smelting and fuels", () => {
  function furnaceCatalog(): ContentCatalog {
    const catalog = baseCatalog();
    catalog.items.push(
      { id: "vanilla:iron-ore", name: "Iron Ore", stackSize: 64 },
      { id: "vanilla:iron-ingot", name: "Iron Ingot", stackSize: 64 },
      { id: "vanilla:coal", name: "Coal", stackSize: 64 },
    );
    catalog.smelting = [{ id: "vanilla:iron-ingot-from-iron-ore", input: "vanilla:iron-ore", output: "vanilla:iron-ingot" }];
    catalog.fuels = [{ itemId: "vanilla:coal", burnTicks: 1600 }];
    return catalog;
  }

  it("accepts valid smelting recipes and fuel entries", () => {
    expect(validateCatalog(furnaceCatalog())).toEqual([]);
  });

  it("rejects smelting recipes referencing unknown items and non-namespaced ids", () => {
    const catalog = furnaceCatalog();
    catalog.smelting = [{ id: "iron-ingot", input: "vanilla:missing", output: "vanilla:missing-out" }];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "smelting[0].id")).toBe(true);
    expect(errors.some((e) => e.path === "smelting[0].input")).toBe(true);
    expect(errors.some((e) => e.path === "smelting[0].output")).toBe(true);
  });

  it("rejects fuel entries referencing unknown items and non-positive burn times", () => {
    const catalog = furnaceCatalog();
    catalog.fuels = [
      { itemId: "vanilla:missing", burnTicks: 1600 },
      { itemId: "vanilla:coal", burnTicks: 0 },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "fuels[0].itemId")).toBe(true);
    expect(errors.some((e) => e.path === "fuels[1].burnTicks")).toBe(true);
  });

  it("rejects duplicate smelting ids and duplicate fuel entries", () => {
    const catalog = furnaceCatalog();
    catalog.smelting = [
      { id: "vanilla:dup", input: "vanilla:iron-ore", output: "vanilla:iron-ingot" },
      { id: "vanilla:dup", input: "vanilla:coal", output: "vanilla:dirt" },
    ];
    catalog.fuels = [
      { itemId: "vanilla:coal", burnTicks: 1600 },
      { itemId: "vanilla:coal", burnTicks: 300 },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "smelting[1].id" && e.message.includes("duplicate"))).toBe(true);
    expect(errors.some((e) => e.path === "fuels[1].itemId" && e.message.includes("duplicate"))).toBe(true);
  });

  it("rejects duplicate smelting inputs even with distinct ids", () => {
    const catalog = furnaceCatalog();
    catalog.smelting = [
      { id: "vanilla:ingot", input: "vanilla:iron-ore", output: "vanilla:iron-ingot" },
      { id: "vanilla:other", input: "vanilla:iron-ore", output: "vanilla:dirt" },
    ];
    const errors = validateCatalog(catalog);
    expect(errors.some((e) => e.path === "smelting[1].input" && e.message.includes("duplicate"))).toBe(true);
  });
});