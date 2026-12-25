import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../content";
import { formatInt } from "../lib/format";
import { fitScale, loadUISize, resolveUISizePreset, saveUISize, UI_SIZE_PRESETS } from "../lib/viewport";
import type { UISizePresetId } from "../lib/viewport";
import { powerMadePerSec } from "../engine/power";
import { store } from "../state/store";
import { MineScreen } from "./screens/MineScreen";
import { SteamMvpScreen } from "./screens/SteamMvpScreen";

type GameDialog =
  | { kind: "confirm"; message: string; onOk: () => void }
  | { kind: "export"; code: string }
  | { kind: "import"; error?: string }
  | null;

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const steamRuntime = useSyncExternalStore(store.subscribe, store.getSteam);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uiSize, setUiSize] = useState<UISizePresetId>(loadUISize);
  const [dialog, setDialog] = useState<GameDialog>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const gearRef = useRef<HTMLButtonElement>(null);
  const importRef = useRef<HTMLTextAreaElement>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [dialog]);

  useEffect(() => {
    stopRef.current = store.start();
    return () => {
      stopRef.current?.();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      store.dispatch({ type: "tick", nowMs: Date.now() });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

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
    setDialog({
      kind: "confirm",
      message: "Reset progress?\n\nYou'll lose all coal and upgrades. There's no going back.",
      onOk: () => {
        store.dispatch({ type: "reset" });
        setDialog(null);
        setSettingsOpen(false);
      },
    });
  };

  const handleExport = () => {
    setCopied(false);
    setDialog({ kind: "export", code: store.exportSave() });
  };
  const handleImport = () => setDialog({ kind: "import" });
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

  const coal = state.mine.inventory[content.tuning.tapYield.oreId] ?? content.tuning.starterCoalGrant.qty;
  const coalName = content.oreTypes.find((o) => o.id === content.tuning.tapYield.oreId)?.displayName ?? "Coal";

  return (
    <div className="viewport-backdrop">
      <div className="stage">
        <main className="app-shell">
          {steamRuntime.cohort !== "steam" && (
          <header className="top-bar">
            <span className="brand-mark" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path d="M3 7c5-3.4 13-3.4 18 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M11 6 17 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </span>
            <span className="brand-title">Infinity Miner</span>
            <div className="wallet-chips" aria-label="Resources">
              <span className="wallet-chip">
                <span className="wallet-chip__label">{coalName}</span>
                <span className="wallet-chip__value">{formatInt(coal)}</span>
              </span>
              <span className="wallet-chip">
                <span className="wallet-chip__label">Science</span>
                <span className="wallet-chip__value">{formatInt(state.mine.power.science)}</span>
              </span>
              <span className="wallet-chip">
                <span className="wallet-chip__label">Power made/s</span>
                <span className="wallet-chip__value">{formatInt(powerMadePerSec(state, content))}</span>
              </span>
            </div>
            <button
              ref={gearRef}
              type="button"
              className={`gear-btn${settingsOpen ? " gear-btn--open" : ""}`}
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              aria-label="Settings"
              onClick={() => setSettingsOpen((v) => !v)}
            >
              <span className="gear-btn__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" strokeLinecap="round" />                </svg>
              </span>
            </button>
          </header>
          )}
          <div className={steamRuntime.cohort === "steam" ? "screen-area screen-area--steam" : "screen-area"}>
            {steamRuntime.cohort === "steam" ? <SteamMvpScreen /> : <MineScreen />}
          </div>
          <div
            className={`settings-overlay${settingsOpen ? " settings-overlay--open" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            aria-hidden={!settingsOpen}
            onClick={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false); }}
          >
            <div className="settings-menu sketch-card">
              <h2 className="settings-menu__title">Settings</h2>
              <fieldset className="ui-size-control">
                <legend className="ui-size-control__legend">UI size</legend>
                <div className="ui-size-control__options">
                  {UI_SIZE_PRESETS.map((preset) => (
                    <label key={preset.id} className={`ui-size-option${uiSize === preset.id ? " ui-size-option--active" : ""}`}>
                      <input type="radio" name="ui-size" className="ui-size-option__input" value={preset.id} checked={uiSize === preset.id} onChange={() => handleUiSizeChange(preset.id)} />
                      <span className="ui-size-option__label">{preset.label} ({preset.width}x{preset.height})</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="button" className="settings-menu__item sketch-btn" onClick={handleExport}>Export save</button>
              <button type="button" className="settings-menu__item sketch-btn" onClick={handleImport}>Import save</button>
              <button type="button" className="settings-menu__item settings-menu__item--danger sketch-btn" onClick={handleReset}>Reset progress</button>
              <button type="button" className="settings-menu__close sketch-ghost" onClick={() => { setSettingsOpen(false); gearRef.current?.focus(); }}>Close</button>
            </div>
          </div>
          {dialog && (
            <div className="settings-overlay settings-overlay--open" role="dialog" aria-modal="true" aria-label="Dialog" onClick={(e) => { if (e.target === e.currentTarget) setDialog(null); }}>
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
                    <textarea className="save-code-area" aria-label="Save code" readOnly value={dialog.code} rows={4} onFocus={(e) => e.currentTarget.select()} />
                    <button type="button" className="settings-menu__item sketch-btn" onClick={() => { void navigator.clipboard.writeText(dialog.code).then(() => { setCopied(true); copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500); }); }}>{copied ? "Copied" : "Copy"}</button>
                    <button type="button" className="settings-menu__close sketch-ghost" onClick={() => setDialog(null)}>Close</button>
                  </>
                )}
                {dialog.kind === "import" && (
                  <>
                    <h2 className="settings-menu__title">Import save</h2>
                    <textarea ref={importRef} className="save-code-area" placeholder="Paste save code here..." rows={4} />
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
