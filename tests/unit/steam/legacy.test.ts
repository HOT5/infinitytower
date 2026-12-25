import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import { miningContent } from "../../../src/content/mining";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { settleLegacyTick } from "../../../src/engine/legacy";
import { migrateV21ToSteam, resumeSteamSave } from "../../../src/engine/save/migrate";
import { stock, v21SteamFixture, type LooseV21State } from "./fixtures";
import type { SteamState } from "../../../src/engine/model";

describe("migrateV21ToSteam", () => {
  it("migrates the mixed v21 fixture losslessly with machines paused", () => {
    const raw = v21SteamFixture();
    const frozen = JSON.parse(JSON.stringify(raw)) as LooseV21State;
    const state = migrateV21ToSteam(raw, 61000, steamContent);
    expect(state.cursorMs).toBe(61000);
    expect(state.remainderMs).toBe(0);
    expect(stock(state, "coal")).toBe("9");
    expect(stock(state, "copper")).toBe("7");
    expect(stock(state, "archiveOre")).toBe("2");
    for (const resourceId of steamContent.resources) {
      expect(state.inventory[resourceId]).toBeDefined();
    }
    expect(stock(state, "wood")).toBe("0");
    for (const machineState of Object.values(state.machines)) {
      expect(machineState.installed).toBe(false);
      expect(machineState.enabled).toBe(false);
      expect(machineState.runMode).toBe("off");
      expect(machineState.batchRecipeId).toBeNull();
      expect(machineState.batchTicksRemaining).toBe(0);
      expect(machineState.paidBurnTicks).toBe(0);
    }
    for (const goal of steamContent.goals) expect(state.facts[goal.id]).toBe(false);
    expect(state.counters).toEqual({});
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(state.manualBatch).toBeNull();
    const legacy = state.legacy;
    expect(legacy).toBeDefined();
    if (legacy === undefined) return;
    expect(legacy.enabled).toBe(false);
    expect(legacy.generatorCount).toBe(1);
    expect(legacy.drillCounts).toEqual({ coal: 1, copper: 1 });
    expect(legacy.labCount).toBe(1);
    expect(legacy.science.toString()).toBe("5");
    expect(legacy.labSharePercent).toBe(50);
    expect(legacy.tapOreId).toBe("copper");
    expect(legacy.researchedIds).toEqual(["better-engine", "steelworks", "archiveResearch"]);
    expect(legacy.rng).toEqual({ seed: "v21-fixture", counter: 7 });
    expect(raw).toEqual(frozen);
  });

  it("resumes the v21 slot through resumeSteamSave with a zero replay", () => {
    const result = resumeSteamSave(v21SteamFixture(), 61000, steamContent);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.cursorMs).toBe(61000);
    expect(result.summary.simulatedTicks).toBe(0);
    expect(stock(result.state, "coal")).toBe("9");
    expect(result.state.legacy?.enabled).toBe(false);
  });
});

describe("legacy access", () => {
  it("seeds the four shipped ores on migrated profiles only", () => {
    const state = migrateV21ToSteam(v21SteamFixture(), 61000, steamContent);
    const copper = applySteamCommand(state, { kind: "gather", sourceId: "mine-copper", nowMs: 61000 }, steamContent);
    expect(copper.blockReason).toBeNull();
    expect(stock(copper.state, "copper")).toBe("8");
    const gold = applySteamCommand(state, { kind: "gather", sourceId: "mine-gold", nowMs: 61000 }, steamContent);
    expect(gold.blockReason).toBeNull();
    expect(stock(gold.state, "gold")).toBe("1");
    const tin = applySteamCommand(state, { kind: "gather", sourceId: "mine-tin", nowMs: 61000 }, steamContent);
    expect(tin.blockReason).toBe("locked");
  });

  it("keeps fresh profiles without legacy access", () => {
    const fresh = createInitialSteamState(61000, steamContent);
    expect(fresh.legacy).toBeUndefined();
    const copper = applySteamCommand(fresh, { kind: "gather", sourceId: "mine-copper", nowMs: 61000 }, steamContent);
    expect(copper.blockReason).toBe("locked");
  });
});

describe("legacy plant settlement", () => {
  it("returns the same state reference when legacy is absent or disabled", () => {
    const state = migrateV21ToSteam(v21SteamFixture(), 61000, steamContent);
    expect(settleLegacyTick(state)).toBe(state);
    const enabled: SteamState = { ...state, legacy: { ...state.legacy!, enabled: true } };
    expect(settleLegacyTick(enabled)).not.toBe(enabled);
  });

  it("floors the lab budget before drills at 50 percent share with Better Engine researched", () => {
    const migrated = migrateV21ToSteam(v21SteamFixture(), 61000, steamContent);
    const enabled: SteamState = { ...migrated, legacy: { ...migrated.legacy!, enabled: true } };
    const result = advanceSteam(enabled, 62000, steamContent);
    expect(result.summary.simulatedTicks).toBe(1);
    expect(stock(result.state, "coal")).toBe("11");
    expect(stock(result.state, "copper")).toBe("9");
    expect(result.state.legacy?.science.toString()).toBe("5");
  });
});

describe("drill count mapping", () => {
  it("maps a scalar drillCount to the coal fleet", () => {
    const raw = v21SteamFixture();
    raw.state.mine.power.drillCounts = undefined;
    raw.state.mine.power.drillCount = 2;
    const state = migrateV21ToSteam(raw, 61000, steamContent);
    expect(state.legacy?.drillCounts).toEqual({ coal: 2 });
  });

  it("treats a present drillCounts map as authoritative over a scalar", () => {
    const raw = v21SteamFixture();
    raw.state.mine.power.drillCount = 5;
    raw.state.mine.power.drillCounts = { copper: 1 };
    const state = migrateV21ToSteam(raw, 61000, steamContent);
    expect(state.legacy?.drillCounts).toEqual({ copper: 1 });
  });

  it("keeps an empty map authoritative", () => {
    const raw = v21SteamFixture();
    raw.state.mine.power.drillCount = 3;
    raw.state.mine.power.drillCounts = {};
    const state = migrateV21ToSteam(raw, 61000, steamContent);
    expect(state.legacy?.drillCounts).toEqual({});
  });

  it("seeds the shipped starter count when both forms are absent", () => {
    const raw = v21SteamFixture();
    raw.state.mine.power.drillCounts = undefined;
    raw.state.mine.power.drillCount = undefined;
    const state = migrateV21ToSteam(raw, 61000, steamContent);
    expect(state.legacy?.drillCounts).toEqual({ coal: miningContent.tuning.starterDrills });
  });
});

describe("v21 recovery", () => {
  const recoveryCases: readonly { name: string; mutate: (raw: LooseV21State) => void }[] = [
    { name: "negative generator count", mutate: (raw) => { raw.state.mine.power.generatorCount = -1; } },
    { name: "string generator count", mutate: (raw) => { raw.state.mine.power.generatorCount = "1"; } },
    { name: "fractional lab count", mutate: (raw) => { raw.state.mine.power.labCount = 1.5; } },
    { name: "negative coal balance", mutate: (raw) => { raw.state.mine.inventory.coal = "-5"; } },
    { name: "malformed Decimal balance", mutate: (raw) => { raw.state.mine.inventory.copper = "abc"; } },
    { name: "negative science", mutate: (raw) => { raw.state.mine.power.science = "-1"; } },
    { name: "non-string science", mutate: (raw) => { raw.state.mine.power.science = 5; } },
    { name: "unknown equipped fleet", mutate: (raw) => { raw.state.mine.power.drillCounts = { coal: 1, platinum: 2 }; } },
    { name: "missing lab share", mutate: (raw) => { raw.state.mine.power.labSharePercent = undefined; } },
    { name: "out-of-range lab share", mutate: (raw) => { raw.state.mine.power.labSharePercent = 150; } },
    { name: "negative RNG counter", mutate: (raw) => { raw.state.rng.counter = -1; } },
    { name: "non-string RNG seed", mutate: (raw) => { raw.state.rng.seed = 42; } },
    { name: "non-finite savedAt", mutate: (raw) => { raw.savedAt = Number.NaN; } },
  ];

  it.each(recoveryCases)("recovers from $name without discarding the payload", ({ mutate }) => {
    const raw = v21SteamFixture();
    mutate(raw);
    const result = resumeSteamSave(raw, 61000, steamContent);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.raw).toEqual(raw);
    expect(result.reason.length).toBeGreaterThan(0);
  });

  it("names the offending fleet in the unknown-equipment reason", () => {
    const raw = v21SteamFixture();
    raw.state.mine.power.drillCounts = { coal: 1, platinum: 2 };
    const result = resumeSteamSave(raw, 61000, steamContent);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("platinum");
  });
});

describe("legacy and Steam fuel contention", () => {
  function legacyPlantSetup(coal: number, withSteam: boolean): SteamState {
    const state = createInitialSteamState(0, steamContent);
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

  it("reserves the last coal unit for Steam before legacy resolves", () => {
    const result = advanceSteam(legacyPlantSetup(1, true), 1000, steamContent);
    expect(stock(result.state, "coal")).toBe("0");
    expect(result.state.machines["steam-boiler"].paidBurnTicks).toBe(9);
    expect(stock(result.state, "copper")).toBe("0");
    expect(stock(result.state, "water")).toBe("4");
  });

  it("resolves two units in a stable order and credits legacy ore for the next tick", () => {
    const first = advanceSteam(legacyPlantSetup(2, true), 1000, steamContent);
    expect(stock(first.state, "coal")).toBe("3");
    expect(first.state.machines["steam-boiler"].paidBurnTicks).toBe(9);
    const second = advanceSteam(first.state, 2000, steamContent);
    expect(stock(second.state, "coal")).toBe("5");
    for (const qty of Object.values(second.state.inventory)) {
      expect(qty.gte(ZERO)).toBe(true);
    }
  });
});