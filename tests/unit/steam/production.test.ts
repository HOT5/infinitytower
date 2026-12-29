import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import { validateSteamContent } from "../../../src/content/validate";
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
    const at140 = runSteamWalkthrough(S, 140000);
    expect(stock(at140, "wood")).toBe("72");
    expect(stock(at140, "stone")).toBe("116");
    expect(at140.facts["q-t0-coke-oven"]).toBe(true);
    expect(at140.machines["workbench"]?.installed).toBe(true);
    expect(at140.machines["coke-oven"]?.installed).toBe(true);
    expect(at140.machines["furnace"]?.installed).toBe(true);

    const at145 = runSteamWalkthrough(S, 145000);
    expect(stock(at145, "charcoal")).toBe("2");
    expect(stock(at145, "wood")).toBe("70");
    expect(at145.facts["q-t0-coke-fuel"]).toBe(true);

    const at252 = runSteamWalkthrough(S, 252000);
    expect(stock(at252, "copper")).toBe("31");
    expect(stock(at252, "tin")).toBe("8");
    expect(stock(at252, "redstone-ore")).toBe("32");
    expect(at252.facts["q-t0-copper-sky"]).toBe(true);
    expect(at252.facts["q-t0-upgrade"]).toBe(true);

    const at401 = runSteamWalkthrough(S, 401000);
    expect(stock(at401, "copper")).toBe("7");
    expect(stock(at401, "tin")).toBe("0");
    expect(stock(at401, "copperIngot")).toBe("12");
    expect(stock(at401, "tinIngot")).toBe("4");
    expect(stock(at401, "charcoal")).toBe("58");
    expect(at401.facts["q-t0-copper"]).toBe(true);

    const at455 = runSteamWalkthrough(S, 455000);
    expect(stock(at455, "bronze-ingot")).toBe("16");
    expect(stock(at455, "copperIngot")).toBe("12");
    expect(stock(at455, "tinIngot")).toBe("4");
    expect(stock(at455, "iron")).toBe("0");
    expect(stock(at455, "ironIngot")).toBe("36");
    expect(at455.facts["q-t0-bronze"]).toBe(true);

    const at608 = runSteamWalkthrough(S, 608000);
    expect(stock(at608, "wood")).toBe("4");
    expect(stock(at608, "ironIngot")).toBe("22");
    expect(stock(at608, "brick")).toBe("38");
    expect(at608.machines["primitive-blast-furnace"]?.installed).toBe(true);

    const at625 = runSteamWalkthrough(S, 625000);
    expect(stock(at625, "bronze-ingot")).toBe("12");
    expect(stock(at625, "stone")).toBe("100");
    expect(at625.machines["steam-boiler"]?.installed).toBe(true);
    expect(at625.machines["steam-processor"]?.installed).toBe(true);

    const at628 = runSteamWalkthrough(S, 628400);
    expect(stock(at628, "water")).toBe("35");
  });

  it("matches the first Steam batch row after the Repeat order", () => {
    const at637 = runSteamWalkthrough(S, 637000);
    expect(stock(at637, "copper")).toBe("6");
    expect(stock(at637, "water")).toBe("30");
    expect(stock(at637, "charcoal")).toBe("57");
    expect(stock(at637, "copperIngot")).toBe("14");
    expect(at637.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at637.facts["q-first-steam"]).toBe(true);
    expect(at637.proof.batches).toBe(0);
    expect(at637.proof.ticks).toBe(0);
    expect(at637.machines["steam-processor"]?.runMode).toBe("repeat");
  });

  it("awards proof at the sixth batch only, with the catalog end figures", () => {
    const base = runSteamWalkthrough(S, 637000);

    const at666 = advanceSteam(base, 666000, S);
    expect(at666.state.facts["q-steam-proven"]).toBe(false);
    expect(stock(at666.state, "copperIngot")).toBe("24");
    expect(at666.state.proof.batches).toBe(5);
    expect(at666.state.proof.ticks).toBe(29);
    expect(at666.summary.wonDuringReplay).toBe(false);

    const at667 = advanceSteam(at666.state, 667000, S);
    expect(stock(at667.state, "copper")).toBe("0");
    expect(stock(at667.state, "copperIngot")).toBe("26");
    expect(stock(at667.state, "water")).toBe("0");
    expect(stock(at667.state, "charcoal")).toBe("54");
    expect(at667.state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at667.state.facts["q-steam-proven"]).toBe(true);
    expect(at667.state.proof.batches).toBe(6);
    expect(at667.state.proof.ticks).toBe(30);
    expect(at667.state.proof.output["copperIngot"]?.toString()).toBe("12");
    expect(at667.summary.wonDuringReplay).toBe(true);
    expect(at667.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(1);

    const bulk = advanceSteam(base, 667000, S);
    expect(bulk.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(6);
    expect(bulk.summary.wonDuringReplay).toBe(true);
  });

  it("burns nothing while idle after the win and reports the catalog blockers", () => {
    const won = runSteamWalkthrough(S, 667000);
    const at668 = advanceSteam(won, 668000, S);
    expect(stock(at668.state, "water")).toBe("0");
    expect(stock(at668.state, "charcoal")).toBe("54");
    expect(stock(at668.state, "copper")).toBe("0");
    expect(at668.state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(at668.state.facts["q-steam-proven"]).toBe(true);
    expect(at668.summary.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(at668.summary.machineBlockers["steam-boiler"]).toBe("no-order");
  });
});

describe("utility allocation view", () => {
  it("plans the source fuel reservation before the first burn", () => {
    const at632 = runSteamWalkthrough(S, 632000);
    const { plan, view } = utilityView(at632, "steam");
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
    const at633 = runSteamWalkthrough(S, 633000);
    const { view } = utilityView(at633, "steam");
    expect(rate(view)).toEqual(["6", "4", "4", "2"]);
  });
});

describe("replay equivalence mid-proof", () => {
  it("per-tick, irregular and bulk replay reach the same state", () => {
    const base = runSteamWalkthrough(S, 637000);

    let perTick = base;
    for (let t = 638000; t <= 666000; t += 1000) {
      perTick = advanceSteam(perTick, t, S).state;
    }

    let irregular = base;
    for (const t of [638500, 641000, 645500, 650000, 657000, 662000, 666000]) {
      irregular = advanceSteam(irregular, t, S).state;
    }

    const bulk = advanceSteam(base, 666000, S).state;

    expect(snapshotState(perTick)).toBe(snapshotState(bulk));
    expect(snapshotState(irregular)).toBe(snapshotState(bulk));
    expect(bulk.facts["q-steam-proven"]).toBe(false);
    expect(bulk.cursorMs).toBe(666000);
    expect(bulk.remainderMs).toBe(0);
  });
});

describe("clock and gap rules", () => {
  it("keeps the cursor on a backward clock", () => {
    const state = runSteamWalkthrough(S, 666000);
    const before = snapshotState(state);
    const replay = advanceSteam(state, 665000, S);
    expect(replay.state.cursorMs).toBe(666000);
    expect(replay.summary.simulatedTicks).toBe(0);
    expect(snapshotState(replay.state)).toBe(before);
  });

  it("drops time beyond the eight-hour cap", () => {
    const base = runSteamWalkthrough(S, 637000);
    const nowMs = 637000 + 9 * 3600 * 1000;
    const replay = advanceSteam(base, nowMs, S);
    expect(replay.summary.simulatedTicks).toBe(28800);
    expect(replay.state.cursorMs).toBe(nowMs);
    expect(replay.state.remainderMs).toBe(0);
    expect(stock(replay.state, "copperIngot")).toBe("26");
    expect(stock(replay.state, "water")).toBe("0");
    expect(stock(replay.state, "charcoal")).toBe("54");
    expect(stock(replay.state, "copper")).toBe("0");
    expect(replay.state.facts["q-steam-proven"]).toBe(true);
    expect(replay.summary.wonDuringReplay).toBe(true);
  });

  it("applies same-timestamp commands without phantom ticks", () => {
    let state = runSteamWalkthrough(S, 628400);
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 632000 }, S).state;
    state = applySteamCommand(state, { kind: "runMachine", machineId: "steam-processor", mode: "once", nowMs: 632000 }, S).state;
    expect(state.cursorMs).toBe(632000);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copper")).toBe("7");
    expect(stock(state, "water")).toBe("35");
    expect(stock(state, "charcoal")).toBe("58");

    const afterFirstTick = advanceSteam(state, 633000, S).state;
    expect(afterFirstTick.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(afterFirstTick.machines["steam-boiler"]?.paidBurnTicks).toBe(9);

    const at637 = runSteamWalkthrough(S, 637000);
    const before = snapshotState(at637);
    let toggled = applySteamCommand(at637, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 637000 }, S).state;
    expect(toggled.machines["steam-boiler"]?.enabled).toBe(false);
    toggled = applySteamCommand(toggled, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 637000 }, S).state;
    expect(toggled.machines["steam-boiler"]?.enabled).toBe(true);
    expect(snapshotState(toggled)).toBe(before);
  });
});

describe("recovery fixtures", () => {
  it("dry restart pauses the paid batch and resumes a fresh attempt after water", () => {
    let state = dryRestartSetup();
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);

    state = advanceSteam(state, 639000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);
    expect(state.proof.ticks).toBe(0);
    const dry = allocateUtilities(state, S);
    const steamView = dry.utilities.find((u) => u.utilityId === "steam");
    expect(steamView?.supply.toString()).toBe("0");
    expect(steamView?.allocated.toString()).toBe("0");
    expect(dry.machineBlockers["steam-boiler"]).toBe("no-water");
    expect(dry.machineBlockers["steam-processor"]).toBe("insufficient-utility");

    state = advanceSteam(state, 640000, S).state;
    state = applySteamCommand(state, { kind: "gather", sourceId: "spring-water", nowMs: 641000 }, S).state;
    expect(stock(state, "water")).toBe("1");
    for (let i = 1; i < 5; i += 1) {
      state = applySteamCommand(state, { kind: "gather", sourceId: "spring-water", nowMs: 641000 }, S).state;
    }

    state = advanceSteam(state, 642000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(3);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(3);

    state = advanceSteam(state, 645000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copperIngot")).toBe("16");
    expect(state.proof.batches).toBe(0);

    state = advanceSteam(state, 646000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
  });

  it("missing input resets the proof and a restored input starts a fresh attempt", () => {
    let state = missingInputSetup();
    expect(state.proof.batches).toBe(3);
    expect(state.proof.ticks).toBe(15);

    state = advanceSteam(state, 653000, S).state;
    const plan = allocateUtilities(state, S);
    expect(plan.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(plan.machineBlockers["steam-boiler"]).toBe("no-order");
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(stock(state, "water")).toBe("15");
    expect(stock(state, "charcoal")).toBe("56");

    state = applySteamCommand(state, { kind: "gather", sourceId: "mine-copper", nowMs: 653000 }, S).state;
    state = advanceSteam(state, 654000, S).state;
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(stock(state, "charcoal")).toBe("55");
    expect(stock(state, "water")).toBe("14");
  });

  it("disabled boiler interrupts proof; the interrupted batch finishes uncounted", () => {
    let state = disabledBoilerSetup();
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 666000 }, S).state;

    state = advanceSteam(state, 667000, S).state;
    expect(state.facts["q-steam-proven"]).toBe(false);
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(1);
    expect(state.machines["steam-processor"]?.batchCounted).toBe(false);
    const paused = allocateUtilities(state, S);
    expect(paused.machineBlockers["steam-boiler"]).toBe("disabled");
    expect(paused.machineBlockers["steam-processor"]).toBe("insufficient-utility");

    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 667000 }, S).state;
    state = {
      ...state,
      inventory: { ...state.inventory, copper: d(1), water: d(5) },
    };

    state = advanceSteam(state, 668000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(stock(state, "copperIngot")).toBe("26");
    expect(state.proof.batches).toBe(0);
    expect(state.facts["q-steam-proven"]).toBe(false);

    state = advanceSteam(state, 669000, S).state;
    expect(state.proof.ticks).toBe(1);
    expect(state.proof.batches).toBe(0);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(stock(state, "copper")).toBe("0");
  });

  it("reserve rejects a new burn until fuel or the reserve changes", () => {
    let state = reserveSetup();
    const plan632 = allocateUtilities(state, S);
    expect(plan632.machineBlockers["steam-boiler"]).toBe("fuel-reserved");
    expect(plan632.machineBlockers["steam-processor"]).toBe("insufficient-utility");
    const steamView = plan632.utilities.find((u) => u.utilityId === "steam");
    expect(rate(steamView!)).toEqual(["0", "4", "0", "0"]);

    state = advanceSteam(state, 633000, S).state;
    expect(stock(state, "charcoal")).toBe("1");
    expect(stock(state, "water")).toBe("35");
    expect(stock(state, "copper")).toBe("7");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();

    state = applySteamCommand(state, { kind: "setReserve", machineId: "steam-boiler", amount: 0, nowMs: 633000 }, S).state;
    state = advanceSteam(state, 634000, S).state;
    expect(stock(state, "charcoal")).toBe("0");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);

    let restored = reserveSetup();
    restored = { ...restored, inventory: { ...restored.inventory, charcoal: d(2) } };
    restored = advanceSteam(restored, 633000, S).state;
    expect(stock(restored, "charcoal")).toBe("1");
    expect(restored.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(restored.machines["steam-boiler"]?.reserve).toBe(1);
  });

  it("stop repeat lets the current batch finish then idles the proof", () => {
    let state = runSteamWalkthrough(S, 638000);
    state = applySteamCommand(state, { kind: "stopRepeat", machineId: "steam-processor", nowMs: 638000 }, S).state;
    expect(state.machines["steam-processor"]?.runMode).toBe("off");

    state = advanceSteam(state, 642000, S).state;
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
    expect(state.proof.batches).toBe(1);
    expect(state.proof.ticks).toBe(5);

    state = advanceSteam(state, 643000, S).state;
    expect(state.proof.batches).toBe(0);
    expect(state.proof.ticks).toBe(0);
    expect(state.machines["steam-processor"]?.batchRecipeId).toBeNull();
  });

  it("pausing the processor retains the reservation and the boiler stops burning", () => {
    let state = runSteamWalkthrough(S, 638000);
    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-processor", nowMs: 638000 }, S).state;

    state = advanceSteam(state, 639000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(4);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(4);
    expect(stock(state, "water")).toBe("29");
    const paused = allocateUtilities(state, S);
    expect(paused.machineBlockers["steam-processor"]).toBe("disabled");
    expect(paused.machineBlockers["steam-boiler"]).toBe("no-order");

    state = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-processor", nowMs: 639000 }, S).state;
    state = advanceSteam(state, 640000, S).state;
    expect(state.machines["steam-processor"]?.batchTicksRemaining).toBe(3);
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(3);
  });

  it("fuel change applies at the next burn boundary", () => {
    let state = runSteamWalkthrough(S, 637000);
    state = applySteamCommand(state, { kind: "setFuel", machineId: "steam-boiler", resourceId: "coal", nowMs: 637000 }, S).state;
    expect(state.machines["steam-boiler"]?.selectedFuel).toBe("coal");
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(5);

    const invalid = applySteamCommand(state, { kind: "setFuel", machineId: "steam-processor", resourceId: "coal", nowMs: 637000 }, S);
    expect(invalid.blockReason).toBe("invalid-command");

    state = { ...state, inventory: { ...state.inventory, coal: d(2) } };
    state = advanceSteam(state, 643000, S).state;
    expect(state.machines["steam-boiler"]?.paidBurnTicks).toBe(9);
    expect(stock(state, "coal")).toBe("1");
    expect(stock(state, "charcoal")).toBe("57");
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