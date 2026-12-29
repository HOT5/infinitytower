import { ZERO } from "../lib/decimal";
import type { AmountMap } from "../content/steam";
import type { SteamState } from "./model";

export function subtractInputs(state: SteamState, inputs: AmountMap): SteamState {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(inputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).sub(qty) };
  }
  return { ...state, inventory };
}

export function addOutputs(state: SteamState, outputs: AmountMap): SteamState {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(outputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).add(qty) };
  }
  return { ...state, inventory };
}