import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../content";
import { ZERO } from "../lib/decimal";
import { formatDecimal, formatInt } from "../lib/format";
import { fitScale, loadUISize, resolveUISizePreset, saveUISize, UI_SIZE_PRESETS } from "../lib/viewport";
import type { UISizePresetId } from "../lib/viewport";
import { store } from "../state/store";
import { ADMIN_ENABLED } from "../lib/admin";
import { CoinIcon } from "./components/icons";
import { fetchCloudSave } from "../lib/cloudSave";
import { SAVE_KEY } from "../engine/save/schema";
import { AdminScreen } from "./screens/AdminScreen";
import { EquipmentScreen } from "./screens/EquipmentScreen";
import { InventoryScreen } from "./screens/InventoryScreen";
import { MarketScreen } from "./screens/MarketScreen";
import { MineScreen } from "./screens/MineScreen";
import { FurnaceScreen } from "./screens/FurnaceScreen";
import { ResearchScreen } from "./screens/ResearchScreen";
import { ShopScreen } from "./screens/ShopScreen";
import { PrestigeScreen } from "./screens/PrestigeScreen";
import { xpProgress } from "../engine/mining/xp";
import { xpFillPercent } from "../lib/format";

export type NavScreen = "mine" | "inventory" | "equipment" | "shop" | "market";

// "furnace" (029) / "research" (030) / "prestige" (057) are local widenings,
// same precedent as "admin" below: local widenings never touch the exported
// NavScreen union.
type AppScreen = NavScreen | "furnace" | "research" | "prestige";

const NAV_ENTRIES: Array<{ screen: AppScreen; label: string }> = [
  { screen: "mine",      label: "Mine"      },
  { screen: "inventory", label: "Inventory" },
  { screen: "equipment", label: "Equipment" },
  { screen: "shop",      label: "Store"     },
  { screen: "market",    label: "Market"    },
  { screen: "furnace",   label: "Furnace"   },
  { screen: "research",  label: "Research"  },
  { screen: "prestige",  label: "Prestige"  },
];

type GameDialog =
  | { kind: "confirm"; message: string; onOk: () => void }
  | { kind: "export"; code: string }
  | { kind: "import"; error?: string }
  | null;

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // "admin" is a dev-only screen (src/lib/admin.ts gate): never a nav pill,
  // opened from the Settings entry. Local widening keeps the exported
  // NavScreen union untouched.
  const [activeScreen, setActiveScreen] = useState<AppScreen | "admin">("mine");
  const [adminReturnTo, setAdminReturnTo] = useState<AppScreen>("mine");
  const [uiSize, setUiSize] = useState<UISizePresetId>(loadUISize);
  const [dialog, setDialog] = useState<GameDialog>(null);
  // 043 (F-10): transient export-dialog Copy feedback — truthful by
  // construction (the label swaps only inside writeText().then()).
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const [tgId, setTgId] = useState<number | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [lastSyncedMs, setLastSyncedMs] = useState<number | null>(null);
  const gearRef = useRef<HTMLButtonElement>(null);
  const importRef = useRef<HTMLTextAreaElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dialogReturnRef = useRef<HTMLElement | null>(null);
  const layersRef = useRef({ settingsOpen: false, dialogOpen: false });

  // 043 (F-10): the Copy feedback timer belongs to one dialog showing —
  // clearing it on dialog change keeps a stale timer from flipping a
  // re-opened dialog's label back to "Copy" early.
  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [dialog]);

  useEffect(() => {
    window.Telegram?.WebApp.ready();
    window.Telegram?.WebApp.expand();
    const id = window.Telegram?.WebApp.initDataUnsafe?.user?.id ?? null;
    setTgId(id);

    (async () => {
      if (id) {
        const cloud = await fetchCloudSave(id);
        const localRaw = localStorage.getItem(SAVE_KEY);
        const localSavedAt: number = localRaw
          ? ((JSON.parse(localRaw) as { savedAt?: number }).savedAt ?? 0)
          : 0;

        if (cloud && cloud.savedAt >= localSavedAt) {
          try { store.importSave(cloud.blob); } catch { /* corrupt cloud save, keep local */ }
        } else if (!cloud && localRaw) {
          // no cloud save yet — upload local so other devices can sync
          store.setTelegramId(id);
          void store.cloudSave();
        }
      }
      store.setTelegramId(id);
      stopRef.current = store.start();
    })();

    return () => { stopRef.current?.(); };
  }, []);

  const handleCloudSave = useCallback(async () => {
    setCloudSyncing(true);
    const ok = await store.cloudSave();
    setCloudSyncing(false);
    if (ok) setLastSyncedMs(Date.now());
  }, []);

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

  // F-02 (043): modal keyboard contract — Escape closes the topmost open
  // layer, Tab wraps within it, focus enters on open and returns on close
  // (research.md R2). Native DOM events only; no focus-trap dependency.
  useEffect(() => {
    const prev = layersRef.current;
    const dialogOpen = dialog !== null;
    layersRef.current = { settingsOpen, dialogOpen };

    // Remember the menu control that opened a dialog — its focus-restore
    // target when the dialog closes (settings layer keeps the gear below).
    if (!prev.dialogOpen && dialogOpen) {
      dialogReturnRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }

    const layerEl = dialog ? dialogRef.current : settingsOpen ? overlayRef.current : null;
    const focusables = (el: HTMLElement) =>
      Array.from(
        el.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), textarea, select",
        ),
      );

    // Focus enters the topmost layer on open, skipped when focus is already
    // inside (stacked-dialog graceful close). The confirm dialog autofocuses
    // Cancel — never the destructive "Yes, reset".
    if (layerEl && !layerEl.contains(document.activeElement)) {
      const target =
        dialog?.kind === "confirm"
          ? layerEl.querySelector<HTMLElement>(".settings-menu__close")
          : focusables(layerEl)[0];
      target?.focus();
    }

    // Focus returns on close: settings layer → gear (Close-button idiom);
    // dialog layer → the menu control that opened it.
    if (prev.settingsOpen && !settingsOpen) {
      gearRef.current?.focus();
    } else if (prev.dialogOpen && !dialogOpen && dialogReturnRef.current?.isConnected) {
      dialogReturnRef.current.focus();
    }

    if (!layerEl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (dialog) setDialog(null);
        else setSettingsOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusables(layerEl);
      if (list.length === 0) return;
      const active = document.activeElement;
      // Wrap at the ends; anything outside the layer wraps back in.
      const atWrap =
        !layerEl.contains(active) ||
        (e.shiftKey ? active === list[0] : active === list[list.length - 1]);
      if (atWrap) {
        e.preventDefault();
        (e.shiftKey ? list[list.length - 1] : list[0]).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [settingsOpen, dialog]);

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

  const openAdmin = () => {
    setAdminReturnTo(activeScreen === "admin" ? "mine" : activeScreen);
    setActiveScreen("admin");
    setSettingsOpen(false);
  };

  const handleExport = () => { setCopied(false); setDialog({ kind: "export", code: store.exportSave() }); };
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

  const levelProgress = xpProgress(state.mine.miningXp ?? ZERO);
  const levelPct = levelProgress.nextLevelXp === null ? 100 : xpFillPercent(levelProgress.intoLevel, levelProgress.nextLevelXp);

  return (
    <div className="viewport-backdrop">
      <div className="stage">
        <main className="app-shell">
          {/* Topbar: brand + nav pills + wallet chips + gear */}
          <header className="top-bar">
            {/* Brand */}
            <span className="brand-mark" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path d="M3 7c5-3.4 13-3.4 18 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
                <path d="M11 6 17 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
              </svg>
            </span>
            <span className="brand-title">Infinity Miner</span>

            {/* Nav pills */}
            <nav className="topbar-nav" aria-label="Main navigation">
              {NAV_ENTRIES.map(({ screen, label }) => (
                <button
                  key={screen}
                  type="button"
                  className={`topbar-nav__btn${activeScreen === screen ? " topbar-nav__btn--active" : ""}`}
                  onClick={() => setActiveScreen(screen)}
                  aria-current={activeScreen === screen ? "page" : undefined}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Wallet chips */}
            <div className="wallet-chips" aria-label="Resources">
              <span
                className="wallet-chip level-chip"
                title="Mining level — XP toward the next level"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(levelPct)}
                aria-label={`Mining level ${levelProgress.level}, ${Math.round(levelPct)} percent toward the next level`}
              >
                <span className="wallet-chip__label">Mining</span>
                <span className="wallet-chip__value level-chip__value">Lv {levelProgress.level}</span>
                <span className="level-chip__bar">
                  <span className="level-chip__fill" style={{ width: `${levelPct}%` }} />
                </span>
                <span className="level-chip__pct">{Math.round(levelPct)}%</span>
              </span>
              <span className="wallet-chip">
                <CoinIcon size={18} />
                <span className="wallet-chip__label">Credits</span>
                <span className="wallet-chip__value wallet-chip__value--credits">
                  {/* 043 (F-06): 3 decimals — a ~5K sale at ~1M scale must be
                      visible (2-dec fails the 1.005M float boundary, research R2). */}
                  {formatDecimal(state.mine.credits, 3)}
                </span>
              </span>
              {/* 043 (F-14): title fallback — what RP is and where it comes
                  from (research R3; copy agrees with the Research screen). */}
              <span className="wallet-chip" title="Research points — trade credits for RP on the Research screen, then spend RP on research nodes.">
                <span className="wallet-chip__glyph wallet-chip__glyph--res" aria-hidden="true">
                  RP
                </span>
                <span className="wallet-chip__label">Research</span>
                <span className="wallet-chip__value wallet-chip__value--res">
                  {formatInt(state.mine.research?.points ?? ZERO)}
                </span>
              </span>
            </div>

            {/* Gear */}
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
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </button>
          </header>

          <div className="screen-area">
            {activeScreen === "mine"      && <MineScreen />}
            {activeScreen === "inventory" && <InventoryScreen />}
            {activeScreen === "equipment" && <EquipmentScreen />}
            {activeScreen === "shop"      && <ShopScreen />}
            {activeScreen === "market"    && <MarketScreen />}
            {activeScreen === "furnace"   && <FurnaceScreen />}
            {activeScreen === "research"  && <ResearchScreen />}
            {activeScreen === "prestige"  && <PrestigeScreen />}
            {activeScreen === "admin"     && ADMIN_ENABLED && <AdminScreen onBack={() => setActiveScreen(adminReturnTo)} />}
          </div>

          <div
            ref={overlayRef}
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
                  {UI_SIZE_PRESETS.map((preset) => {
                    const checked = preset.id === uiSize;
                    return (
                      <label key={preset.id} className={`ui-size-option${checked ? " ui-size-option--active" : ""}`}>
                        <input type="radio" name="ui-size" className="ui-size-option__input" value={preset.id} checked={checked} onChange={() => handleUiSizeChange(preset.id)} />
                        <span className="ui-size-option__label">{preset.label} ({preset.width}×{preset.height})</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <button
                type="button"
                className="settings-menu__item sketch-btn"
                onClick={() => { void handleCloudSave(); }}
                disabled={cloudSyncing || !tgId}
                aria-describedby={!tgId ? "cloud-sync-hint" : undefined}
              >
                {cloudSyncing ? "Saving…" : "Save to cloud"}
              </button>
              {/* 043 (F-09): explain-not-hide — outside Telegram the disabled cloud
                  row states its environment limit. The hint element IS the
                  aria-describedby target (one source of truth, FR-002); mutually
                  exclusive with the "Synced" hint below by construction. */}
              {!tgId && (
                <p id="cloud-sync-hint" className="settings-menu__hint">Cloud sync works inside Telegram</p>
              )}
              {lastSyncedMs && (
                <p className="settings-menu__hint">Synced {new Date(lastSyncedMs).toLocaleTimeString()}</p>
              )}
              <button type="button" className="settings-menu__item sketch-btn" onClick={handleExport}>Export save</button>
              <button type="button" className="settings-menu__item sketch-btn" onClick={handleImport}>Import save</button>
              {ADMIN_ENABLED && (
                <button
                  type="button"
                  className="settings-menu__item sketch-btn"
                  onClick={openAdmin}
                >
                  Admin panel
                </button>
              )}
              <button type="button" className="settings-menu__item settings-menu__item--danger sketch-btn" onClick={handleReset}>Reset progress</button>
              <button type="button" className="settings-menu__close sketch-ghost" onClick={() => { setSettingsOpen(false); gearRef.current?.focus(); }}>Close</button>
            </div>
          </div>
          {dialog && (
            <div
              ref={dialogRef}
              className="settings-overlay settings-overlay--open"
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
                    {/* 043 addendum (a): accessible name — the readonly textarea
                        had none (axe critical `label`); the Import textarea keeps
                        passing via its placeholder. One attribute is the diff. */}
                    <textarea className="save-code-area" aria-label="Save code" readOnly value={dialog.code} rows={4} onFocus={(e) => e.currentTarget.select()} />
                    {/* 043 (F-10): one-click save-code copy. Stacked above Close —
                        the import dialog's action-then-dismissal order, zero CSS.
                        A rejected write leaves "Copy" showing: no false success. */}
                    <button
                      type="button"
                      className="settings-menu__item sketch-btn"
                      onClick={() => {
                        void navigator.clipboard.writeText(dialog.code).then(() => {
                          setCopied(true);
                          copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
                        });
                      }}
                    >
                      {copied ? "Copied" : "Copy"}
                    </button>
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
