import { ZERO, d, type Decimal } from "../../decimal";
import { steamCatalog, type SteamCatalog } from "../../../../content/steam/catalog";
import type { RecipeDef, SteamContent } from "../../../../content/steam/steam";
import type { ModuleContext, ModuleTransition } from "../../registry";
import { settleLegacyTick } from "../legacy/legacy";
import { furnaceFuels, furnaceSmeltables, smeltFurnaceItem } from "./furnace";
import { synchronizeInventory } from "./inventory";
import type { BlockReason, ManualBatchState, SteamState } from "./model";
import {
  bumpCounters,
  deltaFor,
  evaluateProof,
  hasProofEvent,
  newlyFacts,
  settleFacts,
} from "./state";
import { allocateUtilities, batchRecipeOf } from "./utility";

const TICK_MS = 1000;
export const PRODUCER_OFFLINE_CAP_MS = 8 * 3600 * 1000;

export interface ReplaySummary {
  elapsedMs: number;
  simulatedTicks: number;
  inventoryDelta: Record<string, Decimal>;
  completedRecipeCounts: Record<string, number>;
  machineBlockers: Record<string, BlockReason | null>;
  wonDuringReplay: boolean;
}

export interface ReplayResult {
  state: SteamState;
  summary: ReplaySummary;
}

export interface TickResult {
  state: SteamState;
  completedRecipeCounts: Record<string, number>;
  machineBlockers: Record<string, BlockReason | null>;
}

interface MachineTickResult {
  state: SteamState;
  completedRecipeCounts: Record<string, number>;
  machineBlockers: Record<string, BlockReason | null>;
}

function addOutputs(state: SteamState, outputs: Record<string, Decimal>): SteamState {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(outputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).add(qty) };
  }
  return { ...state, inventory };
}

function subtractInputs(state: SteamState, inputs: Record<string, Decimal>): SteamState {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(inputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).sub(qty) };
  }
  return { ...state, inventory };
}

function allMachineBlockers(state: SteamState): Record<string, BlockReason | null> {
  const blockers: Record<string, BlockReason | null> = {};
  for (const machineId of Object.keys(state.machines)) blockers[machineId] = null;
  return blockers;
}

export function zeroSummary(state: SteamState, content: SteamContent, elapsedMs: number): ReplaySummary {
  return {
    elapsedMs,
    simulatedTicks: 0,
    inventoryDelta: deltaFor(state, state, content),
    completedRecipeCounts: {},
    machineBlockers: allMachineBlockers(state),
    wonDuringReplay: false,
  };
}

export function settleMachineTick(state: SteamState, content: SteamContent): MachineTickResult {
  const plan = allocateUtilities(state, content);
  const attemptActive =
    state.proof.batches > 0 ||
    state.proof.ticks > 0 ||
    Object.values(state.machines).some((ms) => ms.batchCounted && ms.batchRecipeId !== null);
  if (plan.grantedMachineIds.length === 0 && plan.reservations.length === 0 && !attemptActive) {
    return { state, completedRecipeCounts: {}, machineBlockers: plan.machineBlockers };
  }
  const granted = new Set(plan.grantedMachineIds);
  let inventory = state.inventory;
  for (const reservation of plan.reservations) {
    inventory = subtractInputs({ ...state, inventory }, { [reservation.resourceId]: reservation.amount }).inventory;
  }
  let machines = state.machines;
  let countedAdvanced = false;
  const completed: { recipe: RecipeDef; counted: boolean }[] = [];
  for (const def of content.machines) {
    const ms = machines[def.id];
    if (!ms || !ms.installed || !granted.has(def.id)) continue;
    if (def.behavior === "supply") {
      let paid = ms.paidBurnTicks;
      if (paid === 0) {
        const alt = (def.fuelAlternatives ?? []).find((fuel) => fuel.resourceId === ms.selectedFuel);
        if (alt !== undefined) paid = alt.paidTicks;
      }
      machines = { ...machines, [def.id]: { ...ms, paidBurnTicks: Math.max(0, paid - 1) } };
    } else if (def.behavior === "batch") {
      let next = ms;
      if (next.batchRecipeId === null) {
        const recipe = batchRecipeOf(content, def);
        if (recipe === null) continue;
        next = {
          ...next,
          batchRecipeId: recipe.id,
          batchTicksRemaining: recipe.durationTicks,
          batchCounted: next.runMode === "repeat",
        };
      }
      const ticksRemaining = next.batchTicksRemaining - 1;
      if (ticksRemaining > 0) {
        machines = { ...machines, [def.id]: { ...next, batchTicksRemaining: ticksRemaining } };
        if (next.batchCounted) countedAdvanced = true;
      } else {
        const recipe = content.recipes.find((recipe) => recipe.id === next.batchRecipeId);
        if (next.batchCounted) countedAdvanced = true;
        let cleared: SteamState["machines"][string] = {
          ...next,
          batchRecipeId: null,
          batchTicksRemaining: 0,
          batchCounted: false,
        };
        if (cleared.runMode === "once") cleared = { ...cleared, runMode: "off" };
        machines = { ...machines, [def.id]: cleared };
        if (recipe !== undefined) completed.push({ recipe, counted: next.batchCounted });
      }
    }
  }
  let current: SteamState = { ...state, inventory, machines };
  if (countedAdvanced) {
    current = { ...current, proof: { ...current.proof, ticks: current.proof.ticks + 1 } };
  }
  const completedRecipeCounts: Record<string, number> = {};
  for (const { recipe, counted } of completed) {
    current = addOutputs(current, recipe.outputs);
    completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
    if (counted) {
      const output = { ...current.proof.output };
      for (const [resourceId, qty] of Object.entries(recipe.outputs)) {
        output[resourceId] = (output[resourceId] ?? ZERO).add(qty);
      }
      current = {
        ...current,
        proof: { ...current.proof, batches: current.proof.batches + 1, output },
      };
    }
    current = bumpCounters(current, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    for (const factId of recipe.emitsFactIds ?? []) {
      current = { ...current, facts: { ...current.facts, [factId]: true } };
    }
    current = settleFacts(current, content);
    current = evaluateProof(current, content);
  }
  if (attemptActive && !countedAdvanced) {
    let machinesReset = current.machines;
    for (const [machineId, ms] of Object.entries(current.machines)) {
      if (ms.batchCounted && ms.batchRecipeId !== null) {
        machinesReset = { ...machinesReset, [machineId]: { ...ms, batchCounted: false } };
      }
    }
    current = { ...current, proof: { batches: 0, ticks: 0, output: {} }, machines: machinesReset };
  }
  return { state: current, completedRecipeCounts, machineBlockers: plan.machineBlockers };
}

export function produceTick(state: SteamState, catalog: SteamCatalog): TickResult {
  const content = catalog.content;
  const slots: (ManualBatchState | null)[] = [state.manualBatch, ...state.furnaces];
  const furnaceWork = { ...state.furnaceWork };
  const burningFurnaces = new Set(
    Object.keys(furnaceWork).map(Number).filter((index) => furnaceWork[index].fire),
  );
  const smeltingFuels = burningFurnaces.size ? furnaceFuels(catalog) : [];
  const smeltables = burningFurnaces.size ? furnaceSmeltables(catalog) : {};
  const active = new Set(slots.flatMap((batch, index) => (batch ? [index] : [])));
  let current = state;
  const completedRecipeCounts: Record<string, number> = {};

  for (const index of active) {
    const batch = slots[index];
    if (!batch) continue;
    if (batch.ticksRemaining > 1) {
      slots[index] = { ...batch, ticksRemaining: batch.ticksRemaining - 1 };
      continue;
    }
    active.delete(index);
    slots[index] = null;
    const recipe = content.recipes.find((entry) => entry.id === batch.recipeId);
    if (!recipe) continue;
    const gains: Record<string, Decimal> = {};
    for (const [resourceId, qty] of Object.entries(batch.gain ?? {})) gains[resourceId] = d(qty);
    current = addOutputs(addOutputs(current, recipe.outputs), gains);
    completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
    for (const factId of recipe.emitsFactIds ?? []) {
      current = { ...current, facts: { ...current.facts, [factId]: true } };
    }
    let counted = bumpCounters(current, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    for (const [ingotId, qty] of Object.entries(batch.gain ?? {})) {
      for (let count = 0; count < qty; count += 1) {
        counted = bumpCounters(counted, content, (event) => event.kind === "smelt" && event.ingotId === ingotId);
      }
    }
    current = settleFacts(counted, content);
  }

  for (const index of burningFurnaces) {
    const result = smeltFurnaceItem(furnaceWork[index], smeltingFuels, smeltables);
    if (!result) continue;
    furnaceWork[index] = result.next;
    if (!result.next.fire) burningFurnaces.delete(index);
    if (result.refund.gt(ZERO)) current = addOutputs(current, { [result.fuelId]: result.refund });
    current = addOutputs(current, { [result.outputId]: result.amount });
    let counted = bumpCounters(current, content, (event) => event.kind === "smelt" && event.ingotId === result.outputId);
    if (result.recipeId !== null) {
      counted = bumpCounters(counted, content, (event) => event.kind === "recipe" && event.recipeId === result.recipeId);
    }
    current = settleFacts(counted, content);
  }

  const machineTick = settleMachineTick(current, content);
  current = machineTick.state;
  for (const [recipeId, count] of Object.entries(machineTick.completedRecipeCounts)) {
    completedRecipeCounts[recipeId] = (completedRecipeCounts[recipeId] ?? 0) + count;
  }
  return {
    state: {
      ...current,
      manualBatch: slots[0],
      furnaces: slots.slice(1),
      furnaceWork,
    },
    completedRecipeCounts,
    machineBlockers: machineTick.machineBlockers,
  };
}

export function advanceSteam(state: SteamState, nowMs: number, catalog: SteamCatalog): ReplayResult {
  const content = catalog.content;
  if (!Number.isInteger(nowMs) || nowMs < state.cursorMs) {
    return { state, summary: zeroSummary(state, content, 0) };
  }
  const elapsedMs = nowMs - state.cursorMs;
  const totalMs = state.remainderMs + elapsedMs;
  const capped = totalMs > PRODUCER_OFFLINE_CAP_MS;
  const ticks = Math.floor((capped ? PRODUCER_OFFLINE_CAP_MS : totalMs) / TICK_MS);
  if (ticks === 0) return { state, summary: zeroSummary(state, content, elapsedMs) };
  if (state.manualBatch !== null && !content.recipes.some((recipe) => recipe.id === state.manualBatch?.recipeId)) {
    return { state, summary: zeroSummary(state, content, 0) };
  }

  let current = state;
  const completedRecipeCounts: Record<string, number> = {};
  const firstBlockers: Record<string, BlockReason> = {};
  for (let index = 0; index < ticks; index += 1) {
    const tick = produceTick(current, catalog);
    current = tick.state;
    for (const [recipeId, count] of Object.entries(tick.completedRecipeCounts)) {
      completedRecipeCounts[recipeId] = (completedRecipeCounts[recipeId] ?? 0) + count;
    }
    for (const [machineId, reason] of Object.entries(tick.machineBlockers)) {
      if (reason !== null && firstBlockers[machineId] === undefined) firstBlockers[machineId] = reason;
    }
    current = settleLegacyTick(current);
  }
  current = {
    ...current,
    cursorMs: capped ? nowMs : state.cursorMs + ticks * TICK_MS,
    remainderMs: capped ? 0 : totalMs % TICK_MS,
  };
  const machineBlockers: Record<string, BlockReason | null> = {};
  for (const machineId of Object.keys(state.machines)) {
    machineBlockers[machineId] = firstBlockers[machineId] ?? null;
  }
  const wonDuringReplay = content.goals.some(
    (goal) => hasProofEvent(goal) && state.facts[goal.id] !== true && current.facts[goal.id] === true,
  );
  return {
    state: current,
    summary: {
      elapsedMs,
      simulatedTicks: ticks,
      inventoryDelta: deltaFor(state, current, content),
      completedRecipeCounts,
      machineBlockers,
      wonDuringReplay,
    },
  };
}

export function productionPhase(
  state: unknown,
  context: ModuleContext,
  catalog: SteamCatalog = steamCatalog,
): ModuleTransition {
  const before = state as SteamState;
  const tick = produceTick(before, catalog);
  const updated = synchronizeInventory(before, tick.state, context);
  if (updated.blockReason !== null) {
    return { state: before, blockReason: updated.blockReason, facts: [] };
  }
  return {
    state: updated.state,
    patches: updated.stock === null ? undefined : { stock: updated.stock },
    blockReason: null,
    facts: newlyFacts(before, updated.state),
  };
}
