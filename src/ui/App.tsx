import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content } from "../content";
import { clickValue, essencePerSecond } from "../engine/economy";
import { formatDecimal } from "../lib/format";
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

  // Transient hand-drawn "+N" floats on click (US3, presentation-only).
  const [floats, setFloats] = useState<{ id: number; text: string }[]>([]);
  const floatId = useRef(0);

  const handleTowerClick = () => {
    const gain = clickValue(state, content);
    store.dispatch({ type: "click" });
    const id = floatId.current++;
    setFloats((prev) => [...prev, { id, text: `+${formatDecimal(gain)}` }]);
  };

  const removeFloat = (id: number) =>
    setFloats((prev) => prev.filter((f) => f.id !== id));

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
      <h1 className="app__title">Infinity Tower</h1>
      <EssenceCounter essence={state.essence} perSecond={perSecond} />
      <div className="tower-wrap">
        <ClickTower onClick={handleTowerClick} />
        {floats.map((f) => (
          <span
            key={f.id}
            className="essence-float"
            aria-hidden="true"
            onAnimationEnd={() => removeFloat(f.id)}
          >
            {f.text}
          </span>
        ))}
      </div>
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
