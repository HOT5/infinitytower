import { d } from "../lib/decimal";
import type { ContentCatalog, CoreStage, ItemDef } from "./contracts";
import type { ItemStack } from "./state";

export const INVENTORY_SLOTS = 36;

export function itemDef(content: ContentCatalog, itemId: string): ItemDef | undefined {
  return content.items.find((item) => item.id === itemId);
}

function isStackable(def: ItemDef): boolean {
  return def.stackSize > 1 && def.durability === undefined;
}

function countOf(stack: ItemStack): number {
  return d(stack.count).toNumber();
}

export function addItem(
  content: ContentCatalog,
  inventory: ItemStack[],
  itemId: string,
  count: number,
): ItemStack[] {
  const def = itemDef(content, itemId);
  if (def === undefined || count <= 0) return inventory;
  let remaining = count;
  const next = inventory.map((stack) => ({ ...stack }));
  if (isStackable(def)) {
    for (const stack of next) {
      if (remaining <= 0) break;
      if (stack.itemId !== itemId) continue;
      const current = countOf(stack);
      const room = def.stackSize - current;
      if (room <= 0) continue;
      const moved = Math.min(room, remaining);
      stack.count = String(current + moved);
      remaining -= moved;
    }
  }
  while (remaining > 0 && next.length < INVENTORY_SLOTS) {
    const size = Math.min(def.stackSize, remaining);
    const stack: ItemStack = { itemId, count: String(size) };
    if (def.durability !== undefined) stack.durability = String(def.durability);
    next.push(stack);
    remaining -= size;
  }
  return next;
}

export function removeItem(inventory: ItemStack[], itemId: string, count: number): ItemStack[] {
  if (count <= 0) return inventory;
  let remaining = count;
  const next: ItemStack[] = [];
  for (const stack of inventory) {
    if (stack.itemId === itemId && remaining > 0) {
      const current = countOf(stack);
      const removed = Math.min(current, remaining);
      remaining -= removed;
      if (current - removed > 0) next.push({ ...stack, count: String(current - removed) });
    } else {
      next.push(stack);
    }
  }
  return next;
}

export function splitStack(inventory: ItemStack[], slot: number, count: number): ItemStack[] {
  if (slot < 0 || slot >= inventory.length || count <= 0 || inventory.length >= INVENTORY_SLOTS) {
    return inventory;
  }
  const stack = inventory[slot];
  if (stack === undefined) return inventory;
  const current = countOf(stack);
  const moved = Math.min(count, current - 1);
  if (moved <= 0) return inventory;
  const next = [...inventory];
  next[slot] = { ...stack, count: String(current - moved) };
  next.push({ ...stack, count: String(moved) });
  return next;
}

export function moveStack(
  content: ContentCatalog,
  inventory: ItemStack[],
  from: number,
  to: number,
): ItemStack[] {
  if (from === to || from < 0 || from >= inventory.length) return inventory;
  const moving = inventory[from];
  if (moving === undefined) return inventory;
  if (to === inventory.length) {
    const next = inventory.filter((_, index) => index !== from);
    next.push(moving);
    return next;
  }
  if (to < 0 || to >= inventory.length) return inventory;
  const target = inventory[to];
  if (target === undefined) return inventory;
  const def = itemDef(content, moving.itemId);
  const mergeable = def !== undefined && isStackable(def) && target.itemId === moving.itemId;
  if (!mergeable) {
    const next = [...inventory];
    next[from] = target;
    next[to] = moving;
    return next;
  }
  const current = countOf(target);
  const incoming = countOf(moving);
  const moved = Math.min(def.stackSize - current, incoming);
  if (moved <= 0) {
    const next = [...inventory];
    next[from] = target;
    next[to] = moving;
    return next;
  }
  const next = [...inventory];
  next[to] = { ...target, count: String(current + moved) };
  const rest = incoming - moved;
  if (rest <= 0) return next.filter((_, index) => index !== from);
  next[from] = { ...moving, count: String(rest) };
  return next;
}

const inventoryStage: CoreStage = {
  id: "core.inventory",
  applies: (action) => action.type.startsWith("inventory:"),
  apply: (state, action, ctx) => {
    switch (action.type) {
      case "inventory:add":
        return { ...state, inventory: addItem(ctx.content, state.inventory, action.itemId, action.count) };
      case "inventory:remove":
        return { ...state, inventory: removeItem(state.inventory, action.itemId, action.count) };
      case "inventory:split":
        return { ...state, inventory: splitStack(state.inventory, action.slot, action.count) };
      case "inventory:move":
        return { ...state, inventory: moveStack(ctx.content, state.inventory, action.from, action.to) };
      default:
        return state;
    }
  },
};

export const inventoryStages: readonly CoreStage[] = [inventoryStage];