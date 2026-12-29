import { d, ZERO, type Decimal } from "../lib/decimal";
import type { MachineDef, RecipeDef, Requirement, SteamContent, UtilityId } from "../content/steam";
import type {
  BlockReason,
  SteamMachineState,
  SteamState,
  UtilityAllocation,
  UtilityRateView,
  UtilityReservation,
} from "./model";

export function requirementMet(state: SteamState, req: Requirement): boolean {
  switch (req.kind) {
    case "fact":
      return state.facts[req.id] === true;
    case "installed":
      return state.machines[req.stationId]?.installed === true;
    case "legacy-access":
      return state.legacy !== undefined;
    case "pickaxe-tier":
      return state.pickaxeTier >= req.minTier;
    case "any":
      return req.terms.some((term) => requirementMet(state, term));
    case "all":
      return req.terms.every((term) => requirementMet(state, term));
  }
}

export function batchRecipeOf(content: SteamContent, def: MachineDef): RecipeDef | null {
  const recipeId = def.allowedRecipeIds[0];
  if (recipeId === undefined) return null;
  return content.recipes.find((r) => r.id === recipeId) ?? null;
}

interface UtilityMachine {
  def: MachineDef;
  ms: SteamMachineState;
}

function amountAvailable(state: SteamState, resourceId: string, qty: Decimal): boolean {
  return (state.inventory[resourceId] ?? ZERO).gte(qty);
}

function machineOrder(a: UtilityMachine, b: UtilityMachine): number {
  if (b.ms.priority !== a.ms.priority) return b.ms.priority - a.ms.priority;
  if (a.ms.placement !== b.ms.placement) return a.ms.placement - b.ms.placement;
  return a.def.id.localeCompare(b.def.id);
}

function utilityTopoOrder(content: SteamContent): UtilityId[] {
  const edges = new Map<UtilityId, Set<UtilityId>>();
  const indegree = new Map<UtilityId, number>();
  for (const utilityId of content.utilities) {
    indegree.set(utilityId, 0);
    edges.set(utilityId, new Set());
  }
  for (const def of content.machines) {
    if (!def.conversion) continue;
    edges.get(def.conversion.from)?.add(def.conversion.to);
    indegree.set(def.conversion.to, (indegree.get(def.conversion.to) ?? 0) + 1);
  }
  const order: UtilityId[] = [];
  const queue = content.utilities.filter((u) => (indegree.get(u) ?? 0) === 0);
  while (queue.length > 0) {
    const current = queue.shift() as UtilityId;
    order.push(current);
    for (const next of edges.get(current) ?? []) {
      const remaining = (indegree.get(next) ?? 1) - 1;
      indegree.set(next, remaining);
      if (remaining === 0) queue.push(next);
    }
  }
  for (const utilityId of content.utilities) {
    if (!order.includes(utilityId)) order.push(utilityId);
  }
  return order;
}

interface RateAccumulator {
  supply: Decimal;
  request: Decimal;
  allocated: Decimal;
  unused: Decimal;
}

interface TickPlan {
  state: SteamState;
  content: SteamContent;
  machines: UtilityMachine[];
  engaged: Set<string>;
  granted: Set<string>;
  newBurns: Set<string>;
  startingBatches: Set<string>;
  inputAllocated: Set<string>;
  supplyBlockers: Record<string, BlockReason>;
  reservations: UtilityReservation[];
  blockers: Record<string, BlockReason | null>;
  rates: Record<UtilityId, RateAccumulator>;
}

function batchDemands(plan: TickPlan, def: MachineDef, ms: SteamMachineState): boolean {
  if (!ms.enabled) return false;
  if (ms.batchRecipeId !== null) return true;
  if (ms.runMode === "off") return false;
  const recipe = batchRecipeOf(plan.content, def);
  if (recipe === null) return false;
  if (!requirementMet(plan.state, recipe.requirement)) return false;
  return Object.entries(recipe.inputs).every(([resourceId, qty]) => amountAvailable(plan.state, resourceId, qty));
}

function demandForUtility(plan: TickPlan, utilityId: UtilityId): Decimal {
  let total = ZERO;
  for (const { def, ms } of plan.machines) {
    if (def.behavior === "batch") {
      if (batchDemands(plan, def, ms)) total = total.add(def.utilityDemand?.[utilityId] ?? ZERO);
    } else if (
      def.behavior === "convert" &&
      def.conversion !== undefined &&
      plan.engaged.has(def.id) &&
      def.conversion.from === utilityId
    ) {
      total = total.add(def.conversion.fromRate);
    }
  }
  return total;
}

function computeEngagement(plan: TickPlan): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const { def, ms } of plan.machines) {
      if (def.behavior !== "convert" || def.conversion === undefined) continue;
      if (plan.engaged.has(def.id) || !ms.enabled) continue;
      if (demandForUtility(plan, def.conversion.to).gt(0)) {
        plan.engaged.add(def.id);
        changed = true;
      }
    }
  }
}

function consumerDemand(plan: TickPlan, um: UtilityMachine, utilityId: UtilityId): Decimal | null {
  const { def, ms } = um;
  if (def.behavior === "batch") {
    if (!batchDemands(plan, def, ms)) return null;
    return def.utilityDemand?.[utilityId] ?? null;
  }
  if (
    def.behavior === "convert" &&
    def.conversion !== undefined &&
    plan.engaged.has(def.id) &&
    def.conversion.from === utilityId
  ) {
    return def.conversion.fromRate;
  }
  return null;
}

function supplyMachineOutcome(
  plan: TickPlan,
  def: MachineDef,
  ms: SteamMachineState,
  utilityId: UtilityId,
): { ok: boolean; blocker: BlockReason | null } {
  if (!ms.enabled) return { ok: false, blocker: "disabled" };
  if (demandForUtility(plan, utilityId).lte(0)) return { ok: false, blocker: "no-order" };
  for (const [resourceId, qty] of Object.entries(def.perTickInputs ?? {})) {
    if (!amountAvailable(plan.state, resourceId, qty)) return { ok: false, blocker: "no-water" };
  }
  if (ms.paidBurnTicks === 0) {
    const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
    if (alt === undefined) return { ok: false, blocker: "no-fuel" };
    const held = plan.state.inventory[alt.resourceId] ?? ZERO;
    if (held.lt(alt.amount)) return { ok: false, blocker: "no-fuel" };
    if (held.sub(alt.amount).lt(d(ms.reserve))) return { ok: false, blocker: "fuel-reserved" };
  }
  return { ok: true, blocker: null };
}

function batchBlocker(plan: TickPlan, def: MachineDef, ms: SteamMachineState): BlockReason {
  if (ms.batchRecipeId !== null) return "insufficient-utility";
  if (ms.runMode === "off") return "no-order";
  const recipe = batchRecipeOf(plan.content, def);
  if (recipe === null) return "no-order";
  if (!requirementMet(plan.state, recipe.requirement)) return "locked";
  const missing = Object.entries(recipe.inputs).some(
    ([resourceId, qty]) => !amountAvailable(plan.state, resourceId, qty),
  );
  if (missing) return "missing-input";
  return "insufficient-utility";
}

export function allocateUtilities(state: SteamState, content: SteamContent): UtilityAllocation {
  const machines: UtilityMachine[] = [];
  for (const def of content.machines) {
    const ms = state.machines[def.id];
    if (!ms || !ms.installed || def.behavior === "manual") continue;
    machines.push({ def, ms });
  }
  const plan: TickPlan = {
    state,
    content,
    machines,
    engaged: new Set(),
    granted: new Set(),
    newBurns: new Set(),
    startingBatches: new Set(),
    inputAllocated: new Set(),
    supplyBlockers: {},
    reservations: [],
    blockers: {},
    rates: {},
  };
  for (const utilityId of content.utilities) {
    plan.rates[utilityId] = { supply: ZERO, request: ZERO, allocated: ZERO, unused: ZERO };
  }
  computeEngagement(plan);

  for (const utilityId of utilityTopoOrder(content)) {
    let supply = ZERO;
    const sorted = [...machines].sort(machineOrder);
    for (const um of sorted) {
      const { def, ms } = um;
      if (def.behavior !== "supply") continue;
      const outRate = def.utilityOutput?.[utilityId];
      if (outRate === undefined) continue;
      const outcome = supplyMachineOutcome(plan, def, ms, utilityId);
      if (!outcome.ok) {
        if (plan.supplyBlockers[def.id] === undefined && outcome.blocker !== null) {
          plan.supplyBlockers[def.id] = outcome.blocker;
        }
        continue;
      }
      supply = supply.add(outRate);
      plan.granted.add(def.id);
      if (ms.paidBurnTicks === 0) plan.newBurns.add(def.id);
    }
    for (const um of machines) {
      const { def } = um;
      if (def.behavior !== "convert" || def.conversion === undefined) continue;
      if (def.conversion.to !== utilityId) continue;
      if (!plan.inputAllocated.has(def.id)) continue;
      supply = supply.add(def.conversion.toRate);
    }
    const consumers: { um: UtilityMachine; demand: Decimal }[] = [];
    for (const um of sorted) {
      const demand = consumerDemand(plan, um, utilityId);
      if (demand !== null) consumers.push({ um, demand });
    }
    let request = ZERO;
    let allocated = ZERO;
    let remaining = supply;
    for (const { um, demand } of consumers) {
      request = request.add(demand);
      if (remaining.gte(demand)) {
        remaining = remaining.sub(demand);
        allocated = allocated.add(demand);
        plan.granted.add(um.def.id);
        if (um.def.behavior === "convert") plan.inputAllocated.add(um.def.id);
        if (um.def.behavior === "batch" && um.ms.batchRecipeId === null) {
          plan.startingBatches.add(um.def.id);
        }
      }
    }
    plan.rates[utilityId] = { supply, request, allocated, unused: remaining };
  }

  for (const um of machines) {
    const { def, ms } = um;
    if (plan.granted.has(def.id)) {
      plan.blockers[def.id] = null;
      continue;
    }
    if (!ms.enabled) {
      plan.blockers[def.id] = "disabled";
      continue;
    }
    if (def.behavior === "supply") {
      plan.blockers[def.id] = plan.supplyBlockers[def.id] ?? "no-order";
      continue;
    }
    if (def.behavior === "batch") {
      plan.blockers[def.id] = batchBlocker(plan, def, ms);
      continue;
    }
    plan.blockers[def.id] = plan.engaged.has(def.id) ? "insufficient-utility" : "no-order";
  }

  for (const um of [...machines].sort(machineOrder)) {
    const { def, ms } = um;
    if (!plan.granted.has(def.id)) continue;
    if (def.behavior === "supply" && plan.newBurns.has(def.id)) {
      const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
      if (alt !== undefined) {
        plan.reservations.push({ machineId: def.id, resourceId: alt.resourceId, amount: alt.amount });
      }
    }
    for (const [resourceId, qty] of Object.entries(def.perTickInputs ?? {})) {
      plan.reservations.push({ machineId: def.id, resourceId, amount: qty });
    }
    if (def.behavior === "batch" && plan.startingBatches.has(def.id)) {
      const recipe = batchRecipeOf(plan.content, def);
      if (recipe !== null) {
        for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
          plan.reservations.push({ machineId: def.id, resourceId, amount: qty });
        }
      }
    }
  }

  const machineBlockers: Record<string, BlockReason | null> = {};
  for (const machineId of Object.keys(state.machines)) machineBlockers[machineId] = null;
  for (const um of machines) machineBlockers[um.def.id] = plan.blockers[um.def.id] ?? null;

  const ordered = [...machines].sort(machineOrder);
  const utilities: UtilityRateView[] = content.utilities.map((utilityId) => {
    const rate = plan.rates[utilityId];
    return {
      utilityId,
      supply: rate.supply,
      request: rate.request,
      allocated: rate.allocated,
      unused: rate.unused,
    };
  });

  return {
    reservations: plan.reservations,
    utilities,
    grantedMachineIds: ordered.filter((um) => plan.granted.has(um.def.id)).map((um) => um.def.id),
    blockedMachineIds: ordered
      .filter((um) => (plan.blockers[um.def.id] ?? null) !== null)
      .map((um) => um.def.id),
    machineBlockers,
  };
}