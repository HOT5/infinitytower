import { spriteCell } from "../../src/ui/components/veinAtlas";
import cells from "../../src/ui/components/mine-vein-cells.json";
import { veinContent } from "../../src/content/veins";

describe("vein atlas index", () => {
  it("vendors 269 cells with exact grid geometry", () => {
    expect(cells).toHaveLength(269);
    cells.forEach((cell, i) => {
      expect(cell.index).toBe(i + 1);
      expect(cell.x).toBe(cell.column * 25);
      expect(cell.y).toBe(cell.row * 25);
      expect(cell.width).toBe(25);
      expect(cell.height).toBe(25);
    });
    expect(cells.filter((c) => c.type === "mix")).toHaveLength(79);
  });

  it("resolves all 21 game mixes to spec-table indices 1-21", () => {
    expect(veinContent.mixes).toHaveLength(21);
    veinContent.mixes.forEach((mix, i) => {
      const cell = spriteCell("mix", mix.id);
      expect(cell, mix.id).not.toBeNull();
      expect(cell!.index).toBe(i + 1);
    });
    expect(spriteCell("mix", "Copper")!.index).toBe(7);
    expect(spriteCell("mix", "Dolomite")!.index).toBe(21);
  });

  it("matches mix ids case-insensitively and keeps type explicit", () => {
    expect(spriteCell("mix", "COPPER")!.index).toBe(7);
    expect(spriteCell("mix", "coal")!.index).toBe(1);
    expect(spriteCell("material", "Coal")!.index).toBe(121);
  });

  it("resolves all 60 game vein materials case-insensitively", () => {
    expect(veinContent.materials).toHaveLength(60);
    for (const material of veinContent.materials) {
      const cell = spriteCell("material", material.id);
      expect(cell, material.id).not.toBeNull();
      expect(cell!.type).toBe("material");
    }
    expect(spriteCell("material", "CHALCOPYRITE")!.index).toBe(116);
  });

  it("resolves the five ledger resource ids to their spec indices", () => {
    expect(spriteCell("material", "copper")!.index).toBe(124);
    expect(spriteCell("material", "tin")!.index).toBe(247);
    expect(spriteCell("material", "iron")!.index).toBe(162);
    expect(spriteCell("material", "coal")!.index).toBe(121);
    expect(spriteCell("material", "gold")!.index).toBe(146);
  });

  it("returns null for every documented gap id", () => {
    const gaps = [
      "wood",
      "flint",
      "stone",
      "water",
      "clay",
      "gravel",
      "dirt",
      "charcoal",
      "science",
      "copperIngot",
      "tinIngot",
      "ironIngot",
      "bronze-ingot",
    ];
    for (const gap of gaps) {
      expect(spriteCell("material", gap), gap).toBeNull();
      expect(spriteCell("mix", gap), gap).toBeNull();
    }
  });
});