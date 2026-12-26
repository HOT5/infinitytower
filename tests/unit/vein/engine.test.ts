import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { veinContent } from "../../../src/content/veins";
import {
  applyVeinCommand,
  cellMinable,
  createInitialVeinState,
  drawLayerMaterial,
  equippedLevel,
  generateVeinField,
  layerDrawEntries,
  nextUnknownCell,
  respawnVein,
} from "../../../src/engine/vein";
import { createRng } from "../../../src/engine/rng";
import type { RngState } from "../../../src/engine/model";
import type { VeinCell } from "../../../src/engine/model";

function mkCell(mixId: string, overrides: Partial<VeinCell> = {}): VeinCell {
  const mix = veinContent.mixes.find((entry) => entry.id === mixId);
  if (mix === undefined) throw new Error(`unknown mix ${mixId}`);
  const budget = d(veinContent.tuning.blocksPerLayerBase + mix.density);
  return {
    mixId,
    layerIndex: 0,
    remainders: [budget, budget, budget, budget],
    discoveredProgress: 0,
    identified: false,
    ...overrides,
  };
}

function fieldMixCounts(cells: readonly VeinCell[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const mix of veinContent.mixes) counts.set(mix.id, 0);
  for (const cell of cells) counts.set(cell.mixId, (counts.get(cell.mixId) ?? 0) + 1);
  return counts;
}

describe("vein field generation — SC-002 across 100 seeds", () => {
  it("every field holds exactly 120 cells and at least 2 instances of each of the 21 mixes", () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const field = generateVeinField(createRng(`field-seed-${seed}`), veinContent);
      expect(field.value).toHaveLength(veinContent.tuning.gridCells);
      const counts = fieldMixCounts(field.value);
      for (const mix of veinContent.mixes) {
        expect(counts.get(mix.id) ?? 0, `seed ${seed} mix ${mix.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("identical seeds produce identical fields and identical rng cursors", () => {
    const first = generateVeinField(createRng("dup-seed"), veinContent);
    const second = generateVeinField(createRng("dup-seed"), veinContent);
    expect(second.value.map((cell) => cell.mixId)).toEqual(first.value.map((cell) => cell.mixId));
    expect(second.rng).toEqual(first.rng);
  });

  it("a fresh initial state starts bare-handed with no stock and a full field", () => {
    const state = createInitialVeinState(1234, veinContent);
    expect(state.version).toBe(1);
    expect(state.pickaxesOwned).toEqual([]);
    expect(equippedLevel(state)).toBe(0);
    expect(state.stock).toEqual({});
    expect(state.characterCell).toBe(0);
    expect(state.cells).toHaveLength(120);
  });
});

describe("layer draw entries — contract §3 role weights and the collapse rule", () => {
  it("Coal layer 1 draws coal at weight 1 and lignite at 1/7", () => {
    expect(layerDrawEntries(veinContent, "Coal", 0)).toEqual([
      { weight: 1, value: "coal" },
      { weight: 1 / 7, value: "lignite" },
    ]);
  });

  it("cassiterite's repeated tin collapses to a single weight-1 entry per layer", () => {
    expect(layerDrawEntries(veinContent, "Cassiterite", 0)).toEqual([{ weight: 1, value: "tin" }]);
    expect(layerDrawEntries(veinContent, "Cassiterite", 2)).toEqual([
      { weight: 1, value: "cassiterite" },
      { weight: 1, value: "tin" },
    ]);
    expect(layerDrawEntries(veinContent, "Cassiterite", 3)).toEqual([{ weight: 1, value: "tin" }]);
  });

  it("OilSand's identical roles collapse to one entry; Redstone keeps its 1/7 sporadic", () => {
    expect(layerDrawEntries(veinContent, "OilSand", 1)).toEqual([{ weight: 1, value: "oilsands" }]);
    expect(layerDrawEntries(veinContent, "Redstone", 1)).toEqual([
      { weight: 1, value: "ruby" },
      { weight: 1, value: "redstone" },
      { weight: 1 / 7, value: "cinnabar" },
    ]);
  });

  it("a sporadic-only material keeps 1/7 and a shared material never double-counts", () => {
    const lapis = layerDrawEntries(veinContent, "Lapis", 0);
    expect(lapis).toContainEqual({ weight: 1 / 7, value: "calcite" });
    expect(lapis).toContainEqual({ weight: 1, value: "lazurite" });
    expect(lapis).toHaveLength(new Set(lapis.map((entry) => entry.value)).size);
  });

  it("draws respect the 1/7 sporadic rarity within loose statistical bounds", () => {
    let rng: RngState = createRng("sporadic-draws");
    let cinnabar = 0;
    const draws = 2000;
    for (let i = 0; i < draws; i += 1) {
      const draw = drawLayerMaterial(veinContent, "Redstone", 0, rng);
      if (draw.value === "cinnabar") cinnabar += 1;
      rng = draw.rng;
    }
    const fraction = cinnabar / draws;
    expect(fraction).toBeGreaterThan(0.04);
    expect(fraction).toBeLessThan(0.26);
  });

  it("identical seeds produce an identical yield sequence", () => {
    const sequence = (seed: string): string[] => {
      let rng: RngState = createRng(seed);
      const out: string[] = [];
      for (let i = 0; i < 300; i += 1) {
        const draw = drawLayerMaterial(veinContent, "Copper", i % 4, rng);
        out.push(draw.value);
        rng = draw.rng;
      }
      return out;
    };
    expect(sequence("yield-seed")).toEqual(sequence("yield-seed"));
    expect(sequence("yield-seed-a")).not.toEqual(sequence("yield-seed-b"));
  });
});

describe("respawn — the persistent min-2 guarantee (quickstart Scenario 3)", () => {
  it("a floor-protected mix's last instance respawns as the same mix, fresh and unknown", () => {
    const fillerMixes = veinContent.mixes.filter((mix) => mix.id !== "Coal").map((mix) => mix.id);
    const cells: VeinCell[] = [];
    for (let i = 0; i < 118; i += 1) cells.push(mkCell(fillerMixes[i % fillerMixes.length]));
    cells.push(mkCell("Coal"), mkCell("Coal"));
    const respawn = respawnVein(cells, 118, createRng("respawn-seed"), veinContent);
    expect(respawn.value.mixId).toBe("Coal");
    expect(respawn.value.layerIndex).toBe(0);
    expect(respawn.value.discoveredProgress).toBe(0);
    expect(respawn.value.identified).toBe(false);
    const budget = d(veinContent.tuning.blocksPerLayerBase + 5);
    expect(respawn.value.remainders.map((qty) => qty.toString())).toEqual([
      budget.toString(),
      budget.toString(),
      budget.toString(),
      budget.toString(),
    ]);
  });

  it("mining out both floor instances keeps the same mix alive forever", () => {
    const fillerMixes = veinContent.mixes.filter((mix) => mix.id !== "Magnetite").map((mix) => mix.id);
    let cells: VeinCell[] = [];
    for (let i = 0; i < 118; i += 1) cells.push(mkCell(fillerMixes[i % fillerMixes.length]));
    cells.push(mkCell("Magnetite"), mkCell("Magnetite"));
    let rng: RngState = createRng("floor-chain");
    for (const index of [118, 119]) {
      const respawn = respawnVein(cells, index, rng, veinContent);
      expect(respawn.value.mixId).toBe("Magnetite");
      cells = cells.map((cell, i) => (i === index ? respawn.value : cell));
      rng = respawn.rng;
    }
    const counts = fieldMixCounts(cells);
    expect(counts.get("Magnetite")).toBe(2);
  });

  it("a mix above the guarantee respawns through the weight lottery and the world stays alive", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const cells: VeinCell[] = [];
      for (const mix of veinContent.mixes) {
        cells.push(mkCell(mix.id), mkCell(mix.id));
      }
      cells.push(mkCell("LigniteCoal"));
      for (let i = cells.length; i < 120; i += 1) cells.push(mkCell("Coal"));
      const respawn = respawnVein(cells, 0, createRng(`lottery-${seed}`), veinContent);
      expect(veinContent.mixes.some((mix) => mix.id === respawn.value.mixId)).toBe(true);
      const updated = cells.map((cell, i) => (i === 0 ? respawn.value : cell));
      const counts = fieldMixCounts(updated);
      for (const mix of veinContent.mixes) {
        expect(counts.get(mix.id) ?? 0, `seed ${seed} mix ${mix.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("nextUnknownCell — row-major staircase targeting (worker decision 3)", () => {
  it("scans from the top-left and returns the first unknown cell", () => {
    const field = generateVeinField(createRng("scan-seed"), veinContent);
    const identified = field.value.map((cell, i) => (i < 5 ? { ...cell, identified: true } : cell));
    expect(nextUnknownCell(identified, 1, veinContent)).toBe(5);
  });

  it("skips tier-blocked unknown cells anywhere in the scan so the walk never ping-pongs", () => {
    const cells: VeinCell[] = [mkCell("Cassiterite"), mkCell("Magnetite")];
    for (let i = cells.length; i < 120; i += 1) cells.push(mkCell("Coal"));
    expect(nextUnknownCell(cells, 1, veinContent)).toBe(2);
    expect(nextUnknownCell(cells, 3, veinContent)).toBe(0);
  });

  it("lands on the first minable unknown cell past any blocked stretch", () => {
    const blockedField = generateVeinField(createRng("scan-seed"), veinContent);
    const cells = blockedField.value.map((cell, i) =>
      i === 0 ? mkCell("Cassiterite") : { ...cell, identified: i < 3 },
    );
    expect(nextUnknownCell(cells, 1, veinContent)).toBe(3);
    expect(nextUnknownCell(cells, 3, veinContent)).toBe(0);
  });

  it("bare hands find nothing to discover until a pickaxe is crafted", () => {
    const field = generateVeinField(createRng("scan-seed"), veinContent);
    expect(nextUnknownCell(field.value, 0, veinContent)).toBeNull();
  });

  it("returns null when every cell is identified", () => {
    const field = generateVeinField(createRng("scan-seed"), veinContent);
    const allIdentified = field.value.map((cell) => ({ ...cell, identified: true }));
    expect(nextUnknownCell(allIdentified, 3, veinContent)).toBeNull();
  });

  it("cellMinable gates by current-layer material levels and bare hands", () => {
    const magnetite = mkCell("Magnetite");
    expect(cellMinable(magnetite, 0, veinContent)).toBe(false);
    expect(cellMinable(magnetite, 1, veinContent)).toBe(false);
    expect(cellMinable(magnetite, 2, veinContent)).toBe(true);
    const coal = mkCell("Coal");
    expect(cellMinable(coal, 1, veinContent)).toBe(true);
  });
});
describe("applyVeinCommand — gather (US1)", () => {
  it("a fresh profile gathers flint and wood with no gate, amounts exact", () => {
    const state = createInitialVeinState(1, veinContent);
    const flint = applyVeinCommand(state, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(flint.blockReason).toBeNull();
    expect(flint.state.stock["flint"]?.toString()).toBe("1");
    expect(flint.state.stock["wood"]).toBeUndefined();
    const wood = applyVeinCommand(flint.state, { kind: "gather", sourceId: "forest-wood" }, veinContent);
    expect(wood.blockReason).toBeNull();
    expect(wood.state.stock["wood"]?.toString()).toBe("1");
    expect(wood.state.stock["flint"]?.toString()).toBe("1");
  });

  it("gathering never consumes rng or touches cells or pickaxes", () => {
    const state = createInitialVeinState(1, veinContent);
    const gathered = applyVeinCommand(state, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(gathered.state.rng).toEqual(state.rng);
    expect(gathered.state.cells).toBe(state.cells);
    expect(gathered.state.pickaxesOwned).toEqual(state.pickaxesOwned);
  });

  it("an unknown source id is denied with the same state reference", () => {
    const state = createInitialVeinState(1, veinContent);
    const denied = applyVeinCommand(state, { kind: "gather", sourceId: "quarry" }, veinContent);
    expect(denied.blockReason).toBe("invalid-command");
    expect(denied.state).toBe(state);
  });
});

function withStock(state: ReturnType<typeof createInitialVeinState>, entries: Record<string, string>) {
  const stock = { ...state.stock };
  for (const [id, qty] of Object.entries(entries)) stock[id] = d(qty);
  return { ...state, stock };
}

describe("applyVeinCommand — smelt (US2)", () => {
  it("smelts 1 ore into 1 ingot from every contract source", () => {
    for (const recipe of veinContent.smeltRecipes) {
      for (const oreId of recipe.sources) {
        const state = withStock(createInitialVeinState(1, veinContent), { [oreId]: "3" });
        const result = applyVeinCommand(state, { kind: "smelt", oreId }, veinContent);
        expect(result.blockReason, `${oreId}`).toBeNull();
        expect(result.state.stock[oreId]?.toString()).toBe("2");
        expect(result.state.stock[recipe.ingotId]?.toString()).toBe("1");
      }
    }
  });

  it("denies non-source and exempt ores without consuming anything", () => {
    const state = withStock(createInitialVeinState(1, veinContent), { lignite: "5", coal: "5", tin: "5", copper: "1" });
    for (const oreId of ["lignite", "coal", "tin", "rocksalt"]) {
      const denied = applyVeinCommand(state, { kind: "smelt", oreId }, veinContent);
      expect(denied.blockReason, oreId).toBe("invalid-command");
      expect(denied.state).toBe(state);
    }
  });

  it("denies smelting without ore and consumes nothing", () => {
    const state = createInitialVeinState(1, veinContent);
    const denied = applyVeinCommand(state, { kind: "smelt", oreId: "copper" }, veinContent);
    expect(denied.blockReason).toBe("missing-input");
    expect(denied.state).toBe(state);
  });
});

describe("applyVeinCommand — craftPickaxe (US2)", () => {
  it("runs the tier 1 to 3 ladder from smelted inputs and keeps owned tiers permanent", () => {
    const state = withStock(createInitialVeinState(1, veinContent), {
      flint: "5",
      wood: "6",
      copperIngot: "5",
      ironIngot: "8",
    });
    const first = applyVeinCommand(state, { kind: "craftPickaxe", tier: 1 }, veinContent);
    expect(first.blockReason).toBeNull();
    expect(first.state.pickaxesOwned).toEqual([1]);
    expect(first.state.stock["flint"]?.toString()).toBe("0");
    expect(first.state.stock["wood"]?.toString()).toBe("4");
    expect(equippedLevel(first.state)).toBe(1);

    const second = applyVeinCommand(first.state, { kind: "craftPickaxe", tier: 2 }, veinContent);
    expect(second.blockReason).toBeNull();
    expect(second.state.pickaxesOwned).toEqual([1, 2]);
    expect(second.state.stock["copperIngot"]?.toString()).toBe("0");
    expect(equippedLevel(second.state)).toBe(2);

    const third = applyVeinCommand(second.state, { kind: "craftPickaxe", tier: 3 }, veinContent);
    expect(third.blockReason).toBeNull();
    expect(third.state.pickaxesOwned).toEqual([1, 2, 3]);
    expect(third.state.stock["ironIngot"]?.toString()).toBe("0");
    expect(equippedLevel(third.state)).toBe(3);

    const recraft = applyVeinCommand(third.state, { kind: "craftPickaxe", tier: 1 }, veinContent);
    expect(recraft.blockReason).toBe("already-installed");
    expect(recraft.state).toBe(third.state);
  });

  it("denies the tier skip: iron sources alone do not unlock tier 3 without tier 1", () => {
    const state = withStock(createInitialVeinState(1, veinContent), { ironIngot: "8", wood: "2", copperIngot: "5" });
    const skipped = applyVeinCommand(state, { kind: "craftPickaxe", tier: 3 }, veinContent);
    expect(skipped.blockReason).toBe("locked");
    expect(skipped.state).toBe(state);
    const tier2First = applyVeinCommand(state, { kind: "craftPickaxe", tier: 2 }, veinContent);
    expect(tier2First.blockReason).toBe("locked");
  });

  it("denies missing inputs without consuming anything", () => {
    const state = withStock(createInitialVeinState(1, veinContent), { flint: "4", wood: "2" });
    const denied = applyVeinCommand(state, { kind: "craftPickaxe", tier: 1 }, veinContent);
    expect(denied.blockReason).toBe("missing-input");
    expect(denied.state).toBe(state);
    expect(denied.state.stock["flint"]?.toString()).toBe("4");
  });

  it("denies unknown tiers defensively", () => {
    const state = createInitialVeinState(1, veinContent);
    const denied = applyVeinCommand(state, { kind: "craftPickaxe", tier: 4 }, veinContent);
    expect(denied.blockReason).toBe("invalid-command");
    expect(denied.state).toBe(state);
  });
});

describe("applyVeinCommand — discover, mineBlock, mineVein (US3 / SC-005)", () => {
  function coalFieldState(): ReturnType<typeof createInitialVeinState> {
    const base = createInitialVeinState(7, veinContent);
    const cells = base.cells.map((cell, index) => (index === 0 ? mkCell("Coal") : cell));
    return { ...base, cells, pickaxesOwned: [1] };
  }

  function mineTimes(state: ReturnType<typeof createInitialVeinState>, times: number) {
    let mined = state;
    for (let i = 0; i < times; i += 1) {
      const result = applyVeinCommand(mined, { kind: "mineBlock" }, veinContent);
      expect(result.blockReason).toBeNull();
      mined = result.state;
    }
    return mined;
  }

  const yieldSum = (stock: Record<string, ReturnType<typeof d>>): string =>
    (stock["coal"] ?? d(0)).add(stock["lignite"] ?? d(0)).toString();

  it("discover walks to the first unknown cell; the 10th successful block identifies the vein", () => {
    const state = coalFieldState();
    const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent);
    expect(discovered.blockReason).toBeNull();
    expect(discovered.state.characterCell).toBe(0);
    const nine = mineTimes(discovered.state, 9);
    expect(nine.cells[0].discoveredProgress).toBe(9);
    expect(nine.cells[0].identified).toBe(false);
    const tenth = applyVeinCommand(nine, { kind: "mineBlock" }, veinContent);
    expect(tenth.blockReason).toBeNull();
    expect(tenth.state.cells[0].discoveredProgress).toBe(10);
    expect(tenth.state.cells[0].identified).toBe(true);
    expect(yieldSum(tenth.state.stock)).toBe("10");
  });

  it("mineVein yields from a discovered row regardless of character position", () => {
    const state = coalFieldState();
    const identified = mineTimes(applyVeinCommand(state, { kind: "discover" }, veinContent).state, 10);
    const walked = applyVeinCommand(identified, { kind: "discover" }, veinContent);
    expect(walked.state.characterCell).toBe(2);
    const row = applyVeinCommand(walked.state, { kind: "mineVein", cellIndex: 0 }, veinContent);
    expect(row.blockReason).toBeNull();
    expect(row.state.cells[0].discoveredProgress).toBe(10);
    expect(row.state.cells[0].identified).toBe(true);
    expect(row.state.cells[0].remainders[1].toString()).toBe("5");
    expect(yieldSum(row.state.stock)).toBe("11");
  });

  it("tier-blocked mining yields nothing, consumes no block, but advances the rng", () => {
    const base = createInitialVeinState(7, veinContent);
    const cells = base.cells.map((cell, index) => (index === 0 ? mkCell("Magnetite") : cell));
    const state = { ...base, cells, pickaxesOwned: [1] };
    const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
    expect(result.blockReason).toBe("tool-gap");
    expect(result.state.cells[0].remainders[0].toString()).toBe(state.cells[0].remainders[0].toString());
    expect(result.state.cells[0].discoveredProgress).toBe(0);
    expect(Object.keys(result.state.stock)).toHaveLength(0);
    expect(result.state.rng).not.toEqual(state.rng);
  });

  it("bare hands mine nothing", () => {
    const state = createInitialVeinState(7, veinContent);
    const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
    expect(result.blockReason).toBe("tool-gap");
    expect(result.state.rng).not.toEqual(state.rng);
  });

  it("descends through the four layers, then respawns the depleted cell as unknown and fresh", () => {
    const base = createInitialVeinState(7, veinContent);
    const one = d(1);
    const cells = base.cells.map((cell, index) =>
      index === 0
        ? { ...mkCell("Coal"), remainders: [one, one, one, one] as [ReturnType<typeof d>, ReturnType<typeof d>, ReturnType<typeof d>, ReturnType<typeof d>] }
        : cell,
    );
    const state = { ...base, cells, pickaxesOwned: [3] };
    let mined = state;
    for (let i = 0; i < 4; i += 1) {
      const result = applyVeinCommand(mined, { kind: "mineBlock" }, veinContent);
      expect(result.blockReason).toBeNull();
      mined = result.state;
      if (i < 3) expect(mined.cells[0].layerIndex).toBe(i + 1);
    }
    const respawned = mined.cells[0];
    expect(respawned.identified).toBe(false);
    expect(respawned.discoveredProgress).toBe(0);
    expect(respawned.layerIndex).toBe(0);
    const mix = veinContent.mixes.find((entry) => entry.id === respawned.mixId);
    expect(mix).toBeDefined();
    const freshBudget = d(veinContent.tuning.blocksPerLayerBase + (mix?.density ?? 0));
    for (const remainder of respawned.remainders) {
      expect(remainder.toString()).toBe(freshBudget.toString());
    }
  });

  it("discover is blocked when every cell is identified", () => {
    const base = createInitialVeinState(7, veinContent);
    const cells = base.cells.map((cell) => ({ ...cell, identified: true }));
    const state = { ...base, cells };
    const result = applyVeinCommand(state, { kind: "discover" }, veinContent);
    expect(result.blockReason).toBe("exhausted");
    expect(result.state).toBe(state);
  });

  it("mineVein rejects out-of-range and undiscovered cells", () => {
    const state = createInitialVeinState(7, veinContent);
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: -1 }, veinContent).blockReason).toBe("invalid-command");
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: 120 }, veinContent).blockReason).toBe("invalid-command");
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: 0 }, veinContent).blockReason).toBe("invalid-command");
  });
});
