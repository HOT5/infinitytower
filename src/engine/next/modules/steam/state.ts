import { Decimal, ZERO } from "../../decimal";
import { createRng } from "../../rng";
import type { SteamCatalog } from "../../../../content/steam/catalog";
import type {
  GoalDef,
  GoalEvent,
  GoalId,
  MachineDef,
  Requirement,
  SteamContent,
} from "../../../../content/steam/steam";
import type {
  RngState,
  SteamMachineState,
  SteamState,
} from "./model";

export function machineDefaults(def: MachineDef | undefined): SteamMachineState {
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

export function createInitialSteamState(nowMs: number, catalog: SteamCatalog): SteamState {
  const inventory: Record<string, Decimal> = {};
  for (const resourceId of catalog.resources) inventory[resourceId] = ZERO;
  const machines: Record<string, SteamMachineState> = {};
  for (const machine of catalog.content.machines) machines[machine.id] = machineDefaults(machine);
  const facts: Record<string, boolean> = {};
  for (const goal of catalog.content.goals) facts[goal.id] = false;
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

export function counterKey(goalId: GoalId, index: number): string {
  return `${goalId}#${index}`;
}

export function bumpCounters(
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

export function requirementMet(state: SteamState, requirement: Requirement): boolean {
  switch (requirement.kind) {
    case "fact":
      return state.facts[requirement.id] === true;
    case "installed":
      return state.machines[requirement.stationId]?.installed === true;
    case "legacy-access":
      return state.legacy !== undefined;
    case "pickaxe-tier":
      return state.pickaxeTier >= requirement.minTier;
    case "any":
      return requirement.terms.some((term) => requirementMet(state, term));
    case "all":
      return requirement.terms.every((term) => requirementMet(state, term));
  }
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
      if (current.facts[goal.id] === true || !requirementMet(current, goal.prerequisite)) continue;
      if (!isDone(goal, current)) continue;
      current = { ...current, facts: { ...current.facts, [goal.id]: true } };
      changed = true;
    }
  }
  return current;
}

export function settleFacts(state: SteamState, content: SteamContent): SteamState {
  return settleGoals(state, content, (goal, current) =>
    goal.events.every((event, index) => {
      if (event.kind === "proof") return false;
      return (current.counters[counterKey(goal.id, index)] ?? 0) >= event.target;
    }),
  );
}

export function hasProofEvent(goal: GoalDef): boolean {
  return goal.events.some((event) => event.kind === "proof");
}

export function evaluateProof(state: SteamState, content: SteamContent): SteamState {
  return settleGoals(state, content, (goal, current) => {
    if (!hasProofEvent(goal)) return false;
    return goal.events.every((event) => {
      if (event.kind !== "proof") return true;
      if (current.proof.batches < event.batches || current.proof.ticks < event.ticks) return false;
      return Object.entries(event.output).every(
        ([resourceId, qty]) => (current.proof.output[resourceId] ?? ZERO).gte(qty),
      );
    });
  });
}

export function newlyFacts(before: SteamState, after: SteamState): GoalId[] {
  const facts: GoalId[] = [];
  for (const [goalId, value] of Object.entries(after.facts)) {
    if (value === true && before.facts[goalId] !== true) facts.push(goalId);
  }
  return facts;
}

export function deltaFor(
  before: SteamState,
  after: SteamState,
  content: SteamContent,
): Record<string, Decimal> {
  const delta: Record<string, Decimal> = {};
  for (const resourceId of content.resources) {
    delta[resourceId] = (after.inventory[resourceId] ?? ZERO).sub(before.inventory[resourceId] ?? ZERO);
  }
  return delta;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeKey(key: string): boolean {
  return key !== "__proto__" && key !== "constructor" && key !== "prototype";
}

function validDecimal(value: unknown): value is Decimal {
  return (
    value instanceof Decimal &&
    Number.isFinite(value.mantissa) &&
    Number.isFinite(value.exponent) &&
    !value.lt(ZERO)
  );
}

function validRng(value: unknown): value is RngState {
  return (
    isRecord(value) &&
    typeof value.seed === "string" &&
    Number.isInteger(value.counter) &&
    (value.counter as number) >= 0
  );
}

export function steamErrors(state: unknown): string[] {
  if (!isRecord(state)) return ["state"];
  const errors: string[] = [];
  if (!isRecord(state.inventory)) errors.push("inventory");
  else {
    for (const [resourceId, amount] of Object.entries(state.inventory)) {
      if (!safeKey(resourceId) || !validDecimal(amount)) errors.push(`inventory.${resourceId}`);
    }
  }
  if (!isRecord(state.machines)) errors.push("machines");
  if (!Array.isArray(state.furnaces)) errors.push("furnaces");
  if (!isRecord(state.furnaceWork)) errors.push("furnaceWork");
  if (!isRecord(state.proof)) errors.push("proof");
  if (!isRecord(state.facts)) errors.push("facts");
  if (!isRecord(state.counters)) errors.push("counters");
  if (!validRng(state.rng)) errors.push("rng");
  if (!Number.isInteger(state.cursorMs) || (state.cursorMs as number) < 0) errors.push("cursorMs");
  if (
    !Number.isInteger(state.remainderMs) ||
    (state.remainderMs as number) < 0 ||
    (state.remainderMs as number) >= 1000
  ) {
    errors.push("remainderMs");
  }
  if (!Number.isInteger(state.pickaxeTier) || (state.pickaxeTier as number) < 0) {
    errors.push("pickaxeTier");
  }
  return errors;
}
