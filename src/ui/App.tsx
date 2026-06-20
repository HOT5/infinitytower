import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { store } from "../state/store";
import { fitScale } from "../lib/viewport";
import { NavRail } from "./components/NavRail";
import { SettingsMenu } from "./components/SettingsMenu";
import { SpiritStonesCounter } from "./components/SpiritStonesCounter";
import { ZoneBanner } from "./components/ZoneBanner";
import { HomeScreen } from "./screens/HomeScreen";
import { TowerScreen } from "./screens/TowerScreen";
import { StatsScreen } from "./screens/StatsScreen";
import { SkillsScreen } from "./screens/SkillsScreen";
import type { Screen } from "./screens/types";

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [screen, setScreen] = useState<Screen>("home");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const gearRef = useRef<HTMLButtonElement>(null);

  // Start autosave once, on mount.
  useEffect(() => store.start(), []);

  // Fixed 1280×720 stage (feature 008): fit the stage to the window before the
  // first paint and on every resize. ponytail: only the --stage-scale CSS
  // variable is mutated — never React/store state — so live resize during a
  // fight never interrupts gameplay (FR-009).
  useLayoutEffect(() => {
    const apply = () =>
      document.documentElement.style.setProperty(
        "--stage-scale",
        String(fitScale(window.innerWidth, window.innerHeight)),
      );
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  // Skills level passively off allocated tokens; settle once a second so levels and the stats
  // they grant tick up live without needing a user action.
  useEffect(() => {
    const id = setInterval(() => store.dispatch({ type: "tick" }), 1000);
    return () => clearInterval(id);
  }, []);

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
    <div className="viewport-backdrop">
      <div className="stage">
        <main className="app-shell sketch-frame">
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

      {/* Landscape-only: a non-blocking hint in portrait (FR-025). */}
      <div className="rotate-hint" role="note">
        ↺ Rotate your device to landscape for the best view.
      </div>

      <header className="top-bar">
        <h1 className="top-bar__title">Infinity Tower</h1>
        <ZoneBanner state={state} />
        <div className="top-bar__actions">
          <SpiritStonesCounter stones={state.spiritStones} />
          <button
            ref={gearRef}
            type="button"
            className="gear-btn sketch-btn"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            <span className="gear-btn__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path
                  d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        </div>
      </header>

      <div className="shell-body">
        <NavRail active={screen} onNavigate={setScreen} />

        <section className="screen-area">
          {screen === "home" && (
            <HomeScreen
              state={state}
              onPunch={() => store.dispatch({ type: "punch" })}
            />
          )}
          {screen === "tower" && (
            <TowerScreen
              state={state}
              onSelectZone={(floorIndex, zoneIndex) =>
                store.dispatch({ type: "selectZone", floorIndex, zoneIndex })
              }
              onAscend={() => store.dispatch({ type: "ascend" })}
            />
          )}
          {screen === "skills" && (
            <SkillsScreen
              state={state}
              onAllocate={(skillId) => store.dispatch({ type: "allocateToken", skillId })}
              onRemove={(skillId) => store.dispatch({ type: "removeToken", skillId })}
            />
          )}
          {screen === "stats" && (
            <StatsScreen
              state={state}
              onAllocate={(attr) => store.dispatch({ type: "allocate", attr })}
              onAutoAllocate={() => store.dispatch({ type: "autoAllocate" })}
            />
          )}
        </section>
      </div>

      {settingsOpen && (
        <SettingsMenu
          returnFocusRef={gearRef}
          onClose={() => setSettingsOpen(false)}
          onExport={handleExport}
          onImport={handleImport}
          onReset={handleReset}
        />
      )}
        </main>
      </div>
    </div>
  );
}
