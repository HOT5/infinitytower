/** EquipmentScreen — dedicated pickaxe upgrade view (014-ui-nav-redesign US4). */
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ToolPanel } from "../components/ToolPanel";

export function EquipmentScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const activeMine = content.mines.find((m) => m.id === state.mine.activeMineId);
  return (
    <>
      <ToolPanel
        pickaxes={content.pickaxes}
        equippedPickaxeId={state.mine.equippedPickaxeId}
        credits={state.mine.credits}
        onBuy={() => store.dispatch({ type: "buyUpgrade" })}
      />
      {activeMine && (
        <p className="equipment-screen__mine-band">
          Active mine band: tiers {activeMine.tierBand.minPickaxeTier}–{activeMine.tierBand.maxPickaxeTier}
        </p>
      )}
    </>
  );
}
