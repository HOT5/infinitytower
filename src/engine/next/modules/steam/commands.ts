import { ZERO, d, type Decimal } from "../../decimal";
import { nextRng, rollDecimal } from "../../rng";
import {
  ADMIN_GRANT_AMOUNT,
  HAND_STATION_ID,
  SMELT_BATCH_SIZE,
  type DropEntry,
  type MachineDef,
} from "../../../../content/steam/steam";
import type { SteamCatalog } from "../../../../content/steam/catalog";
import type { ModuleContext, ModuleTransition } from "../../registry";
import { creditStock, debitStock, validAmounts } from "../stock/stock";
import type { StockState } from "../stock/model";
import { applyFurnaceCommand } from "./furnace";
import { blocked, transition, updateInventory } from "./inventory";
import type {
  AdminGrantScope,
  RngState,
  SteamCommand,
  SteamMachineState,
  SteamState,
} from "./model";
import {
  bumpCounters,
  counterKey,
  machineDefaults,
  requirementMet,
  settleFacts,
} from "./state";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function rollDrops(state: SteamState, drops: readonly DropEntry[]): { gains: Record<string, Decimal>; rng: RngState } {
  let rng = state.rng;
  const gains: Record<string, Decimal> = {};
  for (const drop of drops) {
    const chance = nextRng(rng);
    rng = chance.rng;
    if (chance.value >= drop.chance) continue;
    const amount = rollDecimal(rng, drop.min, drop.max);
    rng = amount.rng;
    if (amount.value.gt(ZERO)) {
      gains[drop.resource] = (gains[drop.resource] ?? ZERO).add(amount.value);
    }
  }
  return { gains, rng };
}

function applyGather(
  state: SteamState,
  sourceId: string,
  catalog: SteamCatalog,
  context: ModuleContext,
): ModuleTransition {
  const source = catalog.sourceById[sourceId];
  if (source === undefined) return blocked(state, "invalid-command");
  if (!requirementMet(state, source.requirement)) return blocked(state, "locked");
  const rolled = source.drops === undefined ? null : rollDrops(state, source.drops);
  const gains = rolled === null ? source.gain : rolled.gains;
  const updated = updateInventory(state, context, [(stock) => creditStock(stock, gains)]);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  let next: SteamState = { ...updated.state, rng: rolled?.rng ?? state.rng };
  next = bumpCounters(next, catalog.content, (event) => event.kind === "gather" && event.sourceId === source.id);
  next = settleFacts(next, catalog.content);
  return transition(next, updated);
}

function applyAdjust(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "adjust" }>,
  context: ModuleContext,
): ModuleTransition {
  if (!validAmounts(command.gain) || !validAmounts(command.spend)) return blocked(state, "invalid-command");
  const updated = updateInventory(state, context, [
    (stock) => debitStock(stock, command.spend),
    (stock) => creditStock(stock, command.gain),
  ]);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  return transition(updated.state, updated);
}

export function installationFull(state: SteamState, catalog: SteamCatalog, id: string): boolean {
  if (id !== "furnace") return state.machines[id]?.installed === true;
  return state.furnaces.length >= (catalog.machineById[id]?.maxCount ?? 1);
}

function furnaceFuelSpend(state: SteamState, catalog: SteamCatalog): { resourceId: string; amount: Decimal } | null {
  const alternatives = catalog.machineById.furnace?.fuelAlternatives ?? [];
  const selected = state.machines.furnace?.selectedFuel;
  const alternative = alternatives.find((fuel) => fuel.resourceId === selected) ?? alternatives[0];
  if (alternative === undefined) return null;
  return { resourceId: alternative.resourceId, amount: alternative.amount };
}

function applyStartRecipe(
  state: SteamState,
  recipeId: string,
  catalog: SteamCatalog,
  context: ModuleContext,
): ModuleTransition {
  if (recipeId === "smelt-batch") return blocked(state, "invalid-command");
  const recipe = catalog.recipeById[recipeId];
  if (recipe === undefined) return blocked(state, "invalid-command");
  const stationId = recipe.stationId;
  if (stationId !== HAND_STATION_ID && state.machines[stationId]?.installed !== true) {
    return blocked(state, "locked");
  }
  if (!requirementMet(state, recipe.requirement)) return blocked(state, "locked");
  if (recipe.oneTime === true && (recipe.emitsFactIds ?? []).some((factId) => state.facts[factId] === true)) {
    return blocked(state, "locked");
  }
  const installId = recipe.installsStationId;
  if (installId !== undefined && installationFull(state, catalog, installId)) {
    return blocked(state, "already-installed");
  }
  const slot = stationId === "furnace"
    ? state.furnaces.findIndex((legacy, index) => !legacy && !state.furnaceWork[index]?.fire)
    : undefined;
  if (recipe.durationTicks > 0 && (slot === undefined ? state.manualBatch !== null : slot < 0)) {
    return blocked(state, "busy");
  }
  for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return blocked(state, "missing-input");
  }
  const fuel = stationId === "furnace" && recipe.durationTicks > 0 ? furnaceFuelSpend(state, catalog) : null;
  if (fuel !== null && (state.inventory[fuel.resourceId] ?? ZERO).lt(fuel.amount)) {
    return blocked(state, "missing-input");
  }
  const spend: Record<string, Decimal> = { ...recipe.inputs };
  if (fuel !== null) spend[fuel.resourceId] = (spend[fuel.resourceId] ?? ZERO).add(fuel.amount);
  const operations: ((stock: StockState) => ReturnType<typeof debitStock>)[] = [
    (stock) => debitStock(stock, spend),
  ];
  if (recipe.durationTicks === 0) operations.push((stock) => creditStock(stock, recipe.outputs));
  const updated = updateInventory(state, context, operations);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  let next = updated.state;
  if (recipe.durationTicks === 0) {
    if (installId !== undefined) {
      if (installId === "furnace") next = { ...next, furnaces: [...next.furnaces, null] };
      const installDef = catalog.machineById[installId];
      const placement = 1 + Math.max(0, ...Object.values(next.machines).map((machine) => machine.placement));
      next = {
        ...next,
        machines: next.machines[installId]?.installed === true
          ? next.machines
          : {
              ...next.machines,
              [installId]: { ...machineDefaults(installDef), installed: true, placement },
            },
      };
      next = bumpCounters(next, catalog.content, (event) => event.kind === "install" && event.stationId === installId);
    }
    for (const factId of recipe.emitsFactIds ?? []) {
      next = { ...next, facts: { ...next.facts, [factId]: true } };
    }
    next = bumpCounters(next, catalog.content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    next = settleFacts(next, catalog.content);
    return transition(next, updated);
  }
  const batch = { recipeId: recipe.id, ticksRemaining: recipe.durationTicks };
  if (slot === undefined) next = { ...next, manualBatch: batch };
  else {
    const furnaces = [...next.furnaces];
    furnaces[slot] = batch;
    next = { ...next, furnaces };
  }
  return transition(next, updated);
}

function applySmeltBatch(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "startSmeltBatch" }>,
  catalog: SteamCatalog,
  context: ModuleContext,
): ModuleTransition {
  if (state.machines.furnace?.installed !== true) return blocked(state, "locked");
  const slot = state.furnaces.findIndex((legacy, index) => !legacy && !state.furnaceWork[index]?.fire);
  if (slot < 0) return blocked(state, "busy");
  const entries = Object.entries(command.ores);
  if (entries.length === 0) return blocked(state, "invalid-command");
  let total = 0;
  const gain: Record<string, number> = {};
  const spend: Record<string, Decimal> = {};
  for (const [oreId, qty] of entries) {
    if (!Number.isSafeInteger(qty) || qty < 1) return blocked(state, "invalid-command");
    const recipe = catalog.smeltRecipes.find((entry) => entry.sources.includes(oreId));
    if (recipe === undefined) return blocked(state, "invalid-command");
    total += qty;
    if (total > SMELT_BATCH_SIZE) return blocked(state, "invalid-command");
    gain[recipe.ingotId] = (gain[recipe.ingotId] ?? 0) + qty;
    spend[oreId] = d(qty);
  }
  const fuel = furnaceFuelSpend(state, catalog);
  if (fuel === null) return blocked(state, "missing-input");
  spend[fuel.resourceId] = fuel.amount;
  for (const [resourceId, qty] of Object.entries(spend)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return blocked(state, "missing-input");
  }
  const updated = updateInventory(state, context, [(stock) => debitStock(stock, spend)]);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  const furnaces = [...updated.state.furnaces];
  furnaces[slot] = { recipeId: "smelt-batch", ticksRemaining: total, gain };
  return transition({ ...updated.state, furnaces }, updated);
}

function machineGate(
  state: SteamState,
  machineId: string,
  catalog: SteamCatalog,
): { def: MachineDef; machine: SteamMachineState } | ModuleTransition {
  const def = catalog.machineById[machineId];
  if (def === undefined) return blocked(state, "invalid-command");
  const machine = state.machines[def.id];
  if (machine?.installed !== true) return blocked(state, "locked");
  return { def, machine };
}

function isGate(value: { def: MachineDef; machine: SteamMachineState } | ModuleTransition): value is { def: MachineDef; machine: SteamMachineState } {
  return "def" in value;
}

function applyRunMachine(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "runMachine" }>,
  catalog: SteamCatalog,
): ModuleTransition {
  const gate = machineGate(state, command.machineId, catalog);
  if (!isGate(gate)) return gate;
  if (command.mode === "once" && gate.machine.batchRecipeId !== null) return blocked(state, "busy");
  const next = { ...gate.machine, enabled: true, runMode: command.mode };
  return transition({ ...state, machines: { ...state.machines, [gate.def.id]: next } });
}

function applyStopRepeat(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "stopRepeat" }>,
  catalog: SteamCatalog,
): ModuleTransition {
  const gate = machineGate(state, command.machineId, catalog);
  if (!isGate(gate)) return gate;
  const next = { ...gate.machine, runMode: "off" as const };
  return transition({ ...state, machines: { ...state.machines, [gate.def.id]: next } });
}

function applyToggleMachine(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "toggleMachine" }>,
  catalog: SteamCatalog,
): ModuleTransition {
  const gate = machineGate(state, command.machineId, catalog);
  if (!isGate(gate)) return gate;
  const next = { ...gate.machine, enabled: !gate.machine.enabled };
  return transition({ ...state, machines: { ...state.machines, [gate.def.id]: next } });
}

function applySetFuel(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "setFuel" }>,
  catalog: SteamCatalog,
): ModuleTransition {
  const gate = machineGate(state, command.machineId, catalog);
  if (!isGate(gate)) return gate;
  if (!(gate.def.fuelAlternatives ?? []).some((fuel) => fuel.resourceId === command.resourceId)) {
    return blocked(state, "invalid-command");
  }
  const next = { ...gate.machine, selectedFuel: command.resourceId };
  return transition({ ...state, machines: { ...state.machines, [gate.def.id]: next } });
}

function applySetReserve(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "setReserve" }>,
  catalog: SteamCatalog,
): ModuleTransition {
  const gate = machineGate(state, command.machineId, catalog);
  if (!isGate(gate)) return gate;
  if (!Number.isInteger(command.amount) || command.amount < 0) return blocked(state, "invalid-command");
  const next = { ...gate.machine, reserve: command.amount };
  return transition({ ...state, machines: { ...state.machines, [gate.def.id]: next } });
}

function applyAdminGrant(
  state: SteamState,
  scope: AdminGrantScope,
  catalog: SteamCatalog,
  context: ModuleContext,
): ModuleTransition {
  const grantResources = scope === "resources" || scope === "all";
  const grantMaterials = scope === "materials" || scope === "all";
  const grantStations = scope === "stations" || scope === "all";
  const grantQuests = scope === "quests" || scope === "all";
  const ids = new Set<string>([
    ...(grantResources ? catalog.resources : []),
    ...(grantMaterials ? catalog.materialIds : []),
  ]);
  const grants: Record<string, Decimal> = {};
  for (const resourceId of ids) grants[resourceId] = ADMIN_GRANT_AMOUNT;
  const updated = updateInventory(state, context, [(stock) => creditStock(stock, grants)]);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  let next = updated.state;
  let machines = next.machines;
  let furnaces = next.furnaces;
  if (grantStations) {
    for (const def of catalog.content.machines) {
      if (machines[def.id]?.installed === true) continue;
      const placement = 1 + Math.max(0, ...Object.values(machines).map((machine) => machine.placement));
      machines = { ...machines, [def.id]: { ...machineDefaults(def), installed: true, placement } };
      if (def.id === "furnace" && furnaces.length < def.maxCount) furnaces = [...furnaces, null];
    }
  }
  let facts = next.facts;
  let counters = next.counters;
  let proof = next.proof;
  if (grantQuests) {
    for (const goal of catalog.content.goals) {
      facts = { ...facts, [goal.id]: true };
      goal.events.forEach((event, index) => {
        if (event.kind === "proof") {
          if (proof.batches < event.batches || proof.ticks < event.ticks) {
            proof = {
              ...proof,
              batches: Math.max(proof.batches, event.batches),
              ticks: Math.max(proof.ticks, event.ticks),
            };
          }
          const output = { ...proof.output };
          for (const [resourceId, qty] of Object.entries(event.output)) {
            if ((output[resourceId] ?? ZERO).lt(qty)) output[resourceId] = qty;
          }
          proof = { ...proof, output };
        } else {
          const key = counterKey(goal.id, index);
          if ((counters[key] ?? 0) < event.target) counters = { ...counters, [key]: event.target };
        }
      });
    }
  }
  next = settleFacts({ ...next, machines, furnaces, facts, counters, proof }, catalog.content);
  return transition(next, updated);
}

function applyPickaxe(
  state: SteamState,
  tier: number,
  catalog: SteamCatalog,
): ModuleTransition {
  let next: SteamState = { ...state, pickaxeTier: Math.max(state.pickaxeTier, tier) };
  next = bumpCounters(next, catalog.content, (event) => event.kind === "pickaxe" && event.tier === tier);
  next = settleFacts(next, catalog.content);
  return transition(next);
}

export function handleSteamCommand(
  state: SteamState,
  command: unknown,
  context: ModuleContext,
  catalog: SteamCatalog,
): ModuleTransition {
  if (!isRecord(command) || !Number.isInteger(command.nowMs)) return blocked(state, "invalid-command");
  const cmd = command as SteamCommand;
  let result: ModuleTransition;
  switch (cmd.kind) {
    case "tick":
      result = transition(state);
      break;
    case "gather":
      result = applyGather(state, cmd.sourceId, catalog, context);
      break;
    case "adjust":
      result = applyAdjust(state, cmd, context);
      break;
    case "adminGrant":
      result = applyAdminGrant(state, cmd.scope, catalog, context);
      break;
    case "startRecipe":
      result = applyStartRecipe(state, cmd.recipeId, catalog, context);
      break;
    case "startSmeltBatch":
      result = applySmeltBatch(state, cmd, catalog, context);
      break;
    case "loadFurnaceOre":
    case "takeFurnaceOre":
    case "setFurnaceFuel":
    case "startFurnace":
    case "setAllFurnaceFuel":
      result = applyFurnaceCommand(state, cmd, catalog, context);
      break;
    case "runMachine":
      result = applyRunMachine(state, cmd, catalog);
      break;
    case "stopRepeat":
      result = applyStopRepeat(state, cmd, catalog);
      break;
    case "toggleMachine":
      result = applyToggleMachine(state, cmd, catalog);
      break;
    case "setFuel":
      result = applySetFuel(state, cmd, catalog);
      break;
    case "pickaxeCrafted":
      result = applyPickaxe(state, cmd.tier, catalog);
      break;
    case "setReserve":
      result = applySetReserve(state, cmd, catalog);
      break;
    default:
      result = blocked(state, "invalid-command");
      break;
  }
  if (result.blockReason !== null) return result;
  return { ...result, facts: newlyFactsFor(state, result.state as SteamState) };
}

function newlyFactsFor(before: SteamState, after: SteamState): string[] {
  const facts: string[] = [];
  for (const [goalId, value] of Object.entries(after.facts)) {
    if (value === true && before.facts[goalId] !== true) facts.push(goalId);
  }
  return facts;
}
