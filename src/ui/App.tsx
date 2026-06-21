/**
 * App shell — slim header (mine name + mini-tally + gear) wrapping the
 * MineScreen. The fixed 1280×720 viewport scaffolding + the SVG roughen
 * filter are preserved from the kept-verbatim styles.css contract.
 *
 * Removed (vs. legacy combat shell):
 *  - NavRail (MVP has one screen; the rail would just decorate)
 *  - ZoneBanner, SpiritStonesCounter (combat-only HUD)
 *  - `setInterval(tick, 1000)` (research §R8 — MVP has no idle accumulation;
 *    tick action stays for Tier 1 automation but App.tsx doesn't schedule it)
 *
 * Kept (rewired to the new store):
 *  - SettingsMenu reset / export / import — `store.dispatch({type:"reset"})`,
 *    `store.exportSave()`, `store.importSave()` are preserved in the new store
 *
 * SettingsMenu is intentionally NOT extracted into a separate component this
 * pivot — it's a small overlay used in exactly one place (Principle X rung
 * 3: a tiny inline JSX is shorter than a new file). If a future spec adds a
 * second consumer, extract then.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../content";
import { formatInt } from "../lib/format";
import { fitScale } from "../lib/viewport";
import { store } from "../state/store";
import { MineScreen } from "./screens/MineScreen";

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const gearRef = useRef<HTMLButtonElement>(null);

  // Start autosave once, on mount.
  useEffect(() => store.start(), []);

  // Fixed 1280×720 stage (feature 008, preserved): fit the stage to the window
  // before the first paint and on every resize. The CSS variable --stage-scale
  // is mutated directly — never React state — so live resize never interrupts
  // gameplay (FR-009 from feature 008).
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

  const handleReset = () => {
    if (window.confirm("Reset all progress? This cannot be undone.")) {
      store.dispatch({ type: "reset" });
      setSettingsOpen(false);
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

  const mine = content.mines.find((m) => m.id === state.mine.activeMineId);
  const mineName = mine?.displayName ?? "Mine";

  return (
    <div className="viewport-backdrop">
      <div className="stage">
        <main className="app-shell sketch-frame">
          {/* Hand-drawn "roughen" filter referenced by --sketch-filter. */}
          <svg className="sketch-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <filter id="roughen">
              <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
            </filter>
          </svg>

          {/* Landscape-only: non-blocking hint in portrait (feature 008 FR-025). */}
          <div className="rotate-hint" role="note">
            ↺ Rotate your device to landscape for the best view.
          </div>

          <header className="top-bar">
            <h1 className="top-bar__title">{mineName}</h1>
            <span className="mine-tally" aria-label="Totals">
              <span className="mine-tally__credits">
                {formatInt(state.mine.credits)} cr
              </span>
              <span className="mine-tally__sep">·</span>
              <span className="mine-tally__ore">
                {formatInt(state.mine.inventory.ore)} ore
              </span>
            </span>
            <div className="top-bar__actions">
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

          <MineScreen />

          {settingsOpen && (
            <div
              className="settings-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="Settings"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setSettingsOpen(false);
                  gearRef.current?.focus();
                }
              }}
            >
              <div className="settings-menu sketch-card">
                <h2 className="settings-menu__title">Settings</h2>
                <button
                  type="button"
                  className="settings-menu__item sketch-btn"
                  onClick={handleExport}
                >
                  Export save
                </button>
                <button
                  type="button"
                  className="settings-menu__item sketch-btn"
                  onClick={handleImport}
                >
                  Import save
                </button>
                <button
                  type="button"
                  className="settings-menu__item settings-menu__item--danger sketch-btn"
                  onClick={handleReset}
                >
                  Reset progress
                </button>
                <button
                  type="button"
                  className="settings-menu__close sketch-ghost"
                  onClick={() => {
                    setSettingsOpen(false);
                    gearRef.current?.focus();
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
