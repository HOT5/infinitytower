import { useEffect } from "react";
import { useSyncExternalStore } from "react";
import { store } from "../state/store";
import { CharacterPanel } from "./components/CharacterPanel";
import { CombatView } from "./components/CombatView";
import { SpiritStonesCounter } from "./components/SpiritStonesCounter";
import { TowerMap } from "./components/TowerMap";

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);

  // Start autosave once, on mount.
  useEffect(() => store.start(), []);

  const handleReset = () => {
    if (window.confirm("Reset all progress? This cannot be undone.")) {
      store.dispatch({ type: "reset" });
    }
  };

  const handleExport = () => {
    window.prompt("Copy your save code:", store.exportSave());
  };

  const handleImport = () => {
    const code = window.prompt("Paste a save code to load:");
    if (!code) return;
    try {
      store.importSave(code);
    } catch {
      window.alert("That save code could not be loaded.");
    }
  };

  return (
    <main className="app sketch-frame">
      {/* Hand-drawn "roughen" filter (referenced by --sketch-filter). Progressive
          enhancement: if unsupported, surfaces fall back to the CSS blob border. */}
      <svg
        className="sketch-defs"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <filter id="roughen">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012"
            numOctaves="2"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
        </filter>
      </svg>

      <header className="app__top">
        <h1 className="app__title">Infinity Tower</h1>
        <SpiritStonesCounter stones={state.spiritStones} />
      </header>

      <div className="app__layout">
        <CharacterPanel
          state={state}
          onAllocate={(attr) => store.dispatch({ type: "allocate", attr })}
          onAutoAllocate={() => store.dispatch({ type: "autoAllocate" })}
        />
        <CombatView state={state} onPunch={() => store.dispatch({ type: "punch" })} />
        <TowerMap
          state={state}
          onSelectZone={(floorIndex, zoneIndex) =>
            store.dispatch({ type: "selectZone", floorIndex, zoneIndex })
          }
          onAscend={() => store.dispatch({ type: "ascend" })}
        />
      </div>

      <footer className="app__footer">
        <button type="button" className="ghost-btn" onClick={handleExport}>
          Export
        </button>
        <button type="button" className="ghost-btn" onClick={handleImport}>
          Import
        </button>
        <button type="button" className="ghost-btn ghost-btn--danger" onClick={handleReset}>
          Reset
        </button>
      </footer>
    </main>
  );
}
