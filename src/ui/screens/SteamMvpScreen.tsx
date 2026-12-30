import { InventoryGrid } from "../components/InventoryGrid";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { type ForestSceneHandle } from "../components/ForestScene";
import { StationScene } from "../components/StationScene";
import { PixelIcon } from "../components/PixelIcon";
import { AdminPanel } from "../components/AdminPanel";
import { QuestBook } from "../components/QuestBook";
import { steamContent } from "../../content";
import { createInitialSteamState } from "../../engine/steam";
import { focusById } from "../../lib/focus";
import { store, type SteamTransition } from "../../state/store";
import {
  STATION_ROW_NAMES,
  controlTab,
  selectQuestBook,
  selectSteamView,
  steamJumpLabel,
  steamRecipeLabel,
  steamRecipeNoun,
  steamResourceName,
  type SteamActionView,
  type SteamJumpTarget,
  type SteamTabId,
} from "../../state/steam-selectors";
import { ForestPanel } from "./steam/ForestPanel";
import { HandPanel } from "./steam/HandPanel";
import { MinePanel } from "./steam/MinePanel";
import { WorkshopPanel } from "./steam/WorkshopPanel";
import { PowerPanel } from "./steam/PowerPanel";
import { TowerPanel } from "./steam/TowerPanel";
import { CompactAction } from "./steam/CompactAction";
import {
  LOCATIONS,
  type LocationId,
  type ScreenTab,
  type TopTab,
  describeBlocker,
  rowBlocker,
  rowIconName,
  rowMeasure,
} from "./steam/shared";

const SCREEN_TABS: readonly { id: TopTab; label: string }[] = [
  { id: "gathering", label: "Gathering" },
  { id: "workshop", label: "Production" },
  { id: "power", label: "Power" },
  { id: "tower", label: "Tower" },
  { id: "inventory", label: "Inventory" },
];

const SOURCE_TABS: readonly SteamTabId[] = ["forest", "mine", "hand", "workshop", "power", "tower"];

const isLocation = (id: ScreenTab): id is LocationId =>
  LOCATIONS.some((location) => location.id === id);

function downloadText(filename: string, text: string): void {
  try {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.warn("[steam] export download failed:", err);
  }
}

const dataCommandOf = (command: SteamActionView["command"]): string => {
  if (command === null) return "";
  switch (command.kind) {
    case "gather":
      return "gather";
    case "startRecipe":
      return "recipe";
    case "runMachine":
      return command.mode === "once" ? "once" : "repeat";
    case "stopRepeat":
      return "stop";
    case "toggleMachine":
      return command.machineId === "steam-boiler" ? "boiler" : "processor";
  }
};

const rowNoun = (action: SteamActionView): string => {
  if (action.id.startsWith("gather-")) {
    const sourceId = action.id.slice("gather-".length);
    const source = steamContent.sources.find((s) => s.id === sourceId);
    const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
    return gain !== undefined ? steamResourceName(gain) : action.label;
  }
  return steamRecipeNoun(action.id.slice("recipe-".length));
};

const rowDetail = (action: SteamActionView): string => {
  if (action.id.startsWith("gather-")) {
    return "Gather by hand";
  }
  const recipe = steamContent.recipes.find((r) => `recipe-${r.id}` === action.id);
  if (recipe === undefined) return "";
  if (recipe.stationId === "hand") return "Hand installation";
  return STATION_ROW_NAMES[recipe.stationId] ?? recipe.stationId;
};

export function SteamMvpScreen() {
  const runtime = useSyncExternalStore(store.subscribe, store.getSteam);
  const veinRuntime = useSyncExternalStore(store.subscribe, store.getVein);
  const [topTab, setTopTab] = useState<TopTab>("gathering");
  const [location, setLocation] = useState<LocationId>("forest");
  const tab = topTab === "gathering" ? location : topTab;
  const setTab = (id: ScreenTab) => {
    if (isLocation(id)) {
      setLocation(id);
      setTopTab("gathering");
    } else setTopTab(id);
  };
  const [budget, setBudget] = useState(false);
  const [stationId, setStation] = useState("build");
  const [revision, resetRecipes] = useState(0);
  const [message, setMessage] = useState({ owner: "", text: "", sequence: 0 });
  const announce = (owner: string, text: string) =>
    setMessage((previous) => ({ owner, text, sequence: previous.sequence + 1 }));
  const result = (owner: string, existing = "") =>
    message.owner === owner && message.text !== existing
      ? <span className="action-result">{message.text}</span>
      : null;
  const [sampling, setSampling] = useState(false);
  const [discovery, setDiscovery] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tab !== "mine") setDiscovery(null);
    setMessage((current) => current.owner && current.owner !== "system" ? { ...current, owner: "", text: "" } : current);
  }, [tab, stationId]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const pendingFocusRef = useRef<string | null>(null);
  const tabRefs = useRef(new Map<TopTab, HTMLButtonElement | null>());
  const settingsChipRef = useRef<HTMLButtonElement | null>(null);
  const settingsWrapperRef = useFocusTrap(
    () => {
      if (!settingsOpen) return;
      setSettingsOpen(false);
      settingsChipRef.current?.focus();
    },
    { trapTab: false, closeOnOutsidePointerDown: true, hideBackground: false },
  );
  const prevFactsRef = useRef<Record<string, boolean> | null>(null);
  const prevCountersRef = useRef<Record<string, number> | null>(null);
  const prevBlockerSigRef = useRef<string | null>(null);

  const state = runtime.state ?? createInitialSteamState(Date.now(), steamContent);
  const hasState = runtime.state !== null;

  useEffect(() => {
    if (!hasState) return;
    let raf = 0;
    const tick = () => {
      store.dispatchSteam({ kind: "tick" });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hasState]);

  const baseTab: SteamTabId = tab === "inventory" ? "workshop" : tab;

  const view = useMemo(
    () => ({
      ...selectSteamView(state, steamContent, baseTab),
      recovery: runtime.recovery,
    }),
    [state, runtime, baseTab],
  );

  const allTabViews = useMemo(
    () => SOURCE_TABS.map((sourceTab) => selectSteamView(state, steamContent, sourceTab)),
    [state],
  );

  useEffect(() => {
    const messages: string[] = [];
    let owner = "processor";
    const prevFacts = prevFactsRef.current;
    const prevCounters = prevCountersRef.current;
    if (prevCounters !== null) {
      for (const goal of steamContent.goals) {
        goal.events.forEach((event, index) => {
          if (event.kind !== "recipe") return;
          const key = `${goal.id}#${index}`;
          const delta = (state.counters[key] ?? 0) - (prevCounters[key] ?? 0);
          if (delta > 0) {
            owner = `recipe-${event.recipeId}`;
            messages.push(`${steamRecipeLabel(event.recipeId)} complete${delta > 1 ? ` ×${delta}` : ""}`);
          }
        });
      }
    }
    if (prevFacts !== null) {
      for (const goal of steamContent.goals) {
        const isProof = goal.events.some((event) => event.kind === "proof");
        if (isProof && state.facts[goal.id] === true && prevFacts[goal.id] !== true) {
          owner = "system";
          messages.push("Steam Age complete");
        }
      }
    }
    const processorView = view.machineViews["steam-processor"];
    const sig =
      processorView !== undefined && processorView.runMode !== "off" && processorView.displayBlocker !== null
        ? describeBlocker(processorView.displayBlocker, { view })
        : "";
    if (prevBlockerSigRef.current !== null && sig !== prevBlockerSigRef.current && sig !== "") {
      messages.push(sig);
    }
    prevFactsRef.current = state.facts;
    prevCountersRef.current = state.counters;
    prevBlockerSigRef.current = sig;
    if (messages.length > 0) announce(owner, messages.join(" · "));
  }, [state, view]);

  useEffect(() => {
    const id = pendingFocusRef.current;
    if (id === null) return;
    pendingFocusRef.current = null;
    focusById(id);
  });

  const selectTab = (id: TopTab, moveFocus: boolean): void => {
    setTopTab(id);
    if (moveFocus) tabRefs.current.get(id)?.focus();
  };

  const bronze = state.facts["q-t0-bronze"] === true;
  const station = state.machines[stationId]?.installed ? stationId : "build";
  const openStation = (id: string, focus?: string) => {
    pendingFocusRef.current = focus ?? null;
    setStation(id);
    resetRecipes(n => n + 1);
    setTab("workshop");
  };

  const allTabAction = (id: string): SteamActionView | undefined => {
    for (const allTabView of allTabViews) {
      const action = allTabView.actions.find((a) => a.id === id);
      if (action !== undefined) return action;
    }
    return undefined;
  };

  const rowPanelNow = (id: string): { panel: string; hidden: boolean } => ({
    panel: controlTab(steamContent, id),
    hidden: controlTab(steamContent, id) !== tab,
  });

  const jumpNearby = (rowId: string, target: SteamJumpTarget): boolean => {
    if (!target.controlId.startsWith("gather-") && !target.controlId.startsWith("recipe-")) return false;
    const row = rowPanelNow(rowId);
    const next = rowPanelNow(target.controlId);
    return row.panel === next.panel && !next.hidden;
  };

  const jumpTo = (target: SteamJumpTarget): void => {
    pendingFocusRef.current = target.controlId;
    if (target.tab === "workshop") {
      const recipe = steamContent.recipes.find(r => "recipe-"+r.id === target.controlId);
      const id = target.controlId.startsWith("craft-pickaxe-") ? "workbench" : recipe?.stationId ?? "furnace";
      const built = state.machines[id]?.installed;
      const install = steamContent.recipes.find(r => r.installsStationId === id);
      openStation(built ? id : "build", !built && install ? "recipe-"+install.id : target.controlId);
      return;
    }
    if (target.tab === "power") setBudget(false);
    if (target.tab !== tab) {
      setTab(target.tab);
      return;
    }
    focusById(target.controlId);
  };

  const boiler = view.machineViews["steam-boiler"];
  const processor = view.machineViews["steam-processor"];
  const boilerInstalled = boiler.installed;

  const eraText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : "Stone Age";

  const runReasonText = !boilerInstalled || !processor.installed
    ? "Requires both Steam machines."
    : processor.runMode !== "off"
      ? "An order is active."
      : "";

  const onActionClick = (action: SteamActionView, owner = action.id): SteamTransition | null => {
    if (action.blocker !== null) {
      announce(owner, action.kind === "row" ? rowBlocker(action) : runReasonText || "An order is active.");
      return null;
    }
    if (action.command === null) return null;
    const command = action.command;
    const transition = store.dispatchSteam(command);
    announce(
      owner,
      command.kind === "gather" || command.kind === "startRecipe"
        ? `${action.label} accepted.`
        : command.kind === "runMachine"
          ? command.mode === "once"
            ? "Single batch ordered."
            : "Repeat enabled."
          : command.kind === "stopRepeat"
            ? "Repeat ends after the current batch."
            : "Controls updated.",
    );
    return transition;
  };

  const handleExport = (): void => {
    const code = store.exportSteam();
    if (code === null) return;
    downloadText("steam-save-v24.json", code);
  };

  const handleExportOriginal = (): void => {
    if (runtime.originalRaw === null) return;
    downloadText("steam-original.json", runtime.originalRaw);
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (file === undefined) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = store.importSteam(String(reader.result ?? ""));
      if (result.ok) {
        announce("system", "Save imported.");
        focusById(`tab-${topTab}`);
      } else {
        announce("system", result.reason);
      }
    };
    reader.readAsText(file);
  };

  const handleNewProfile = (): void => {
    store.startNewSteamProfile();
    focusById("tab-gathering");
  };

  const handleResetProgress = (): void => {
    setSettingsOpen(false);
    const storageOk = store.resetSteamProfile();
    setSampling(false);
    setDiscovery(null);
    setTab("forest");
    focusById("tab-gathering");
    announce("system", storageOk ? "Progress reset." : "Storage unavailable — reset applies to this session only.");
  };

  const forestSceneRef = useRef<ForestSceneHandle | null>(null);
  const controls = view.actions.filter((a) => a.kind === "control");
  const allTabActions = allTabViews.flatMap((v) => v.actions);
  const runAction =
    controls.find((a) => a.id === "run-steam-processor") ??
    allTabActions.find((a) => a.id === "run-steam-processor");
  const repeatAction =
    controls.find((a) => a.id === "repeat-steam-processor") ??
    allTabActions.find((a) => a.id === "repeat-steam-processor");
  const toggleProcessorAction =
    controls.find((a) => a.id === "toggle-steam-processor") ??
    allTabActions.find((a) => a.id === "toggle-steam-processor");
  const stopAction =
    controls.find((a) => a.id === "stop-repeat-steam-processor") ??
    allTabActions.find((a) => a.id === "stop-repeat-steam-processor");
  const toggleBoilerAction =
    controls.find((a) => a.id === "toggle-steam-boiler") ??
    allTabActions.find((a) => a.id === "toggle-steam-boiler");

  const renderRow = (action: SteamActionView) => {
    const blocked = action.blocker !== null;
    const complete = action.state === "complete";
    const reasonText =
      action.blocker !== null && action.blocker.reason !== "already-installed"
        ? rowBlocker(action)
        : "";
    const target = action.blocker?.jump ?? null;
    const showJump = target !== null && !jumpNearby(action.id, target);
    const actionButton = (
      <button
        className="button"
        id={action.id}
        data-command={dataCommandOf(action.command)}
        data-item={
          action.command?.kind === "gather"
            ? action.command.sourceId
            : action.command?.kind === "startRecipe"
              ? action.command.recipeId
              : undefined
        }
        aria-describedby={`${action.id}-reason`}
        aria-disabled={blocked || complete}
        aria-label={complete ? `${action.label} — complete` : action.label}
        onClick={() => onActionClick(action)}
      >
        <span>{complete && action.completeLabel !== null ? action.completeLabel : action.verb}</span>
      </button>
    );
    const jumpButton = (
      <button
        className="jump"
        data-jump={showJump && target !== null ? target.controlId : undefined}
        hidden={!showJump || target === null}
        onClick={() => {
          if (showJump && target !== null) jumpTo(target);
        }}
      >
        {showJump && target !== null ? steamJumpLabel(target) : null}
      </button>
    );
    return (
      <CompactAction
        key={action.id}
        id={action.id}
        state={action.state}
        icon={<PixelIcon name={rowIconName(action)} />}
        noun={rowNoun(action)}
        measure={rowMeasure(action.inputsText, action.outputsText)}
        stateText={reasonText || (complete ? "Complete" : "")}
        detail={<><small>{rowDetail(action)}</small>{jumpButton}{result(action.id, reasonText)}</>}
        action={actionButton}
      />
    );
  };

  const identifiedCount = veinRuntime.state.cells.filter((cell) => cell.identified).length;

  useLayoutEffect(() => {
    const list = listRef.current;
    if (tab !== "mine" || !list) return;
    list.scrollTop = 0;
    if (identifiedCount <= 3 || typeof ResizeObserver === "undefined") return;
    const rows = Array.from(list.children).slice(0, 3);
    const measure = () => {
      list.style.maxHeight = `${rows[2].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    rows.forEach((row) => observer.observe(row));
    return () => {
      observer.disconnect();
      list.style.removeProperty("max-height");
    };
  }, [tab, identifiedCount, discovery]);

  const inInventory = tab === "inventory";
  const workDiv = (
    <div className="work stack">
      <section className="compact-worksite" id="inventory" role="tabpanel" aria-labelledby="tab-inventory" hidden={!inInventory}>
        <h2>Inventory</h2>
        {inInventory ? <div className="scene-surface"><StationScene kind="inventory" /></div> : null}
        {inInventory && <InventoryGrid rows={view.stockRows} />}
      </section>
      <section className="panel notice" id="recovery" hidden={runtime.recovery === null} aria-labelledby="recovery-title" data-requirements="M07 M08">
        <div className="heading">
          <h2 id="recovery-title">Save recovery</h2>
        </div>
        <p id="recovery-reason">
          {runtime.recovery !== null
            ? `${runtime.recovery.reason} The original payload is preserved. Restore a valid save or explicitly start a new profile.`
            : null}
        </p>
        <div className="controls">
          <button className="button" id="export-original" onClick={handleExportOriginal}>
            Export original data
          </button>
          <button className="button" id="new-profile" onClick={handleNewProfile}>
            Start a new profile
          </button>
        </div>
      </section>
      <div role="status" id="feedback" className={message.owner === "system" ? "action-result" : "spoken-only"}>
        <span key={message.sequence}>{message.text}</span>
      </div>
      <ForestPanel
        topTab={topTab}
        tab={tab}
        location={location}
        setLocation={setLocation}
        sceneRef={forestSceneRef}
        allTabAction={allTabAction}
        onActionClick={onActionClick}
        announce={announce}
        result={result}
        message={message}
      >
        <MinePanel
          tab={tab}
          veinState={veinRuntime.state}
          identifiedCount={identifiedCount}
          sampling={sampling}
          setSampling={setSampling}
          discovery={discovery}
          setDiscovery={setDiscovery}
          announce={announce}
          result={result}
          message={message}
          listRef={listRef}
          allTabAction={allTabAction}
          onActionClick={onActionClick}
        />
        <HandPanel tab={tab} announce={announce} result={result} />
      </ForestPanel>
      <WorkshopPanel
        tab={tab}
        state={state}
        station={station}
        revision={revision}
        pendingFocusRef={pendingFocusRef}
        openStation={openStation}
        allTabAction={allTabAction}
        onActionClick={onActionClick}
        announce={announce}
        pickaxesOwned={veinRuntime.state.pickaxesOwned}
      />
      <PowerPanel
        tab={tab}
        state={state}
        view={view}
        budget={budget}
        setBudget={setBudget}
        toggleBoilerAction={toggleBoilerAction}
        onActionClick={onActionClick}
        announce={announce}
        result={result}
        jumpTo={jumpTo}
        renderRow={renderRow}
      />
      <TowerPanel
        tab={tab}
        view={view}
        runReasonText={runReasonText}
        runAction={runAction}
        repeatAction={repeatAction}
        toggleProcessorAction={toggleProcessorAction}
        stopAction={stopAction}
        onActionClick={onActionClick}
        result={result}
        jumpTo={jumpTo}
        renderRow={renderRow}
      />
    </div>
  );

  return (
    <div className="steam-screen" data-compact-worksite="compact-worksite">
      <header>
        <div className="bar">
          <span className="mark" aria-hidden="true">
            <PixelIcon name="pick" />
          </span>
          <h1 className="brand">Infinity Miner</h1>
          <span className="era" id="era">
            {eraText}
          </span>
          <button
            className="button navigation quest-open"
            id="open-quest-book"
            onClick={() => setBookOpen(true)}
          >
            Open quest book
          </button>
          <div className="settings-chip" ref={settingsWrapperRef}>
            <button
              className="button navigation settings-toggle"
              id="settings-toggle"
              ref={settingsChipRef}
              aria-expanded={settingsOpen}
              aria-controls="settings-popover"
              onClick={() => {
                setSettingsOpen(!settingsOpen);
              }}
            >
              Settings
            </button>
            <div className="settings-popover" id="settings-popover" hidden={!settingsOpen}>
              <div className="controls">
                <button className="button" id="export-save" onClick={handleExport}>
                  Export save
                </button>
                <button
                  className="button"
                  id="original-option"
                  hidden={runtime.originalRaw === null}
                  onClick={handleExportOriginal}
                >
                  Export original data
                </button>
                <label htmlFor="import-save">Import save</label>
                <input id="import-save" type="file" accept=".json,application/json" onChange={handleImportFile} />
              </div>
              <div className="controls">
                <button className="button" id="admin-grants" onClick={() => { setSettingsOpen(false); setAdminOpen(true); }}>
                  Admin grants
                </button>
                <button className="button reset-progress" id="reset-progress" onClick={handleResetProgress}>
                  Reset progress
                </button>
              </div>
              <p className="fallback" id="storage-status">
                {runtime.storageProblem || null}
              </p>
            </div>
          </div>
        </div>
        <nav
          className="routes"
          role="tablist"
          aria-label="Worksites"
          onKeyDown={(event) => {
            const target = event.target as HTMLElement;
            const fromId = SCREEN_TABS.find((t) => target.id === `tab-${t.id}`)?.id ?? topTab;
            const index = SCREEN_TABS.findIndex((t) => t.id === fromId);
            let next = -1;
            if (event.key === "ArrowRight") next = (index + 1) % SCREEN_TABS.length;
            else if (event.key === "ArrowLeft") next = (index - 1 + SCREEN_TABS.length) % SCREEN_TABS.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = SCREEN_TABS.length - 1;
            else return;
            event.preventDefault();
            selectTab(SCREEN_TABS[next].id, true);
          }}
        >
          {SCREEN_TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-controls={t.id}
              aria-selected={topTab === t.id}
              tabIndex={topTab === t.id ? 0 : -1}
              ref={(el) => {
                tabRefs.current.set(t.id, el);
              }}
              onClick={() => selectTab(t.id, false)}
            >
              <PixelIcon name={t.id} />
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main data-requirements="M01 M02 M03 M04 M05 M06 M07 M08 M09 M10">
        {workDiv}
      </main>
      {bookOpen ? (
        <QuestBook
          entries={selectQuestBook(state)}
          onProduction={controlId => {
            setBookOpen(false);
            jumpTo({tab: controlTab(steamContent, controlId), controlId});
          }}
          onClose={() => {
            setBookOpen(false);
            focusById("open-quest-book");
          }}
        />
      ) : null}
      {adminOpen ? (
        <AdminPanel
          vein={veinRuntime}
          onClose={() => {
            setAdminOpen(false);
            focusById("settings-toggle");
          }}
        />
      ) : null}
    </div>
  );
}
