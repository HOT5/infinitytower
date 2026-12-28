import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { steamContent } from "../../../src/content/steam";
import { layerBlockBudget, veinContent } from "../../../src/content/veins";
import { createInitialMiningState } from "../../../src/engine/state";
import { createInitialSteamState } from "../../../src/engine/steam";
import { applyVeinCommand } from "../../../src/engine/vein";
import { loadVeinGame, saveVeinGame } from "../../../src/engine/save/storage";
import { SAVE_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY, toEnvelope, toSteamEnvelope } from "../../../src/engine/save/schema";
import type { SteamLegacyState, SteamState } from "../../../src/engine/model";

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

describe("vein save carry-over and envelope (contract §5)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a real-shaped coal v21 envelope carries coal/iron/copper/gold, leaves the envelope bytes untouched, and is playable", () => {
    const bytes = coalEnvelopeBytes(NOW);
    localStorage.setItem(SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1000, veinContent);
    expect(state.stock["coal"]?.toString()).toBe("4321");
    expect(state.stock["iron"]?.toString()).toBe("77");
    expect(state.stock["copper"]?.toString()).toBe("123");
    expect(state.stock["gold"]?.toString()).toBe("9");
    expect(localStorage.getItem(SAVE_KEY)).toBe(bytes);
    expect(state.cells).toHaveLength(veinContent.tuning.gridCells);
    const counts = mixCounts(state.cells);
    for (const mix of veinContent.mixes) {
      expect(counts.get(mix.id) ?? 0, `mix ${mix.id}`).toBeGreaterThanOrEqual(2);
    }
    const gathered = applyVeinCommand(state, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(gathered.blockReason).toBeNull();
    expect(gathered.state.stock["flint"]?.toString()).toBe("1");
  });

  it("a real-shaped steam v22 envelope with the legacy slice carries wood/copper/tin/iron/coal/gold and leaves the steam envelope untouched", () => {
    const bytes = steamEnvelopeBytes(NOW, true);
    localStorage.setItem(STEAM_SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1000, veinContent);
    expect(state.stock["wood"]?.toString()).toBe("15");
    expect(state.stock["copper"]?.toString()).toBe("31");
    expect(state.stock["tin"]?.toString()).toBe("7");
    expect(state.stock["iron"]?.toString()).toBe("64");
    expect(state.stock["coal"]?.toString()).toBe("88");
    expect(state.stock["gold"]?.toString()).toBe("3");
    expect(state.stock["stone"]).toBeUndefined();
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(bytes);
  });

  it("both envelopes present: surviving ids equal the sum of both sources and neither envelope is modified", () => {
    const coalBytes = coalEnvelopeBytes(NOW);
    const steamBytes = steamEnvelopeBytes(NOW, false);
    localStorage.setItem(SAVE_KEY, coalBytes);
    localStorage.setItem(STEAM_SAVE_KEY, steamBytes);
    const state = loadVeinGame(NOW + 1000, veinContent);
    expect(state.stock["coal"]?.toString()).toBe("4409");
    expect(state.stock["iron"]?.toString()).toBe("141");
    expect(state.stock["copper"]?.toString()).toBe("154");
    expect(state.stock["gold"]?.toString()).toBe("12");
    expect(state.stock["wood"]?.toString()).toBe("15");
    expect(state.stock["tin"]?.toString()).toBe("7");
    expect(localStorage.getItem(SAVE_KEY)).toBe(coalBytes);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(steamBytes);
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

  it("re-saving after carry produces the vein version and reloads losslessly without re-carrying", () => {
    localStorage.setItem(SAVE_KEY, coalEnvelopeBytes(NOW));
    const loaded = loadVeinGame(NOW, veinContent);
    const gathered = applyVeinCommand(loaded, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(saveVeinGame(gathered.state, NOW + 5)).toBe(true);
    const envelope = JSON.parse(localStorage.getItem(VEIN_SAVE_KEY) as string) as { version: number };
    expect(envelope.version).toBe(3);
    const reloaded = loadVeinGame(NOW + 5, veinContent);
    expect(reloaded.stock["flint"]?.toString()).toBe("1");
    expect(reloaded.stock["coal"]?.toString()).toBe("4321");
    expect(reloaded.rng).toEqual(gathered.state.rng);
    expect(reloaded.characterCell).toBe(gathered.state.characterCell);
    expect(reloaded.pickaxesOwned).toEqual(gathered.state.pickaxesOwned);
    expect(reloaded.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.discoveredProgress, cell.identified])).toEqual(
      gathered.state.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.discoveredProgress, cell.identified]),
    );
    for (let i = 0; i < gathered.state.cells.length; i += 1) {
      expect(reloaded.cells[i].remainders.map(String)).toEqual(gathered.state.cells[i].remainders.map(String));
    }
  });
});

describe("vein save v1 → v3 migration (contract §3/§5)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a real-shaped v1 envelope loads into v3: earned stock, pickaxes and rng carry 1:1, the field regenerates, characterCell resets, and it is playable", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bytes = v1EnvelopeBytes(NOW);
    localStorage.setItem(VEIN_SAVE_KEY, bytes);
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(3);
    expect(state.stock["coal"]?.toString()).toBe("100");
    expect(state.stock["flint"]?.toString()).toBe("9");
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
    const gathered = applyVeinCommand(state, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(gathered.blockReason).toBeNull();
    expect(gathered.state.stock["flint"]?.toString()).toBe("10");
    const discovered = applyVeinCommand(gathered.state, { kind: "discover" }, veinContent);
    expect(discovered.blockReason).toBeNull();
    expect(discovered.state.characterCell).toBe(1);
  });

  it("a v3 round-trip after migration is lossless on the serialized shape", () => {
    localStorage.setItem(VEIN_SAVE_KEY, v1EnvelopeBytes(NOW));
    const migrated = loadVeinGame(NOW + 1, veinContent);
    expect(saveVeinGame(migrated, NOW + 5)).toBe(true);
    const reloaded = loadVeinGame(NOW + 6, veinContent);
    expect(reloaded.rng).toEqual(migrated.rng);
    expect(reloaded.pickaxesOwned).toEqual(migrated.pickaxesOwned);
    expect(reloaded.characterCell).toBe(migrated.characterCell);
    expect(Object.keys(reloaded.stock).sort()).toEqual(Object.keys(migrated.stock).sort());
    for (const key of Object.keys(migrated.stock)) {
      expect(reloaded.stock[key]?.toString(), `stock ${key}`).toBe(migrated.stock[key].toString());
    }
    expect(
      reloaded.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.remainders.map(String), cell.discoveredProgress, cell.identified]),
    ).toEqual(
      migrated.cells.map((cell) => [cell.mixId, cell.layerIndex, cell.remainders.map(String), cell.discoveredProgress, cell.identified]),
    );
  });

  it("the 115 legacy carry-over does not re-fire during a v1 migration and the legacy envelopes stay untouched", () => {
    const coalBytes = coalEnvelopeBytes(NOW);
    const steamBytes = steamEnvelopeBytes(NOW, true);
    localStorage.setItem(SAVE_KEY, coalBytes);
    localStorage.setItem(STEAM_SAVE_KEY, steamBytes);
    localStorage.setItem(VEIN_SAVE_KEY, v1EnvelopeBytes(NOW));
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.stock["coal"]?.toString()).toBe("100");
    expect(state.stock["wood"]).toBeUndefined();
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

describe("vein save v2 → v3 refill migration (contract §Invariants)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("a v2 envelope with pre-x5 remainders refills reachable layers and preserves every other field", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(VEIN_SAVE_KEY, v2EnvelopeBytes(NOW));
    const state = loadVeinGame(NOW + 1, veinContent);
    expect(state.version).toBe(3);
    expect(warn).not.toHaveBeenCalled();
    expect(state.stock["coal"]?.toString()).toBe("250");
    expect(state.stock["flint"]?.toString()).toBe("3");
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
    const gathered = applyVeinCommand(state, { kind: "gather", sourceId: "forest-flint" }, veinContent);
    expect(gathered.blockReason).toBeNull();
    expect(gathered.state.stock["flint"]?.toString()).toBe("4");
  });

  it("a v3 envelope loads unchanged: stored remainders are never refilled outside the migration", () => {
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
    expect(state.version).toBe(3);
    expect(warn).not.toHaveBeenCalled();
    for (let i = 0; i < veinContent.tuning.gridCells; i += 1) {
      expect(state.cells[i].remainders.map(String), `cell ${i}`).toEqual(["1", "2", "3", "4"]);
    }
    expect(state.stock["coal"]?.toString()).toBe("250");
    expect(state.characterCell).toBe(42);
  });
});