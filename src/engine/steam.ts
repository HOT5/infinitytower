import { ZERO, d, type Decimal } from "../lib/decimal";
import { ADMIN_GRANT_AMOUNT, HAND_STATION_ID, SMELT_BATCH_SIZE } from "../content/steam";
import { veinContent } from "../content/veins";
import type {
  AmountMap,
  DropEntry,
  GoalDef,
  GoalEvent,
  GoalId,
  MachineDef,
  RecipeDef,
  SteamContent,
} from "../content/steam";
import { applyFurnaceCommand, furnaceFuels, furnaceSmeltables, smeltFurnaceItem } from "./furnace";
import { addOutputs, subtractInputs } from "./inventory";
import { settleLegacyTick } from "./legacy";
import { PRODUCER_OFFLINE_CAP_MS } from "./power";
import { createRng, nextRng, rollDecimal } from "./rng";
import { allocateUtilities, batchRecipeOf, requirementMet } from "./utility";
import type {
  AdminGrantScope,
  BlockReason,
  ReplayResult,
  ReplaySummary,
  RngState,
  SteamCommand,
  SteamMachineState,
  SteamState,
  Transition,
} from "./model";

const TICK_MS = 1000;

function machineDefaults(def: MachineDef | undefined): SteamMachineState {
  return {
    installed: false,
    enabled: false,
    runMode: "off",
    batchRecipeId: null,
    batchTicksRemaining: 0,
    batchCounted: false,
    paidBurnTicks: 0,
    selectedFuel: def?.fuelAlternatives?.[0]?.resourceId ?? null,
    reserve: 0,
    priority: 0,
    placement: 0,
  };
}

export function createInitialSteamState(nowMs: number, content: SteamContent): SteamState {
  const inventory: Record<string, Decimal> = {};
  for (const resourceId of content.resources) inventory[resourceId] = ZERO;
  const machines: Record<string, SteamMachineState> = {};
  for (const machine of content.machines) machines[machine.id] = machineDefaults(machine);
  const facts: Record<string, boolean> = {};
  for (const goal of content.goals) facts[goal.id] = false;
  return {
    inventory,
    machines,
    furnaces: [],
    furnaceWork: {},
    manualBatch: null,
    proof: { batches: 0, ticks: 0, output: {} },
    facts,
    counters: {},
    rng: createRng(`steam-${nowMs}`),
    cursorMs: nowMs,
    remainderMs: 0,
    pickaxeTier: 0,
  };
}

function counterKey(goalId: GoalId, index: number): string {
  return `${goalId}#${index}`;
}

function bumpCounters(
  state: SteamState,
  content: SteamContent,
  matches: (event: GoalEvent) => boolean,
): SteamState {
  let counters = state.counters;
  let copied = false;
  for (const goal of content.goals) {
    goal.events.forEach((event, index) => {
      if (!matches(event)) return;
      if (!copied) {
        counters = { ...counters };
        copied = true;
      }
      const key = counterKey(goal.id, index);
      counters[key] = (counters[key] ?? 0) + 1;
    });
  }
  return copied ? { ...state, counters } : state;
}

function settleGoals(
  state: SteamState,
  content: SteamContent,
  isDone: (goal: GoalDef, current: SteamState) => boolean,
): SteamState {
  let current = state;
  let changed = true;
  while (changed) {
    changed = false;
    for (const goal of content.goals) {
      if (current.facts[goal.id] === true) continue;
      if (!requirementMet(current, goal.prerequisite)) continue;
      if (!isDone(goal, current)) continue;
      current = { ...current, facts: { ...current.facts, [goal.id]: true } };
      changed = true;
    }
  }
  return current;
}

function settleFacts(state: SteamState, content: SteamContent): SteamState {
  return settleGoals(state, content, (goal, current) =>
    goal.events.every((event, index) => {
      if (event.kind === "proof") return false;
      return (current.counters[counterKey(goal.id, index)] ?? 0) >= event.target;
    }),
  );
}

function hasProofEvent(goal: GoalDef): boolean {
  return goal.events.some((event) => event.kind === "proof");
}

function evaluateProof(state: SteamState, content: SteamContent): SteamState {
  return settleGoals(state, content, (goal, current) => {
    if (!hasProofEvent(goal)) return false;
    return goal.events.every((event) => {
      if (event.kind !== "proof") return true;
      if (current.proof.batches < event.batches) return false;
      if (current.proof.ticks < event.ticks) return false;
      return Object.entries(event.output).every(
        ([resourceId, qty]) => (current.proof.output[resourceId] ?? ZERO).gte(qty),
      );
    });
  });
}

function newlyFacts(before: SteamState, after: SteamState): GoalId[] {
  const facts: GoalId[] = [];
  for (const [goalId, value] of Object.entries(after.facts)) {
    if (value === true && before.facts[goalId] !== true) facts.push(goalId);
  }
  return facts;
}

export function deltaFor(before: SteamState, after: SteamState, content: SteamContent): Record<string, Decimal> {
  const delta: Record<string, Decimal> = {};
  for (const resourceId of content.resources) {
    delta[resourceId] = (after.inventory[resourceId] ?? ZERO).sub(before.inventory[resourceId] ?? ZERO);
  }
  return delta;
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

interface MachineTickResult {
  state: SteamState;
  completedRecipeCounts: Record<string, number>;
  machineBlockers: Record<string, BlockReason | null>;
}

function settleMachineTick(state: SteamState, content: SteamContent): MachineTickResult {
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
    inventory = {
      ...inventory,
      [reservation.resourceId]: (inventory[reservation.resourceId] ?? ZERO).sub(reservation.amount),
    };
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
        const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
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
        const recipe = content.recipes.find((r) => r.id === next.batchRecipeId);
        if (next.batchCounted) countedAdvanced = true;
        let cleared: SteamMachineState = {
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

export function advanceSteam(state: SteamState, nowMs: number, content: SteamContent): ReplayResult {
  if (!Number.isInteger(nowMs) || nowMs < state.cursorMs) {
    return { state, summary: zeroSummary(state, content, 0) };
  }
  const elapsedMs = nowMs - state.cursorMs;
  const totalMs = state.remainderMs + elapsedMs;
  const capped = totalMs > PRODUCER_OFFLINE_CAP_MS;
  const ticks = Math.floor((capped ? PRODUCER_OFFLINE_CAP_MS : totalMs) / TICK_MS);
  if (ticks === 0) {
    return { state, summary: zeroSummary(state, content, elapsedMs) };
  }
  if (state.manualBatch !== null && !content.recipes.some((r) => r.id === state.manualBatch?.recipeId)) {
    return { state, summary: zeroSummary(state, content, 0) };
  }
  let current = state;
  const slots = [state.manualBatch, ...state.furnaces];
  const furnaceWork = { ...state.furnaceWork };
  const burningFurnaces = new Set(Object.keys(furnaceWork).map(Number).filter(index => furnaceWork[index].fire));
  const smeltingFuels = burningFurnaces.size ? furnaceFuels(content) : [];
  const smeltables = burningFurnaces.size ? furnaceSmeltables(content) : {};
  const active = new Set(slots.flatMap((batch, index) => batch ? [index] : []));
  const completedRecipeCounts: Record<string, number> = {};
  const firstBlockers: Record<string, BlockReason> = {};
  for (let i = 0; i < ticks; i++) {
    for (const index of active) {
      const batch = slots[index];
      if (!batch) continue;
      if (batch.ticksRemaining > 1) {
        slots[index] = { ...batch, ticksRemaining: batch.ticksRemaining - 1 };
        continue;
      }
      active.delete(index);
      slots[index] = null;
      const recipe = content.recipes.find(r => r.id === batch.recipeId);
      if (!recipe) continue;
      const gains: Record<string, Decimal> = {};
      for (const [id, qty] of Object.entries(batch.gain ?? {})) gains[id] = d(qty);
      current = addOutputs(addOutputs(current, recipe.outputs), gains);
      completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
      for (const factId of recipe.emitsFactIds ?? []) {
        current = { ...current, facts: { ...current.facts, [factId]: true } };
      }
      let counted = bumpCounters(current, content, event => event.kind === "recipe" && event.recipeId === recipe.id);
      for (const [ingotId, qty] of Object.entries(batch.gain ?? {})) {
        for (let i = 0; i < qty; i++) {
          counted = bumpCounters(counted, content, event => event.kind === "smelt" && event.ingotId === ingotId);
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
      let counted = bumpCounters(current, content, event => event.kind === "smelt" && event.ingotId === result.outputId);
      if (result.recipeId !== null) counted = bumpCounters(counted, content, event => event.kind === "recipe" && event.recipeId === result.recipeId);
      current = settleFacts(counted, content);
    }
    const machineTick = settleMachineTick(current, content);
    current = machineTick.state;
    for (const [recipeId, count] of Object.entries(machineTick.completedRecipeCounts)) {
      completedRecipeCounts[recipeId] = (completedRecipeCounts[recipeId] ?? 0) + count;
    }
    for (const [machineId, reason] of Object.entries(machineTick.machineBlockers)) {
      if (reason !== null && firstBlockers[machineId] === undefined) firstBlockers[machineId] = reason;
    }
    current = settleLegacyTick(current);
  }
  current = {
    ...current,
    manualBatch: slots[0],
    furnaces: slots.slice(1),
    furnaceWork,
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

function rollDrops(state: SteamState, drops: readonly DropEntry[]): { gains: AmountMap; rng: RngState } {
  let rng = state.rng;
  const gains: Record<string, Decimal> = {};
  for (const drop of drops) {
    const chance = nextRng(rng);
    rng = chance.rng;
    if (chance.value >= drop.chance) continue;
    const amount = rollDecimal(rng, drop.min, drop.max);
    rng = amount.rng;
    gains[drop.resource] = (gains[drop.resource] ?? ZERO).add(amount.value);
  }
  return { gains, rng };
}

function applyGather(state: SteamState, sourceId: string, content: SteamContent): Transition {
  const source = content.sources.find((s) => s.id === sourceId);
  if (!source) return { state, blockReason: "invalid-command", facts: [] };
  if (!requirementMet(state, source.requirement)) return { state, blockReason: "locked", facts: [] };
  const rolled = source.drops === undefined ? null : rollDrops(state, source.drops);
  const withRng = rolled === null ? state : { ...state, rng: rolled.rng };
  const gathered = bumpCounters(
    addOutputs(withRng, rolled === null ? source.gain : rolled.gains),
    content,
    (event) => event.kind === "gather" && event.sourceId === source.id,
  );
  return { state: settleFacts(gathered, content), blockReason: null, facts: [] };
}

function applyAdjust(
  state: SteamState,
  gain: AmountMap,
  spend: AmountMap,
): Transition {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(spend)) {
    const have = inventory[resourceId] ?? ZERO;
    if (have.lt(qty)) return { state, blockReason: "missing-input", facts: [] };
    inventory = { ...inventory, [resourceId]: have.sub(qty) };
  }
  return { state: addOutputs({ ...state, inventory }, gain), blockReason: null, facts: [] };
}

export function installationFull(state: SteamState, content: SteamContent, id: string): boolean {
  if (id !== "furnace") return state.machines[id]?.installed === true;
  return state.furnaces.length >= (content.machines.find(m => m.id === id)?.maxCount ?? 1);
}

export function furnaceFuelSpend(
  state: SteamState,
  content: SteamContent,
): { resourceId: string; amount: Decimal } | null {
  const alternatives = content.machines.find((m) => m.id === "furnace")?.fuelAlternatives ?? [];
  const selected = state.machines.furnace?.selectedFuel;
  const alt = alternatives.find((f) => f.resourceId === selected) ?? alternatives[0];
  if (alt === undefined) return null;
  return { resourceId: alt.resourceId, amount: alt.amount };
}

function applyStartRecipe(state: SteamState, recipeId: string, content: SteamContent): Transition {
  if (recipeId === "smelt-batch") return { state, blockReason: "invalid-command", facts: [] };
  const recipe = content.recipes.find((r) => r.id === recipeId);
  if (!recipe) return { state, blockReason: "invalid-command", facts: [] };
  const stationId = recipe.stationId;
  if (stationId !== HAND_STATION_ID && state.machines[stationId]?.installed !== true) {
    return { state, blockReason: "locked", facts: [] };
  }
  if (!requirementMet(state, recipe.requirement)) return { state, blockReason: "locked", facts: [] };
  if (recipe.oneTime === true && (recipe.emitsFactIds ?? []).some((factId) => state.facts[factId] === true)) {
    return { state, blockReason: "locked", facts: [] };
  }
  const installId = recipe.installsStationId;
  if (installId !== undefined && installationFull(state, content, installId)) {
    return { state, blockReason: "already-installed", facts: [] };
  }
  const slot = stationId === "furnace" ? state.furnaces.findIndex((legacy, index) => !legacy && !state.furnaceWork[index]?.fire) : undefined;
  if (recipe.durationTicks > 0 && (slot === undefined ? state.manualBatch !== null : slot < 0)) {
    return { state, blockReason: "busy", facts: [] };
  }
  for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return { state, blockReason: "missing-input", facts: [] };
  }
  for (const toolId of recipe.tools ?? []) {
    if ((state.inventory[toolId] ?? ZERO).lt(1)) return { state, blockReason: "missing-input", facts: [] };
  }
  const fuel = stationId === "furnace" && recipe.durationTicks > 0 ? furnaceFuelSpend(state, content) : null;
  if (fuel !== null && (state.inventory[fuel.resourceId] ?? ZERO).lt(fuel.amount)) {
    return { state, blockReason: "missing-input", facts: [] };
  }
  let next = subtractInputs(state, recipe.inputs);
  if (fuel !== null) next = subtractInputs(next, { [fuel.resourceId]: fuel.amount });
  if (recipe.durationTicks === 0) {
    if (installId !== undefined) {
      if (installId === "furnace") next = { ...next, furnaces: [...next.furnaces, null] };
      const installDef = content.machines.find((m) => m.id === installId);
      const placement = 1 + Math.max(0, ...Object.values(next.machines).map((ms) => ms.placement));
      next = {
        ...next,
        machines: next.machines[installId]?.installed ? next.machines : { ...next.machines, [installId]: { ...machineDefaults(installDef), installed: true, placement } },
      };
      next = bumpCounters(next, content, (event) => event.kind === "install" && event.stationId === installId);
    }
    for (const factId of recipe.emitsFactIds ?? []) {
      next = { ...next, facts: { ...next.facts, [factId]: true } };
    }
    next = bumpCounters(next, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    return { state: settleFacts(addOutputs(next, recipe.outputs), content), blockReason: null, facts: [] };
  }
  const batch = { recipeId: recipe.id, ticksRemaining: recipe.durationTicks };
  if (slot === undefined) next = { ...next, manualBatch: batch };
  else {
    const furnaces = [...next.furnaces];
    furnaces[slot] = batch;
    next = { ...next, furnaces };
  }
  return { state: next, blockReason: null, facts: [] };
}

function applySmeltBatch(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "startSmeltBatch" }>,
  content: SteamContent,
): Transition {
  if (state.machines.furnace?.installed !== true) {
    return { state, blockReason: "locked", facts: [] };
  }
  const slot = state.furnaces.findIndex((legacy, index) => !legacy && !state.furnaceWork[index]?.fire);
  if (slot < 0) return { state, blockReason: "busy", facts: [] };
  const entries = Object.entries(command.ores);
  if (entries.length === 0) return { state, blockReason: "invalid-command", facts: [] };
  let total = 0;
  const gain: Record<string, number> = {};
  const spend: Record<string, Decimal> = {};
  for (const [oreId, qty] of entries) {
    if (!Number.isSafeInteger(qty) || qty < 1) return { state, blockReason: "invalid-command", facts: [] };
    const recipe = veinContent.smeltRecipes.find((entry) => entry.sources.includes(oreId));
    if (recipe === undefined) return { state, blockReason: "invalid-command", facts: [] };
    total += qty;
    if (total > SMELT_BATCH_SIZE) return { state, blockReason: "invalid-command", facts: [] };
    gain[recipe.ingotId] = (gain[recipe.ingotId] ?? 0) + qty;
    spend[oreId] = d(qty);
  }
  const fuel = furnaceFuelSpend(state, content);
  if (fuel === null) return { state, blockReason: "missing-input", facts: [] };
  spend[fuel.resourceId] = fuel.amount;
  for (const [resourceId, qty] of Object.entries(spend)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return { state, blockReason: "missing-input", facts: [] };
  }
  const furnaces = [...state.furnaces];
  furnaces[slot] = { recipeId: "smelt-batch", ticksRemaining: total, gain };
  const next = subtractInputs({ ...state, furnaces }, spend);
  return { state: next, blockReason: null, facts: [] };
}

type MachineCommand = Extract<SteamCommand, { kind: "runMachine" | "stopRepeat" | "toggleMachine" }>;

type MachineGate =
  | { ok: true; def: MachineDef; ms: SteamMachineState }
  | { ok: false; transition: Transition };

function machineGate(state: SteamState, machineId: string, content: SteamContent): MachineGate {
  const def = content.machines.find((m) => m.id === machineId);
  if (!def) return { ok: false, transition: { state, blockReason: "invalid-command", facts: [] } };
  const ms = state.machines[def.id];
  if (!ms?.installed) return { ok: false, transition: { state, blockReason: "locked", facts: [] } };
  return { ok: true, def, ms };
}

function applyRunMachine(
  state: SteamState,
  command: Extract<MachineCommand, { kind: "runMachine" }>,
  content: SteamContent,
): Transition {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (command.mode === "once" && ms.batchRecipeId !== null) {
    return { state, blockReason: "busy", facts: [] };
  }
  const next: SteamMachineState = { ...ms, enabled: true, runMode: command.mode };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}

function applyStopRepeat(
  state: SteamState,
  command: Extract<MachineCommand, { kind: "stopRepeat" }>,
  content: SteamContent,
): Transition {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  const next: SteamMachineState = { ...ms, runMode: "off" };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}

function applyToggleMachine(
  state: SteamState,
  command: Extract<MachineCommand, { kind: "toggleMachine" }>,
  content: SteamContent,
): Transition {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  const next: SteamMachineState = { ...ms, enabled: !ms.enabled };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}

function applySetFuel(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "setFuel" }>,
  content: SteamContent,
): Transition {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (!(def.fuelAlternatives ?? []).some((f) => f.resourceId === command.resourceId)) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const next: SteamMachineState = { ...ms, selectedFuel: command.resourceId };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}

function applySetReserve(
  state: SteamState,
  command: Extract<SteamCommand, { kind: "setReserve" }>,
  content: SteamContent,
): Transition {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (!Number.isInteger(command.amount) || command.amount < 0) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const next: SteamMachineState = { ...ms, reserve: command.amount };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}

function applyAdminGrant(state: SteamState, scope: AdminGrantScope, content: SteamContent): Transition {
  const grantResources = scope === "resources" || scope === "all";
  const grantMaterials = scope === "materials" || scope === "all";
  const grantStations = scope === "stations" || scope === "all";
  const grantQuests = scope === "quests" || scope === "all";
  let inventory = state.inventory;
  if (grantResources || grantMaterials) {
    const ids = new Set<string>([
      ...(grantResources ? content.resources : []),
      ...(grantMaterials ? veinContent.materials.map((material) => material.id) : []),
    ]);
    const grants: Record<string, Decimal> = {};
    for (const resourceId of ids) grants[resourceId] = ADMIN_GRANT_AMOUNT;
    inventory = addOutputs(state, grants).inventory;
  }
  let machines = state.machines;
  let furnaces = state.furnaces;
  if (grantStations) {
    for (const def of content.machines) {
      if (machines[def.id]?.installed === true) continue;
      const placement = 1 + Math.max(0, ...Object.values(machines).map((ms) => ms.placement));
      machines = { ...machines, [def.id]: { ...machineDefaults(def), installed: true, placement } };
      if (def.id === "furnace" && furnaces.length < def.maxCount) furnaces = [...furnaces, null];
    }
  }
  let facts = state.facts;
  let counters = state.counters;
  let proof = state.proof;
  if (grantQuests) {
    for (const goal of content.goals) {
      facts = { ...facts, [goal.id]: true };
      for (const [index, event] of goal.events.entries()) {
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
      }
    }
  }
  const next = settleFacts({ ...state, inventory, machines, furnaces, facts, counters, proof }, content);
  return { state: next, blockReason: null, facts: [] };
}

export function applySteamCommand(state: SteamState, command: SteamCommand, content: SteamContent): Transition {
  if (!Number.isInteger(command.nowMs)) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const clockFreeGather =
    command.kind === "gather" &&
    content.sources.some((source) => source.id === command.sourceId && source.drops !== undefined);
  const settled = clockFreeGather ? state : advanceSteam(state, command.nowMs, content).state;
  let applied: Transition;
  switch (command.kind) {
    case "tick":
      applied = { state: settled, blockReason: null, facts: [] };
      break;
    case "gather":
      applied = applyGather(settled, command.sourceId, content);
      break;
    case "adjust":
      applied = applyAdjust(settled, command.gain, command.spend);
      break;
    case "adminGrant":
      applied = applyAdminGrant(settled, command.scope, content);
      break;
    case "startRecipe":
      applied = applyStartRecipe(settled, command.recipeId, content);
      break;
    case "startSmeltBatch":
      applied = applySmeltBatch(settled, command, content);
      break;
    case "loadFurnaceOre":
    case "takeFurnaceOre":
    case "setFurnaceFuel":
    case "startFurnace":
    case "setAllFurnaceFuel":
      applied = applyFurnaceCommand(settled, command, content);
      break;
    case "runMachine":
      applied = applyRunMachine(settled, command, content);
      break;
    case "stopRepeat":
      applied = applyStopRepeat(settled, command, content);
      break;
    case "toggleMachine":
      applied = applyToggleMachine(settled, command, content);
      break;
    case "setFuel":
      applied = applySetFuel(settled, command, content);
      break;
    case "pickaxeCrafted": {
      const tiered: SteamState = { ...settled, pickaxeTier: Math.max(settled.pickaxeTier, command.tier) };
      applied = {
        state: settleFacts(
          bumpCounters(tiered, content, (event) => event.kind === "pickaxe" && event.tier === command.tier),
          content,
        ),
        blockReason: null,
        facts: [],
      };
      break;
    }
    case "setReserve":
      applied = applySetReserve(settled, command, content);
      break;
    default:
      applied = (command satisfies never, { state: settled, blockReason: "invalid-command", facts: [] });
      break;
  }
  return { ...applied, facts: newlyFacts(state, applied.state) };
}