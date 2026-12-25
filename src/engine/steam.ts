import { ZERO, type Decimal } from "../lib/decimal";
import { HAND_STATION_ID } from "../content/steam";
import type { AmountMap, GoalEvent, GoalId, Requirement, SteamContent } from "../content/steam";
import { PRODUCER_OFFLINE_CAP_MS } from "./power";
import type {
  ReplayResult,
  ReplaySummary,
  SteamCommand,
  SteamMachineState,
  SteamState,
  Transition,
} from "./model";

const TICK_MS = 1000;

export function createInitialSteamState(nowMs: number, content: SteamContent): SteamState {
  const inventory: Record<string, Decimal> = {};
  for (const resourceId of content.resources) inventory[resourceId] = ZERO;
  const machines: Record<string, SteamMachineState> = {};
  for (const machine of content.machines) machines[machine.id] = { installed: false };
  const facts: Record<string, boolean> = {};
  for (const goal of content.goals) facts[goal.id] = false;
  return {
    inventory,
    machines,
    manualBatch: null,
    facts,
    counters: {},
    cursorMs: nowMs,
    remainderMs: 0,
  };
}

function requirementMet(state: SteamState, req: Requirement): boolean {
  switch (req.kind) {
    case "fact":
      return state.facts[req.id] === true;
    case "installed":
      return state.machines[req.stationId]?.installed === true;
    case "legacy-access":
      return false;
    case "all":
      return req.terms.every((term) => requirementMet(state, term));
    case "any":
      return req.terms.some((term) => requirementMet(state, term));
  }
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

function settleFacts(state: SteamState, content: SteamContent): SteamState {
  let current = state;
  let changed = true;
  while (changed) {
    changed = false;
    for (const goal of content.goals) {
      if (current.facts[goal.id] === true) continue;
      if (!requirementMet(current, goal.prerequisite)) continue;
      const done = goal.events.every((event, index) => {
        if (event.kind === "proof") return false;
        return (current.counters[counterKey(goal.id, index)] ?? 0) >= event.target;
      });
      if (!done) continue;
      current = { ...current, facts: { ...current.facts, [goal.id]: true } };
      changed = true;
    }
  }
  return current;
}

function newlyFacts(before: SteamState, after: SteamState): GoalId[] {
  const facts: GoalId[] = [];
  for (const [goalId, value] of Object.entries(after.facts)) {
    if (value === true && before.facts[goalId] !== true) facts.push(goalId);
  }
  return facts;
}

function deltaFor(before: SteamState, after: SteamState, content: SteamContent): Record<string, Decimal> {
  const delta: Record<string, Decimal> = {};
  for (const resourceId of content.resources) {
    delta[resourceId] = (after.inventory[resourceId] ?? ZERO).sub(before.inventory[resourceId] ?? ZERO);
  }
  return delta;
}

function zeroSummary(state: SteamState, content: SteamContent, elapsedMs: number): ReplaySummary {
  return {
    elapsedMs,
    simulatedTicks: 0,
    inventoryDelta: deltaFor(state, state, content),
    completedRecipeCounts: {},
    wonDuringReplay: false,
  };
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
  let batch = current.manualBatch;
  const completedRecipeCounts: Record<string, number> = {};
  for (let i = 0; i < ticks; i++) {
    if (batch === null) continue;
    const ticksRemaining = batch.ticksRemaining - 1;
    if (ticksRemaining > 0) {
      batch = { ...batch, ticksRemaining };
      current = { ...current, manualBatch: batch };
      continue;
    }
    const pendingRecipeId = batch.recipeId;
    const recipe = content.recipes.find((r) => r.id === pendingRecipeId);
    if (recipe === undefined) {
      current = { ...current, manualBatch: null };
      continue;
    }
    let inventory = current.inventory;
    for (const [resourceId, qty] of Object.entries(recipe.outputs)) {
      inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).add(qty) };
    }
    current = { ...current, inventory, manualBatch: null };
    completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
    for (const factId of recipe.emitsFactIds ?? []) {
      current = { ...current, facts: { ...current.facts, [factId]: true } };
    }
    current = bumpCounters(current, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    current = settleFacts(current, content);
    batch = null;
  }
  current = {
    ...current,
    cursorMs: capped ? nowMs : state.cursorMs + ticks * TICK_MS,
    remainderMs: capped ? 0 : totalMs % TICK_MS,
  };
  return {
    state: current,
    summary: {
      elapsedMs,
      simulatedTicks: ticks,
      inventoryDelta: deltaFor(state, current, content),
      completedRecipeCounts,
      wonDuringReplay: false,
    },
  };
}

function subtractInputs(state: SteamState, inputs: AmountMap): SteamState {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(inputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).sub(qty) };
  }
  return { ...state, inventory };
}

function applyGather(state: SteamState, sourceId: string, content: SteamContent): Transition {
  const source = content.sources.find((s) => s.id === sourceId);
  if (!source) return { state, blockReason: "invalid-command", facts: [] };
  if (!requirementMet(state, source.requirement)) return { state, blockReason: "locked", facts: [] };
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(source.gain)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).add(qty) };
  }
  const gathered = bumpCounters(
    { ...state, inventory },
    content,
    (event) => event.kind === "gather" && event.sourceId === source.id,
  );
  return { state: settleFacts(gathered, content), blockReason: null, facts: [] };
}

function applyStartRecipe(state: SteamState, recipeId: string, content: SteamContent): Transition {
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
  if (installId !== undefined && state.machines[installId]?.installed === true) {
    return { state, blockReason: "already-installed", facts: [] };
  }
  if (recipe.durationTicks > 0 && state.manualBatch !== null) {
    return { state, blockReason: "busy", facts: [] };
  }
  for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return { state, blockReason: "missing-input", facts: [] };
  }
  let next = subtractInputs(state, recipe.inputs);
  if (recipe.durationTicks === 0) {
    if (installId !== undefined) {
      next = { ...next, machines: { ...next.machines, [installId]: { installed: true } } };
      next = bumpCounters(next, content, (event) => event.kind === "install" && event.stationId === installId);
    }
    for (const factId of recipe.emitsFactIds ?? []) {
      next = { ...next, facts: { ...next.facts, [factId]: true } };
    }
    next = bumpCounters(next, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    return { state: settleFacts(next, content), blockReason: null, facts: [] };
  }
  next = { ...next, manualBatch: { recipeId: recipe.id, ticksRemaining: recipe.durationTicks } };
  return { state: next, blockReason: null, facts: [] };
}

export function applySteamCommand(state: SteamState, command: SteamCommand, content: SteamContent): Transition {
  if (!Number.isInteger(command.nowMs)) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const settled = advanceSteam(state, command.nowMs, content).state;
  let applied: Transition;
  if (command.kind === "tick") {
    applied = { state: settled, blockReason: null, facts: [] };
  } else if (command.kind === "gather") {
    applied = applyGather(settled, command.sourceId, content);
  } else {
    applied = applyStartRecipe(settled, command.recipeId, content);
  }
  return { ...applied, facts: newlyFacts(state, applied.state) };
}