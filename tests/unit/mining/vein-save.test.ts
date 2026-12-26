import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { steamContent } from "../../../src/content/steam";
import { veinContent } from "../../../src/content/veins";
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
      JSON.stringify({ version: 1, savedAt: NOW, state: { rng: { seed: "s", counter: 0 } } }),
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
    expect(envelope.version).toBe(1);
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