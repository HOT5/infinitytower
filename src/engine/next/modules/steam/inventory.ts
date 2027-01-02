import { ZERO } from "../../decimal";
import type { ModuleContext, ModuleTransition } from "../../registry";
import { creditStock, debitStock, validStockState, type StockResult } from "../stock/stock";
import type { StockState } from "../stock/model";
import type { SteamState } from "./model";

export interface InventoryUpdate {
  state: SteamState;
  stock: StockState | null;
  blockReason: string | null;
}

export function updateInventory(
  state: SteamState,
  context: ModuleContext,
  operations: readonly ((stock: StockState) => StockResult)[],
): InventoryUpdate {
  const hasStock = context.modules.stock !== undefined;
  let stock: StockState;
  if (hasStock) {
    stock = context.modules.stock as StockState;
  } else {
    stock = { inventory: state.inventory, reserved: {} };
  }
  if (!validStockState(stock)) return { state, stock: null, blockReason: "invalid-command" };
  for (const operation of operations) {
    const result = operation(stock);
    if (result.blockReason !== null) return { state, stock: null, blockReason: result.blockReason };
    stock = result.state;
  }
  return {
    state: { ...state, inventory: { ...state.inventory, ...stock.inventory } },
    stock: hasStock ? stock : null,
    blockReason: null,
  };
}

export function transition(
  state: SteamState,
  update: InventoryUpdate | null = null,
  facts: string[] = [],
): ModuleTransition {
  return {
    state,
    patches: update === null || update === undefined || update.stock === null ? undefined : { stock: update.stock },
    blockReason: null,
    facts,
  };
}

export function blocked(state: SteamState, blockReason: string): ModuleTransition {
  return { state, blockReason, facts: [] };
}

export function synchronizeInventory(
  before: SteamState,
  after: SteamState,
  context: ModuleContext,
): InventoryUpdate {
  if (context.modules.stock === undefined) {
    return { state: after, stock: null, blockReason: null };
  }
  const operations: ((stock: StockState) => StockResult)[] = [];
  const resourceIds = new Set([...Object.keys(before.inventory), ...Object.keys(after.inventory)]);
  for (const resourceId of resourceIds) {
    const prior = before.inventory[resourceId] ?? ZERO;
    const next = after.inventory[resourceId] ?? ZERO;
    if (next.gt(prior)) {
      operations.push((stock) => creditStock(stock, { [resourceId]: next.sub(prior) }));
    } else if (next.lt(prior)) {
      operations.push((stock) => debitStock(stock, { [resourceId]: prior.sub(next) }));
    }
  }
  return updateInventory(after, context, operations);
}
