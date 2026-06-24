/**
 * App shell — slim header (mine name + per-channel mini-tally + gear) wrapping
 * the MineScreen. The fixed 1280×720 viewport scaffolding + the SVG roughen
 * filter are preserved from the kept-verbatim styles.css contract.
 *
 * Header mini-tally widened in 013 from `{credits} cr · {ore} ore` (2 chips)
 * to `{credits} cr · {n} cu · {n} tn · {n} fe` (4 chips). Short two-letter
 * suffix per channel keeps the line glanceable. The `iron-ore → fe` mapping
 * is hardcoded for MVP — a future spec adding a fourth channel will need a
 * `shortCode` field on OreType (YAGNI for this spec).
 *
 * Removed (vs. legacy combat shell):
 *  - NavRail (MVP has one screen)
 *  - ZoneBanner, SpiritStonesCounter (combat-only HUD)
 *  - `setInterval(tick, 1000)` (research §R8 — MVP has no idle accumulation)
 *
 * SettingsMenu is intentionally inline (Principle X rung 3 — small overlay
 * used in exactly one place). Extract when a second consumer appears.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { Fragment } from "react";
import { content } from "../content";
import { formatInt } from "../lib/format";
import { fitScale, loadUISize, resolveUISizePreset, saveUISize, UI_SIZE_PRESETS } from "../lib/viewport";
import type { UISizePresetId } from "../lib/viewport";
import { store } from "../state/store";
import { Sidebar } from "./components/Sidebar";
import { EquipmentScreen } from "./screens/EquipmentScreen";
import { InventoryScreen } from "./screens/InventoryScreen";
import { MarketScreen } from "./screens/MarketScreen";
import { MineScreen } from "./screens/MineScreen";

export type NavScreen = "mine" | "inventory" | "equipment" | "market";

/** Short 2-letter chip suffix per authored ore id (MVP hardcoded; YAGNI). */
function oreShortCode(id: string): string {
  return id === "iron-ore" ? "fe" : id.slice(0, 2);
}

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState<NavScreen>("mine");
  const [uiSize, setUiSize] = useState<UISizePresetId>(loadUISize);
  const gearRef = useRef<HTMLButtonElement>(null);

  // Start autosave once, on mount.
  useEffect(() => store.start(), []);

  // Background market tick — keeps market ticking regardless of active screen (FR-016).
  // ponytail: rAF loop in App rather than lifting to store; remove if store grows a scheduler.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = store.getState();
      const now = Date.now();
      if (s.market.lastTickMs + content.marketTuning.tickIntervalMs <= now) {
        store.dispatch({ type: "settleMarket", nowMs: now });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Fixed 1280×720 stage (feature 008) scaled by the chosen UI size factor
  // (feature 017). The CSS variable --stage-scale is mutated directly — never
  // React state — so live resize never interrupts gameplay (FR-009 from 008).
  // Re-runs when uiSize changes so the new factor applies immediately, and on
  // first paint so a persisted non-default size is active with no flash (FR-008).
  useLayoutEffect(() => {
    const factor = resolveUISizePreset(uiSize).factor;
    const apply = () =>
      document.documentElement.style.setProperty(
        "--stage-scale",
        String(fitScale(window.innerWidth, window.innerHeight, factor)),
      );
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [uiSize]);

  const handleUiSizeChange = (id: UISizePresetId) => {
    setUiSize(id);
    saveUISize(id);
  };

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

  const mine = content.mines.find((m) => m.id === state.mine.activeShaftId);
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
              {content.oreTypes.map((ore) => (
                <Fragment key={ore.id}>
                  <span className="mine-tally__sep">·</span>
                  <span className={`mine-tally__ore mine-tally__ore--${ore.id}`}>
                    {formatInt(state.mine.inventory[ore.id])} {oreShortCode(ore.id)}
                  </span>
                </Fragment>
              ))}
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

          <div className="shell-body">
            <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />
            <div className="screen-area">
              {activeScreen === "mine" && <MineScreen />}
              {activeScreen === "inventory" && <InventoryScreen />}
              {activeScreen === "equipment" && <EquipmentScreen />}
              {activeScreen === "market" && <MarketScreen />}
            </div>
          </div>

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
                {/* UI-size control (feature 017, US1). Presentation-only: a
                    native radiogroup that drives the --stage-scale factor via
                    React state — it dispatches no gameplay Action and never
                    touches the store or the market countdown (FR-002/006). */}
                <fieldset className="ui-size-control">
                  <legend className="ui-size-control__legend">UI size</legend>
                  <div className="ui-size-control__options">
                    {UI_SIZE_PRESETS.map((preset) => {
                      const checked = preset.id === uiSize;
                      return (
                        <label
                          key={preset.id}
                          className={`ui-size-option${checked ? " ui-size-option--active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="ui-size"
                            className="ui-size-option__input"
                            value={preset.id}
                            checked={checked}
                            onChange={() => handleUiSizeChange(preset.id)}
                          />
                          <span className="ui-size-option__label">
                            {preset.label} ({preset.width}×{preset.height})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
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
