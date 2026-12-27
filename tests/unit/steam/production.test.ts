import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { steamContent, validateSteamContent } from "../../../src/content/steam";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { allocateUtilities } from "../../../src/engine/utility";
import type { SteamState } from "../../../src/engine/model";
import {
  disabledBoilerSetup,
  dryRestartSetup,
  lvMvSetup,
  missingInputSetup,
  reserveSetup,
  runSteamWalkthrough,
  snapshotState,
  steamCycleContent,
  steamLvMvContent,
  stock,
} from "./fixtures";

const S = steamContent;

function rate(view: { supply: { toString(): string }; request: { toString(): string }; allocated: { toString(): string }; unused: { toString(): string } }): [string, string, string, string] {
  return [view.supply.toString(), view.request.toString(), view.allocated.toString(), view.unused.toString()];
}

function utilityView(state: SteamState, utilityId: string) {
  const plan = allocateUtilities(state, S);
  const view = plan.utilities.find((u) => u.utilityId === utilityId);
  expect(view).toBeDefined();
  return { plan, view: view! };
}

describe("full clean-profile walkthrough", () => {
  it("yields the catalog figures at every milestone", () => {
    const at24 = runSteamWalkthrough(S, 24000);
    expect(stock(at24, "wood")).toBe("4");
    expect(stock(at24, "stone")).toBe("4");
    expect(at24.facts["q-pick"]).toBe(true);
    expect(at24.machines["workbench"]?.installed).toBe(true);
    expect(at24.machines["furnace"]?.installed).toBe(true);

    const at37 = runSteamWalkthrough(S, 37000);
    expect(stock(at37, "charcoal")).toBe("8");
    expect(stock(at37, "wood")).toBe("0");

    const at51 = runSteamWalkthrough(S, 51000);
    expect(stock(at51, "copper")).toBe("10");
    expect(stock(at51, "tin")).toBe("1");

    const at68 = advanceSteam(runSteamWalkthrough(S, 64000), 68000, S).state;
    expect(stock(at68, "copper")).toBe("7");
    expect(stock(at68, "tin")).toBe("0");
    expect(stock(at68, "copper-ingot")).toBe("3");
    expect(stock(at68, "tin-ingot")).toBe("1");
    expect(stock(at68, "charcoal")).toBe("4");

    const at73 = advanceSteam(runSteamWalkthrough(S, 68000), 73000, S).state;
    expect(stock(at73, "bronze-ingot")).toBe("4");
    expect(stock(at73, "copper-ingot")).toBe("0");
    expect(stock(at73, "tin-ingot")).toBe("0");
    expect(at73.facts["q-bronze"]).toBe(true);

    const at74 = runSteamWalkthrough(S, 74000);
    expect(stock(at74, "bronze-ingot")).toBe("0");
    expect(stock(at74, "stone")).toBe("0");
    expect(at74.machines["steam-boiler"]?.installed).toBe(true);
    expect(at74.machines["steam-processor"]?.installed).toBe(true);

    const at81 = runSteamWalkthrough(S, 81000);
    expect(stock(at81, "water")).toBe("35");
  });

  it("matches the 87-second row after the first batch and Repeat order", () => {
    const at87 = runSteamWalkthrough(S, 87000);
    expect(stock(at87, "copper")).toBe("6");
    expect(stock(at87, "water")).toBe("30");
    expect(stock(at87, "charcoal")).toBe("3");
    expect(stock(at87, "copper-ingot")).toBe("2");
    expect(at87.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at87.facts["q-first-steam"]).toBe(true);
    expect(at87.proof.batches).toBe(0);
    expect(at87.proof.ticks).toBe(0);
    expect(at87.machines["steam-processor"]?.runMode).toBe("repeat");
  });

  it("awards proof at 117 only, with the catalog end figures", () => {
    const base = runSteamWalkthrough(S, 87000);

    const at116 = advanceSteam(base, 116000, S);
    expect(at116.state.facts["q-steam-proven"]).toBe(false);
    expect(stock(at116.state, "copper-ingot")).toBe("12");
    expect(at116.state.proof.batches).toBe(5);
    expect(at116.state.proof.ticks).toBe(29);
    expect(at116.summary.wonDuringReplay).toBe(false);

    const at117 = advanceSteam(at116.state, 117000, S);
    expect(stock(at117.state, "copper")).toBe("0");
    expect(stock(at117.state, "copper-ingot")).toBe("14");
    expect(stock(at117.state, "water")).toBe("0");
    expect(stock(at117.state, "charcoal")).toBe("0");
    expect(at117.state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at117.state.facts["q-steam-proven"]).toBe(true);
    expect(at117.state.proof.batches).toBe(6);
    expect(at117.state.proof.ticks).toBe(30);
    expect(at117.state.proof.output["copper-ingot"]?.toString()).toBe("12");
    expect(at117.summary.wonDuringReplay).toBe(true);
    expect(at117.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(1);

    const bulk = advanceSteam(base, 117000, S);
    expect(bulk.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(6);
    expect(bulk.summary.wonDuringReplay).toBe(true);
  });

  it("burns nothing while idle at 118 and reports the catalog blockers", () => {
    const won = runSteamWalkthrough(S, 117000);
    const at118 = advanceSteam(won, 118000, S);
    expect(stock(at118.state, "water")).toBe("0");
    expect(stock(at118.state, "charcoal")).toBe("0");
    expect(stock(at118.state, "copper")).toBe("0");
    expect(at118.state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at118.state.facts["q-steam-proven"]).toBe(true);
    expect(at118.summary.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(at118.summary.machineBlockers["steam-boiler"]).toBe("no-order");
  });
});

describe("utility allocation view", () => {
  it("plans the source fuel reservation before the first burn", () => {
    const at82 = runSteamWalkthrough(S, 82000);
    const { plan, view } = utilityView(at82, "steam");
    expect(rate(view)).toEqual(["6", "4", "4", "2"]);
    expect(plan.reservations.map((r) => [r.machineId, r.resourceId, r.amount.toString()])).toEqual([
      ["steam-boiler", "charcoal", "1"],
      ["steam-boiler", "water", "1"],
      ["steam-processor", "copper", "1"],
    ]);
    expect(plan.grantedMachineIds).toEqual(["steam-boiler", "steam-processor"]);
    expect(plan.blockedMachineIds).toEqual([]);
  });

  it("keeps unused steam at 2 per productive tick", () => {
    const at83 = runSteamWalkthrough(S, 83000);
    const { view } = utilityView(at83, "steam");
    expect(rate(view)).toEqual(["6", "4", "4", "2"]);
  });
});

describe("replay equivalence at 116", () => {
  it("per-tick, irregular and bulk replay reach the same state", () => {
    const base = runSteamWalkthrough(S, 87000);

    let perTick = base;
    for (let t = 88000; t <= 116000; t += 1000) {
      perTick = advanceSteam(perTick, t, S).state;
    }

    let irregular = base;
    for (const t of [88500, 91000, 95500, 100000, 107000, 112000, 116000]) {
      irregular = advanceSteam(irregular, t, S).state;
    }

    const bulk = advanceSteam(base, 116000, S).state;

    expect(snapshotState(perTick)).toBe(snapshotState(bulk));
    expect(snapshotState(irregular)).toBe(snapshotState(bulk));
    expect(bulk.facts["q-steam-proven"]).toBe(false);
    expect(bulk.cursorMs).toBe(116000);
    expect(bulk.remainderMs).toBe(0);
  });
});

describe("clock and gap rules", () => {
  it("keeps the cursor on a backward clock", () => {
    const state = runSteamWalkthrough(S, 116000);
    const before = snapshotState(state);
    const replay = advanceSteam(state, 115000, S);
    expect(replay.state.cursorMs).toBe(116000);
    expect(replay.summary.simulatedTicks).toBe(0);
    expect(snapshotState(replay.state)).toBe(before);
  });

  it("drops time beyond the eight-hour cap", () => {
    const base = runSteamWalkthrough(S, 87000);
    const nowMs = 87000 + 9 * 3600 * 1000;
    const replay = advanceSteam(base, nowMs, S);
    expect(replay.summary.simulatedTicks).toBe(28800);
    expect(replay.state.cursorMs).toBe(nowMs);
    expect(replay.state.remainderMs).toBe(0);
    expect(stock(replay.state, "copper-ingot")).toBe("14");
    expect(stock(replay.state, "water")).toBe("0");
    expect(stock(replay.state, "charcoal")).toBe("0");
    expect(stock(replay.state, "copper")).toBe("0");
    expect(replay.state.facts["q-steam-proven"]).toBe(true);
    expect(replay.summary.wonDuringReplay).toBe(true);
  });

  it("applies same-timestamp commands without phantom ticks", () => {
    let state = runSteamWalkthrough(S, 81000);
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 82000 }, S).state;
    state = applySteamCommand(state, { kind: "runMachine", machineId: "steam-processor", mode: "once", nowMs: 82000 }, S).state;
    expect(state.cursorMs).toBe(82000);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copper")).toBe("7");
    expect(stock(state, "water")).toBe("35");
    expect(stock(state, "charcoal")).toBe("4");

    const afterFirstTick = advanceSteam(state, 83000, S).state;
    expect(afterFirstTick.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(afterFirstTick.machines["steam-boiler"]?.paidBurnTicks).toBe(9);

    const at87 = runSteamWalkthrough(S, 87000);
    const before = snapshotState(at87);
    let toggled = applySteamCommand(at87, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 87000 }, S).state;
    expect(toggled.machines["steam-boiler"]?.enabled).toBe(false);
    toggled = applySteamCommand(toggled, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 87000 }, S).state;
    expect(toggled.machines["steam-boiler"]?.enabled).toBe(true);
    expect(snapshotState(toggled)).toBe(before);
  });
});

describe("recovery fixtures", () => {
  it("dry restart pauses the paid batch and resumes a fresh attempt after water", () => {
    let state = dryRestartSetup();
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);

    state = advanceSteam(state, 89000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);
    expect(state.proof.ticks).toBe(0);
    const dry = allocateUtilities(state, S);
    const steamView = dry.utilities.find((u) => u.utilityId === "steam");
    expect(steamView?.supply.toString()).toBe("0");
    expect(steamView?.allocated.toString()).toBe("0");
    expect(dry.machineBlockers["steam-boiler"]).toBe("no-water");
    expect(dry.machineBlockers["steam-processor"]).toBe("insufficient-utility");

    state = advanceSteam(state, 90000, S).state;
    state = applySteamCommand(state, { kind: "gather", sourceId: "spring-water", nowMs: 91000 }, S).state;
    expect(stock(state, "water")).toBe("1");
    for (let i = 1; i < 5; i += 1) {
      state = applySteamCommand(state, { kind: "gather", sourceId: "spring-water", nowMs: 91000 }, S).state;
    }

    state = advanceSteam(state, 92000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(3);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(3);

    state = advanceSteam(state, 95000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copper-ingot")).toBe("4");
    expect(state.proof.batches).toBe(0);

    state = advanceSteam(state, 96000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
  });

  it("missing input resets the proof and a restored input starts a fresh attempt", () => {
    let state = missingInputSetup();
    expect(state.proof.batches).toBe(3);
    expect(state.proof.ticks).toBe(15);

    state = advanceSteam(state, 103000, S).state;
    const plan = allocateUtilities(state, S);
    expect(plan.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(plan.machineBlockers["steam-boiler"]).toBe("no-order");
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(stock(state, "water")).toBe("15");
    expect(stock(state, "charcoal")).toBe("2");

    state = applySteamCommand(state, { kind: "gather", sourceId: "mine-copper", nowMs: 103000 }, S).state;
    state = advanceSteam(state, 104000, S).state;
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(stock(state, "charcoal")).toBe("1");
    expect(stock(state, "water")).toBe("14");
  });

  it("disabled boiler interrupts proof; the interrupted batch finishes uncounted", () => {
    let state = disabledBoilerSetup();
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 116000 }, S).state;

    state = advanceSteam(state, 117000, S).state;
    expect(state.facts["q-steam-proven"]).toBe(false);
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(1);
    expect(state.machines["steam-processor"]?.batchCounted).toBe(false);
    const paused = allocateUtilities(state, S);
    expect(paused.machineBlockers["steam-boiler"]).toBe("disabled");
    expect(paused.machineBlockers["steam-processor"]).toBe("insufficient-utility");

    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 117000 }, S).state;
    state = {
      ...state,
      inventory: { ...state.inventory, copper: d(1), water: d(5) },
    };

    state = advanceSteam(state, 118000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copper-ingot")).toBe("14");
    expect(state.proof.batches).toBe(0);
    expect(state.facts["q-steam-proven"]).toBe(false);

    state = advanceSteam(state, 119000, S).state;
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(stock(state, "copper")).toBe("0");
  });

  it("reserve rejects a new burn until fuel or the reserve changes", () => {
    let state = reserveSetup();
    const plan82 = allocateUtilities(state, S);
    expect(plan82.machineBlockers["steam-boiler"]).toBe("fuel-reserved");
    expect(plan82.machineBlockers["steam-processor"]).toBe("insufficient-utility");
    const steamView = plan82.utilities.find((u) => u.utilityId === "steam");
    expect(rate(steamView!)).toEqual(["0", "4", "0", "0"]);

    state = advanceSteam(state, 83000, S).state;
    expect(stock(state, "charcoal")).toBe("1");
    expect(stock(state, "water")).toBe("35");
    expect(stock(state, "copper")).toBe("7");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();

    state = applySteamCommand(state, { kind: "setReserve", machineId: "steam-boiler", amount: 0, nowMs: 83000 }, S).state;
    state = advanceSteam(state, 84000, S).state;
    expect(stock(state, "charcoal")).toBe("0");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);

    let restored = reserveSetup();
    restored = { ...restored, inventory: { ...restored.inventory, charcoal: d(2) } };
    restored = advanceSteam(restored, 83000, S).state;
    expect(stock(restored, "charcoal")).toBe("1");
    expect(restored.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(restored.machines["steam-boiler"]?.reserve).toBe(1);
  });

  it("stop repeat lets the current batch finish then idles the proof", () => {
    let state = runSteamWalkthrough(S, 88000);
    state = applySteamCommand(state, { kind: "stopRepeat", machineId: "steam-processor", nowMs: 88000 }, S).state;
    expect(state.machines["steam-processor"]?.runMode).toBe("off");

    state = advanceSteam(state, 92000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(state.proof.batches).toBe(1);
    expect(state.proof.ticks).toBe(5);

    state = advanceSteam(state, 93000, S).state;
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
  });

  it("pausing the processor retains the reservation and the boiler stops burning", () => {
    let state = runSteamWalkthrough(S, 88000);
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-processor", nowMs: 88000 }, S).state;

    state = advanceSteam(state, 89000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);
    expect(stock(state, "water")).toBe("29");
    const paused = allocateUtilities(state, S);
    expect(paused.machineBlockers["steam-processor"]).toBe("disabled");
    expect(paused.machineBlockers["steam-boiler"]).toBe("no-order");

    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-processor", nowMs: 89000 }, S).state;
    state = advanceSteam(state, 90000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(3);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(3);
  });

  it("fuel change applies at the next burn boundary", () => {
    let state = runSteamWalkthrough(S, 87000);
    state = applySteamCommand(state, { kind: "setFuel", machineId: "steam-boiler", resourceId: "coal", nowMs: 87000 }, S).state;
    expect(state.machines["steam-boiler"]?.selectedFuel).toBe("coal");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);

    const invalid = applySteamCommand(state, { kind: "setFuel", machineId: "steam-processor", resourceId: "coal", nowMs: 87000 }, S);
    expect(invalid.blockReason).toBe("invalid-command");

    state = { ...state, inventory: { ...state.inventory, coal: d(2) } };
    state = advanceSteam(state, 93000, S).state;
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(stock(state, "coal")).toBe("1");
    expect(stock(state, "charcoal")).toBe("3");
  });
});

describe("LV/MV data-only extension", () => {
  it("validates the extension catalog and rejects a cyclic utility", () => {
    expect(validateSteamContent(steamLvMvContent)).toEqual([]);
    const problems = validateSteamContent(steamCycleContent());
    expect(problems.some((p) => p.includes("circular utility conversion"))).toBe(true);
  });

  it("converter demand propagates upstream and the converter publishes its output", () => {
    const content = steamLvMvContent;
    let state = lvMvSetup(content, ["steam-boiler", "lv-turbine", "lv-furnace"], { charcoal: 4, water: 35, steel: 1 });
    state = applySteamCommand(state, { kind: "runMachine", machineId: "lv-furnace", mode: "once", nowMs: 0 }, content).state;

    const plan = allocateUtilities(state, content);
    const steam = plan.utilities.find((u) => u.utilityId === "steam");
    const lv = plan.utilities.find((u) => u.utilityId === "lv");
    expect(rate(steam!)).toEqual(["6", "3", "3", "3"]);
    expect(rate(lv!)).toEqual(["3", "2", "2", "1"]);
    expect(plan.grantedMachineIds).toEqual(["steam-boiler", "lv-turbine", "lv-furnace"]);

    state = advanceSteam(state, 1000, content).state;
    expect(stock(state, "steel")).toBe("0");
    expect(state.machines["lv-furnace"]?.batchRecipeId).toBe("make-steel-plate");
    expect(state.machines["lv-furnace"]?.batchTicksRemaining).toBe(4);
    expect(stock(state, "charcoal")).toBe("3");
    expect(stock(state, "water")).toBe("34");
  });

  it("loses the competing LV furnace supply when the MV converter has priority", () => {
    const content = steamLvMvContent;
    let state = lvMvSetup(
      content,
      ["steam-boiler", "lv-turbine", "lv-furnace", "mv-stepup", "mv-press"],
      { charcoal: 4, water: 35, steel: 3 },
    );
    state = applySteamCommand(state, { kind: "runMachine", machineId: "lv-furnace", mode: "once", nowMs: 0 }, content).state;
    state = applySteamCommand(state, { kind: "runMachine", machineId: "mv-press", mode: "once", nowMs: 0 }, content).state;
    state = { ...state, machines: { ...state.machines, "mv-stepup": { ...state.machines["mv-stepup"], priority: 1 } } };

    const plan = allocateUtilities(state, content);
    const lv = plan.utilities.find((u) => u.utilityId === "lv");
    expect(rate(lv!)).toEqual(["3", "5", "3", "0"]);
    expect(plan.machineBlockers["lv-furnace"]).toBe("insufficient-utility");
    expect(plan.grantedMachineIds).toContain("mv-press");
    expect(plan.grantedMachineIds).not.toContain("lv-furnace");

    state = advanceSteam(state, 1000, content).state;
    expect(state.machines["mv-press"]?.batchRecipeId).toBe("make-precision-plate");
    expect(state.machines["mv-press"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["lv-furnace"]?.batchRecipeId).toBeNull();
    expect(stock(state, "steel")).toBe("1");
  });

  it("gives the LV furnace the supply when it has priority instead", () => {
    const content = steamLvMvContent;
    let state = lvMvSetup(
      content,
      ["steam-boiler", "lv-turbine", "lv-furnace", "mv-stepup", "mv-press"],
      { charcoal: 4, water: 35, steel: 3 },
    );
    state = applySteamCommand(state, { kind: "runMachine", machineId: "lv-furnace", mode: "once", nowMs: 0 }, content).state;
    state = applySteamCommand(state, { kind: "runMachine", machineId: "mv-press", mode: "once", nowMs: 0 }, content).state;
    state = { ...state, machines: { ...state.machines, "lv-furnace": { ...state.machines["lv-furnace"], priority: 1 } } };

    const plan = allocateUtilities(state, content);
    const lv = plan.utilities.find((u) => u.utilityId === "lv");
    expect(rate(lv!)).toEqual(["3", "5", "2", "1"]);
    expect(plan.grantedMachineIds).toContain("lv-furnace");
    expect(plan.machineBlockers["mv-stepup"]).toBe("insufficient-utility");
    expect(plan.machineBlockers["mv-press"]).toBe("insufficient-utility");

    state = advanceSteam(state, 1000, content).state;
    expect(state.machines["lv-furnace"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["mv-press"]?.batchRecipeId).toBeNull();
  });

  it("runs an MV batch to output through the ordinary commands", () => {
    const content = steamLvMvContent;
    let state = lvMvSetup(content, ["steam-boiler", "lv-turbine", "mv-stepup", "mv-press"], {
      charcoal: 4,
      water: 35,
      steel: 2,
    });
    state = applySteamCommand(state, { kind: "runMachine", machineId: "mv-press", mode: "once", nowMs: 0 }, content).state;

    const replay = advanceSteam(state, 5000, content);
    expect(stock(replay.state, "precision-plate")).toBe("1");
    expect(stock(replay.state, "steel")).toBe("0");
    expect(replay.summary.completedRecipeCounts["make-precision-plate"]).toBe(1);
    expect(replay.state.machines["mv-press"]?.batchRecipeId).toBeNull();
    expect(stock(replay.state, "water")).toBe("30");
    expect(stock(replay.state, "charcoal")).toBe("3");
    const after = allocateUtilities(replay.state, content);
    const mv = after.utilities.find((u) => u.utilityId === "mv");
    expect(mv?.request.toString()).toBe("0");
  });
});

describe("engine contract guards", () => {
  it("fresh state starts every machine off with the boiler default fuel", () => {
    const state = createInitialSteamState(0, S);
    expect(state.machines["steam-boiler"]?.enabled).toBe(false);
    expect(state.machines["steam-boiler"]?.selectedFuel).toBe("charcoal");
    expect(state.machines["steam-boiler"]?.reserve).toBe(0);
    expect(state.proof).toEqual({ batches: 0, ticks: 0, output: {} });
  });

  it("denies machine commands on unknown or uninstalled machines", () => {
    const state = createInitialSteamState(0, S);
    const unknown = applySteamCommand(state, { kind: "runMachine", machineId: "nope", mode: "once", nowMs: 0 }, S);
    expect(unknown.blockReason).toBe("invalid-command");
    const uninstalled = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 0 }, S);
    expect(uninstalled.blockReason).toBe("locked");
    const badReserve = applySteamCommand(state, { kind: "setReserve", machineId: "steam-boiler", amount: -1, nowMs: 0 }, S);
    expect(badReserve.blockReason).toBe("locked");
  });
});