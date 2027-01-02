import { describe, expect, it } from "vitest";
import { d, type Decimal } from "../../../src/lib/decimal";
import { layerBlockBudget, VEIN_LAYER_COUNT, veinContent } from "../../../src/content/veins";
import {
  applyVeinCommand,
  createInitialVeinState,
  drawLayerMaterial,
  equippedLevel,
  generateVeinField,
  layerDrawEntries,
  layerRequiredLevel,
  nextUnknownCell,
  respawnVein,
  veinRequiredLevel,
  weightedPick,
} from "../../../src/engine/vein";
import { veinCatalog } from "../../../src/engine/next/modules/vein/content";
import {
  createInitialVeinSlice,
  drawLayerMaterial as nextDrawLayerMaterial,
  equippedLevel as nextEquippedLevel,
  generateVeinField as nextGenerateVeinField,
  layerDrawEntries as nextLayerDrawEntries,
  layerRequiredLevel as nextLayerRequiredLevel,
  nextUnknownCell as nextNextUnknownCell,
  respawnVein as nextRespawnVein,
  veinRequiredLevel as nextVeinRequiredLevel,
  weightedPick as nextWeightedPick,
} from "../../../src/engine/next/modules/vein/simulation";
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

  it("a fresh initial state starts bare-handed with a full field", () => {
    const state = createInitialVeinState(1234, veinContent);
    expect(state.version).toBe(4);
    expect(state.pickaxesOwned).toEqual([]);
    expect(equippedLevel(state)).toBe(0);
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

describe("nextUnknownCell — always-move discover scan (FR-001/FR-002)", () => {
  it("standing on an unknown cell, the scan walks to a different one — the silent no-op is gone", () => {
    const cells = generateVeinField(veinContent);
    expect(nextUnknownCell(cells, 0)).toBe(1);
    expect(nextUnknownCell(cells, 1)).toBe(0);
  });

  it("skips identified cells anywhere in the scan", () => {
    const cells = generateVeinField(veinContent).map((cell, i) => (i < 2 ? { ...cell, identified: true } : cell));
    expect(nextUnknownCell(cells, 0)).toBe(2);
    const cells2 = generateVeinField(veinContent).map((cell, i) => (i < 4 ? { ...cell, identified: true } : cell));
    expect(nextUnknownCell(cells2, 0)).toBe(4);
  });

  it("every unidentified cell is a target regardless of mix level — the tier gate no longer steers the scan", () => {
    const cells = generateVeinField(veinContent);
    for (let c = 0; c < 120; c += 1) {
      const only = cells.map((cell, i) => ({ ...cell, identified: i !== c }));
      expect(nextUnknownCell(only, -1), `cell ${c}`).toBe(c);
    }
  });

  it("returns null when every cell is identified", () => {
    const cells = generateVeinField(veinContent).map((cell) => ({ ...cell, identified: true }));
    expect(nextUnknownCell(cells, 0)).toBeNull();
  });

  it("veinRequiredLevel is the max material level across the mix roles", () => {
    expect(veinRequiredLevel(veinContent, "Coal")).toBe(1);
    expect(veinRequiredLevel(veinContent, "LigniteCoal")).toBe(1);
    expect(veinRequiredLevel(veinContent, "Lapis")).toBe(1);
    expect(veinRequiredLevel(veinContent, "GarnetTin")).toBe(1);
    expect(veinRequiredLevel(veinContent, "OilSand")).toBe(1);
    expect(veinRequiredLevel(veinContent, "Magnetite")).toBe(2);
    expect(veinRequiredLevel(veinContent, "Gold")).toBe(2);
    expect(veinRequiredLevel(veinContent, "Iron")).toBe(2);
    expect(veinRequiredLevel(veinContent, "Copper")).toBe(2);
    expect(veinRequiredLevel(veinContent, "Cassiterite")).toBe(3);
    expect(veinRequiredLevel(veinContent, "Manganese")).toBe(3);
    expect(veinRequiredLevel(veinContent, "Redstone")).toBe(4);
    expect(veinRequiredLevel(veinContent, "Diamond")).toBe(4);
  });

  it("layerRequiredLevel is the lowest tier that can yield anything on that layer", () => {
    for (const mix of veinContent.mixes) {
      for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
        expect(layerRequiredLevel(veinContent, mix.id, layer), `${mix.id} L${layer + 1}`).toBeGreaterThanOrEqual(1);
      }
    }
    for (const mixId of ["Coal", "LigniteCoal", "Iron", "Copper", "Diamond", "Redstone"]) {
      for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
        expect(layerRequiredLevel(veinContent, mixId, layer), `${mixId} L${layer + 1}`).toBe(1);
      }
    }
    expect(layerRequiredLevel(veinContent, "Magnetite", 0)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Magnetite", 3)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Gold", 0)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Gold", 3)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Manganese", 0)).toBe(1);
    expect(layerRequiredLevel(veinContent, "Manganese", 1)).toBe(1);
    expect(layerRequiredLevel(veinContent, "Manganese", 2)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Manganese", 3)).toBe(2);
    expect(layerRequiredLevel(veinContent, "Cassiterite", 0)).toBe(3);
    expect(layerRequiredLevel(veinContent, "Cassiterite", 3)).toBe(3);
  });
});
describe("identification safety — SC-004 full-field simulation at every tier", () => {
  it("every mix identifies in exactly threshold presses at any tier — identification never stalls", () => {
    const threshold = veinContent.tuning.identificationThreshold;
    for (const tier of [1, 2, 3]) {
      for (const mix of veinContent.mixes) {
        const base = createInitialVeinState(42, veinContent);
        const cells = base.cells.map((cell, index) => (index === 0 ? mkCell(mix.id) : cell));
        let state = { ...base, cells, pickaxesOwned: [tier] };
        for (let press = 0; press < threshold; press += 1) {
          const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent, {});
          expect(result.blockReason, `mix ${mix.id} tier ${tier} press ${press}`).toBeNull();
          state = result.state;
          expect(state.cells[0].discoveredProgress, `mix ${mix.id} tier ${tier} press ${press}`).toBe(press + 1);
        }
        expect(state.cells[0].identified, `mix ${mix.id} tier ${tier}`).toBe(true);
      }
    }
  });

  it("the descend branch keeps the identified flag across layers", () => {
    const threshold = veinContent.tuning.identificationThreshold;
    const base = createInitialVeinState(42, veinContent);
    const one = d(1);
    const cells = base.cells.map((cell, index) =>
      index === 0
        ? mkCell("Coal", { remainders: [d(threshold), one, one, one] as VeinCell["remainders"] })
        : cell,
    );
    let state = { ...base, cells, pickaxesOwned: [1] };
    for (let i = 0; i < threshold; i += 1) {
      const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent, {});
      expect(result.blockReason, `press ${i}`).toBeNull();
      state = result.state;
    }
    expect(state.cells[0].identified).toBe(true);
    expect(state.cells[0].layerIndex).toBe(1);
    const second = applyVeinCommand(state, { kind: "mineBlock" }, veinContent, {});
    expect(second.blockReason).toBeNull();
    state = second.state;
    expect(state.cells[0].layerIndex).toBe(2);
    expect(state.cells[0].identified).toBe(true);
    expect(state.cells[0].discoveredProgress).toBe(threshold);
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
      state = applyVeinCommand(state, { kind: "mineVein", cellIndex: 0 }, veinContent, {}).state;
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

describe("applyVeinCommand — craftPickaxe (US2)", () => {
  it("runs the tier 1 to 3 ladder from smelted inputs and keeps owned tiers permanent", () => {
    let state = createInitialVeinState(1, veinContent);
    let inventory: Record<string, Decimal> = {
      flint: d(5),
      wood: d(6),
      copperIngot: d(5),
      ironIngot: d(8),
    };
    const first = applyVeinCommand(state, { kind: "craftPickaxe", tier: 1 }, veinContent, inventory);
    expect(first.blockReason).toBeNull();
    expect(first.state.pickaxesOwned).toEqual([1]);
    expect(first.spend?.["flint"]?.toString()).toBe("5");
    expect(first.spend?.["wood"]?.toString()).toBe("2");
    expect(equippedLevel(first.state)).toBe(1);
    for (const [id, qty] of Object.entries(first.spend ?? {})) {
      inventory = { ...inventory, [id]: (inventory[id] ?? d(0)).sub(qty) };
    }

    state = first.state;
    const second = applyVeinCommand(state, { kind: "craftPickaxe", tier: 2 }, veinContent, inventory);
    expect(second.blockReason).toBeNull();
    expect(second.state.pickaxesOwned).toEqual([1, 2]);
    expect(second.spend?.["copperIngot"]?.toString()).toBe("5");
    expect(equippedLevel(second.state)).toBe(2);
    for (const [id, qty] of Object.entries(second.spend ?? {})) {
      inventory = { ...inventory, [id]: (inventory[id] ?? d(0)).sub(qty) };
    }

    state = second.state;
    const third = applyVeinCommand(state, { kind: "craftPickaxe", tier: 3 }, veinContent, inventory);
    expect(third.blockReason).toBeNull();
    expect(third.state.pickaxesOwned).toEqual([1, 2, 3]);
    expect(third.spend?.["ironIngot"]?.toString()).toBe("8");
    expect(equippedLevel(third.state)).toBe(3);

    const recraft = applyVeinCommand(third.state, { kind: "craftPickaxe", tier: 1 }, veinContent, inventory);
    expect(recraft.blockReason).toBe("already-installed");
    expect(recraft.state).toBe(third.state);
  });

  it("denies the tier skip: iron sources alone do not unlock tier 3 without tier 1", () => {
    const state = createInitialVeinState(1, veinContent);
    const inventory: Record<string, Decimal> = { ironIngot: d(8), wood: d(2), copperIngot: d(5) };
    const skipped = applyVeinCommand(state, { kind: "craftPickaxe", tier: 3 }, veinContent, inventory);
    expect(skipped.blockReason).toBe("locked");
    expect(skipped.state).toBe(state);
    const tier2First = applyVeinCommand(state, { kind: "craftPickaxe", tier: 2 }, veinContent, inventory);
    expect(tier2First.blockReason).toBe("locked");
  });

  it("denies missing inputs without consuming anything", () => {
    const state = createInitialVeinState(1, veinContent);
    const inventory: Record<string, Decimal> = { flint: d(4), wood: d(2) };
    const denied = applyVeinCommand(state, { kind: "craftPickaxe", tier: 1 }, veinContent, inventory);
    expect(denied.blockReason).toBe("missing-input");
    expect(denied.state).toBe(state);
    expect(inventory["flint"]?.toString()).toBe("4");
  });

  it("denies unknown tiers defensively", () => {
    const state = createInitialVeinState(1, veinContent);
    const denied = applyVeinCommand(state, { kind: "craftPickaxe", tier: 4 }, veinContent, {});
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
      const result = applyVeinCommand(mined, { kind: "mineBlock" }, veinContent, {});
      expect(result.blockReason).toBeNull();
      mined = result.state;
    }
    return mined;
  }

  function collectGains(state: ReturnType<typeof createInitialVeinState>, times: number): { state: ReturnType<typeof createInitialVeinState>; gained: Record<string, Decimal> } {
    let mined = state;
    const gained: Record<string, Decimal> = {};
    for (let i = 0; i < times; i += 1) {
      const result = applyVeinCommand(mined, { kind: "mineBlock" }, veinContent, {});
      expect(result.blockReason).toBeNull();
      mined = result.state;
      for (const [id, qty] of Object.entries(result.gain ?? {})) {
        gained[id] = (gained[id] ?? d(0)).add(qty);
      }
    }
    return { state: mined, gained };
  }

  const yieldSum = (gained: Record<string, Decimal>): string =>
    (gained["coal"] ?? d(0)).add(gained["lignite"] ?? d(0)).toString();

  it("discover always walks to a different cell; the 10th successful block identifies the vein", () => {
    const state = coalFieldState();
    const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent, {});
    expect(discovered.blockReason).toBeNull();
    expect(discovered.state.characterCell).not.toBe(state.characterCell);
    expect(discovered.state.characterCell).toBe(1);
    const nine = mineTimes(discovered.state, 9);
    expect(nine.cells[1].discoveredProgress).toBe(9);
    expect(nine.cells[1].identified).toBe(false);
    const tenthResult = applyVeinCommand(nine, { kind: "mineBlock" }, veinContent, {});
    const tenth = tenthResult.state;
    expect(tenthResult.blockReason).toBeNull();
    expect(tenth.cells[1].discoveredProgress).toBe(10);
    expect(tenth.cells[1].identified).toBe(true);
    const firstNine = collectGains(discovered.state, 9);
    expect(yieldSum({ ...firstNine.gained, ...(tenthResult.gain ?? {}) })).toBe("10");
  });

  it("tier 0 discover is denied with the tool-gap reason and no movement", () => {
    const state = createInitialVeinState(7, veinContent);
    const result = applyVeinCommand(state, { kind: "discover" }, veinContent, {});
    expect(result.blockReason).toBe("tool-gap");
    expect(result.state).toBe(state);
  });

  it("mineVein yields from a discovered row regardless of character position", () => {
    const state = coalFieldState();
    const mined = collectGains(state, 10);
    const identified = mined.state;
    expect(identified.cells[0].identified).toBe(true);
    const walked = applyVeinCommand(identified, { kind: "discover" }, veinContent, {});
    expect(walked.state.characterCell).toBe(1);
    const row = applyVeinCommand(walked.state, { kind: "mineVein", cellIndex: 0 }, veinContent, {});
    expect(row.blockReason).toBeNull();
    expect(row.state.cells[0].discoveredProgress).toBe(10);
    expect(row.state.cells[0].identified).toBe(true);
    const coalMix = veinContent.mixes.find((entry) => entry.id === "Coal")!;
    expect(row.state.cells[0].remainders[1].toString()).toBe(d(layerBlockBudget(coalMix)).toString());
    const combined: Record<string, Decimal> = { ...mined.gained };
    for (const [id, qty] of Object.entries(row.gain ?? {})) {
      combined[id] = (combined[id] ?? d(0)).add(qty);
    }
    expect(yieldSum(combined)).toBe("11");
  });

  it("every discover → ten mine-block presses identifies a new vein row at any tier (SC-001)", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of [11, 22, 33, 44, 55]) {
        let state = { ...createInitialVeinState(seed, veinContent), pickaxesOwned: [tier] };
        const threshold = veinContent.tuning.identificationThreshold;
        for (let cycle = 0; cycle < 5; cycle += 1) {
          const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent, {});
          expect(discovered.blockReason, `seed ${seed} tier ${tier} discover`).toBeNull();
          state = discovered.state;
          const target = state.characterCell;
          for (let press = 0; press < threshold; press += 1) {
            const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent, {});
            expect(result.blockReason, `seed ${seed} tier ${tier} cycle ${cycle}`).toBeNull();
            state = result.state;
          }
          expect(state.cells[target].identified, `seed ${seed} tier ${tier} cycle ${cycle}`).toBe(true);
        }
      }
    }
  });

  it("mining an identified vein above the pickaxe tier yields nothing, consumes no block, but advances the rng", () => {
    const base = createInitialVeinState(7, veinContent);
    const cells = base.cells.map((cell, index) =>
      index === 0 ? mkCell("Magnetite", { identified: true, discoveredProgress: 10 }) : cell,
    );
    const state = { ...base, cells, pickaxesOwned: [1] };
    const result = applyVeinCommand(state, { kind: "mineVein", cellIndex: 0 }, veinContent, {});
    expect(result.blockReason).toBe("tool-gap");
    expect(result.state.cells[0].remainders[0].toString()).toBe(state.cells[0].remainders[0].toString());
    expect(result.state.cells[0].discoveredProgress).toBe(10);
    expect(result.gain).toBeUndefined();
    expect(result.state.rng).not.toEqual(state.rng);
  });

  it("bare hands mine nothing", () => {
    const state = createInitialVeinState(7, veinContent);
    const result = applyVeinCommand(state, { kind: "mineBlock" }, veinContent, {});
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
      const result = applyVeinCommand(mined, { kind: "mineBlock" }, veinContent, {});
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
    const result = applyVeinCommand(state, { kind: "discover" }, veinContent, {});
    expect(result.blockReason).toBe("exhausted");
    expect(result.state).toBe(state);
  });

  it("mineVein rejects out-of-range and undiscovered cells", () => {
    const state = createInitialVeinState(7, veinContent);
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: -1 }, veinContent, {}).blockReason).toBe("invalid-command");
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: 120 }, veinContent, {}).blockReason).toBe("invalid-command");
    expect(applyVeinCommand(state, { kind: "mineVein", cellIndex: 0 }, veinContent, {}).blockReason).toBe("invalid-command");
  });
});

describe("next vein engine parity", () => {
  it("weightedPick matches the shipped draw for the same seed, counter and entries", () => {
    const entries = [
      { weight: 1, value: "sporadic" },
      { weight: 6, value: "primary" },
    ];
    for (let counter = 0; counter < 60; counter += 1) {
      const rng = { seed: `wp-${counter % 7}`, counter };
      const shipped = weightedPick(rng, entries);
      const next = nextWeightedPick(rng, entries);
      expect(next.value).toBe(shipped.value);
      expect(next.rng).toEqual(shipped.rng);
    }
    expect(() => nextWeightedPick({ seed: "s", counter: 0 }, [])).toThrow(
      "weightedPick requires at least one entry",
    );
  });

  it("generates the same lattice field as the shipped generator", () => {
    const shippedCells = generateVeinField(veinContent);
    const nextCells = nextGenerateVeinField(veinCatalog);
    expect(nextCells).toHaveLength(shippedCells.length);
    for (let index = 0; index < shippedCells.length; index += 1) {
      expect(nextCells[index].mixId).toBe(shippedCells[index].mixId);
      expect(nextCells[index].layerIndex).toBe(0);
      expect(nextCells[index].identified).toBe(false);
      expect(nextCells[index].discoveredProgress).toBe(0);
      for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
        expect(nextCells[index].remainders[layer].toString()).toBe(shippedCells[index].remainders[layer].toString());
      }
    }
  });

  it("draws identical layer entries and required levels for every mix and layer", () => {
    for (const mix of veinContent.mixes) {
      for (let layerIndex = 0; layerIndex < VEIN_LAYER_COUNT; layerIndex += 1) {
        const shippedEntries = layerDrawEntries(veinContent, mix.id, layerIndex);
        const nextEntries = nextLayerDrawEntries(veinCatalog, mix.id, layerIndex);
        expect(nextEntries.map((entry) => [entry.value, entry.weight])).toEqual(
          shippedEntries.map((entry) => [entry.value, entry.weight]),
        );
        expect(nextVeinRequiredLevel(veinCatalog, mix.id)).toBe(veinRequiredLevel(veinContent, mix.id));
        expect(nextLayerRequiredLevel(veinCatalog, mix.id, layerIndex)).toBe(
          layerRequiredLevel(veinContent, mix.id, layerIndex),
        );
      }
    }
  });

  it("draws the same layer material for the same seed", () => {
    const rng = createRng("draw-parity");
    const shipped = drawLayerMaterial(veinContent, "Coal", 0, rng);
    const next = nextDrawLayerMaterial(veinCatalog, "Coal", 0, rng);
    expect(next.value).toBe(shipped.value);
    expect(next.rng).toEqual(shipped.rng);
  });

  it("equippedLevel follows the owned pickaxe maximum", () => {
    const slice = createInitialVeinSlice(0, veinCatalog);
    expect(nextEquippedLevel(slice)).toBe(0);
    expect(nextEquippedLevel({ ...slice, pickaxesOwned: [2] })).toBe(2);
    expect(nextEquippedLevel({ ...slice, pickaxesOwned: [1, 3] })).toBe(3);
    expect(equippedLevel(createInitialVeinState(0, veinContent))).toBe(0);
  });

  it("respawn mirrors the shipped lottery and honors the guaranteed floor without spending rng", () => {
    const cells = generateVeinField(veinContent);
    const nextCells = nextGenerateVeinField(veinCatalog);
    const rng = createRng("respawn-parity");
    const shipped = respawnVein(cells, 0, rng, veinContent);
    const next = nextRespawnVein(nextCells, 0, rng, veinCatalog);
    expect(next.value.mixId).toBe(shipped.value.mixId);
    expect(next.rng).toEqual(shipped.rng);

    const coal = cells.filter((cell) => cell.mixId === "Coal").slice(0, 2);
    const floorRng = createRng("respawn-floor");
    const floorShipped = respawnVein(coal, 0, floorRng, veinContent);
    const floorNext = nextRespawnVein(coal, 0, floorRng, veinCatalog);
    expect(floorShipped.value.mixId).toBe("Coal");
    expect(floorNext.value.mixId).toBe("Coal");
    expect(floorShipped.rng).toEqual(floorRng);
    expect(floorNext.rng).toEqual(floorRng);
  });

  it("nextUnknownCell skips identified cells exactly like the shipped scan", () => {
    const cells = nextGenerateVeinField(veinCatalog).map((cell, index) =>
      index < 3 ? { ...cell, identified: true } : cell,
    );
    expect(nextNextUnknownCell(cells, 0)).toBe(3);
    expect(nextUnknownCell(cells, 0)).toBe(3);
    const all = cells.map((cell) => ({ ...cell, identified: true }));
    expect(nextNextUnknownCell(all, 1)).toBeNull();
  });
});
