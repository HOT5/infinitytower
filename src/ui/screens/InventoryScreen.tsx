import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { backpackUpgradeCost, backpackUpgradeLevel } from "../../engine/economy";
import { backpackUsed } from "../../engine/mining/backpack";
import { effectiveBackpackCapacity } from "../../engine/autoMiner";
import { ZERO } from "../../lib/decimal";
import type { BackpackUpgradeView, RobotBackpackView } from "../components/Inventory";
import { Inventory } from "../components/Inventory";

export function InventoryScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const upgradeViews: BackpackUpgradeView[] = content.backpackUpgrades.map((u) => {
    const level = backpackUpgradeLevel(state, content, u.id);
    const cost = backpackUpgradeCost(content, u.id, level);
    return {
      id: u.id,
      displayName: u.displayName,
      level,
      maxLevel: u.maxLevel,
      cost,
      affordable: state.mine.credits.gte(cost) && level < u.maxLevel,
    };
  });

  // Each owned robot's backpack (024 owner request): derived via engine helpers only.
  const robotViews: RobotBackpackView[] = state.mine.ownedMiners.flatMap((miner) => {
    const tier = content.autoMiners.find((t) => t.id === miner.tierId);
    if (!tier) return [];
    const carried = content.oreTypes
      .map((ore) => ({
        oreId: ore.id,
        displayName: ore.displayName,
        amount: miner.inventory[ore.id] ?? ZERO,
      }))
      .filter((c) => c.amount.gt(0));
    return [
      {
        tierId: miner.tierId,
        displayName: tier.displayName,
        used: backpackUsed(miner.inventory),
        capacity: effectiveBackpackCapacity(miner, tier),
        assigned: miner.assignedShaftId !== null,
        carried,
      },
    ];
  });

  // 031: held bars for the inventory strip — content-driven, pre-filtered to
  // held > 0 (FR-001); backpack used/capacity stay ore-only (FR-002).
  const heldBars = state.mine.bars ?? {};
  const barViews = content.bars
    .map((bar) => ({ id: bar.id, displayName: bar.displayName, amount: heldBars[bar.id] ?? ZERO }))
    .filter((b) => b.amount.gt(0));

  return (
    <Inventory
      inventory={state.mine.inventory}
      oreTypes={content.oreTypes}
      prices={state.market.prices}
      bars={barViews}
      used={backpackUsed(state.mine.inventory)}
      capacity={state.mine.backpackCapacity}
      upgradeViews={upgradeViews}
      onBuyUpgrade={(id) => store.dispatch({ type: "buyBackpackUpgrade", upgradeId: id })}
      robotViews={robotViews}
    />
  );
}