import { useEffect, useSyncExternalStore } from "react";
import { content } from "../content";
import { essencePerSecond } from "../engine/economy";
import { store } from "../state/store";
import { ClickTower } from "./components/ClickTower";
import { EssenceCounter } from "./components/EssenceCounter";
import { FloorList } from "./components/FloorList";
import { SkillList } from "./components/SkillList";

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);

  // Start the simulation loop + autosave once, on mount.
  useEffect(() => store.start(), []);

  const perSecond = essencePerSecond(state, content);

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
    <main className="app">
      <h1 className="app__title">Infinity Tower</h1>
      <EssenceCounter essence={state.essence} perSecond={perSecond} />
      <ClickTower onClick={() => store.dispatch({ type: "click" })} />
      <FloorList state={state} onBuy={(id) => store.dispatch({ type: "buy", id })} />
      <SkillList state={state} onUnlock={(id) => store.dispatch({ type: "unlock", id })} />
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
