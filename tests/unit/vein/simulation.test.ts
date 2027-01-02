import { describe, expect, it } from "vitest";
import { d, Decimal, ZERO } from "../../../src/lib/decimal";
import { layerBlockBudget, VEIN_LAYER_COUNT, veinContent } from "../../../src/content/veins";
import {
  applyVeinCommand,
  createInitialVeinState,
  equippedLevel,
} from "../../../src/engine/vein";
import { compileVeinCatalog, type VeinCatalog } from "../../../src/engine/next/modules/vein/content";
import type { VeinSlice, VeinSliceTransition } from "../../../src/engine/next/modules/vein/model";
import {
  applyVeinCommand as nextApplyVeinCommand,
  createInitialVeinSlice,
} from "../../../src/engine/next/modules/vein/simulation";
import type { StockState } from "../../../src/engine/next/modules/stock/model";
import { creditStock, debitStock } from "../../../src/engine/next/modules/stock/stock";
import { createRng, nextRng } from "../../../src/engine/rng";
import { VEIN_SAVE_VERSION, deserializeVein, serializeVein } from "../../../src/engine/save/schema";
import type { RngState, VeinCell, VeinCommand, VeinState } from "../../../src/engine/model";

const THRESHOLD = veinContent.tuning.identificationThreshold;

function budgetOf(mixId: string): string {
  const mix = veinContent.mixes.find((entry) => entry.id === mixId);
  if (mix === undefined) throw new Error(`unknown mix ${mixId}`);
  return d(layerBlockBudget(mix)).toString();
}

function assertFieldInvariants(state: VeinState, where: string): void {
  for (let index = 0; index < state.cells.length; index += 1) {
    const cell = state.cells[index];
    const at = `${where} cells[${index}]`;
    for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
      const qty = cell.remainders[layer];
      if (layer < cell.layerIndex) {
        expect(qty.eq(ZERO), `${at} passed layer ${layer} must be empty`).toBe(true);
      } else {
        expect(qty.gt(ZERO), `${at} layer ${layer} at/after active must hold blocks`).toBe(true);
      }
    }
    if (cell.identified) {
      expect(cell.discoveredProgress, `${at} identified progress`).toBeGreaterThanOrEqual(THRESHOLD);
    } else {
      expect(cell.discoveredProgress, `${at} unknown progress`).toBeLessThan(THRESHOLD);
    }
  }
}

function pickCommand(rng: RngState, state: VeinState): { command: VeinCommand; rng: RngState } {
  const identified: number[] = [];
  for (let index = 0; index < state.cells.length; index += 1) {
    if (state.cells[index].identified) identified.push(index);
  }
  const options: VeinCommand[] = [
    { kind: "discover" },
    { kind: "mineBlock" },
    { kind: "craftPickaxe", tier: 1 },
    { kind: "craftPickaxe", tier: 2 },
    { kind: "craftPickaxe", tier: 3 },
  ];
  for (const index of identified) options.push({ kind: "mineVein", cellIndex: index });
  const roll = nextRng(rng);
  return { command: options[Math.floor(roll.value * options.length)], rng: roll.rng };
}

function assertRespawnFresh(before: readonly VeinCell[], after: readonly VeinCell[], where: string): void {
  for (let index = 0; index < before.length; index += 1) {
    const old = before[index];
    const next = after[index];
    if (old === next) continue;
    const fullySpent = old.layerIndex === VEIN_LAYER_COUNT - 1 && old.remainders[old.layerIndex].eq(ZERO);
    if (!fullySpent) continue;
    expect(next.layerIndex, `${where} respawn layer`).toBe(0);
    expect(next.identified, `${where} respawn unknown`).toBe(false);
    expect(next.discoveredProgress, `${where} respawn progress`).toBe(0);
    for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
      expect(next.remainders[layer].toString(), `${where} respawn budget ${layer}`).toBe(budgetOf(next.mixId));
    }
  }
}

describe("vein field simulation — the active layer is never empty and respawns are fresh", () => {
  it("a 20k-command random session keeps every cell invariant after every command", () => {
    let rng = createRng("sim-175");
    let state = createInitialVeinState(0, veinContent);
    let inventory: Record<string, Decimal> = { wood: d(10), flint: d(5), copperIngot: d(5), ironIngot: d(8) };
    assertFieldInvariants(state, "seed");
    for (let step = 0; step < 20_000; step += 1) {
      const picked = pickCommand(rng, state);
      rng = picked.rng;
      const before = state.cells;
      const transition = applyVeinCommand(state, picked.command, veinContent, inventory);
      state = transition.state;
      for (const [id, qty] of Object.entries(transition.gain ?? {})) {
        inventory = { ...inventory, [id]: (inventory[id] ?? ZERO).add(qty) };
      }
      for (const [id, qty] of Object.entries(transition.spend ?? {})) {
        inventory = { ...inventory, [id]: (inventory[id] ?? ZERO).sub(qty) };
      }
      assertFieldInvariants(state, `step ${step} (${picked.command.kind})`);
      assertRespawnFresh(before, state.cells, `step ${step}`);
    }
    expect(equippedLevel(state)).toBeGreaterThanOrEqual(1);
  });

  it("a seeded 5k-command session from a second seed agrees", () => {
    let rng = createRng("sim-175-b");
    let state = createInitialVeinState(1, veinContent);
    for (let step = 0; step < 5_000; step += 1) {
      const picked = pickCommand(rng, state);
      rng = picked.rng;
      const transition = applyVeinCommand(state, picked.command, veinContent, {});
      state = transition.state;
      assertFieldInvariants(state, `b step ${step}`);
    }
  });
});

describe("vein save load — stored remainders survive and keep mining safely", () => {
  it("a save roundtrips through serialize/deserialize with identical state", () => {
    let rng = createRng("roundtrip");
    let state = createInitialVeinState(0, veinContent);
    for (let step = 0; step < 500; step += 1) {
      const picked = pickCommand(rng, state);
      rng = picked.rng;
      state = applyVeinCommand(state, picked.command, veinContent, {}).state;
    }
    const envelope = { version: VEIN_SAVE_VERSION, savedAt: 0, state: serializeVein(state) };
    const reloaded = deserializeVein(JSON.parse(JSON.stringify(envelope)), veinContent);
    expect(reloaded.characterCell).toBe(state.characterCell);
    expect(reloaded.pickaxesOwned).toEqual(state.pickaxesOwned);
    expect(reloaded.rng).toEqual(state.rng);
    expect(reloaded.cells).toHaveLength(state.cells.length);
    for (let index = 0; index < state.cells.length; index += 1) {
      expect(reloaded.cells[index].mixId).toBe(state.cells[index].mixId);
      expect(reloaded.cells[index].layerIndex).toBe(state.cells[index].layerIndex);
      expect(reloaded.cells[index].identified).toBe(state.cells[index].identified);
      expect(reloaded.cells[index].discoveredProgress).toBe(state.cells[index].discoveredProgress);
      for (let layer = 0; layer < VEIN_LAYER_COUNT; layer += 1) {
        expect(reloaded.cells[index].remainders[layer].toString()).toBe(
          state.cells[index].remainders[layer].toString(),
        );
      }
    }
    assertFieldInvariants(reloaded, "roundtrip");
  });

  it("pre-x5 scale remainders load as-is, keep the invariants, and respawn fresh at the scaled budget", () => {
    const legacyBudget = (mixId: string): string => {
      const mix = veinContent.mixes.find((entry) => entry.id === mixId);
      if (mix === undefined) throw new Error(`unknown mix ${mixId}`);
      return String(Math.ceil(mix.size / 8) + mix.density);
    };
    const legacyCell = (mixId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> => {
      const legacy = Number(legacyBudget(mixId));
      const legacyRemainders: [string, string, string, string] = [
        String(legacy),
        String(legacy),
        String(legacy),
        String(legacy),
      ];
      return {
        mixId,
        layerIndex: 0,
        remainders: legacyRemainders,
        discoveredProgress: 0,
        identified: false,
        ...overrides,
      };
    };
    const cells: Record<string, unknown>[] = [];
    for (let index = 0; index < veinContent.tuning.gridCells; index += 1) {
      const mixId = veinContent.mixes[index % veinContent.mixes.length].id;
      cells.push(legacyCell(mixId));
    }
    cells[0] = legacyCell("Coal", {
      layerIndex: 1,
      remainders: ["0", legacyBudget("Coal"), legacyBudget("Coal"), legacyBudget("Coal")],
    });
    cells[1] = legacyCell("Diamond", {
      layerIndex: 3,
      remainders: ["0", "0", "0", "2"],
      discoveredProgress: THRESHOLD,
      identified: true,
    });
    const envelope = {
      version: VEIN_SAVE_VERSION,
      savedAt: 0,
      state: {
        rng: { seed: "legacy", counter: 0 },
        cells,
        pickaxesOwned: [1],
        characterCell: 1,
      },
    };
    let state = deserializeVein(envelope, veinContent);
    assertFieldInvariants(state, "legacy load");
    expect(state.cells[1].remainders[3].toString()).toBe("2");

    let rng: RngState = state.rng;
    for (let step = 0; step < 400; step += 1) {
      const before = state.cells;
      const transition = applyVeinCommand(
        state,
        { kind: "mineVein", cellIndex: 1 },
        veinContent,
        {},
      );
      state = transition.state;
      rng = state.rng;
      assertFieldInvariants(state, `legacy step ${step}`);
      assertRespawnFresh(before, state.cells, `legacy step ${step}`);
      if (step > 4 && !state.cells[1].identified) break;
    }
    expect(rng.counter).toBeGreaterThan(0);
  });
});

describe("next simulation parity against the shipped oracle", () => {
  function veinText(state: VeinState | VeinSlice): string {
    const { rng, cells, pickaxesOwned, characterCell } = state;
    return JSON.stringify(
      { rng, cells, pickaxesOwned, characterCell },
      (_key, entry: unknown) => (entry instanceof Decimal ? entry.toString() : entry),
    );
  }

  function pickSessionCommand(
    rng: RngState,
    cells: readonly VeinCell[],
  ): { command: VeinCommand; rng: RngState } {
    const identified: number[] = [];
    for (let index = 0; index < cells.length; index += 1) {
      if (cells[index].identified) identified.push(index);
    }
    const options: VeinCommand[] = [
      { kind: "discover" },
      { kind: "mineBlock" },
      { kind: "craftPickaxe", tier: 1 },
      { kind: "craftPickaxe", tier: 2 },
      { kind: "craftPickaxe", tier: 3 },
    ];
    for (const index of identified) options.push({ kind: "mineVein", cellIndex: index });
    const roll = nextRng(rng);
    return { command: options[Math.floor(roll.value * options.length)], rng: roll.rng };
  }

  function applyWithStock(
    slice: VeinSlice,
    command: VeinCommand,
    catalog: VeinCatalog,
    stock: StockState,
  ): { transition: VeinSliceTransition; stock: StockState } {
    const transition = nextApplyVeinCommand(slice, command, catalog);
    if (transition.blockReason !== null || transition.spend === undefined) {
      return { transition, stock };
    }
    const debited = debitStock(stock, transition.spend);
    if (debited.blockReason !== null) {
      return { transition: { state: slice, blockReason: debited.blockReason }, stock };
    }
    return { transition, stock: debited.state };
  }

  function amountText(amounts: Record<string, Decimal> | undefined): Record<string, string> {
    return Object.fromEntries(Object.entries(amounts ?? {}).map(([id, qty]) => [id, qty.toString()]));
  }

  function runSession(seed: string, nowMs: number, steps: number, withInputs: boolean): void {
    const catalog = compileVeinCatalog(veinContent);
    let rng = createRng(seed);
    let oracle = createInitialVeinState(nowMs, veinContent);
    let slice = createInitialVeinSlice(nowMs, catalog);
    expect(veinText(slice)).toBe(veinText(oracle));
    const start: Record<string, Decimal> = withInputs
      ? { wood: d(10), flint: d(5), copperIngot: d(5), ironIngot: d(8) }
      : {};
    let inventory: Record<string, Decimal> = { ...start };
    let stock: StockState = {
      inventory: Object.fromEntries(Object.entries(start).map(([id, qty]) => [id, qty])),
      reserved: {},
    };
    for (let step = 0; step < steps; step += 1) {
      const picked = pickSessionCommand(rng, oracle.cells);
      rng = picked.rng;
      const before = oracle.cells;
      const oracleTransition = applyVeinCommand(oracle, picked.command, veinContent, inventory);
      const applied = applyWithStock(slice, picked.command, catalog, stock);
      stock = applied.stock;
      expect(applied.transition.blockReason).toBe(oracleTransition.blockReason);
      expect(veinText(applied.transition.state)).toBe(veinText(oracleTransition.state));
      expect(amountText(applied.transition.gain)).toEqual(amountText(oracleTransition.gain));
      expect(amountText(applied.transition.spend)).toEqual(amountText(oracleTransition.spend));
      if (oracleTransition.blockReason === null) {
        for (const [id, qty] of Object.entries(oracleTransition.gain ?? {})) {
          inventory = { ...inventory, [id]: (inventory[id] ?? ZERO).add(qty) };
        }
        for (const [id, qty] of Object.entries(oracleTransition.spend ?? {})) {
          inventory = { ...inventory, [id]: (inventory[id] ?? ZERO).sub(qty) };
        }
        if (applied.transition.gain !== undefined) {
          const credited = creditStock(stock, applied.transition.gain);
          expect(credited.blockReason).toBeNull();
          stock = credited.state;
        }
      }
      assertRespawnFresh(before, oracleTransition.state.cells, `${seed} step ${step}`);
      oracle = oracleTransition.state;
      slice = applied.transition.state;
    }
    if (withInputs) expect(equippedLevel(oracle)).toBeGreaterThanOrEqual(1);
  }

  it("matches applyVeinCommand command-for-command across a seeded session with inputs", () => {
    runSession("next-parity-1", 0, 3000, true);
  });

  it("agrees on a second seeded session with an empty ledger", () => {
    runSession("next-parity-2", 7, 1500, false);
  });
});