/**
 * Ore rarity ladder — Revision R10 (design-notes.md §1): rarity derives
 * from sellPriceMin rank, not pickaxe tier. Guards the no-gap property:
 * every step of RARITY_ORDER must be produced by the authored ores, so a
 * content price shift that empties a bucket fails here.
 */
import { describe, expect, it } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { oreRarity, RARITY_ORDER } from "../../../src/ui/components/rarity";

describe("oreRarity", () => {
  it("all 49 authored ores cover every rarity step — no gap", () => {
    const produced = new Set(miningContent.oreTypes.map((ore) => oreRarity(ore)));
    expect(RARITY_ORDER.filter((r) => !produced.has(r))).toEqual([]);
  });

  it("Lignite is common, Copper is uncommon, Gold is mythic (026 D4 bands)", () => {
    const byId = new Map(miningContent.oreTypes.map((o) => [o.id, o]));
    expect(oreRarity(byId.get("lignite")!)).toBe("common"); // 0.5 < 1
    expect(oreRarity(byId.get("copper")!)).toBe("uncommon"); // 1 < 2
    expect(oreRarity(byId.get("gold")!)).toBe("mythic"); // 80
  });
});