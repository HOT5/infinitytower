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