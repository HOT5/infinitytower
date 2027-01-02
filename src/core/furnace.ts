import type { ContentCatalog, CoreStage, FuelDef, SmeltRecipe, StageContext } from "./contracts";
import { availableOf } from "./crafting";
import { addItem, itemDef, removeItem } from "./inventory";
import type { CoreProfileState, FurnaceInput, FurnaceState } from "./state";

export const SMELT_TICKS_PER_ITEM = 200;

const EMPTY_FURNACE: FurnaceState = { input: null, fuelTicks: 0, progress: 0 };

export function smeltRecipeFor(content: ContentCatalog, itemId: string): SmeltRecipe | undefined {
  return (content.smelting ?? []).find((recipe) => recipe.input === itemId);
}

export function fuelDefFor(content: ContentCatalog, itemId: string): FuelDef | undefined {
  return (content.fuels ?? []).find((fuel) => fuel.itemId === itemId);
}

function loadInput(state: CoreProfileState, itemId: string, ctx: StageContext): CoreProfileState {
  const def = itemDef(ctx.content, itemId);
  if (def === undefined) return state;
  const furnace = state.furnace ?? EMPTY_FURNACE;
  if (furnace.input !== null && furnace.input.itemId !== itemId) return state;
  const current = furnace.input?.count ?? 0;
  const moved = Math.min(availableOf(state.inventory, itemId), def.stackSize - current);
  if (moved <= 0) return state;
  const inventory = removeItem(state.inventory, itemId, moved);
  return { ...state, inventory, furnace: { ...furnace, input: { itemId, count: current + moved } } };
}

function loadFuel(state: CoreProfileState, itemId: string, ctx: StageContext): CoreProfileState {
  const fuel = fuelDefFor(ctx.content, itemId);
  if (fuel === undefined) return state;
  if (availableOf(state.inventory, itemId) < 1) return state;
  const inventory = removeItem(state.inventory, itemId, 1);
  const furnace = state.furnace ?? EMPTY_FURNACE;
  return { ...state, inventory, furnace: { ...furnace, fuelTicks: furnace.fuelTicks + fuel.burnTicks } };
}

function advanceSmelt(state: CoreProfileState, ctx: StageContext): CoreProfileState {
  const furnace = state.furnace;
  if (furnace === undefined) return state;
  const input = furnace.input;
  if (input === null || furnace.fuelTicks <= 0) return state;
  const recipe = smeltRecipeFor(ctx.content, input.itemId);
  if (recipe === undefined) return state;
  const elapsed = furnace.progress + 1;
  const completed = elapsed >= SMELT_TICKS_PER_ITEM;
  const fuelTicks = furnace.fuelTicks - 1;
  let inventory = state.inventory;
  let nextInput: FurnaceInput | null = input;
  if (completed) {
    inventory = addItem(ctx.content, inventory, recipe.output, 1);
    const count = input.count - 1;
    nextInput = count > 0 ? { itemId: input.itemId, count } : null;
  }
  return { ...state, inventory, furnace: { input: nextInput, fuelTicks, progress: completed ? 0 : elapsed } };
}

const furnaceStage: CoreStage = {
  id: "core.furnace",
  applies: (action) => action.type === "time:advance" || action.type.startsWith("furnace:"),
  apply: (state, action, ctx) => {
    switch (action.type) {
      case "furnace:load-input":
        return loadInput(state, action.itemId, ctx);
      case "furnace:load-fuel":
        return loadFuel(state, action.itemId, ctx);
      case "time:advance":
        return advanceSmelt(state, ctx);
      default:
        return state;
    }
  },
};

export const furnaceStages: readonly CoreStage[] = [furnaceStage];
