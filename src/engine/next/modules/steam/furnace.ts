import { ONE, ZERO, d, type Decimal } from "../../decimal";
import { SMELT_BATCH_SIZE } from "../../../../content/steam/steam";
import type { SteamCatalog } from "../../../../content/steam/catalog";
import type { SmeltDef } from "../../../../content/veins";
import type { ModuleContext, ModuleTransition } from "../../registry";
import { creditStock, debitStock } from "../stock/stock";
import { blocked, transition, updateInventory } from "./inventory";
import type { FurnaceCommand, FurnaceLoad, SteamState } from "./model";

export interface FurnaceSmeltable {
  outputId: string;
  perUnit: Decimal;
  recipeId: string | null;
}

export function furnaceSmeltables(
  catalog: SteamCatalog,
  smeltRecipes: readonly SmeltDef[] = catalog.smeltRecipes,
): Record<string, FurnaceSmeltable> {
  const table: Record<string, FurnaceSmeltable> = {};
  for (const recipe of smeltRecipes) {
    for (const source of recipe.sources) {
      table[source] = { outputId: recipe.ingotId, perUnit: ONE, recipeId: null };
    }
  }
  const allowed = catalog.machineById.furnace?.allowedRecipeIds ?? [];
  for (const recipeId of allowed) {
    if (recipeId === "smelt-batch" || recipeId === "alloy-bronze") continue;
    const recipe = catalog.recipeById[recipeId];
    if (recipe === undefined) continue;
    const input = Object.entries(recipe.inputs)[0];
    const output = Object.entries(recipe.outputs)[0];
    if (input !== undefined && output !== undefined) {
      table[input[0]] = { outputId: output[0], perUnit: output[1].div(input[1]), recipeId: recipe.id };
    }
  }
  return table;
}

export function furnaceFuels(catalog: SteamCatalog) {
  return (catalog.machineById.furnace?.fuelAlternatives ?? []).map((fuel) => ({
    ...fuel,
    orePerUnit: d(SMELT_BATCH_SIZE).div(fuel.amount),
  }));
}

export function furnaceLoad(state: SteamState, index: number): FurnaceLoad {
  return state.furnaceWork[index] ?? { ores: {}, fuel: null, fire: null, exhausted: false };
}

function furnaceOreCount(load: FurnaceLoad): Decimal {
  return Object.values(load.ores).reduce((sum, amount) => sum.add(amount), ZERO);
}

export function isWholeAmount(amount: Decimal): boolean {
  return Number.isFinite(amount.mantissa) && Number.isFinite(amount.exponent) && amount.gte(ZERO) && amount.eq(amount.floor());
}

function furnaceFuelPlan(state: SteamState, catalog: SteamCatalog, load: FurnaceLoad) {
  const fuels = furnaceFuels(catalog);
  const fuel = fuels.find((candidate) => candidate.resourceId === (load.fuel ?? state.machines.furnace?.selectedFuel)) ?? fuels[0];
  if (fuel === undefined) return null;
  const exact = furnaceOreCount(load).div(fuel.orePerUnit);
  const units = fuel.fractional === true ? exact : exact.ceil();
  return { fuel, units, capacity: units.mul(fuel.orePerUnit).floor() };
}

export function applyFurnaceCommand(
  state: SteamState,
  command: FurnaceCommand,
  catalog: SteamCatalog,
  context: ModuleContext,
): ModuleTransition {
  if (state.furnaces.length === 0) return blocked(state, "locked");
  if (command.kind === "setAllFurnaceFuel") {
    if (!furnaceFuels(catalog).some((fuel) => fuel.resourceId === command.resourceId)) {
      return blocked(state, "invalid-command");
    }
    if (!(state.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked(state, "missing-input");
    return transition({
      ...state,
      machines: {
        ...state.machines,
        furnace: { ...state.machines.furnace, selectedFuel: command.resourceId },
      },
      furnaceWork: Object.fromEntries(
        Object.entries(state.furnaceWork).map(([index, load]) => [index, { ...load, fuel: null }]),
      ),
    });
  }
  const index = command.index;
  if (!Number.isInteger(index) || index < 0 || index >= state.furnaces.length) {
    return blocked(state, "invalid-command");
  }
  const load = furnaceLoad(state, index);
  let next = load;
  let operations: readonly ((stock: Parameters<typeof debitStock>[0]) => ReturnType<typeof debitStock>)[] = [];
  if (command.kind === "loadFurnaceOre") {
    const { oreId, amount } = command;
    if (
      !Object.prototype.hasOwnProperty.call(furnaceSmeltables(catalog), oreId) ||
      !isWholeAmount(amount) ||
      !amount.gt(ZERO)
    ) {
      return blocked(state, "invalid-command");
    }
    if ((state.inventory[oreId] ?? ZERO).lt(amount)) return blocked(state, "missing-input");
    operations = [(stock) => debitStock(stock, { [oreId]: amount })];
    next = { ...load, ores: { ...load.ores, [oreId]: (load.ores[oreId] ?? ZERO).add(amount) } };
  } else if (command.kind === "takeFurnaceOre") {
    if (!Object.prototype.hasOwnProperty.call(load.ores, command.oreId)) return blocked(state, "invalid-command");
    const { [command.oreId]: amount, ...ores } = load.ores;
    operations = [(stock) => creditStock(stock, { [command.oreId]: amount })];
    next = { ...load, ores };
    if (Object.keys(ores).length === 0) {
      if (load.fire !== null) {
        operations = [
          (stock) => creditStock(stock, { [command.oreId]: amount }),
          (stock) => creditStock(stock, { [load.fire?.resourceId ?? ""]: load.fire?.reserved ?? ZERO }),
        ];
      }
      next = { ...next, fire: null, exhausted: false };
    }
  } else if (command.kind === "setFurnaceFuel") {
    if (command.resourceId !== null) {
      if (!furnaceFuels(catalog).some((fuel) => fuel.resourceId === command.resourceId)) {
        return blocked(state, "invalid-command");
      }
      if (!(state.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked(state, "missing-input");
    }
    next = { ...load, fuel: command.resourceId };
  } else {
    if (load.fire !== null || state.furnaces[index] !== null && state.furnaces[index] !== undefined) {
      return blocked(state, "busy");
    }
    const plan = furnaceFuelPlan(state, catalog, load);
    if (plan === null || plan.capacity.lt(ONE)) return blocked(state, "missing-input");
    if ((state.inventory[plan.fuel.resourceId] ?? ZERO).lt(plan.units)) return blocked(state, "missing-input");
    const resourceId = plan.fuel.resourceId;
    operations = [(stock) => debitStock(stock, { [resourceId]: plan.units })];
    next = {
      ...load,
      fire: { resourceId, reserved: plan.units, heat: ZERO, smelted: ZERO },
      exhausted: false,
    };
  }
  const updated = updateInventory(state, context, operations);
  if (updated.blockReason !== null) return blocked(state, updated.blockReason);
  return transition(
    { ...updated.state, furnaceWork: { ...updated.state.furnaceWork, [index]: next } },
    updated,
  );
}

export function smeltFurnaceItem(
  load: FurnaceLoad,
  fuels: ReturnType<typeof furnaceFuels>,
  smeltables: Record<string, FurnaceSmeltable>,
) {
  const fire = load.fire;
  const oreId = Object.keys(load.ores)[0];
  if (!fire || !oreId) return null;
  const fuel = fuels.find((candidate) => candidate.resourceId === fire.resourceId);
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
  return {
    next,
    outputId: entry.outputId,
    amount: entry.perUnit,
    recipeId: entry.recipeId,
    refund: continuing ? ZERO : reserved,
    fuelId: fire.resourceId,
  };
}
