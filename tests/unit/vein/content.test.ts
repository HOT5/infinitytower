import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  layerBlockBudget,
  veinContent,
  validateVeinContent,
  type VeinContent,
  type VeinMixDef,
} from "../../../src/content/veins";
import { compileVeinCatalog } from "../../../src/engine/next/modules/vein/content";

const CONTRACT_MIXES: readonly [string, number, number, string, string, string, string][] = [
  ["Coal", 80, 5, "coal", "coal", "coal", "lignite"],
  ["LigniteCoal", 160, 7, "lignite", "lignite", "lignite", "coal"],
  ["Magnetite", 160, 2, "magnetite", "magnetite", "iron", "vanadiummagnetite"],
  ["Gold", 160, 2, "magnetite", "magnetite", "vanadiummagnetite", "gold"],
  ["Iron", 120, 3, "brownlimonite", "yellowlimonite", "bandediron", "malachite"],
  ["Cassiterite", 50, 4, "tin", "tin", "cassiterite", "tin"],
  ["Copper", 80, 3, "chalcopyrite", "iron", "pyrite", "copper"],
  ["Salts", 50, 2, "rocksalt", "salt", "lepidolite", "spodumene"],
  ["Redstone", 60, 2, "redstone", "redstone", "ruby", "cinnabar"],
  ["Soapstone", 40, 2, "soapstone", "talc", "glauconite", "pentlandite"],
  ["Diamond", 40, 1, "graphite", "graphite", "diamond", "coal"],
  ["Apatite", 60, 2, "apatite", "apatite", "tricalciumphosphate", "pyrochlore"],
  ["Lapis", 40, 4, "lazurite", "sodalite", "lapis", "calcite"],
  ["Manganese", 20, 2, "grossular", "spessartine", "pyrolusite", "tantalite"],
  ["OilSand", 40, 5, "oilsands", "oilsands", "oilsands", "oilsands"],
  ["CopperTin", 80, 3, "chalcopyrite", "vermiculite", "cassiterite", "alunite"],
  ["MineralSand", 80, 3, "basalticmineralsand", "graniticmineralsand", "fullersearth", "gypsum"],
  ["GarnetTin", 80, 3, "cassiteritesand", "garnetsand", "asbestos", "diatomite"],
  ["KaoliniteZeolite", 60, 4, "kaolinite", "zeolite", "fullersearth", "glauconitesand"],
  ["Mica", 20, 2, "kyanite", "mica", "cassiterite", "pollucite"],
  ["Dolomite", 40, 4, "dolomite", "wollastonite", "trona", "andradite"],
];

const CONTRACT_MATERIAL_LEVELS: readonly [string, number][] = [
  ["lignite", 0],
  ["pyrochlore", 0],
  ["coal", 1],
  ["chalcopyrite", 1],
  ["pyrite", 1],
  ["copper", 1],
  ["brownlimonite", 1],
  ["malachite", 1],
  ["rocksalt", 1],
  ["salt", 1],
  ["cinnabar", 1],
  ["soapstone", 1],
  ["apatite", 1],
  ["lazurite", 1],
  ["sodalite", 1],
  ["lapis", 1],
  ["calcite", 1],
  ["grossular", 1],
  ["oilsands", 1],
  ["basalticmineralsand", 1],
  ["graniticmineralsand", 1],
  ["gypsum", 1],
  ["cassiteritesand", 1],
  ["garnetsand", 1],
  ["asbestos", 1],
  ["diatomite", 1],
  ["mica", 1],
  ["trona", 1],
  ["dolomite", 1],
  ["andradite", 1],
  ["magnetite", 2],
  ["iron", 2],
  ["vanadiummagnetite", 2],
  ["gold", 2],
  ["yellowlimonite", 2],
  ["bandediron", 2],
  ["lepidolite", 2],
  ["spodumene", 2],
  ["ruby", 2],
  ["talc", 2],
  ["glauconite", 2],
  ["pentlandite", 2],
  ["graphite", 2],
  ["tricalciumphosphate", 2],
  ["spessartine", 2],
  ["pyrolusite", 2],
  ["vermiculite", 2],
  ["alunite", 2],
  ["fullersearth", 2],
  ["kaolinite", 2],
  ["zeolite", 2],
  ["glauconitesand", 2],
  ["kyanite", 2],
  ["pollucite", 2],
  ["wollastonite", 2],
  ["tin", 3],
  ["cassiterite", 3],
  ["tantalite", 3],
  ["redstone", 4],
  ["diamond", 4],
];

const CONTRACT_SIZES: readonly [string, number][] = [
  ["Coal", 32],
  ["LigniteCoal", 32],
  ["Magnetite", 32],
  ["Gold", 32],
  ["Iron", 24],
  ["Cassiterite", 24],
  ["Copper", 24],
  ["Salts", 24],
  ["Redstone", 24],
  ["Soapstone", 16],
  ["Diamond", 16],
  ["Apatite", 16],
  ["Lapis", 16],
  ["Manganese", 16],
  ["OilSand", 16],
  ["CopperTin", 24],
  ["MineralSand", 24],
  ["GarnetTin", 24],
  ["KaoliniteZeolite", 16],
  ["Mica", 16],
  ["Dolomite", 24],
];

const CONTRACT_TOTALS: readonly [string, number][] = [
  ["LigniteCoal", 220],
  ["Coal", 180],
  ["Cassiterite", 140],
  ["OilSand", 140],
  ["Dolomite", 140],
  ["Magnetite", 120],
  ["Gold", 120],
  ["Iron", 120],
  ["Copper", 120],
  ["CopperTin", 120],
  ["MineralSand", 120],
  ["GarnetTin", 120],
  ["KaoliniteZeolite", 120],
  ["Lapis", 120],
  ["Salts", 100],
  ["Redstone", 100],
  ["Apatite", 80],
  ["Manganese", 80],
  ["Soapstone", 80],
  ["Mica", 80],
  ["Diamond", 60],
];

function joined(content: VeinContent): string {
  return validateVeinContent(content).join(" | ");
}

describe("vein content catalog — contract exactness (quickstart Scenario 1)", () => {
  it("the default catalog validates with zero problems", () => {
    expect(validateVeinContent(veinContent)).toEqual([]);
  });

  it("authors exactly the 21 contract mixes with verbatim ids, weights, densities and roles", () => {
    expect(veinContent.mixes).toHaveLength(21);
    expect(veinContent.mixes.reduce((sum, mix) => sum + mix.weight, 0)).toBe(1520);
    for (const [id, weight, density, primary, secondary, inBetween, sporadic] of CONTRACT_MIXES) {
      const mix = veinContent.mixes.find((entry) => entry.id === id);
      expect(mix, `mix ${id} present`).toBeDefined();
      expect(mix!.weight).toBe(weight);
      expect(mix!.density).toBe(density);
      expect(mix!.roles).toMatchObject({ primary, secondary, inBetween, sporadic });
    }
  });

  it("authors exactly the 60 contract materials with their GTNH mining levels", () => {
    expect(veinContent.materials).toHaveLength(60);
    for (const [id, level] of CONTRACT_MATERIAL_LEVELS) {
      const material = veinContent.materials.find((entry) => entry.id === id);
      expect(material, `material ${id} present`).toBeDefined();
      expect(material!.level).toBe(level);
    }
  });

  it("authors the 3-tier pickaxe ladder, smelt sources and the fuel exemption list", () => {
    expect(veinContent.pickaxes).toHaveLength(3);
    expect(veinContent.pickaxes.map((p) => [p.tier, p.level, p.prerequisiteTier])).toEqual([
      [1, 1, null],
      [2, 2, 1],
      [3, 3, 2],
    ]);
    expect(veinContent.pickaxes[0].inputs).toMatchObject({ flint: d(5), wood: d(2) });
    expect(veinContent.pickaxes[1].inputs).toMatchObject({ copperIngot: d(5), wood: d(2) });
    expect(veinContent.pickaxes[2].inputs).toMatchObject({ ironIngot: d(8), wood: d(2) });
    expect(veinContent.smeltRecipes).toEqual([
      { ingotId: "copperIngot", sources: ["copper", "chalcopyrite", "malachite"] },
      { ingotId: "tinIngot", sources: ["tin", "cassiterite", "cassiteritesand"] },
      { ingotId: "ironIngot", sources: ["iron", "magnetite", "brownlimonite", "yellowlimonite", "bandediron", "graniticmineralsand", "basalticmineralsand"] },
      { ingotId: "goldIngot", sources: ["gold"] },
    ]);
    expect(veinContent.directUseExempt).toEqual(["coal", "lignite"]);
    expect(veinContent.tuning).toEqual({
      identificationThreshold: 10,
      gridCells: 120,
      gridCols: 15,
      guaranteedPerMix: 2,
    });
  });
});

describe("vein fill — GTNH size authoring and the layerBlockBudget formula (quickstart Scenario 1)", () => {
  it("every mix authors its GTNH size verbatim from the vault table", () => {
    for (const [id, size] of CONTRACT_SIZES) {
      const mix = veinContent.mixes.find((entry) => entry.id === id);
      expect(mix, `mix ${id} present`).toBeDefined();
      expect(mix!.size, `mix ${id} size`).toBe(size);
    }
  });

  it("layerBlockBudget equals 5 * (ceil(size / 8) + density) for every mix", () => {
    for (const mix of veinContent.mixes) {
      expect(layerBlockBudget(mix), `mix ${mix.id}`).toBe(5 * (Math.ceil(mix.size / 8) + mix.density));
    }
  });

  it("vein totals run 60 (Diamond) to 220 (Lignite Coal) in GTNH order, every total >= 12", () => {
    for (const [id, total] of CONTRACT_TOTALS) {
      const mix = veinContent.mixes.find((entry) => entry.id === id)!;
      expect(layerBlockBudget(mix) * 4, `mix ${id} total`).toBe(total);
      expect(layerBlockBudget(mix) * 4, `mix ${id} safety margin`).toBeGreaterThanOrEqual(12);
    }
    expect(layerBlockBudget(veinContent.mixes.find((m) => m.id === "LigniteCoal")!)).toBe(55);
    expect(layerBlockBudget(veinContent.mixes.find((m) => m.id === "Diamond")!)).toBe(15);
  });

  it("totals are monotone in both GTNH parameters", () => {
    for (const a of veinContent.mixes) {
      for (const b of veinContent.mixes) {
        if (a.size >= b.size && a.density >= b.density) {
          expect(layerBlockBudget(a), `${a.id} >= ${b.id}`).toBeGreaterThanOrEqual(layerBlockBudget(b));
        }
      }
    }
  });
});

describe("validateVeinContent — contract §7 rules reject mutations with named problems", () => {
  it("rule 1 rejects a wrong mix table size, a non-positive weight, and an unknown role material", () => {
    const coal: VeinMixDef = veinContent.mixes[0];
    expect(joined({ ...veinContent, mixes: veinContent.mixes.slice(1) })).toContain("mix table size 20 != 21");
    expect(joined({ ...veinContent, mixes: [{ ...coal, weight: 0 }, ...veinContent.mixes.slice(1)] })).toContain(
      `mix "${coal.id}" weight must be > 0`,
    );
    const unknownRole: VeinMixDef = { ...coal, roles: { ...coal.roles, primary: "unobtainium" } };
    expect(joined({ ...veinContent, mixes: [unknownRole, ...veinContent.mixes.slice(1)] })).toContain(
      'role primary material "unobtainium" not in materials',
    );
  });

  it("rule 2 rejects a wrong material table size, an out-of-range level, and duplicate ids", () => {
    expect(joined({ ...veinContent, materials: veinContent.materials.slice(1) })).toContain(
      "material table size 59 != 60",
    );
    expect(
      joined({
        ...veinContent,
        materials: [{ ...veinContent.materials[0], level: 5 }, ...veinContent.materials.slice(1)],
      }),
    ).toContain("level must be an integer 0-4");
    expect(
      joined({
        ...veinContent,
        materials: [veinContent.materials[0], { ...veinContent.materials[0] }, ...veinContent.materials.slice(1)],
      }),
    ).toContain(`duplicate material id "${veinContent.materials[0].id}"`);
  });

  it("rule 3 rejects a mix whose every role material sits above every tier", () => {
    const allLevel4: VeinMixDef = {
      ...veinContent.mixes[0],
      roles: { primary: "redstone", secondary: "redstone", inBetween: "redstone", sporadic: "redstone" },
    };
    expect(joined({ ...veinContent, mixes: [allLevel4, ...veinContent.mixes.slice(1)] })).toContain(
      `mix "${allLevel4.id}" is unmineable at every tier`,
    );
  });

  it("rule 4 rejects a broken prerequisite chain and an unknown recipe input", () => {
    const brokenPrereq = {
      ...veinContent,
      pickaxes: veinContent.pickaxes.map((p) => (p.tier === 2 ? { ...p, prerequisiteTier: null } : p)),
    };
    expect(joined(brokenPrereq)).toContain("pickaxe tier 2 prerequisite chain broken");
    const unknownInput = {
      ...veinContent,
      pickaxes: veinContent.pickaxes.map((p) => (p.tier === 1 ? { ...p, inputs: { flint: d(5), mythril: d(2) } } : p)),
    };
    expect(joined(unknownInput)).toContain('pickaxe tier 1 input "mythril" is not a known material');
  });

  it("rule 5 rejects empty smelt sources, an unknown source, a shared source, and an exemption outside materials", () => {
    expect(joined({ ...veinContent, smeltRecipes: [{ ingotId: "copperIngot", sources: [] }, ...veinContent.smeltRecipes.slice(1)] })).toContain(
      'smelt "copperIngot" has no sources',
    );
    expect(
      joined({
        ...veinContent,
        smeltRecipes: [{ ingotId: "copperIngot", sources: ["copper", "not-an-ore"] }, ...veinContent.smeltRecipes.slice(1)],
      }),
    ).toContain('smelt "copperIngot" source "not-an-ore" not in materials');
    expect(
      joined({
        ...veinContent,
        smeltRecipes: [
          { ingotId: "copperIngot", sources: ["copper", "magnetite"] },
          { ingotId: "ironIngot", sources: ["magnetite", "brownlimonite"] },
        ],
      }),
    ).toContain('duplicate smelt source "magnetite"');
    expect(joined({ ...veinContent, directUseExempt: ["coal", "charcoal"] })).toContain(
      'direct-use exemption "charcoal" not in materials',
    );
  });

  it("rejects a mutated non-positive or non-integer size", () => {
    const coal: VeinMixDef = veinContent.mixes[0];
    expect(joined({ ...veinContent, mixes: [{ ...coal, size: 0 }, ...veinContent.mixes.slice(1)] })).toContain(
      `mix "${coal.id}" size must be a positive integer`,
    );
    expect(joined({ ...veinContent, mixes: [{ ...coal, size: 2.5 }, ...veinContent.mixes.slice(1)] })).toContain(
      `mix "${coal.id}" size must be a positive integer`,
    );
  });

  it("rejects a per-layer budget below 3", () => {
    const coal: VeinMixDef = veinContent.mixes[0];
    expect(
      joined({ ...veinContent, mixes: [{ ...coal, size: 8, density: -1 }, ...veinContent.mixes.slice(1)] }),
    ).toContain(`mix "${coal.id}" per-layer budget 0 < 3`);
  });

  it("rejects an infeasible lattice share", () => {
    expect(
      joined({ ...veinContent, tuning: { ...veinContent.tuning, gridCells: 41 } }),
    ).toContain("lattice share infeasible");
  });
});

describe("compiled vein catalog", () => {
  it("indexes every mix and material with stable references", () => {
    const catalog = compileVeinCatalog(veinContent);
    expect(validateVeinContent(catalog.content)).toEqual([]);
    expect(Object.keys(catalog.mixById)).toHaveLength(veinContent.mixes.length);
    expect(Object.keys(catalog.materialLevel)).toHaveLength(veinContent.materials.length);
    for (const mix of veinContent.mixes) {
      expect(catalog.mixById[mix.id]).toBe(mix);
    }
    for (const material of veinContent.materials) {
      expect(catalog.materialLevel[material.id]).toBe(material.level);
    }
  });

  it("rejects unsafe catalog ids before indexing", () => {
    const mixes = veinContent.mixes.map((mix, index) => (index === 0 ? { ...mix, id: "__proto__" } : mix));
    expect(() => compileVeinCatalog({ ...veinContent, mixes })).toThrow("unsafe vein mix id");
  });

  it("pins a stable digest that changes with content", () => {
    const catalog = compileVeinCatalog(veinContent);
    expect(catalog.digest).toBe(compileVeinCatalog(veinContent).digest);
    const tuned = { ...veinContent, tuning: { ...veinContent.tuning, guaranteedPerMix: 3 } };
    expect(compileVeinCatalog(tuned).digest).not.toBe(catalog.digest);
  });

  it("carries the pickaxe chain, smelt recipes, exemptions and tuning verbatim", () => {
    const catalog = compileVeinCatalog(veinContent);
    expect(catalog.content.pickaxes).toEqual(veinContent.pickaxes);
    expect(catalog.content.smeltRecipes).toEqual(veinContent.smeltRecipes);
    expect(catalog.content.directUseExempt).toEqual(veinContent.directUseExempt);
    expect(catalog.content.tuning).toEqual(veinContent.tuning);
  });
});