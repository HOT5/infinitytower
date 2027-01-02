import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { steamCatalog } from "../../../src/content/steam/catalog";
import {
  advanceSteam as oracleAdvance,
  createInitialSteamState as oracleInitial,
} from "../../../src/engine/steam";
import { allocateUtilities as oracleAllocate } from "../../../src/engine/utility";
import { migrateV21ToSteam } from "../../../src/engine/save/migrate";
import type { SteamState as OracleSteamState } from "../../../src/engine/model";
import { d, ZERO } from "../../../src/engine/next/decimal";
import { legacyModule, stockModule, steamModule } from "../../../src/engine/next/builtins";
import { advanceHost, createHost, restore, snapshot } from "../../../src/engine/next/host";
import { createRegistry } from "../../../src/engine/next/registry";
import { settleLegacyTick } from "../../../src/engine/next/modules/legacy/legacy";
import { produceTick, advanceSteam } from "../../../src/engine/next/modules/steam/production";
import { allocateUtilities } from "../../../src/engine/next/modules/steam/utility";
import type { StockState } from "../../../src/engine/next/modules/stock/model";
import {
  runSteamWalkthrough,
  stock,
  v21SteamFixture,
} from "../steam/fixtures";

function legacyPlantSetup(coal: number, withSteam: boolean): OracleSteamState {
  const state = oracleInitial(0, steamContent);
  state.legacy = {
    enabled: true,
    generatorCount: 1,
    drillCounts: { coal: 1 },
    labCount: 0,
    science: ZERO,
    labSharePercent: 0,
    tapOreId: "coal",
    researchedIds: [],
    rng: { seed: "legacy-fixture", counter: 0 },
  };
  state.inventory = { ...state.inventory, coal: d(coal), copper: d(1), water: d(5) };
  if (withSteam) {
    state.machines["steam-boiler"] = {
      ...state.machines["steam-boiler"],
      installed: true,
      enabled: true,
      selectedFuel: "coal",
    };
    state.machines["steam-processor"] = {
      ...state.machines["steam-processor"],
      installed: true,
      enabled: true,
      runMode: "once",
    };
  }
  return state;
}

function mirrorStock(state: OracleSteamState): StockState {
  return {
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([id, amount]) => [id, amount])),
    reserved: Object.fromEntries(Object.keys(state.inventory).map((id) => [id, ZERO])),
  };
}

describe("next production parity", () => {
  it("matches utility allocation and reservations", () => {
    const state = runSteamWalkthrough(steamContent, 632000);
    const expected = oracleAllocate(state, steamContent);
    const actual = allocateUtilities(state, steamCatalog.content);
    expect(actual).toEqual(expected);
    const view = actual.utilities.find((entry) => entry.utilityId === "steam");
    expect(view && [view.supply, view.request, view.allocated, view.unused].map((amount) => amount.toString())).toEqual([
      "6",
      "4",
      "4",
      "2",
    ]);
    expect(actual.reservations.map((entry) => [entry.machineId, entry.resourceId, entry.amount.toString()])).toEqual([
      ["steam-boiler", "charcoal", "1"],
      ["steam-boiler", "water", "1"],
      ["steam-processor", "copper", "1"],
    ]);
  });

  it("matches bulk replay and per-tick replay through the proof", () => {
    const base = runSteamWalkthrough(steamContent, 637000);
    const expected = oracleAdvance(base, 667000, steamContent);
    const actual = advanceSteam(base, 667000, steamCatalog);
    expect(actual.state).toEqual(expected.state);
    expect(actual.summary.completedRecipeCounts).toEqual(expected.summary.completedRecipeCounts);
    expect(actual.summary.wonDuringReplay).toBe(true);

    let split = base;
    for (let nowMs = 638000; nowMs <= 667000; nowMs += 1000) {
      split = advanceSteam(split, nowMs, steamCatalog).state;
    }
    expect(split).toEqual(actual.state);
    expect(stock(split, "copperIngot")).toBe("26");
    expect(split.facts["q-steam-proven"]).toBe(true);
  });

  it("does not award a duplicate proof on the next tick", () => {
    const base = runSteamWalkthrough(steamContent, 637000);
    const won = advanceSteam(base, 667000, steamCatalog);
    const expected = oracleAdvance(won.state, 668000, steamContent);
    const actual = advanceSteam(won.state, 668000, steamCatalog);
    expect(actual.state).toEqual(expected.state);
    expect(actual.summary.wonDuringReplay).toBe(false);
    expect(actual.state.proof.batches).toBe(0);
    expect(actual.state.facts["q-steam-proven"]).toBe(true);
    expect(stock(actual.state, "copperIngot")).toBe("26");
  });

  it("matches burning-furnace settlement", () => {
    const base = runSteamWalkthrough(steamContent, 303000);
    const expected = oracleAdvance(base, 311000, steamContent);
    const actual = advanceSteam(base, 311000, steamCatalog);
    expect(actual.state).toEqual(expected.state);
    expect(actual.summary.completedRecipeCounts).toEqual(expected.summary.completedRecipeCounts);
  });

  it("matches legacy power, research and inventory settlement", () => {
    const migrated = migrateV21ToSteam(v21SteamFixture(), 61000, steamContent);
    const enabled: OracleSteamState = {
      ...migrated,
      legacy: { ...migrated.legacy!, enabled: true },
    };
    const expected = oracleAdvance(enabled, 62000, steamContent);
    const actual = advanceSteam(enabled, 62000, steamCatalog);
    expect(actual.state).toEqual(expected.state);
    expect(stock(actual.state, "coal")).toBe("11");
    expect(stock(actual.state, "copper")).toBe("9");
    expect(actual.state.legacy?.science.toString()).toBe("5");
  });

  it("reserves the last coal for Steam before legacy settlement", () => {
    const base = legacyPlantSetup(1, true);
    const expected = oracleAdvance(base, 1000, steamContent);
    const actual = advanceSteam(base, 1000, steamCatalog);
    expect(actual.state).toEqual(expected.state);
    expect(stock(actual.state, "coal")).toBe("0");
    expect(actual.state.machines["steam-boiler"].paidBurnTicks).toBe(9);
    expect(stock(actual.state, "copper")).toBe("0");
    expect(stock(actual.state, "water")).toBe("4");
  });
});

describe("next production host composition", () => {
  it("synchronizes Steam and legacy changes into checked stock", () => {
    const registry = createRegistry([stockModule, steamModule, legacyModule]);
    const base = runSteamWalkthrough(steamContent, 637000);
    const migrated = migrateV21ToSteam(v21SteamFixture(), 61000, steamContent);
    const steam = {
      ...base,
      legacy: { ...migrated.legacy!, enabled: true },
      inventory: { ...base.inventory, coal: d(9) },
    };
    const initial = createHost(registry, 637000);
    const fixture = snapshot(initial);
    fixture.modules.steam = steam;
    fixture.modules.stock = mirrorStock(steam);
    const restored = restore(registry, fixture);
    const advanced = advanceHost(restored, registry, 638000);
    const expected = settleLegacyTick(produceTick(steam, steamCatalog).state);
    expect(advanced.modules.steam).toEqual(expected);
    const actualStock = advanced.modules.stock as StockState;
    for (const [resourceId, amount] of Object.entries(expected.inventory)) {
      expect(actualStock.inventory[resourceId]?.eq(amount)).toBe(true);
    }
    for (const amount of Object.values(actualStock.inventory)) {
      expect(amount.gte(ZERO)).toBe(true);
    }
  });
});
