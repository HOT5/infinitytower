import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { backpackUpgradeCost, backpackUpgradeLevel } from "../../engine/economy";
import { backpackUsed } from "../../engine/mining/backpack";
import type { BackpackUpgradeView } from "../components/Inventory";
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

  return (
    <Inventory
      inventory={state.mine.inventory}
      oreTypes={content.oreTypes}
      prices={state.market.prices}
      used={backpackUsed(state.mine.inventory)}
      capacity={state.mine.backpackCapacity}
      upgradeViews={upgradeViews}
      onBuyUpgrade={(id) => store.dispatch({ type: "buyBackpackUpgrade", upgradeId: id })}
    />
  );
}