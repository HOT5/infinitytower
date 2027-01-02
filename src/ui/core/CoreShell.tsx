import { useState } from "react";
import { CraftingScreen } from "./CraftingScreen";
import { InventoryScreen } from "./InventoryScreen";
import { MiningScreen } from "./MiningScreen";
import { SettingsScreen } from "./SettingsScreen";
import { useCoreKernel } from "./useCoreKernel";

type CoreView = "settings" | "inventory" | "mining" | "crafting";

export function CoreShell() {
  const state = useCoreKernel();
  const [view, setView] = useState<CoreView>("settings");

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
          <button
            className={`button${view === "mining" ? " active" : ""}`}
            type="button"
            onClick={() => setView("mining")}
          >
            Mining
          </button>
          <button
            className={`button${view === "crafting" ? " active" : ""}`}
            type="button"
            onClick={() => setView("crafting")}
          >
            Crafting
          </button>
        </nav>
        <span className="muted clock">t+{String(state.ticks)}</span>
      </header>
      <main>
        {view === "settings" ? (
          <SettingsScreen />
        ) : view === "inventory" ? (
          <InventoryScreen />
        ) : view === "mining" ? (
          <MiningScreen />
        ) : (
          <CraftingScreen />
        )}
      </main>
    </div>
  );
}