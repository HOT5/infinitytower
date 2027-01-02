import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { d, Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { steamContent } from "../../../src/content/steam";
import { layerBlockBudget, veinContent } from "../../../src/content/veins";
import { createInitialMiningState } from "../../../src/engine/state";
import { createInitialSteamState } from "../../../src/engine/steam";
import { loadVeinGame, saveVeinGame } from "../../../src/engine/save/storage";
import { applyVeinCommand, createInitialVeinState } from "../../../src/engine/vein";
import { SAVE_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY, toEnvelope, toSteamEnvelope } from "../../../src/engine/save/schema";
import { stockModule, veinModule } from "../../../src/engine/next/builtins";
import { createHost, restore, snapshot } from "../../../src/engine/next/host";
import { createRegistry } from "../../../src/engine/next/registry";
import { veinCatalog } from "../../../src/engine/next/modules/vein/content";
import type { VeinSlice } from "../../../src/engine/next/modules/vein/model";
import {
  applyVeinCommand as nextApplyVeinCommand,
  createInitialVeinSlice,
} from "../../../src/engine/next/modules/vein/simulation";
import { veinErrors } from "../../../src/engine/next/modules/vein/vein";
import { createRng, nextRng } from "../../../src/engine/rng";
import type { SteamLegacyState, SteamState, VeinCell, VeinCommand, VeinState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

function coalEnvelopeBytes(nowMs: number): string {
  const base = createInitialMiningState(miningContent, nowMs);
  const state = {
    ...base,
    mine: {
      ...base.mine,
      inventory: {
        ...base.mine.inventory,
        coal: d(4321),
        iron: d(77),
        copper: d(123),
        gold: d(9),
      },
    },
  };
  return JSON.stringify(toEnvelope(state, nowMs));
}

function steamEnvelopeBytes(nowMs: number, withLegacy: boolean): string {
  const base = createInitialSteamState(nowMs, steamContent);
  const inventory = {
    ...base.inventory,
    wood: d(15),
    copper: d(31),
    tin: d(7),
    iron: d(64),
    coal: d(88),
    gold: d(3),
    stone: d(500),
  };
  const legacy: SteamLegacyState | undefined = withLegacy
    ? {
        enabled: false,
        generatorCount: 3,
        drillCounts: {},
        labCount: 2,
        science: d(7),
        labSharePercent: 50,
        tapOreId: "coal",
        researchedIds: [],
        rng: { seed: "legacy-rng", counter: 5 },
      }
    : undefined;
  const state: SteamState = { ...base, inventory, ...(legacy === undefined ? {} : { legacy }) };
  return JSON.stringify(toSteamEnvelope(state, nowMs));
}

function v1EnvelopeBytes(nowMs: number): string {
  const cells = [];
  for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
    const mix = veinContent.mixes[(i * 5 + 2) % veinContent.mixes.length];
    const budget = String(3 + mix.density);
    cells.push({
      mixId: mix.id,
      layerIndex: 0,
      remainders: [budget, budget, budget, budget],
      discoveredProgress: i % 11,
      identified: i < 3,
    });
  }
  const state = {
    rng: { seed: "v1-seed", counter: 4 },
    cells,
    stock: { coal: "100", flint: "9" },
    pickaxesOwned: [1],
    characterCell: 7,
  };
  return JSON.stringify({ version: 1, savedAt: nowMs, state });
}

function corruptV1CellBytes(nowMs: number): string {
  const parsed = JSON.parse(v1EnvelopeBytes(nowMs)) as { state: { cells: { mixId: string }[] } };
  parsed.state.cells[10].mixId = "unobtainium";
  return JSON.stringify(parsed);
}

function v2EnvelopeBytes(nowMs: number): string {
  const cells = [];
  for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
    const mix = veinContent.mixes[(i * 5 + 2) % veinContent.mixes.length];
    const oldBudget = String(Math.ceil(mix.size / 8) + mix.density);
    cells.push({
      mixId: mix.id,
      layerIndex: 0,
      remainders: [oldBudget, oldBudget, oldBudget, oldBudget],
      discoveredProgress: i % 11,
      identified: false,
    });
  }
  cells[0] = { mixId: "Coal", layerIndex: 1, remainders: ["0", "4", "9", "9"], discoveredProgress: 10, identified: true };
  cells[1] = { mixId: "Diamond", layerIndex: 3, remainders: ["0", "0", "0", "2"], discoveredProgress: 10, identified: true };
  const state = {
    rng: { seed: "v2-seed", counter: 6 },
    cells,
    stock: { coal: "250", flint: "3" },
    pickaxesOwned: [1, 2],
    characterCell: 42,
  };
  return JSON.stringify({ version: 2, savedAt: nowMs, state });
}

function budgetOf(mixId: string): string {
  const mix = veinContent.mixes.find((entry) => entry.id === mixId);
  if (mix === undefined) throw new Error(`unknown mix ${mixId}`);
  return String(layerBlockBudget(mix));
}

function mixCounts(cells: readonly { mixId: string }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const mix of veinContent.mixes) counts.set(mix.id, 0);
  for (const cell of cells) counts.set(cell.mixId, (counts.get(cell.mixId) ?? 0) + 1);
  return counts;
}

describe("vein save envelope and single-inventory loading (contract §5)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a legacy coal envelope no longer feeds a hidden vein ledger: the field starts fresh and the envelope stays untouched", () => {
    const bytes = coalEnvelopeBytes(NOW);
    localStorage.setItem(SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1000, veinContent);
    expect(state.version).toBe(4);
    expect(localStorage.getItem(SAVE_KEY)).toBe(bytes);
    expect(state.cells).toHaveLength(veinContent.tuning.gridCells);
    const counts = mixCounts(state.cells);
    for (const mix of veinContent.mixes) {
      expect(counts.get(mix.id) ?? 0, `mix ${mix.id}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("a legacy steam envelope with the legacy slice no longer feeds a hidden vein ledger and stays untouched", () => {
    const bytes = steamEnvelopeBytes(NOW, true);
    localStorage.setItem(STEAM_SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1000, veinContent);
    expect(state.version).toBe(4);
    expect(state.pickaxesOwned).toEqual([]);
    expect(state.characterCell).toBe(0);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(bytes);
  });

  it("malformed garbage starts fresh with exactly one console warning and no throw", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const garbage = [
      "not-json{",
      JSON.stringify({ version: 99, savedAt: NOW, state: {} }),
      JSON.stringify({ version: 3, savedAt: NOW, state: {} }),
      JSON.stringify({ version: 2, savedAt: NOW, state: {} }),
      JSON.stringify({ version: 1, savedAt: NOW, state: { rng: { seed: "s", counter: 0 } } }),
      corruptV1CellBytes(NOW),
    ];
    for (const payload of garbage) {
      warn.mockClear();
      localStorage.setItem(VEIN_SAVE_KEY, payload);
      const state = loadVeinGame(NOW, veinContent);
      expect(state.cells).toHaveLength(veinContent.tuning.gridCells);
      expect(state.pickaxesOwned).toEqual([]);
      expect(state.characterCell).toBe(0);
      expect(warn).toHaveBeenCalledTimes(1);
    }
  });

  it("saving and reloading round-trips losslessly at the current vein version", () => {
    localStorage.setItem(SAVE_KEY, coalEnvelopeBytes(NOW));
    const loaded = loadVeinGame(NOW, veinContent);
    expect(saveVeinGame(loaded, NOW + 5)).toBe(true);
    const envelope = JSON.parse(localStorage.getItem(VEIN_SAVE_KEY) as string) as { version: number };
    expect(envelope.version).toBe(4);
    const reloaded = loadVeinGame(NOW + 5, veinContent);
    expect(reloaded.rng).toEqual(loaded.rng);
    expect(reloaded.characterCell).toBe(loaded.characterCell);
    expect(reloaded.pickaxesOwned).toEqual(loaded.pickaxesOwned);
    expect(reloaded.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.discoveredProgress, cell.identified])).toEqual(
      loaded.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.discoveredProgress, cell.identified]),
    );
    for (let i = 0; i < loaded.cells.length; i += 1) {
      expect(reloaded.cells[i].remainders.map(String)).toEqual(loaded.cells[i].remainders.map(String));
    }
  });
});

describe("vein save v1 → current migration (contract §3/§5)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a real-shaped v1 envelope loads into the current version: pickaxes and rng carry 1:1, the field regenerates, characterCell resets, legacy stock is dropped, and it is playable", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bytes = v1EnvelopeBytes(NOW);
    localStorage.setItem(VEIN_SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(4);
    expect(state.pickaxesOwned).toEqual([1]);
    expect(state.rng).toEqual({ seed: "v1-seed", counter: 4 });
    expect(state.characterCell).toBe(0);
    expect(state.cells).toHaveLength(veinContent.tuning.gridCells);
    for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
      const mix = veinContent.mixes[i % veinContent.mixes.length];
      expect(state.cells[i].mixId, `cell ${i}`).toBe(mix.id);
      expect(state.cells[i].layerIndex).toBe(0);
      expect(state.cells[i].discoveredProgress).toBe(0);
      expect(state.cells[i].identified).toBe(false);
      const budget = d(layerBlockBudget(mix));
      for (const remainder of state.cells[i].remainders) {
        expect(remainder.toString(), `cell ${i} remainder`).toBe(budget.toString());
      }
    }
    expect(warn).not.toHaveBeenCalled();
    const discovered = applyVeinCommand(state, { kind: "discover" }, veinContent, {});
    expect(discovered.blockReason).toBeNull();
    expect(discovered.state.characterCell).toBe(1);
  });

  it("a round-trip after migration is lossless on the serialized shape", () => {
    localStorage.setItem(VEIN_SAVE_KEY, v1EnvelopeBytes(NOW));
    const migrated = loadVeinGame(NOW + 1, veinContent);
    expect(saveVeinGame(migrated, NOW + 5)).toBe(true);
    const reloaded = loadVeinGame(NOW + 6, veinContent);
    expect(reloaded.rng).toEqual(migrated.rng);
    expect(reloaded.pickaxesOwned).toEqual(migrated.pickaxesOwned);
    expect(reloaded.characterCell).toBe(migrated.characterCell);
    expect(
      reloaded.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.remainders.map(String), cell.discoveredProgress, cell.identified]),
    ).toEqual(
      migrated.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.remainders.map(String), cell.discoveredProgress, cell.identified]),
    );
  });

  it("the v1 migration ignores legacy coal and steam envelopes and leaves them untouched", () => {
    const coalBytes = coalEnvelopeBytes(NOW);
    const steamBytes = steamEnvelopeBytes(NOW, true);
    localStorage.setItem(SAVE_KEY, coalBytes);
    localStorage.setItem(STEAM_SAVE_KEY, steamBytes);
    localStorage.setItem(VEIN_SAVE_KEY, v1EnvelopeBytes(NOW));
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(4);
    expect(localStorage.getItem(SAVE_KEY)).toBe(coalBytes);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(steamBytes);
  });

  it("two fresh profiles produce identical lattice layouts with content budgets and the min-2 floor holds", () => {
    const first = loadVeinGame(NOW, veinContent);
    const second = loadVeinGame(NOW + 7, veinContent);
    expect(second.cells.map((cell) => cell.mixId)).toEqual(first.cells.map((cell) => cell.mixId));
    for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
      const mix = veinContent.mixes[i % veinContent.mixes.length];
      expect(first.cells[i].mixId).toBe(mix.id);
      const budget = d(layerBlockBudget(mix));
      for (const remainder of first.cells[i].remainders) {
        expect(remainder.toString()).toBe(budget.toString());
      }
    }
    const counts = mixCounts(first.cells);
    for (const mix of veinContent.mixes) {
      expect(counts.get(mix.id) ?? 0, `mix ${mix.id}`).toBeGreaterThanOrEqual(veinContent.tuning.guaranteedPerMix);
    }
  });
});

describe("vein save v2 → current refill migration (contract §Invariants)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a v2 envelope with pre-x5 remainders refills reachable layers and preserves every other field", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(VEIN_SAVE_KEY, v2EnvelopeBytes(NOW));
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(4);
    expect(warn).not.toHaveBeenCalled();
    expect(state.pickaxesOwned).toEqual([1, 2]);
    expect(state.characterCell).toBe(42);
    expect(state.rng).toEqual({ seed: "v2-seed", counter: 6 });
    expect(state.cells).toHaveLength(veinContent.tuning.gridCells);
    expect(state.cells[0].remainders.map(String)).toEqual(["0", budgetOf("Coal"), budgetOf("Coal"), budgetOf("Coal")]);
    expect(state.cells[0].layerIndex).toBe(1);
    expect(state.cells[0].identified).toBe(true);
    expect(state.cells[0].discoveredProgress).toBe(10);
    expect(state.cells[1].remainders.map(String)).toEqual(["0", "0", "0", budgetOf("Diamond")]);
    expect(state.cells[1].layerIndex).toBe(3);
    expect(state.cells[1].identified).toBe(true);
    expect(state.cells[1].discoveredProgress).toBe(10);
    for (let i = 2; i < veinContent.tuning.gridCells; i += 1) {
      const mix = veinContent.mixes[(i * 5 + 2) % veinContent.mixes.length];
      const cell = state.cells[i];
      expect(cell.mixId, `cell ${i}`).toBe(mix.id);
      expect(cell.layerIndex, `cell ${i}`).toBe(0);
      expect(cell.discoveredProgress, `cell ${i}`).toBe(i % 11);
      expect(cell.identified, `cell ${i}`).toBe(false);
      const budget = budgetOf(mix.id);
      expect(cell.remainders.map(String), `cell ${i}`).toEqual([budget, budget, budget, budget]);
    }
    const crafted = applyVeinCommand(state, { kind: "craftPickaxe", tier: 3 }, veinContent, { ironIngot: d(8), wood: d(2) });
    expect(crafted.blockReason).toBeNull();
    expect(crafted.state.pickaxesOwned).toEqual([1, 2, 3]);
    expect(crafted.spend?.["ironIngot"]?.toString()).toBe("8");
  });

  it("a v3 envelope migrates unchanged: stored remainders are never refilled outside the migration", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const parsed = JSON.parse(v2EnvelopeBytes(NOW)) as {
      version: number;
      state: { cells: { remainders: string[] }[] };
    };
    parsed.version = 3;
    for (const cell of parsed.state.cells) {
      cell.remainders = ["1", "2", "3", "4"];
    }
    localStorage.setItem(VEIN_SAVE_KEY, JSON.stringify(parsed));
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(4);
    expect(warn).not.toHaveBeenCalled();
    for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
      expect(state.cells[i].remainders.map(String), `cell ${i}`).toEqual(["1", "2", "3", "4"]);
    }
    expect(state.characterCell).toBe(42);
  });
});

describe("next vein slice round trip", () => {
  function veinText(state: VeinState | VeinSlice): string {
    const { rng, cells, pickaxesOwned, characterCell } = state;
    return JSON.stringify(
      { rng, cells, pickaxesOwned, characterCell },
      (_key, entry: unknown) => (entry instanceof Decimal ? entry.toString() : entry),
    );
  }

  function pickNext(
    rng: { seed: string; counter: number },
    cells: readonly VeinCell[],
  ): { command: VeinCommand; rng: { seed: string; counter: number } } {
    const identified: number[] = [];
    for (let index = 0; index < cells.length; index += 1) {
      if (cells[index].identified) identified.push(index);
    }
    const options: VeinCommand[] = [
      { kind: "discover" },
      { kind: "mineBlock" },
      { kind: "craftPickaxe", tier: 1 },
    ];
    for (const index of identified) options.push({ kind: "mineVein", cellIndex: index });
    const roll = nextRng(rng);
    return { command: options[Math.floor(roll.value * options.length)], rng: roll.rng };
  }

  it("a fresh slice matches the shipped initial state and survives snapshot and restore", () => {
    const registry = createRegistry([stockModule, veinModule]);
    const host = createHost(registry, NOW);
    const slice = host.modules.vein as VeinSlice;
    expect(veinText(slice)).toBe(veinText(createInitialVeinState(NOW, veinContent)));
    const restored = restore(registry, snapshot(host));
    expect(veinText(restored.modules.vein as VeinSlice)).toBe(veinText(slice));
  });

  it("a played slice round-trips through migrateOne and restore with identical draws", () => {
    const registry = createRegistry([stockModule, veinModule]);
    let slice = createInitialVeinSlice(0, veinCatalog);
    let rng = createRng("vein-save-next");
    for (let step = 0; step < 300; step += 1) {
      const picked = pickNext(rng, slice.cells);
      rng = picked.rng;
      slice = nextApplyVeinCommand(slice, picked.command, veinCatalog).state;
    }
    const migrated = veinModule.migrateOne(slice, 1, 0);
    expect(veinErrors(migrated)).toEqual([]);
    const fixture = snapshot(createHost(registry, 0));
    fixture.modules.vein = slice;
    const restored = restore(registry, fixture);
    expect(veinText(restored.modules.vein as VeinSlice)).toBe(veinText(slice));
    const continued = nextApplyVeinCommand(restored.modules.vein as VeinSlice, { kind: "mineBlock" }, veinCatalog);
    const direct = nextApplyVeinCommand(slice, { kind: "mineBlock" }, veinCatalog);
    expect(continued.blockReason).toBe(direct.blockReason);
    expect(veinText(continued.state)).toBe(veinText(direct.state));
  });

  it("rejects unsupported versions and malformed slices", () => {
    const slice = createInitialVeinSlice(0, veinCatalog);
    expect(() => veinModule.migrateOne(slice, 2, 0)).toThrow("unsupported vein save 2");
    expect(veinErrors(slice)).toEqual([]);
    expect(veinModule.validate(null)).toEqual(["state"]);
    expect(veinModule.validate({})).toEqual(["rng", "cells", "pickaxesOwned", "characterCell"]);
    expect(veinModule.validate({ ...slice, cells: "nope" })).toContain("cells");
    expect(veinModule.validate({ ...slice, rng: { seed: 5, counter: 0 } })).toContain("rng");
    expect(veinModule.validate({ ...slice, pickaxesOwned: [0] })).toContain("pickaxesOwned");
    expect(veinModule.validate({ ...slice, characterCell: -1 })).toContain("characterCell");
  });
});