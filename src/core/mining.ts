import type { ContentCatalog, CoreStage, ItemDef } from "./contracts";
import { addItem, itemDef } from "./inventory";
import type { ItemStack, MineNodeState } from "./state";

export interface EquippedTool {
  slot: number;
  def: ItemDef;
  tier: number;
}

export function equippedPickaxe(
  content: ContentCatalog,
  inventory: ItemStack[],
): EquippedTool | undefined {
  let best: EquippedTool | undefined;
  for (let slot = 0; slot < inventory.length; slot += 1) {
    const stack = inventory[slot];
    if (stack === undefined) continue;
    const def = itemDef(content, stack.itemId);
    if (def === undefined) continue;
    const tier = def.tier;
    if (tier === undefined) continue;
    if (best === undefined || tier > best.tier) best = { slot, def, tier };
  }
  return best;
}

const miningStage: CoreStage = {
  id: "core.mining",
  applies: (action) => action.type === "mine:block",
  apply: (state, action, ctx) => {
    if (action.type !== "mine:block") return state;
    const block = ctx.content.blocks.find((entry) => entry.id === action.blockId);
    if (block === undefined) return state;
    const tool = equippedPickaxe(ctx.content, state.inventory);
    const tier = tool?.tier ?? 0;
    if (tier < block.requiredTier) return state;
    const progress = (state.nodes?.[block.id]?.progress ?? 0) + 1;
    if (progress < block.hardness) {
      const nodes: Record<string, MineNodeState> = { ...state.nodes, [block.id]: { progress } };
      return { ...state, nodes };
    }
    let inventory = state.inventory;
    for (const entry of block.drops) {
      const roll = ctx.rng.next();
      const count = entry.min + Math.floor(roll * (entry.max - entry.min + 1));
      inventory = addItem(ctx.content, inventory, entry.item, count);
    }
    const nodes: Record<string, MineNodeState> = { ...state.nodes, [block.id]: { progress: 0 } };
    if (tool === undefined) return { ...state, inventory, nodes };
    const stack = inventory[tool.slot];
    if (stack === undefined) return { ...state, inventory, nodes };
    const current = Number(stack.durability ?? String(tool.def.durability ?? 0));
    const remaining = current - 1;
    if (remaining > 0) {
      inventory = inventory.map((entry, index) =>
        index === tool.slot ? { ...entry, durability: String(remaining) } : entry,
      );
    } else {
      inventory = inventory.filter((_, index) => index !== tool.slot);
    }
    return { ...state, inventory, nodes };
  },
};

export const miningStages: readonly CoreStage[] = [miningStage];