import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { toSteamEnvelope } from "../../../src/engine/save/schema";
import { resumeSteamSave } from "../../../src/engine/save/migrate";
import { steamContent } from "../../../src/content/steam";
import { applySteamCommand, advanceSteam, createInitialSteamState } from "../../../src/engine/steam";
import { furnaceSmeltables } from "../../../src/engine/furnace";
import type { SteamState } from "../../../src/engine/model";

const S = steamContent;

function fresh(nowMs = 0): SteamState {
  return createInitialSteamState(nowMs, S);
}

function stock(state: SteamState, resourceId: string): string {
  return (state.inventory[resourceId] ?? ZERO).toString();
}

function gather(state: SteamState, sourceId: string, nowMs: number): SteamState {
  const transition = applySteamCommand(state, { kind: "gather", sourceId, nowMs }, S);
  expect(transition.blockReason).toBeNull();
  return transition.state;
}

function start(state: SteamState, recipeId: string, nowMs: number) {
  return applySteamCommand(state, { kind: "startRecipe", recipeId, nowMs }, S);
}

function toFurnace(): SteamState {
  let state = { ...fresh(), pickaxeTier: 1 };
  let t = 0;
  for (let i = 0; i < 2; i++) {
    state = gather(state, "forest-wood", t);
    t += 1000;
  }
  for (let i = 0; i < 12; i++) {
    state = gather(state, "mine-stone", t);
    t += 1000;
  }
  for (let i = 0; i < 9; i++) {
    state = gather(state, "forest-gravel", t);
    t += 1000;
  }
  const bench = start(state, "build-workbench", t);
  expect(bench.blockReason).toBeNull();
  state = {
    ...bench.state,
    facts: { ...bench.state.facts, "q-t0-coke-oven": true, "q-t0-copper-sky": true },
  };
  for (let i = 0; i < 3; i++) {
    const flint = start(state, "craft-flint", t);
    expect(flint.blockReason).toBeNull();
    state = flint.state;
  }
  const furnace = start(state, "build-furnace", t);
  expect(furnace.blockReason).toBeNull();
  return {
    ...furnace.state,
    machines: { ...furnace.state.machines, "coke-oven": { ...furnace.state.machines["coke-oven"], installed: true } },
  };
}

describe("createInitialSteamState", () => {
  it("starts with zero stock, no machines, no facts and a fresh cursor", () => {
    const state = fresh(1234);
    for (const resourceId of S.resources) {
      expect(stock(state, resourceId)).toBe("0");
    }
    for (const machine of S.machines) {
      expect(state.machines[machine.id]?.installed).toBe(false);
    }
    for (const goal of S.goals) {
      expect(state.facts[goal.id]).toBe(false);
    }
    expect(state.manualBatch).toBeNull();
    expect(state.cursorMs).toBe(1234);
    expect(state.remainderMs).toBe(0);
  });

  it("advancing idle time simulates ticks without changing stock", () => {
    const state = fresh(0);
    const replay = advanceSteam(state, 5000, S);
    expect(replay.state.cursorMs).toBe(5000);
    expect(replay.state.remainderMs).toBe(0);
    expect(replay.summary.elapsedMs).toBe(5000);
    expect(replay.summary.simulatedTicks).toBe(5);
    expect(replay.summary.wonDuringReplay).toBe(false);
    for (const resourceId of S.resources) {
      expect(replay.summary.inventoryDelta[resourceId]?.toString()).toBe("0");
    }
  });
});

describe("gather gating", () => {
  it("denies mine-copper before the pick with locked and unchanged stock", () => {
    const state = fresh();
    const transition = applySteamCommand(state, { kind: "gather", sourceId: "mine-copper", nowMs: 0 }, S);
    expect(transition.blockReason).toBe("locked");
    expect(stock(transition.state, "copper")).toBe("0");
    expect(transition.facts).toEqual([]);
  });

  it("denies mine-stone without a pickaxe tier and allows it from tier one up", () => {
    const state = fresh();
    const denied = applySteamCommand(state, { kind: "gather", sourceId: "mine-stone", nowMs: 0 }, S);
    expect(denied.blockReason).toBe("locked");
    expect(stock(denied.state, "cobblestone")).toBe("0");
    expect(denied.facts).toEqual([]);
    const tiered = applySteamCommand({ ...state, pickaxeTier: 1 }, { kind: "gather", sourceId: "mine-stone", nowMs: 0 }, S);
    expect(tiered.blockReason).toBeNull();
    expect(stock(tiered.state, "cobblestone")).toBe("1");
    expect(stock(tiered.state, "stone")).toBe("0");
  });

  it("tracks the crafted pickaxe tier with max semantics", () => {
    const state = fresh();
    const first = applySteamCommand(state, { kind: "pickaxeCrafted", tier: 2, nowMs: 0 }, S);
    expect(first.blockReason).toBeNull();
    expect(first.state.pickaxeTier).toBe(2);
    const lower = applySteamCommand(first.state, { kind: "pickaxeCrafted", tier: 1, nowMs: 0 }, S);
    expect(lower.blockReason).toBeNull();
    expect(lower.state.pickaxeTier).toBe(2);
  });
});

describe("fixture schedule to the coke-oven opening", () => {
  it("the compressed opening yields the catalog figures with gates open", () => {
    let state = { ...fresh(), pickaxeTier: 1 };
    state = { ...state, facts: { ...state.facts, "q-tut-fire": true } };
    for (let i = 0; i < 82; i++) {
      state = gather(state, "forest-sand", i * 1000);
    }
    expect(stock(state, "sand")).toBe("82");
    expect(state.facts["q-t0-sand"]).toBe(true);
    for (let i = 0; i < 18; i++) {
      state = gather(state, "forest-clay", 82000 + i * 1000);
    }
    expect(stock(state, "clay")).toBe("18");
    for (let i = 0; i < 7; i++) {
      state = gather(state, "forest-wood", 100000 + i * 1000);
    }
    for (let i = 0; i < 12; i++) {
      state = gather(state, "mine-stone", 107000 + i * 1000);
    }
    for (let i = 0; i < 12; i++) {
      state = gather(state, "forest-gravel", 119000 + i * 1000);
    }
    expect(stock(state, "wood")).toBe("7");
    expect(stock(state, "cobblestone")).toBe("12");
    expect(stock(state, "gravel")).toBe("12");

    const bench = start(state, "build-workbench", 131000);
    expect(bench.blockReason).toBeNull();
    expect(bench.facts.filter((factId) => !factId.startsWith("q-tut-"))).toEqual([]);
    state = bench.state;
    expect(stock(state, "wood")).toBe("5");

    for (let i = 0; i < 3; i++) {
      const flint = start(state, "craft-flint", 132000 + i * 1000);
      expect(flint.blockReason).toBeNull();
      state = flint.state;
    }
    expect(stock(state, "flint")).toBe("3");
    expect(stock(state, "gravel")).toBe("3");

    const furnace = start(state, "build-furnace", 135000);
    expect(furnace.blockReason).toBeNull();
    expect(furnace.facts.filter((factId) => !factId.startsWith("q-tut-"))).toEqual([]);
    state = furnace.state;
    expect(stock(state, "flint")).toBe("0");
    expect(stock(state, "cobblestone")).toBe("6");
    expect(state.machines["furnace"]?.installed).toBe(true);

    state = applySteamCommand(state, { kind: "setAllFurnaceFuel", resourceId: "wood", nowMs: 136000 }, S).state;
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "cobblestone", amount: d(4), nowMs: 136000 }, S).state;
    expect(stock(state, "cobblestone")).toBe("2");

    const lit = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs: 137000 }, S);
    expect(lit.blockReason).toBeNull();
    expect(stock(lit.state, "wood")).toBe("3");
    state = advanceSteam(lit.state, 141000, S).state;
    expect(stock(state, "stone")).toBe("4");

    for (let i = 0; i < 9; i++) {
      const brick = start(state, "craft-coke-oven-brick", 142000 + i * 1000);
      expect(brick.blockReason).toBeNull();
      state = brick.state;
    }
    expect(stock(state, "brick")).toBe("54");
    expect(stock(state, "sand")).toBe("64");
    expect(stock(state, "clay")).toBe("0");

    const oven = start(state, "build-coke-oven", 151000);
    expect(oven.blockReason).toBeNull();
    expect(oven.facts.filter((factId) => !factId.startsWith("q-tut-"))).toEqual(["q-t0-coke-oven"]);
    state = oven.state;
    expect(stock(state, "brick")).toBe("46");
    expect(stock(state, "stone")).toBe("0");
    expect(state.machines["coke-oven"]?.installed).toBe(true);

    const charcoalStart = start(state, "make-charcoal", 152000);
    expect(charcoalStart.blockReason).toBeNull();
    state = advanceSteam(charcoalStart.state, 155000, S).state;
    expect(stock(state, "charcoal")).toBe("2");
    expect(stock(state, "wood")).toBe("2");
    expect(state.facts["q-t0-coke-fuel"]).toBe(true);
    expect(state.facts["q-t0-copper-sky"]).toBe(true);
    expect(state.facts["q-t0-clay"]).toBe(false);
    expect(state.facts["q-t0-upgrade"]).toBe(false);
    expect(state.facts["q-t0-basic-processing"]).toBe(true);

    state = gather(state, "mine-copper", 156000);
    state = gather(state, "mine-tin", 156000);
    state = gather(state, "mine-coal", 156000);
    expect(stock(state, "copper")).toBe("1");
    expect(stock(state, "tin")).toBe("1");
    expect(stock(state, "coal")).toBe("1");
  });
});

describe("installs and manual slots", () => {
  it("repeated installation returns already-installed with unchanged stock", () => {
    let state = fresh();
    let t = 0;
    for (let i = 0; i < 4; i++) {
      state = gather(state, "forest-wood", t);
      t += 1000;
    }
    const first = start(state, "build-workbench", t);
    expect(first.blockReason).toBeNull();
    state = first.state;
    expect(stock(state, "wood")).toBe("2");

    const again = start(state, "build-workbench", t);
    expect(again.blockReason).toBe("already-installed");
    expect(stock(again.state, "wood")).toBe("2");
    expect(again.state.machines["workbench"]?.installed).toBe(true);
  });

  it("builds the furnace for exactly three flint and six cobblestone", () => {
    const shortFlint = applySteamCommand(fresh(), { kind: "adjust", gain: { flint: d(2), cobblestone: d(6) }, spend: {}, nowMs: 0 }, S);
    const blockedFlint = start(shortFlint.state, "build-furnace", 0);
    expect(blockedFlint.blockReason).toBe("missing-input");
    expect(stock(blockedFlint.state, "flint")).toBe("2");
    expect(stock(blockedFlint.state, "cobblestone")).toBe("6");
    const shortCobble = applySteamCommand(fresh(), { kind: "adjust", gain: { flint: d(3), cobblestone: d(5) }, spend: {}, nowMs: 0 }, S).state;
    const blockedCobble = start(shortCobble, "build-furnace", 0);
    expect(blockedCobble.blockReason).toBe("missing-input");
    const stoneOnly = applySteamCommand(fresh(), { kind: "adjust", gain: { stone: d(7) }, spend: {}, nowMs: 0 }, S).state;
    expect(start(stoneOnly, "build-furnace", 0).blockReason).toBe("missing-input");
    const ready = applySteamCommand(fresh(), { kind: "adjust", gain: { flint: d(3), cobblestone: d(6) }, spend: {}, nowMs: 0 }, S).state;
    const built = start(ready, "build-furnace", 0);
    expect(built.blockReason).toBeNull();
    expect(stock(built.state, "flint")).toBe("0");
    expect(stock(built.state, "cobblestone")).toBe("0");
    expect(built.state.machines["furnace"]?.installed).toBe(true);
  });

  it("smelting twice while a batch is pending returns busy with unchanged stock", () => {
    let state = toFurnace();
    expect(stock(state, "charcoal")).toBe("0");
    const t = state.cursorMs + 1000;
    state = gather(state, "forest-wood", t);
    const charcoalStart = start(state, "make-charcoal", t + 1000);
    expect(charcoalStart.blockReason).toBeNull();
    state = advanceSteam(charcoalStart.state, t + 4000, S).state;
    expect(stock(state, "charcoal")).toBe("2");

    state = gather(state, "mine-copper", t + 4000);
    expect(stock(state, "copper")).toBe("1");

    const first = applySteamCommand(state, { kind: "startSmeltBatch", ores: { copper: 1 }, nowMs: t + 4000 }, S);
    expect(first.blockReason).toBeNull();
    state = first.state;
    expect(stock(state, "copper")).toBe("0");
    expect(stock(state, "charcoal")).toBe("1");
    expect(state.furnaces[0]).toEqual({ recipeId: "smelt-batch", ticksRemaining: 1, gain: { copperIngot: 1 } });

    const second = applySteamCommand(state, { kind: "startSmeltBatch", ores: { copper: 1 }, nowMs: t + 4000 }, S);
    expect(second.blockReason).toBe("busy");
    expect(stock(second.state, "copper")).toBe("0");
    expect(stock(second.state, "charcoal")).toBe("1");
    expect(stock(second.state, "copperIngot")).toBe("0");
  });

  it("charcoal from an empty fuel stack yields two after exactly three ticks", () => {
    let state = toFurnace();
    expect(stock(state, "charcoal")).toBe("0");
    const t = state.cursorMs + 1000;
    state = gather(state, "forest-wood", t);
    const started = start(state, "make-charcoal", t + 1000);
    expect(started.blockReason).toBeNull();
    state = started.state;
    expect(stock(state, "wood")).toBe("0");
    expect(stock(state, "charcoal")).toBe("0");
    expect(state.manualBatch).toEqual({ recipeId: "make-charcoal", ticksRemaining: 3 });

    const mid = advanceSteam(state, t + 3000, S);
    expect(mid.summary.simulatedTicks).toBe(2);
    expect(mid.state.manualBatch).toEqual({ recipeId: "make-charcoal", ticksRemaining: 1 });
    expect(stock(mid.state, "charcoal")).toBe("0");

    const done = advanceSteam(mid.state, t + 4000, S);
    expect(done.summary.simulatedTicks).toBe(1);
    expect(done.summary.completedRecipeCounts["make-charcoal"]).toBe(1);
    expect(done.summary.inventoryDelta["charcoal"]?.toString()).toBe("2");
    expect(done.state.manualBatch).toBeNull();
    expect(stock(done.state, "charcoal")).toBe("2");
    expect(stock(done.state, "creosote")).toBe("1");
    expect(done.state.facts["q-t0-coke-fuel"]).toBe(true);
    expect(done.summary.wonDuringReplay).toBe(false);
  });
});
it("runs charcoal batches serially through the coke oven's shared slot without resetting a later job", () => {
  let state = toFurnace();
  const t = state.cursorMs;
  for (let i = 0; i < 6; i++) state = gather(state, "forest-wood", t);
  state = start(state, "make-charcoal", t).state;
  const second = start(state, "make-charcoal", t + 1000);
  expect(second.blockReason).toBe("busy");
  expect(second.state.manualBatch).toEqual({ recipeId: "make-charcoal", ticksRemaining: 2 });
  state = second.state;
  const third = start(state, "make-charcoal", t + 3000);
  expect(third.blockReason).toBeNull();
  state = third.state;
  expect(state.manualBatch).toEqual({ recipeId: "make-charcoal", ticksRemaining: 3 });
  expect(stock(state, "charcoal")).toBe("2");
  const done = advanceSteam(state, t + 6000, S);
  expect(done.state.manualBatch).toBeNull();
  expect(stock(done.state, "charcoal")).toBe("4");
});

describe("furnace fuel economy", () => {
  it("blocks a manual furnace recipe without fuel and fires it with the selected fuel", () => {
    let state = toFurnace();
    const t = state.cursorMs + 1000;
    const denied = applySteamCommand(state, { kind: "startRecipe", recipeId: "fire-brick", nowMs: t }, S);
    expect(denied.blockReason).toBe("missing-input");
    expect(stock(denied.state, "clay")).toBe("0");
    state = applySteamCommand(state, { kind: "adjust", gain: { clay: d(2), charcoal: d(1) }, spend: {}, nowMs: t }, S).state;
    const fired = start(state, "fire-brick", t);
    expect(fired.blockReason).toBeNull();
    expect(stock(fired.state, "charcoal")).toBe("0");
    expect(stock(fired.state, "clay")).toBe("0");
    expect(fired.state.furnaces[0]).toEqual({ recipeId: "fire-brick", ticksRemaining: 3 });
  });

  it("spends the selected furnace fuel per batch", () => {
    let state = toFurnace();
    const t = state.cursorMs + 1000;
    state = applySteamCommand(state, { kind: "adjust", gain: { clay: d(6), creosote: d(1), wood: d(8), coal: d(2) }, spend: {}, nowMs: t }, S).state;
    state = applySteamCommand(state, { kind: "setFuel", machineId: "furnace", resourceId: "creosote", nowMs: t }, S).state;
    const creosote = start(state, "fire-brick", t);
    expect(creosote.blockReason).toBeNull();
    expect(stock(creosote.state, "creosote")).toBe("0.75");
    expect(stock(creosote.state, "charcoal")).toBe("0");
    state = applySteamCommand(creosote.state, { kind: "setFuel", machineId: "furnace", resourceId: "wood", nowMs: t }, S).state;
    const wood = start(state, "fire-brick", t + 4000);
    expect(wood.blockReason).toBeNull();
    expect(stock(wood.state, "wood")).toBe("4");
    state = applySteamCommand(wood.state, { kind: "setFuel", machineId: "furnace", resourceId: "coal", nowMs: t }, S).state;
    const coal = start(state, "fire-brick", t + 8000);
    expect(coal.blockReason).toBeNull();
    expect(stock(coal.state, "coal")).toBe("1");
  });

  it("burns the selected fuel for smelt batches", () => {
    let state = toFurnace();
    const t = state.cursorMs + 1000;
    state = applySteamCommand(state, { kind: "adjust", gain: { copper: d(1), creosote: d(1) }, spend: {}, nowMs: t }, S).state;
    state = applySteamCommand(state, { kind: "setFuel", machineId: "furnace", resourceId: "creosote", nowMs: t }, S).state;
    const batch = applySteamCommand(state, { kind: "startSmeltBatch", ores: { copper: 1 }, nowMs: t }, S);
    expect(batch.blockReason).toBeNull();
    expect(stock(batch.state, "creosote")).toBe("0.75");
    expect(stock(batch.state, "charcoal")).toBe("0");
  });

  it("yields creosote from coking alongside coke", () => {
    let state = toFurnace();
    const t = state.cursorMs + 1000;
    state = applySteamCommand(state, { kind: "adjust", gain: { coal: d(1) }, spend: {}, nowMs: t }, S).state;
    const started = start(state, "coke-oven-coke", t);
    expect(started.blockReason).toBeNull();
    const done = advanceSteam(started.state, t + 2000, S);
    expect(stock(done.state, "coke")).toBe("1");
    expect(stock(done.state, "creosote")).toBe("1");
  });
});

describe("Furnace Workbench", () => {
  it("burns exactly the fuel the loaded ore needs and no more", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, copper: d(8), charcoal: d(2) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(8), nowMs }, S).state;
    expect(stock(state, "copper")).toBe("0");
    const start = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(start.blockReason).toBeNull();
    expect(stock(start.state, "charcoal")).toBe("1");
    expect(start.state.furnaceWork[0].fire?.reserved.toString()).toBe("1");
    state = advanceSteam(start.state, nowMs + 1000, S).state;
    expect(stock(state, "copperIngot")).toBe("1");
    state = advanceSteam(state, nowMs + 8000, S).state;
    expect(stock(state, "copperIngot")).toBe("8");
    expect(stock(state, "charcoal")).toBe("1");
    expect(state.furnaceWork[0].fire).toBeNull();
    expect(state.furnaceWork[0].ores).toEqual({});
  });

  it("covers gold as a plain-furnace smeltable ore in the load list", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, gold: d(1), charcoal: d(1) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "gold", amount: d(1), nowMs }, S).state;
    expect(stock(state, "gold")).toBe("0");
    const start = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(start.blockReason).toBeNull();
    const done = advanceSteam(start.state, nowMs + 1000, S).state;
    expect(stock(done, "goldIngot")).toBe("1");
  });

  it("smelts cobblestone one for one into stone on the default fuel", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, cobblestone: d(4), charcoal: d(1) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "cobblestone", amount: d(4), nowMs }, S).state;
    expect(stock(state, "cobblestone")).toBe("0");
    const lit = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(lit.blockReason).toBeNull();
    expect(stock(lit.state, "charcoal")).toBe("0");
    const one = advanceSteam(lit.state, nowMs + 1000, S).state;
    expect(stock(one, "stone")).toBe("1");
    const four = advanceSteam(one, nowMs + 4000, S).state;
    expect(stock(four, "stone")).toBe("4");
    expect(four.furnaceWork[0].ores).toEqual({});
  });

  it("lists cobblestone as a smeltable with the one-for-one stone recipe", () => {
    const entry = furnaceSmeltables(S)["cobblestone"];
    expect(entry).toBeDefined();
    expect(entry.outputId).toBe("stone");
    expect(entry.perUnit.toString()).toBe("1");
    expect(entry.recipeId).toBe("smelt-cobblestone");
  });

  it("rounds fuel up for whole units and blocks a start the held fuel cannot cover", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, copper: d(10), charcoal: d(1) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(10), nowMs }, S).state;
    const start = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(start.blockReason).toBe("missing-input");
    state = applySteamCommand(state, { kind: "adjust", gain: { charcoal: d(1) }, spend: {}, nowMs }, S).state;
    const second = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(second.blockReason).toBeNull();
    expect(second.state.furnaceWork[0].fire?.reserved.toString()).toBe("2");
    expect(stock(second.state, "charcoal")).toBe("0");
  });

  it("round-trips an active fuel reservation and preserves independent furnaces", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, furnaces: [null, null], inventory: { ...state.inventory, copper: d(2), iron: d(10), charcoal: d(1), creosote: d(1) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(2), nowMs }, S).state;
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 1, oreId: "iron", amount: d(10), nowMs }, S).state;
    state = applySteamCommand(state, { kind: "setFurnaceFuel", index: 1, resourceId: "creosote", nowMs }, S).state;
    state = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S).state;
    state = applySteamCommand(state, { kind: "startFurnace", index: 1, nowMs }, S).state;
    expect(state.furnaceWork[1].fire?.reserved.toString()).toBe("0.3125");
    const saved = toSteamEnvelope(state, nowMs);
    const replay = resumeSteamSave(saved, nowMs+1000, S);
    expect(replay.ok).toBe(true);
    if (!replay.ok) return;
    expect(stock(replay.state, "copperIngot")).toBe("1");
    expect(stock(replay.state, "ironIngot")).toBe("1");
    state = advanceSteam(replay.state, nowMs+10000, S).state;
    expect(stock(state, "copperIngot")).toBe("2");
    expect(stock(state, "ironIngot")).toBe("10");
    expect(stock(state, "creosote")).toBe("0.6875");
    expect(state.furnaceWork[1].fire).toBeNull();
  });

  it("one-click sequence: loading then starting from idle and empty lights the furnace", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, copper: d(3), charcoal: d(1) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(1), nowMs }, S).state;
    const start = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(start.blockReason).toBeNull();
    expect(stock(start.state, "copper")).toBe("2");
    expect(stock(start.state, "charcoal")).toBe("0");
    expect(start.state.furnaceWork[0].ores.copper.toString()).toBe("1");
    expect(start.state.furnaceWork[0].fire?.resourceId).toBe("charcoal");
  });

  it("keeps batching loads while the furnace sits idle and unlit", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, copper: d(9) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(2), nowMs }, S).state;
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(3), nowMs }, S).state;
    expect(stock(state, "copper")).toBe("4");
    expect(state.furnaceWork[0].ores.copper.toString()).toBe("5");
    expect(state.furnaceWork[0].fire).toBeNull();
  });

  it("blocks the one-click start while fuel is short and leaves the load in place", () => {
    let state = toFurnace();
    const nowMs = state.cursorMs;
    state = { ...state, inventory: { ...state.inventory, copper: d(2), charcoal: d(0) } };
    state = applySteamCommand(state, { kind: "loadFurnaceOre", index: 0, oreId: "copper", amount: d(2), nowMs }, S).state;
    const start = applySteamCommand(state, { kind: "startFurnace", index: 0, nowMs }, S);
    expect(start.blockReason).toBe("missing-input");
    expect(state.furnaceWork[0].ores.copper.toString()).toBe("2");
  });
});
