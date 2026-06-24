/** EquipmentScreen — dedicated pickaxe upgrade view (014-ui-nav-redesign US4). */
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ToolPanel } from "../components/ToolPanel";

export function EquipmentScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  return (
    <ToolPanel
      pickaxes={content.pickaxes}
      equippedPickaxeId={state.mine.equippedPickaxeId}
      credits={state.mine.credits}
      onBuy={() => store.dispatch({ type: "buyUpgrade" })}
    />
  );
}
