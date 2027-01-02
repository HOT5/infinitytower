import { useState } from "react";
import { InventoryScreen } from "./InventoryScreen";
import { SettingsScreen } from "./SettingsScreen";
import { useCoreKernel } from "./useCoreKernel";

export function CoreShell() {
  const state = useCoreKernel();
  const [view, setView] = useState<"settings" | "inventory">("settings");

  return (
    <div className="core-screen">
      <header className="bar">
        <span className="brand">Infinity Miner</span>
        <span className="era">Core rebuild · Stone Age</span>
        <nav className="core-nav" aria-label="Core screens">
          <button
            className={`button${view === "settings" ? " active" : ""}`}
            type="button"
            onClick={() => setView("settings")}
          >
            Settings
          </button>
          <button
            className={`button${view === "inventory" ? " active" : ""}`}
            type="button"
            onClick={() => setView("inventory")}
          >
            Inventory
          </button>
        </nav>
        <span className="muted clock">t+{String(state.ticks)}</span>
      </header>
      <main>{view === "settings" ? <SettingsScreen /> : <InventoryScreen />}</main>
    </div>
  );
}