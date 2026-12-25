import { describe, expect, it } from "vitest";
import { ZERO } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import { applySteamCommand, advanceSteam, createInitialSteamState } from "../../../src/engine/steam";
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
  let state = fresh();
  let t = 0;
  for (let i = 0; i < 4; i++) {
    state = gather(state, "forest-wood", t);
    t += 1000;
  }
  for (let i = 0; i < 10; i++) {
    state = gather(state, "mine-stone", t);
    t += 1000;
  }
  const bench = start(state, "build-workbench", t);
  expect(bench.blockReason).toBeNull();
  state = bench.state;
  t += 1000;
  const pick = start(state, "craft-stone-pick", t);
  expect(pick.blockReason).toBeNull();
  state = pick.state;
  t += 1000;
  const furnace = start(state, "build-furnace", t);
  expect(furnace.blockReason).toBeNull();
  state = furnace.state;
  return state;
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
});

describe("fixture schedule to 24 seconds", () => {
  it("eight wood and fourteen stone yield the catalog figures with gates open", () => {
    let state = fresh();
    for (let i = 0; i < 8; i++) {
      state = gather(state, "forest-wood", i * 1000);
    }
    expect(stock(state, "wood")).toBe("8");
    for (let i = 0; i < 14; i++) {
      state = gather(state, "mine-stone", 8000 + i * 1000);
    }
    expect(stock(state, "stone")).toBe("14");

    const bench = start(state, "build-workbench", 22000);
    expect(bench.blockReason).toBeNull();
    expect(bench.facts).toEqual(["q-bench"]);
    state = bench.state;

    const pick = start(state, "craft-stone-pick", 23000);
    expect(pick.blockReason).toBeNull();
    expect(pick.facts).toEqual(["q-pick"]);
    state = pick.state;

    const furnace = start(state, "build-furnace", 24000);
    expect(furnace.blockReason).toBeNull();
    expect(furnace.facts).toEqual([]);
    state = furnace.state;

    expect(stock(state, "wood")).toBe("4");
    expect(stock(state, "stone")).toBe("4");
    expect(state.facts["q-wood"]).toBe(true);
    expect(state.facts["q-stone"]).toBe(true);
    expect(state.facts["q-bench"]).toBe(true);
    expect(state.facts["q-pick"]).toBe(true);
    expect(state.facts["q-ore"]).toBe(false);
    expect(state.machines["workbench"]?.installed).toBe(true);
    expect(state.machines["furnace"]?.installed).toBe(true);

    state = gather(state, "mine-copper", 24000);
    state = gather(state, "mine-tin", 24000);
    state = gather(state, "mine-coal", 24000);
    expect(stock(state, "copper")).toBe("1");
    expect(stock(state, "tin")).toBe("1");
    expect(stock(state, "coal")).toBe("1");
    expect(state.facts["q-ore"]).toBe(true);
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

    const first = start(state, "smelt-copper", t + 4000);
    expect(first.blockReason).toBeNull();
    state = first.state;
    expect(stock(state, "copper")).toBe("0");
    expect(stock(state, "charcoal")).toBe("1");
    expect(state.manualBatch).toEqual({ recipeId: "smelt-copper", ticksRemaining: 4 });

    const second = start(state, "smelt-copper", t + 4000);
    expect(second.blockReason).toBe("busy");
    expect(stock(second.state, "copper")).toBe("0");
    expect(stock(second.state, "charcoal")).toBe("1");
    expect(stock(second.state, "copper-ingot")).toBe("0");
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
    expect(done.state.facts["q-charcoal"]).toBe(true);
    expect(done.summary.wonDuringReplay).toBe(false);
  });
});