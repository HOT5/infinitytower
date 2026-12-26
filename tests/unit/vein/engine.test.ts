import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { layerBlockBudget, veinContent } from "../../../src/content/veins";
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
  const budget = d(layerBlockBudget(mix));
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

function primaryLevelOf(mixId: string): number {
  const mix = veinContent.mixes.find((entry) => entry.id === mixId)!;
  const material = veinContent.materials.find((entry) => entry.id === mix.roles.primary)!;
  return material.level;
}

describe("vein field lattice — equal shares by formula (quickstart Scenario 2, SC-002)", () => {
  it("the mix at content index m owns the cells ≡ m (mod 21): shares 6/5, every index owned exactly once", () => {
    const cells = generateVeinField(veinContent);
    expect(cells).toHaveLength(veinContent.tuning.gridCells);
    const counts = fieldMixCounts(cells);
    for (let m = 0; m < veinContent.mixes.length; m += 1) {
      const owned = cells.flatMap((cell, index) => (index % 21 === m ? [cell] : []));
      expect(owned).toHaveLength(m < 15 ? 6 : 5);
      for (const cell of owned) expect(cell.mixId).toBe(veinContent.mixes[m].id);
      expect(counts.get(veinContent.mixes[m].id)).toBe(m < 15 ? 6 : 5);
    }
  });

  it("no two same-mix cells share a grid edge on the 15×8 grid", () => {
    const cells = generateVeinField(veinContent);
    for (const mix of veinContent.mixes) {
      const indexes = cells.flatMap((cell, index) => (cell.mixId === mix.id ? [index] : []));
      for (const a of indexes) {
        for (const b of indexes) {
          if (a === b) continue;
          const sameRow = Math.floor(a / 15) === Math.floor(b / 15);
          expect(sameRow && Math.abs(a - b) === 1, `${mix.id} ${a}/${b} horizontal`).toBe(false);
          expect(Math.abs(a - b), `${mix.id} ${a}/${b} vertical`).not.toBe(15);
        }
      }
    }
  });

  it("two fresh profiles with different seeds produce identical layouts — placement consumes no randomness", () => {
    const first = createInitialVeinState(1, veinContent);
    const second = createInitialVeinState(999_999, veinContent);
    expect(second.cells.map((cell) => cell.mixId)).toEqual(first.cells.map((cell) => cell.mixId));
    for (let i = 0; i < 120; i += 1) {
      expect(second.cells[i].remainders.map(String), `cell ${i}`).toEqual(first.cells[i].remainders.map(String));
      expect(second.cells[i].layerIndex).toBe(first.cells[i].layerIndex);
      expect(second.cells[i].identified).toBe(first.cells[i].identified);
    }
    expect(second.rng).not.toEqual(first.rng);
  });

  it("a fresh initial state starts bare-handed with no stock and a full field", () => {
    const state = createInitialVeinState(1234, veinContent);
    expect(state.version).toBe(2);
    expect(state.pickaxesOwned).toEqual([]);
    expect(equippedLevel(state)).toBe(0);
    expect(state.stock).toEqual({});
    expect(state.characterCell).toBe(0);
    expect(state.cells).toHaveLength(120);
    expect(state.rng.counter).toBe(0);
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
    const coalMix = veinContent.mixes.find((entry) => entry.id === "Coal")!;
    const budget = d(layerBlockBudget(coalMix));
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

describe("nextUnknownCell — always-move discover with primary-role reachability (FR-001/FR-002)", () => {
  it("standing on a walkable unknown cell, the scan walks to a different one — the silent no-op is gone", () => {
    const cells = generateVeinField(veinContent);
    expect(nextUnknownCell(cells, 1, veinContent, 0)).toBe(1);
    expect(nextUnknownCell(cells, 1, veinContent, 1)).toBe(0);
  });

  it("skips identified cells and non-walkable mixes anywhere in the scan", () => {
    const cells = generateVeinField(veinContent).map((cell, i) => (i < 2 ? { ...cell, identified: true } : cell));
    expect(nextUnknownCell(cells, 1, veinContent, 0)).toBe(4);
    const cells2 = generateVeinField(veinContent).map((cell, i) => (i < 4 ? { ...cell, identified: true } : cell));
    expect(nextUnknownCell(cells2, 1, veinContent, 0)).toBe(4);
  });

  it("tier ladder: 80 walkable cells at tier 1, 108 at tier 2, 114 at tier 3; Redstone never", () => {
    const walkableCount = (tier: number): number => {
      let count = 0;
      for (let c = 0; c < 120; c += 1) {
        const cells = generateVeinField(veinContent).map((cell, i) => ({ ...cell, identified: i !== c }));
        if (nextUnknownCell(cells, tier, veinContent, -1) === c) count += 1;
      }
      return count;
    };
    expect(walkableCount(1)).toBe(80);
    expect(walkableCount(2)).toBe(108);
    expect(walkableCount(3)).toBe(114);
    const cells = generateVeinField(veinContent);
    for (let c = 0; c < 120; c += 1) {
      const only = cells.map((cell, i) => ({ ...cell, identified: i !== c }));
      const target = nextUnknownCell(only, 1, veinContent, -1);
      if (target === c) {
        expect(primaryLevelOf(cells[c].mixId), `tier 1 cell ${c}`).toBeLessThanOrEqual(1);
        expect(cells[c].mixId, `tier 1 Redstone inert`).not.toBe("Redstone");
      }
    }
  });

  it("bare hands find nothing to discover until a pickaxe is crafted", () => {
    const cells = generateVeinField(veinContent);
    expect(nextUnknownCell(cells, 0, veinContent, 0)).toBeNull();
  });

  it("returns null when every cell is identified", () => {
    const cells = generateVeinField(veinContent).map((cell) => ({ ...cell, identified: true }));
    expect(nextUnknownCell(cells, 3, veinContent, 0)).toBeNull();
  });

  it("cellMinable keeps the shipped any-role semantics for extraction and row buttons", () => {
    const magnetite = mkCell("Magnetite");
    expect(cellMinable(magnetite, 0, veinContent)).toBe(false);
    expect(cellMinable(magnetite, 1, veinContent)).toBe(false);
    expect(cellMinable(magnetite, 2, veinContent)).toBe(true);
    const coal = mkCell("Coal");
    expect(cellMinable(coal, 1, veinContent)).toBe(true);
    const redstone = mkCell("Redstone");
    expect(cellMinable(redstone, 1, veinContent)).toBe(true);
  });
});
describe("identification safety — SC-004 full-field simulation at every walkable tier", () => {
  it("the 10th successful block always precedes the final block; only Manganese/Soapstone park at tier 1", () => {
    for (const tier of [1, 2, 3]) {
      for (const mix of veinContent.mixes) {
        if (primaryLevelOf(mix.id) > tier) continue;
        const threshold = veinContent.tuning.identificationThreshold;
        const total = layerBlockBudget(mix) * 4;
        const base = createInitialVeinState(42, veinContent);
        const cells = base.cells.map((cell, index) => (index === 0 ? mkCell(mix.id) : cell));
        let state = { ...base, cells, pickaxesOwned: [tier] };
        let successes = 0;
        let identifiedAt = -1;
        let parked = false;
        for (let clicks = 0; clicks < total + 60; clicks += 1) {
          const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
          state = result.state;
          if (result.blockReason === "tool-gap") {
            const cell = state.cells[0];
            if (!cellMinable(cell, tier, veinContent) && cell.discoveredProgress < threshold) {
              parked = true;
              break;
            }
            continue;
          }
          successes += 1;
          const cell = state.cells[0];
          if (cell.identified) {
            identifiedAt = successes;
            break;
          }
          if (cell.discoveredProgress === 0 && cell.layerIndex === 0 && !cell.identified && successes > 0) {
            throw new Error(`mix ${mix.id} at tier ${tier} depleted before identification`);
          }
        }
        if (parked) {
          expect(tier, `mix ${mix.id} parks only at tier 1`).toBe(1);
          expect(["Manganese", "Soapstone"], `mix ${mix.id} parks`).toContain(mix.id);
          expect(state.cells[0].discoveredProgress).toBeLessThan(threshold);
        } else {
          expect(identifiedAt, `mix ${mix.id} at tier ${tier} identifies`).toBeGreaterThan(0);
          expect(identifiedAt).toBeLessThan(total);
        }
      }
    }
  });

  it("the descend branch keeps the identified flag across layers", () => {
    const base = createInitialVeinState(42, veinContent);
    const cells = base.cells.map((cell, index) => (index === 0 ? mkCell("Coal") : cell));
    let state = { ...base, cells, pickaxesOwned: [1] };
    for (let i = 0; i < 10; i += 1) {
      state = applyVeinCommand(state, { kind: "mineBlock" }, veinContent).state;
    }
    expect(state.cells[0].identified).toBe(true);
    expect(state.cells[0].layerIndex).toBe(1);
    for (let i = 0; i < 8; i += 1) {
      state = applyVeinCommand(state, { kind: "mineBlock" }, veinContent).state;
    }
    expect(state.cells[0].layerIndex).toBe(2);
    expect(state.cells[0].identified).toBe(true);
    expect(state.cells[0].discoveredProgress).toBe(10);
  });

  it("depletion after identification respawns the cell fresh and the field keeps its 120 cap", () => {
    const base = createInitialVeinState(42, veinContent);
    const one = d(1);
    const cells = base.cells.map((cell, index) =>
      index === 0
        ? { ...mkCell("Coal"), remainders: [one, one, one, one] as VeinCell["remainders"], identified: true, discoveredProgress: 10 }
        : cell,
    );
    let state = { ...base, cells, pickaxesOwned: [3] };
    for (let i = 0; i < 4; i += 1) {
      state = applyVeinCommand(state, { kind: "mineVein", cellIndex: 0 }, veinContent).state;
    }
    expect(state.cells).toHaveLength(120);
    expect(state.cells[0].discoveredProgress).toBe(0);
    expect(state.cells[0].identified).toBe(false);
    expect(state.cells[0].layerIndex).toBe(0);
    const mix = veinContent.mixes.find((entry) => entry.id === state.cells[0].mixId);
    expect(mix).toBeDefined();
    const freshBudget = d(layerBlockBudget(mix!));
    for (const remainder of state.cells[0].remainders) {
      expect(remainder.toString()).toBe(freshBudget.toString());
    }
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

describe("applyVeinCommand — discover, mineBlock, mineVein (US1 / US3 / SC-001, SC-005, SC-006)", () => {
  function coalFieldState(): ReturnType<typeof createInitialVeinState> {
    const base = createInitialVeinState(7, veinContent);
    return { ...base, pickaxesOwned: [1] };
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

  it("discover always walks to a different cell; the 10th successful block identifies the vein", () => {
    const state = coalFieldState();
    const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent);
    expect(discovered.blockReason).toBeNull();
    expect(discovered.state.characterCell).not.toBe(state.characterCell);
    expect(discovered.state.characterCell).toBe(1);
    const nine = mineTimes(discovered.state, 9);
    expect(nine.cells[1].discoveredProgress).toBe(9);
    expect(nine.cells[1].identified).toBe(false);
    const tenth = applyVeinCommand(nine, { kind: "mineBlock" }, veinContent);
    expect(tenth.blockReason).toBeNull();
    expect(tenth.state.cells[1].discoveredProgress).toBe(10);
    expect(tenth.state.cells[1].identified).toBe(true);
    expect(yieldSum(tenth.state.stock)).toBe("10");
  });

  it("tier 0 discover is denied with the tool-gap reason and no movement", () => {
    const state = createInitialVeinState(7, veinContent);
    const result = applyVeinCommand(state, { kind: "discover" }, veinContent);
    expect(result.blockReason).toBe("tool-gap");
    expect(result.state).toBe(state);
  });

  it("mineVein yields from a discovered row regardless of character position", () => {
    const state = coalFieldState();
    const identified = mineTimes(state, 10);
    expect(identified.cells[0].identified).toBe(true);
    const walked = applyVeinCommand(identified, { kind: "discover" }, veinContent);
    expect(walked.state.characterCell).toBe(1);
    const row = applyVeinCommand(walked.state, { kind: "mineVein", cellIndex: 0 }, veinContent);
    expect(row.blockReason).toBeNull();
    expect(row.state.cells[0].discoveredProgress).toBe(10);
    expect(row.state.cells[0].identified).toBe(true);
    expect(row.state.cells[0].remainders[1].toString()).toBe("7");
    expect(yieldSum(row.state.stock)).toBe("11");
  });

  it("Manganese and Soapstone park at 8/10 at tier 1; the scan skips them; tier 2 completes them", () => {
    for (const mixId of ["Manganese", "Soapstone"]) {
      const base = createInitialVeinState(7, veinContent);
      const cells = base.cells.map((cell, index) => (index === 0 ? mkCell(mixId) : cell));
      let state = { ...base, cells, pickaxesOwned: [1] };
      let successes = 0;
      let attempts = 0;
      while (successes < 8) {
        attempts += 1;
        expect(attempts, `${mixId} reaches 8 successes`).toBeLessThan(200);
        const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
        state = result.state;
        if (result.blockReason === null) successes += 1;
      }
      expect(state.cells[0].discoveredProgress).toBe(8);
      expect(state.cells[0].identified).toBe(false);
      const parked = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
      expect(parked.blockReason).toBe("tool-gap");
      expect(parked.state.cells[0].discoveredProgress).toBe(8);
      expect(nextUnknownCell(parked.state.cells, 1, veinContent, 0)).not.toBe(0);
      const tier2 = { ...state, pickaxesOwned: [1, 2] };
      let progress = 8;
      let resumed = tier2;
      attempts = 0;
      while (progress < 10) {
        attempts += 1;
        expect(attempts, `${mixId} resumes at tier 2`).toBeLessThan(200);
        const result = applyVeinCommand(resumed, { kind: "mineBlock" }, veinContent);
        resumed = result.state;
        if (result.blockReason === null) progress = resumed.cells[0].discoveredProgress;
      }
      expect(resumed.cells[0].identified).toBe(true);
      expect(resumed.cells[0].discoveredProgress).toBe(10);
    }
  });

  it("every discover → mine-block cycle identifies a new vein row within 25 clicks (SC-001)", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of [11, 22, 33, 44, 55]) {
        let state = { ...createInitialVeinState(seed, veinContent), pickaxesOwned: [tier] };
        let identifiedRows = 0;
        let cycles = 0;
        while (identifiedRows < 5 && cycles < 40) {
          cycles += 1;
          const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent);
          expect(discovered.blockReason, `seed ${seed} tier ${tier} discover`).toBeNull();
          state = discovered.state;
          const target = state.characterCell;
          let mineClicks = 0;
          let done = false;
          let parked = false;
          while (mineClicks < 25 && !done && !parked) {
            mineClicks += 1;
            const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent);
            state = result.state;
            const cell = state.cells[target];
            if (result.blockReason === null) {
              if (cell.identified) done = true;
            } else if (!cellMinable(cell, tier, veinContent) && cell.discoveredProgress < 10) {
              parked = true;
            }
          }
          if (done) {
            identifiedRows += 1;
            expect(mineClicks, `seed ${seed} tier ${tier} cycle ${cycles}`).toBeLessThanOrEqual(25);
          } else {
            expect(parked, `seed ${seed} tier ${tier} cycle ${cycles} outcome`).toBe(true);
            expect(tier, `seed ${seed} parked tier`).toBe(1);
            expect(["Manganese", "Soapstone"]).toContain(state.cells[target].mixId);
          }
        }
        expect(identifiedRows, `seed ${seed} tier ${tier}`).toBeGreaterThanOrEqual(5);
      }
    }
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
    const freshBudget = d(layerBlockBudget(mix!));
    for (const remainder of respawned.remainders) {
      expect(remainder.toString()).toBe(freshBudget.toString());
    }
  });

  it("discover is blocked when every cell is identified", () => {
    const base = createInitialVeinState(7, veinContent);
    const cells = base.cells.map((cell) => ({ ...cell, identified: true }));
    const state = { ...base, cells, pickaxesOwned: [1] };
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
