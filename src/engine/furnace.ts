import { SMELT_BATCH_SIZE, type RecipeDef, type SteamContent } from "../content/steam";
import { veinContent } from "../content/veins";
import { ONE, ZERO, d, type Decimal } from "../lib/decimal";
import { addOutputs, subtractInputs } from "./inventory";
import type { FurnaceCommand, FurnaceLoad, SteamState, Transition } from "./model";

export interface FurnaceSmeltable {
  outputId: string;
  perUnit: Decimal;
  recipeId: string | null;
}

export function furnaceSmeltables(content: SteamContent): Record<string, FurnaceSmeltable> {
  const table: Record<string, FurnaceSmeltable> = {};
  for (const recipe of veinContent.smeltRecipes) {
    for (const source of recipe.sources) {
      table[source] = { outputId: recipe.ingotId, perUnit: ONE, recipeId: null };
    }
  }
  for (const recipe of furnaceFiringRecipes(content)) {
    const input = Object.entries(recipe.inputs)[0];
    const output = Object.entries(recipe.outputs)[0];
    if (input !== undefined && output !== undefined) {
      table[input[0]] = { outputId: output[0], perUnit: output[1].div(input[1]), recipeId: recipe.id };
    }
  }
  return table;
}

export function furnaceFiringRecipes(content: SteamContent): RecipeDef[] {
  const allowed = content.machines.find(machine => machine.id === "furnace")?.allowedRecipeIds ?? [];
  return allowed
    .filter(id => id !== "smelt-batch" && !id.startsWith("alloy-"))
    .map(id => content.recipes.find(recipe => recipe.id === id))
    .filter((recipe): recipe is RecipeDef => recipe !== undefined);
}

export function furnaceFuels(content: SteamContent) {
  return (content.machines.find(machine => machine.id === "furnace")?.fuelAlternatives ?? []).map(fuel => ({
    ...fuel,
    orePerUnit: d(SMELT_BATCH_SIZE).div(fuel.amount),
  }));
}

export function furnaceLoad(state: SteamState, index: number): FurnaceLoad {
  return state.furnaceWork[index] ?? { ores: {}, fuel: null, fire: null, exhausted: false };
}

export function furnaceOreCount(load: FurnaceLoad): Decimal {
  return Object.values(load.ores).reduce((sum, amount) => sum.add(amount), ZERO);
}

export function furnaceFireHeatOre(load: FurnaceLoad, fuels: ReturnType<typeof furnaceFuels>): Decimal {
  const fire = load.fire;
  if (!fire) return ZERO;
  const rate = fuels.find(fuel => fuel.resourceId === fire.resourceId)?.orePerUnit ?? ZERO;
  return fire.heat.add(fire.reserved.mul(rate)).floor();
}

export function furnaceFuelPlan(state: SteamState, content: SteamContent, load: FurnaceLoad) {
  const fuels = furnaceFuels(content);
  const fuel = fuels.find(candidate => candidate.resourceId === (load.fuel ?? state.machines.furnace?.selectedFuel)) ?? fuels[0];
  if (!fuel) return null;
  const exact = furnaceOreCount(load).div(fuel.orePerUnit);
  const units = fuel.fractional ? exact : exact.ceil();
  return { fuel, units, capacity: units.mul(fuel.orePerUnit).floor() };
}

export function isWholeAmount(amount: Decimal): boolean {
  return Number.isFinite(amount.mantissa) && Number.isFinite(amount.exponent) && amount.gte(ZERO) && amount.eq(amount.floor());
}

export function applyFurnaceCommand(state: SteamState, command: FurnaceCommand, content: SteamContent): Transition {
  const blocked = (blockReason: Transition["blockReason"]): Transition => ({ state, blockReason, facts: [] });
  if (!state.furnaces.length) return blocked("locked");
  if (command.kind === "setAllFurnaceFuel") {
    if (!furnaceFuels(content).some(fuel => fuel.resourceId === command.resourceId)) return blocked("invalid-command");
    if (!(state.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked("missing-input");
    return { state: {
      ...state,
      machines: { ...state.machines, furnace: { ...state.machines.furnace, selectedFuel: command.resourceId } },
      furnaceWork: Object.fromEntries(Object.entries(state.furnaceWork).map(([index, load]) => [index, { ...load, fuel: null }])),
    }, blockReason: null, facts: [] };
  }
  const index = command.index;
  if (!Number.isInteger(index) || index < 0 || index >= state.furnaces.length) return blocked("invalid-command");
  const load = furnaceLoad(state, index);
  let next = load;
  let working = state;
  if (command.kind === "loadFurnaceOre") {
    const { oreId, amount } = command;
    if (!Object.prototype.hasOwnProperty.call(furnaceSmeltables(content), oreId) || !isWholeAmount(amount) || !amount.gt(ZERO)) return blocked("invalid-command");
    const held = working.inventory[oreId] ?? ZERO;
    if (held.lt(amount)) return blocked("missing-input");
    working = subtractInputs(working, { [oreId]: amount });
    next = { ...load, ores: { ...load.ores, [oreId]: (load.ores[oreId] ?? ZERO).add(amount) } };
  } else if (command.kind === "takeFurnaceOre") {
    if (!Object.prototype.hasOwnProperty.call(load.ores, command.oreId)) return blocked("invalid-command");
    const { [command.oreId]: amount, ...ores } = load.ores;
    working = addOutputs(working, { [command.oreId]: amount });
    next = { ...load, ores };
    if (!Object.keys(ores).length) {
      if (load.fire) {
        const { resourceId, reserved } = load.fire;
        working = addOutputs(working, { [resourceId]: reserved });
      }
      next = { ...next, fire: null, exhausted: false };
    }
  } else if (command.kind === "setFurnaceFuel") {
    if (command.resourceId !== null) {
      if (!furnaceFuels(content).some(fuel => fuel.resourceId === command.resourceId)) return blocked("invalid-command");
      if (!(working.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked("missing-input");
    }
    next = { ...load, fuel: command.resourceId };
  } else {
    if (load.fire || state.furnaces[index]) return blocked("busy");
    const plan = furnaceFuelPlan(state, content, load);
    if (!plan || plan.capacity.lt(ONE)) return blocked("missing-input");
    const resourceId = plan.fuel.resourceId;
    const held = working.inventory[resourceId] ?? ZERO;
    if (held.lt(plan.units)) return blocked("missing-input");
    working = subtractInputs(working, { [resourceId]: plan.units });
    next = { ...load, fire: { resourceId, reserved: plan.units, heat: ZERO, smelted: ZERO }, exhausted: false };
  }
  return { state: { ...working, furnaceWork: { ...working.furnaceWork, [index]: next } }, blockReason: null, facts: [] };
}

export function smeltFurnaceItem(load: FurnaceLoad, fuels: ReturnType<typeof furnaceFuels>, smeltables: Record<string, FurnaceSmeltable>) {
  const fire = load.fire;
  const oreId = Object.keys(load.ores)[0];
  if (!fire || !oreId) return null;
  const fuel = fuels.find(candidate => candidate.resourceId === fire.resourceId);
  if (!fuel) return null;
  const entry = smeltables[oreId];
  if (!entry) return null;
  const consumed = fire.heat.lt(ONE) ? fire.reserved.min(ONE) : ZERO;
  const reserved = fire.reserved.sub(consumed);
  const heat = fire.heat.add(consumed.mul(fuel.orePerUnit)).sub(ONE);
  const ores = { ...load.ores, [oreId]: load.ores[oreId].sub(ONE) };
  if (!ores[oreId].gt(ZERO)) delete ores[oreId];
  const waiting = Object.keys(ores).length > 0;
  const continuing = waiting && (heat.gte(ONE) || reserved.gt(ZERO));
  const next: FurnaceLoad = {
    ...load,
    ores,
    fire: continuing ? { ...fire, reserved, heat, smelted: fire.smelted.add(ONE) } : null,
    exhausted: waiting && !continuing,
  };
  return { next, outputId: entry.outputId, amount: entry.perUnit, recipeId: entry.recipeId, refund: continuing ? ZERO : reserved, fuelId: fire.resourceId };
}
