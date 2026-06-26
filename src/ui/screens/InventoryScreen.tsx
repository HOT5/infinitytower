import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { Inventory } from "../components/Inventory";

export function InventoryScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  return (
    <Inventory
      inventory={state.mine.inventory}
      oreTypes={content.oreTypes}
      prices={state.market.prices}
    />
  );
}
