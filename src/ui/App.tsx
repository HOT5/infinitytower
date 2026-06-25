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
import { content } from "../content";
import { ZERO } from "../lib/decimal";
import { formatInt } from "../lib/format";
import { fitScale, loadUISize, resolveUISizePreset, saveUISize, UI_SIZE_PRESETS } from "../lib/viewport";
import type { UISizePresetId } from "../lib/viewport";
import { store } from "../state/store";
import { Sidebar } from "./components/Sidebar";
import { EquipmentScreen } from "./screens/EquipmentScreen";
import { InventoryScreen } from "./screens/InventoryScreen";
import { MarketScreen } from "./screens/MarketScreen";
import { MineScreen } from "./screens/MineScreen";
import { ShopScreen } from "./screens/ShopScreen";

export type NavScreen = "mine" | "inventory" | "equipment" | "shop" | "market";


type GameDialog =
  | { kind: "confirm"; message: string; onOk: () => void }
  | { kind: "export"; code: string }
  | { kind: "import"; error?: string }
  | null;

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState<NavScreen>("mine");
  const [uiSize, setUiSize] = useState<UISizePresetId>(loadUISize);
  const [dialog, setDialog] = useState<GameDialog>(null);
  const gearRef = useRef<HTMLButtonElement>(null);
  const importRef = useRef<HTMLTextAreaElement>(null);

  // Start autosave + init Telegram WebApp on mount.
  useEffect(() => {
    const stop = store.start();
    window.Telegram?.WebApp.ready();
    window.Telegram?.WebApp.expand();
    return stop;
  }, []);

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
      store.dispatch({ type: "tick", nowMs: now });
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
    window.Telegram?.WebApp.onEvent("viewportChanged", apply);
    return () => {
      window.removeEventListener("resize", apply);
      window.Telegram?.WebApp.offEvent("viewportChanged", apply);
    };
  }, [uiSize]);

  const handleUiSizeChange = (id: UISizePresetId) => {
    setUiSize(id);
    saveUISize(id);
  };

  const handleReset = () => {
    setDialog({
      kind: "confirm",
      message: "Abandon the mine?\n\nYou'll lose all ore, credits, and upgrades. There's no going back.",
      onOk: () => {
        store.dispatch({ type: "reset" });
        setDialog(null);
        setSettingsOpen(false);
      },
    });
  };

  const handleExport = () => {
    setDialog({ kind: "export", code: store.exportSave() });
  };

  const handleImport = () => {
    setDialog({ kind: "import" });
  };

  const handleImportLoad = () => {
    const code = importRef.current?.value.trim() ?? "";
    if (!code) return;
    try {
      store.importSave(code);
      setDialog(null);
    } catch {
      setDialog({ kind: "import", error: "That save code could not be loaded." });
    }
  };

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
            <h1 className="top-bar__title">∞ Infinity Miner</h1>
            <span className="mine-tally" aria-label="Totals">
              <span className="mine-tally__chip mine-tally__chip--credits">
                {formatInt(state.mine.credits)} cr
              </span>
              {content.oreTypes.filter((ore) => (state.mine.inventory[ore.id] ?? ZERO).gt(0)).map((ore) => (
                <span key={ore.id} className="mine-tally__chip mine-tally__chip--ore">
                  {formatInt(state.mine.inventory[ore.id])} {ore.displayName.toLowerCase()}
                </span>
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

          <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />

          <div className="screen-area">
            {activeScreen === "mine" && <MineScreen />}
            {activeScreen === "inventory" && <InventoryScreen />}
            {activeScreen === "equipment" && <EquipmentScreen />}
            {activeScreen === "shop" && <ShopScreen />}
            {activeScreen === "market" && <MarketScreen />}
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
          {dialog && (
            <div
              className="settings-overlay"
              role="dialog"
              aria-modal="true"
              aria-label={dialog.kind === "confirm" ? "Confirm" : dialog.kind === "export" ? "Export save" : "Import save"}
              onClick={(e) => { if (e.target === e.currentTarget) setDialog(null); }}
            >
              <div className="settings-menu sketch-card">
                {dialog.kind === "confirm" && (
                  <>
                    <p className="settings-menu__title" style={{ whiteSpace: "pre-line" }}>{dialog.message}</p>
                    <button type="button" className="settings-menu__item settings-menu__item--danger sketch-btn" onClick={dialog.onOk}>Yes, reset</button>
                    <button type="button" className="settings-menu__close sketch-ghost" onClick={() => setDialog(null)}>Cancel</button>
                  </>
                )}
                {dialog.kind === "export" && (
                  <>
                    <h2 className="settings-menu__title">Export save</h2>
                    <textarea
                      className="save-code-area"
                      readOnly
                      value={dialog.code}
                      rows={4}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <button type="button" className="settings-menu__close sketch-ghost" onClick={() => setDialog(null)}>Close</button>
                  </>
                )}
                {dialog.kind === "import" && (
                  <>
                    <h2 className="settings-menu__title">Import save</h2>
                    <textarea ref={importRef} className="save-code-area" placeholder="Paste save code here…" rows={4} />
                    {dialog.error && <p className="save-code-error">{dialog.error}</p>}
                    <button type="button" className="settings-menu__item sketch-btn" onClick={handleImportLoad}>Load</button>
                    <button type="button" className="settings-menu__close sketch-ghost" onClick={() => setDialog(null)}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
