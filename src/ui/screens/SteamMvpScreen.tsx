import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type ReactNode } from "react";
import { ForestScene, type ForestSceneHandle } from "../components/ForestScene";
import { type RiverbankAction } from "../components/forestRiverbankArt";
import { Production, type ProductionRow } from "../components/Production";
import { StationScene } from "../components/StationScene";
import { OreSprite } from "../components/OreSprite";
import { PixelIcon } from "../components/PixelIcon";
import { QuestBook } from "../components/QuestBook";
import { clampCurrent } from "../components/ProgressMeter";
import { VeinDepthRow } from "../components/VeinDepthRow";
import { VeinField } from "../components/VeinField";
import { spriteCell } from "../components/veinAtlas";
import { equippedLevel } from "../../engine/vein";
import type { VeinCell } from "../../engine/model";
import { steamContent, veinContent } from "../../content";
import { createInitialSteamState } from "../../engine/steam";
import { SAVE_KEY, STEAM_BACKUP_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY } from "../../engine/save/schema";
import { ZERO, d } from "../../lib/decimal";
import { store } from "../../state/store";
import {
  selectQuestBook,
  selectSteamView,
  steamInputJumpTarget,
  steamRecipeLabel,
  steamResourceName,
  steamSourceLabel,
  steamUnit,
  type SteamActionView,
  type SteamBlockerView,
  type SteamJumpTarget,
  type SteamTabId,
  type SteamViewModel,
} from "../../state/steam-selectors";

type ScreenTab = SteamTabId | "inventory";

const LOCATIONS = [
  { id: "forest", label: "Forest" },
  { id: "mine", label: "Mine" },
] as const;
type LocationId = typeof LOCATIONS[number]["id"];
type TopTab = Exclude<ScreenTab, LocationId> | "gathering";

const SCREEN_TABS: readonly { id: TopTab; label: string }[] = [
  { id: "gathering", label: "Gathering" },
  { id: "workshop", label: "Production" },
  { id: "power", label: "Power" },
  { id: "tower", label: "Tower" },
  { id: "inventory", label: "Inventory" },
];

const SOURCE_TABS: readonly SteamTabId[] = ["forest", "mine", "workshop", "power", "tower"];

const RECIPE_NOUNS: Readonly<Record<string, string>> = {
  "crush-coal": "Coal Dust",
  "crush-gravel": "Flint",
  "craft-wood-pick": "Wooden Pickaxe",
  "craft-wood-axe": "Wooden Axe",
  "build-workbench": "Crafting Table",
  "build-furnace": "Furnace",
  "make-charcoal": "Charcoal",
  "smelt-copper": "Copper ingot",
  "smelt-tin": "Tin ingot",
  "alloy-bronze": "Bronze ingot",
  "build-boiler": "Steam boiler",
  "build-processor": "Steam processor",
  "build-coke-oven": "Coke oven",
  "craft-coke-oven-brick": "Coke oven bricks",
  "coke-oven-coke": "Coal Coke",
  "craft-mortar": "Mortar",
  "craft-clay-bucket": "Clay bucket",
  "fire-clay-bucket": "Fired clay bucket",
  "build-lathe": "Basic Lathe",
  "lathe-pulp": "Wood pulp",
  "craft-paper": "Paper",
  "craft-oven-gloves": "Oven gloves",
  "smelt-iron": "Iron ingot",
  "fire-brick": "Bricks",
  "build-primitive-blast-furnace": "Primitive blast furnace",
  "pbf-smelt-iron": "Iron ingots",
  "craft-hammer": "Hammer",
  "craft-wrench": "Wrench",
  "craft-file": "File",
  "craft-screwdriver": "Screwdriver",
  "craft-saw": "Saw",
  "craft-crowbar": "Crowbar",
  "grind-redstone": "Redstone dust",
  "craft-flint-pick": "Flint pickaxe",
  "craft-copper-pick": "Copper pickaxe",
};

const STATION_ROW_NAMES: Readonly<Record<string, string>> = {
  build: "Build Stations",
  workbench: "Crafting Table",
  furnace: "Furnace",
  "coke-oven": "Coke Oven",
  lathe: "Basic Lathe",
  "primitive-blast-furnace": "Primitive Blast Furnace",
};

const GATHER_ROW_OVERRIDES: Readonly<Record<string, { noun: string; detail: string }>> = {
  "field-scavenge": { noun: "Scavenge the field", detail: "(placeholder — real fiber sources come later)" },
};

const OVERVIEW_GATHER_IDS: readonly string[] = [
  "gather-forest-wood",
  "gather-forest-sand",
  "gather-forest-flint",
  "gather-field-scavenge",
  "gather-mine-stone",
  "gather-mine-copper",
  "gather-mine-tin",
  "gather-mine-coal",
  "gather-mine-iron",
  "gather-mine-redstone",
  "gather-mine-cinnabar",
  "gather-mine-ruby",
];

const AWAITING_ROWS: Readonly<Record<string, string>> = {
  "gather-mine-copper": "q-t0-copper-sky",
  "gather-mine-tin": "q-t0-copper-sky",
  "gather-mine-coal": "q-t0-copper-sky",
  "gather-mine-redstone": "q-t0-upgrade",
  "gather-mine-cinnabar": "q-t0-upgrade",
  "gather-mine-ruby": "q-t0-upgrade",
  "gather-mine-iron": "q-t0-copper",
};

const LOCKED_TEXT: Readonly<Record<string, string>> = {
  "recipe-build-workbench": "Needs a workbench.",
  "recipe-alloy-bronze": "Alloy bronze to unlock the bucket.",
  "recipe-build-boiler": "Needs a boiler.",
  "recipe-build-processor": "Needs a Steam processor.",
};

function describeBlocker(
  blocker: SteamBlockerView,
  context?: { machineId?: string; view?: SteamViewModel },
): string {
  switch (blocker.reason) {
    case "locked": {
      const gateLabel = String(blocker.args.gateLabel ?? "");
      const target = blocker.jump?.controlId ?? "";
      return LOCKED_TEXT[target] ?? `Requires ${gateLabel}.`;
    }
    case "missing-input":
      return `Missing ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "busy":
      return blocker.args.scope === "machine"
        ? "A Steam order is already active."
        : `Furnace busy, ${blocker.args.ticksRemaining ?? 0} s remaining.`;
    case "already-installed":
      return "Complete";
    case "disabled":
      return "Paused.";
    case "no-order": {
      const behavior =
        context?.machineId !== undefined
          ? steamContent.machines.find((m) => m.id === context.machineId)?.behavior
          : undefined;
      return behavior === "supply" ? "No demand." : "No order.";
    }
    case "no-water":
      return `No water. Need ${steamUnit(Number(blocker.args.amount ?? 0), "water")}.`;
    case "no-fuel":
      return `No fuel. Need ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "fuel-reserved":
      return `Fuel reserved, need ${blocker.args.count ?? 0} more ${steamResourceName(
        String(blocker.args.resourceId ?? ""),
      ).toLowerCase()} or a lower reserve.`;
    case "insufficient-utility": {
      if (context?.view === undefined) return "Insufficient Steam.";
      const supply = steamContent.machines.find((m) => m.behavior === "supply");
      const cause = supply !== undefined ? context.view.machineViews[supply.id]?.displayBlocker : undefined;
      if (cause == null) return "Insufficient Steam.";
      if (cause.reason === "disabled") return "Insufficient Steam. Boiler paused.";
      return `Insufficient Steam. ${describeBlocker(cause, { machineId: supply?.id, view: context.view })}`;
    }
    default:
      return "Action unavailable.";
  }
}

function jumpLabel(target: SteamJumpTarget): string {
  const id = target.controlId;
  if (id === "manual-current") return "View active batch";
  if (id.startsWith("reserve-")) return "Adjust fuel reserve";
  if (id === "toggle-steam-boiler") return "Go to boiler control";
  if (id === "toggle-steam-processor") return "Go to processor control";
  if (id === "run-steam-processor") return "Go to Steam processor";
  if (id === "repeat-steam-processor") return "Go to Repeat";
  if (id.startsWith("gather-")) return steamSourceLabel(id.slice(7));
  if (id.startsWith("recipe-")) return steamRecipeLabel(id.slice(7));
  return "Go to control";
}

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

interface VeinRow {
  id: string;
  spriteId?: string;
  noun: string;
  detail?: string;
  inputsText?: string;
  outputsText: string;
  verb: string;
  complete?: boolean;
  completeLabel?: string | null;
  reason?: string;
  primary?: boolean;
  onClick: () => void;
}

const INGOT_LABELS: Readonly<Record<string, string>> = {
  copperIngot: "Copper ingot",
  ironIngot: "Iron ingot",
};

const STOCK_LABELS: Readonly<Record<string, string>> = {
  flint: "Flint",
  wood: "Wood",
  copperIngot: "Copper ingot",
  ironIngot: "Iron ingot",
};

interface CompactActionProps {
  id: string;
  state: string;
  icon: ReactNode;
  noun: string;
  measure: string;
  stateText: string;
  detail?: ReactNode;
  action: ReactNode;
}

function CompactAction({ id, state, icon, noun, measure, stateText, detail, action }: CompactActionProps) {
  return (
    <div className="compact-row" data-state={state}>
      <div className="compact-copy">
        <div className="pixel-row-name">{icon}<b>{noun}</b></div>
        <div className="compact-measure">{measure}</div>
        {detail ? <div className="compact-detail">{detail}</div> : null}
        <p id={`${id}-reason`} className={state === "ready" ? "compact-ready" : "compact-reason"}>
          {stateText}
        </p>
      </div>
      {action}
    </div>
  );
}

export function SteamMvpScreen() {
  const runtime = useSyncExternalStore(store.subscribe, store.getSteam);
  const veinRuntime = useSyncExternalStore(store.subscribe, store.getVein);
  const [topTab, setTopTab] = useState<TopTab>("gathering");
  const [location, setLocation] = useState<LocationId>("forest");
  const tab = topTab === "gathering" ? location : topTab;
  const setTab = (id: ScreenTab) => {
    if (id === "forest" || id === "mine") {
      setLocation(id);
      setTopTab("gathering");
    } else setTopTab(id);
  };
  const [stockOnly, setStockOnly] = useState(false);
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
  const pendingFocusRef = useRef<string | null>(null);
  const tabRefs = useRef(new Map<TopTab, HTMLButtonElement | null>());
  const settingsChipRef = useRef<HTMLButtonElement | null>(null);
  const settingsWrapperRef = useRef<HTMLDivElement | null>(null);
  const prevFactsRef = useRef<Record<string, boolean> | null>(null);
  const prevCountersRef = useRef<Record<string, number> | null>(null);
  const prevBlockerSigRef = useRef<string | null>(null);

  const state = runtime.state ?? createInitialSteamState(Date.now(), steamContent);
  const hasState = runtime.state !== null;

  useEffect(() => {
    if (!hasState) return;
    let raf = 0;
    const tick = () => {
      store.dispatchSteam({ kind: "tick", nowMs: Date.now() });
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
        ? describeBlocker(processorView.displayBlocker, { machineId: "steam-processor", view })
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
    const el = document.getElementById(id);
    if (el === null) return;
    el.focus();
    el.scrollIntoView?.({ block: "nearest" });
  });

  useEffect(() => {
    if (!settingsOpen) return;
    const chip = settingsChipRef.current;
    const wrapper = settingsWrapperRef.current;
    const close = (): void => {
      setSettingsOpen(false);
      chip?.focus();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") close();
    };
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (wrapper !== null && target instanceof Node && wrapper.contains(target)) return;
      close();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [settingsOpen]);

  const selectTab = (id: TopTab, moveFocus: boolean): void => {
    setTopTab(id);
    if (moveFocus) tabRefs.current.get(id)?.focus();
  };

  const pick = state.facts["q-t0-copper-sky"] === true;
  const bronze = state.facts["q-t0-bronze"] === true;
  const station = state.machines[stationId]?.installed ? stationId : "build";
  const openStation = (id: string, focus?: string) => {
    pendingFocusRef.current = focus ?? null;
    setStation(id);
    resetRecipes(n => n + 1);
    setTab("workshop");
  };
  const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
  const running = utilityRow !== null && utilityRow.allocated.gt(ZERO);
  const supplyText = utilityRow !== null ? utilityRow.supply.toString() : "0";
  const allocatedText = utilityRow !== null ? utilityRow.allocated.toString() : "0";
  const waterText = (state.inventory["water"] ?? ZERO).toString();

  const awaitingIds = new Set<string>();
  if (state.legacy === undefined) {
    for (const [id, factId] of Object.entries(AWAITING_ROWS)) {
      if (state.facts[factId] !== true) awaitingIds.add(id);
    }
  }

  const allTabAction = (id: string): SteamActionView | undefined => {
    for (const allTabView of allTabViews) {
      const action = allTabView.actions.find((a) => a.id === id);
      if (action !== undefined) return action;
    }
    return undefined;
  };

  const gatherRows = OVERVIEW_GATHER_IDS.map((id) => allTabAction(id)).filter(
    (a): a is SteamActionView => a !== undefined,
  );
  const rowHomePanel = (id: string): SteamTabId => {
    if (id.startsWith("gather-")) {
      const source = steamContent.sources.find((s) => `gather-${s.id}` === id);
      return source !== undefined ? (source.tab.toLowerCase() as SteamTabId) : "forest";
    }
    if (id === "recipe-build-boiler") return "power";
    if (id === "recipe-build-processor") return "tower";
    return "workshop";
  };

  const rowPanelNow = (id: string): { panel: string; hidden: boolean } => {
    if (tab === "inventory") {
      if (OVERVIEW_GATHER_IDS.includes(id)) {
        return { panel: "main", hidden: awaitingIds.has(id) };
      }
      return { panel: rowHomePanel(id), hidden: true };
    }
    return { panel: rowHomePanel(id), hidden: rowHomePanel(id) !== tab };
  };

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
      const id = recipe?.stationId ?? "furnace";
      const built = state.machines[id]?.installed;
      const install = steamContent.recipes.find(r => r.installsStationId === id);
      openStation(built ? id : "build", !built && install ? "recipe-"+install.id : target.controlId);
      return;
    }
    if (OVERVIEW_GATHER_IDS.includes(target.controlId)) {
      setStockOnly(false);
      setTab("inventory");
      return;
    }
    if (target.tab === "power") setBudget(false);
    if (target.tab !== tab) {
      setTab(target.tab);
      return;
    }
    document.getElementById(target.controlId)?.focus();
  };

  const boiler = view.machineViews["steam-boiler"];
  const processor = view.machineViews["steam-processor"];
  const boilerInstalled = boiler.installed;
  const boilerDef = steamContent.machines.find((m) => m.id === "steam-boiler");
  const fuelAlternatives = boilerDef?.fuelAlternatives ?? [];
  const selectedFuel = boiler.selectedFuel ?? fuelAlternatives[0]?.resourceId ?? "";
  const boilerStatus = !boilerInstalled
    ? "Boiler unlocks after bronze."
    : boiler.displayBlocker !== null
      ? describeBlocker(boiler.displayBlocker, { machineId: "steam-boiler", view })
      : "Producing Steam.";
  const boilerShortage =
    boiler.enabled &&
    boiler.displayBlocker !== null &&
    boiler.displayBlocker.reason !== "no-order" &&
    boiler.displayBlocker.reason !== "disabled";
  const boilerJump = boiler.displayBlocker?.jump ?? null;
  const boilerJumpTarget = boilerJump !== null && boilerJump.controlId !== "toggle-steam-boiler" ? boilerJump : null;
  const fuelReserveJump =
    boiler.displayBlocker?.reason === "fuel-reserved" && boiler.displayBlocker.args.resourceId !== undefined
      ? steamInputJumpTarget(steamContent, String(boiler.displayBlocker.args.resourceId))
      : null;

  const utilityName =
    utilityRow !== null ? utilityRow.utilityId.charAt(0).toUpperCase() + utilityRow.utilityId.slice(1) : "Steam";
  const fuelReserveText = `${boiler.reserve} ${steamResourceName(selectedFuel).toLowerCase()}`;
  const burnText =
    boiler.paidBurnTicks > 0 && selectedFuel !== ""
      ? `${boiler.paidBurnTicks} s · ${steamResourceName(selectedFuel)}`
      : `${boiler.paidBurnTicks} s`;

  const batch = view.activeBatches.find((b) => b.machineId === "steam-processor") ?? null;
  const processorBlock = processor.displayBlocker;
  const processorElapsed = batch !== null ? batch.durationTicks - batch.ticksRemaining : 0;
  const processorStatus =
    batch !== null && processorBlock !== null
      ? `Paused at ${processorElapsed}/${batch.durationTicks} s. ${describeBlocker(processorBlock, {
          machineId: "steam-processor",
          view,
        })}`
      : processorBlock !== null
        ? describeBlocker(processorBlock, { machineId: "steam-processor", view })
        : "Processing copper.";
  const processorShortage = processor.runMode !== "off" && processorBlock !== null;
  const processorJump = processorBlock?.jump ?? null;
  const processorProgress = `${processorElapsed}/${batch?.durationTicks ?? 5} s${batch !== null ? " · Copper reserved" : ""}`;
  const runReasonText = !boilerInstalled || !processor.installed
    ? "Requires both Steam machines."
    : processor.runMode !== "off"
      ? "An order is active."
      : "";
  const rows = view.actions.filter((a) => a.kind === "row");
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

  const eraText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : "Stone Age";
  const phaseText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : pick ? "Ore processing" : "Hand gathering";
  const steamRateText = running
    ? `${supplyText} supplied · ${allocatedText} allocated`
    : utilityRow !== null && utilityRow.request.gt(ZERO)
      ? "Awaiting Steam"
      : "No active demand";

  const rowBlocker = (action: SteamActionView) => {
    if (!action.blocker) return "";
    if (action.blocker.jump?.controlId === "recipe-alloy-bronze" && action.id !== "gather-spring-water") {
      return "Alloy bronze to unlock this machine.";
    }
    return describeBlocker(action.blocker);
  };

  const onActionClick = (action: SteamActionView, owner = action.id): void => {
    if (action.blocker !== null) {
      announce(owner, action.kind === "row" ? rowBlocker(action) : runReasonText || "An order is active.");
      return;
    }
    if (action.command === null) return;
    const command = action.command;
    if (action.id === "gather-forest-wood") forestSceneRef.current?.fell();
    store.dispatchSteam({ ...command, nowMs: Date.now() });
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
        document.getElementById(`tab-${topTab}`)?.focus();
      } else {
        announce("system", result.reason);
      }
    };
    reader.readAsText(file);
  };

  const handleNewProfile = (): void => {
    store.startNewSteamProfile();
    document.getElementById("tab-gathering")?.focus();
  };

  const handleResetProgress = (): void => {
    setSettingsOpen(false);
    let storageOk = true;
    try {
      localStorage.removeItem(VEIN_SAVE_KEY);
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(STEAM_SAVE_KEY);
      localStorage.removeItem(STEAM_BACKUP_KEY);
    } catch {
      storageOk = false;
    }
    store.dispatch({ type: "reset" });
    store.reinitVein();
    setSampling(false);
    setDiscovery(null);
    store.reinitSteam();
    setTab("forest");
    document.getElementById("tab-gathering")?.focus();
    announce("system", storageOk ? "Progress reset." : "Storage unavailable — reset applies to this session only.");
  };

  const handleLegacyToggle = (): void => {
    store.toggleSteamLegacy();
    announce("legacy", "Controls updated.");
  };

  const handleFuelChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    store.dispatchSteam({
      kind: "setFuel",
      machineId: "steam-boiler",
      resourceId: event.target.value,
      nowMs: Date.now(),
    });
    announce("boiler", "Controls updated.");
  };

  const handleReserveChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const amount = Number(event.target.value);
    if (!Number.isInteger(amount) || amount < 0) {
      announce("boiler", "Enter a nonnegative whole number.");
      return;
    }
    store.dispatchSteam({ kind: "setReserve", machineId: "steam-boiler", amount, nowMs: Date.now() });
    announce("boiler", "Controls updated.");
  };

  const rowNoun = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) {
      const sourceId = action.id.slice("gather-".length);
      const override = GATHER_ROW_OVERRIDES[sourceId];
      if (override !== undefined) return override.noun;
      const source = steamContent.sources.find((s) => s.id === sourceId);
      const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
      return gain !== undefined ? steamResourceName(gain) : action.label;
    }
    return RECIPE_NOUNS[action.id.slice("recipe-".length)] ?? action.label;
  };

  const rowDetail = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) {
      const override = GATHER_ROW_OVERRIDES[action.id.slice("gather-".length)];
      return override?.detail ?? "Gather by hand";
    }
    const recipe = steamContent.recipes.find((r) => `recipe-${r.id}` === action.id);
    if (recipe === undefined) return "";
    if (recipe.stationId === "hand") return "Hand installation";
    return STATION_ROW_NAMES[recipe.stationId] ?? recipe.stationId;
  };

  const rowIconName = (action: SteamActionView): string => {
    const command = action.command;
    if (command !== null && command.kind === "gather") {
      const source = steamContent.sources.find((s) => s.id === command.sourceId);
      const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
      return gain ?? "pick";
    }
    if (command !== null && command.kind === "startRecipe") {
      const recipe = steamContent.recipes.find((r) => r.id === command.recipeId);
      if (recipe !== undefined) {
        const out = Object.keys(recipe.outputs)[0];
        if (out !== undefined) return out;
        if (recipe.installsStationId !== undefined) return recipe.installsStationId;
      }
    }
    return "pick";
  };

  const rowStampName = (action: SteamActionView): string => {
    const command = action.command;
    if (command === null) return "pick";
    if (command.kind === "startRecipe") return "bench";
    if (command.kind === "gather") {
      if (command.sourceId === "forest-wood") return "forest";
      if (command.sourceId === "spring-water") return "water";
    }
    return "pick";
  };

  const veinRowIconName = (id: string): string => {
    if (id === "vein-gather-wood") return "wood";
    if (id === "vein-gather-flint") return "flint";
    if (id.startsWith("forest-")) return id.slice("forest-".length);
    if (id.startsWith("craft-pickaxe-")) return "pick";
    if (id.startsWith("smelt-")) return "ingot";
    return "ore";
  };

  const renderRow = (action: SteamActionView, inInventory: boolean) => {
    const blocked = action.blocker !== null;
    const complete = action.state === "complete";
    const reasonText =
      action.blocker !== null && action.blocker.reason !== "already-installed"
        ? rowBlocker(action)
        : "";
    const target = action.blocker?.jump ?? null;
    const showJump = target !== null && !jumpNearby(action.id, target);
    const isWoodGather = action.id === "gather-forest-wood";
    const hideHeld = inInventory && (action.id === "gather-forest-wood" || action.id === "gather-mine-stone");
    const rowClasses = [
      "row",
      "action-row",
      isWoodGather ? "forest-gather" : "",
      inInventory && awaitingIds.has(action.id) ? "awaiting-stage" : "",
    ]
      .filter((part) => part !== "")
      .join(" ");
    const actionButton = (
      <button
        className={isWoodGather ? "button primary" : "button"}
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
        {inInventory ? <PixelIcon name={rowStampName(action)} className="tool-stamp" /> : null}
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
        {showJump && target !== null ? jumpLabel(target) : null}
      </button>
    );
    if (!inInventory) {
      return (
        <CompactAction
          key={action.id}
          id={action.id}
          state={action.state}
          icon={<PixelIcon name={rowIconName(action)} />}
          noun={rowNoun(action)}
          measure={[action.inputsText, action.outputsText].filter(Boolean).join(" → ")}
          stateText={reasonText || (complete ? "Complete" : "")}
          detail={<><small>{rowDetail(action)}</small>{jumpButton}{result(action.id, reasonText)}</>}
          action={actionButton}
        />
      );
    }
    return (
      <div className={rowClasses} data-state={action.state} key={action.id}>
        <div className="pixel-row-name">
          <PixelIcon name={rowIconName(action)} />
          <div>
            <b>{rowNoun(action)}</b>
            <small>{rowDetail(action)}</small>
          </div>
        </div>
        <div>
          <small>{action.inputsText}</small>
          <small>{hideHeld ? "" : action.outputsText}</small>
        </div>
        <div>
          {actionButton}
          {result(action.id, reasonText)}
          <small id={`${action.id}-reason`} className="reason">
            {reasonText || null}
          </small>
          {jumpButton}
        </div>
      </div>
    );
  };

  const onVeinGather = (sourceId: string, label: string, id: string): void => {
    if (sourceId === "forest-wood") forestSceneRef.current?.fell();
    if (sourceId === "forest-flint") forestSceneRef.current?.pulse("flint");
    store.dispatchVein({ kind: "gather", sourceId });
    announce(id, `${label} accepted.`);
  };

  const renderVeinRow = (row: VeinRow) => {
    const complete = row.complete === true;
    const reasonText = complete ? "Already crafted." : row.reason ?? "";
    const sprite = row.spriteId !== undefined
      ? spriteCell("mix", row.spriteId)
      : row.id.startsWith("smelt-") ? spriteCell("material", row.id.slice("smelt-".length)) : null;
    return (
      <CompactAction
        key={row.id}
        id={row.id}
        state={complete ? "complete" : reasonText ? "blocked" : "ready"}
        icon={sprite !== null ? <OreSprite cell={sprite} /> : <PixelIcon name={veinRowIconName(row.id)} />}
        noun={row.noun}
        measure={[row.inputsText, row.outputsText].filter(Boolean).join(" → ")}
        stateText={reasonText}
        detail={row.detail || message.owner === row.id ? (
          <>{row.detail && <small>{row.detail}</small>}{result(row.id, reasonText)}</>
        ) : null}
        action={<button
          className={row.primary ? "button primary" : "button"}
          id={row.id}
          aria-describedby={`${row.id}-reason`}
          aria-disabled={reasonText !== ""}
          aria-label={row.verb}
          onClick={row.onClick}
        >
          {complete && row.completeLabel != null ? row.completeLabel : row.verb}
        </button>}
      />
    );
  };

  const renderActionGroup = (name: string, actions: readonly VeinRow[]) => (
    <section className="compact-group" key={name}>
      <h3>{name}</h3>
      {actions.map((action) => renderVeinRow(action))}
    </section>
  );

  const forestEdgeRows: VeinRow[] = [
    {
      id: "vein-gather-wood",
      noun: "Wood",
      outputsText: "1 Wood",
      verb: "Cut wood",
      primary: true,
      onClick: () => onVeinGather("forest-wood", "Cut wood", "vein-gather-wood"),
    },
    {
      id: "vein-gather-flint",
      noun: "Flint",
      outputsText: "1 Flint",
      verb: "Gather flint",
      onClick: () => onVeinGather("forest-flint", "Gather flint", "vein-gather-flint"),
    },
    {
      id: "forest-dirt",
      noun: "Dirt",
      outputsText: "1 Dirt",
      verb: "Dig dirt",
      primary: true,
      onClick: () => onRiverbankPress("dirt"),
    },
  ];

  const riverWater = allTabAction("gather-spring-water");
  const onRiverbankPress = (resource: RiverbankAction): void => {
    const action = resource === "water" ? riverWater : allTabAction(`gather-forest-${resource}`);
    if (action === undefined) return;
    const before = store.getSteam().state?.inventory[resource] ?? ZERO;
    onActionClick(action, `forest-${resource}`);
    const gain = (store.getSteam().state?.inventory[resource] ?? ZERO).sub(before);
    if (!gain.gt(ZERO)) return;
    const verb = resource === "clay" || resource === "dirt" ? "Dug" : "Collected";
    announce(`forest-${resource}`, `${verb} ${gain.toString()} ${resource}.`);
    forestSceneRef.current?.pulse(resource);
  };
  const riverbankVeinRows: VeinRow[] = [
    {
      id: "forest-clay",
      noun: "Clay",
      outputsText: "1 Clay",
      verb: "Dig clay",
      primary: true,
      onClick: () => onRiverbankPress("clay"),
    },
    {
      id: "forest-gravel",
      noun: "Gravel",
      outputsText: "1 Gravel",
      verb: "Dig gravel",
      primary: true,
      onClick: () => onRiverbankPress("gravel"),
    },
    {
      id: "forest-water",
      noun: "Water",
      outputsText: "1 Water",
      verb: "Fill bucket",
      primary: true,
      reason: riverWater?.blocker == null ? "" : "Requires a bucket.",
      onClick: () => onRiverbankPress("water"),
    },
  ];

  const onMineStonePress = (): void => {
    const action = allTabAction("gather-mine-stone");
    if (action === undefined) return;
    const before = store.getSteam().state?.inventory["stone"] ?? ZERO;
    onActionClick(action, "mine-stone");
    const gain = (store.getSteam().state?.inventory["stone"] ?? ZERO).sub(before);
    if (!gain.gt(ZERO)) return;
    announce("mine-stone", `Dug ${gain.toString()} stone.`);
  };
  const smeltingGroups = veinContent.smeltRecipes.map((recipe) => {
    const ingotLabel = INGOT_LABELS[recipe.ingotId] ?? recipe.ingotId;
    const actions = recipe.sources.map((oreId): VeinRow => {
      const material = veinContent.materials.find((entry) => entry.id === oreId);
      const materialName = material?.displayName ?? oreId;
      const enough = (veinRuntime.state.stock[oreId] ?? ZERO).gte(d(1));
      const needText = `Need 1 ${materialName}.`;
      return {
        id: `smelt-${oreId}`,
        noun: materialName,
        inputsText: `1 ${materialName}`,
        outputsText: `1 ${ingotLabel}`,
        verb: "Smelt",
        reason: enough ? "" : needText,
        onClick: () => {
          if (!enough) {
            announce(`smelt-${oreId}`, needText);
            return;
          }
          store.dispatchVein({ kind: "smelt", oreId });
          announce(`smelt-${oreId}`, `${materialName} smelted into ${ingotLabel.toLowerCase()}.`);
        },
      };
    });
    return { name: ingotLabel, actions };
  });
  const craftingRows = veinContent.pickaxes.map((def): VeinRow => {
    const owned = veinRuntime.state.pickaxesOwned.includes(def.tier);
    const prereqDef =
      def.prerequisiteTier !== null
        ? veinContent.pickaxes.find((entry) => entry.tier === def.prerequisiteTier)
        : undefined;
    const prereqOwned = def.prerequisiteTier === null || veinRuntime.state.pickaxesOwned.includes(def.prerequisiteTier);
    const missing: string[] = [];
    for (const [id, qty] of Object.entries(def.inputs)) {
      const shortfall = qty.sub(veinRuntime.state.stock[id] ?? ZERO);
      if (shortfall.gt(ZERO)) {
        missing.push(`${shortfall.toString()} ${STOCK_LABELS[id] ?? id}`);
      }
    }
    const missingText = `Need ${missing.join(" and ")}.`;
    const prereqText = `Craft the ${prereqDef?.name ?? "previous pickaxe"} first.`;
    const reason = owned ? "" : !prereqOwned ? prereqText : missing.length > 0 ? missingText : "";
    return {
      id: `craft-pickaxe-${def.tier}`,
      noun: def.name,
      inputsText: Object.entries(def.inputs)
        .map(([id, qty]) => `${qty.toString()} ${STOCK_LABELS[id] ?? id}`)
        .join(" + "),
      outputsText: `1 ${def.name}`,
      verb: "Craft",
      complete: owned,
      completeLabel: "Crafted",
      reason,
      onClick: () => {
        if (owned) {
          announce(`craft-pickaxe-${def.tier}`, `${def.name} is already crafted.`);
          return;
        }
        if (!prereqOwned) {
          announce(`craft-pickaxe-${def.tier}`, prereqText);
          return;
        }
        if (missing.length > 0) {
          announce(`craft-pickaxe-${def.tier}`, missingText);
          return;
        }
        store.dispatchVein({ kind: "craftPickaxe", tier: def.tier });
        announce(`craft-pickaxe-${def.tier}`, `${def.name} crafted.`);
      },
    };
  });

  const veinState = veinRuntime.state;
  const equippedTier = equippedLevel(veinState);
  const equippedPick = veinContent.pickaxes.find((entry) => entry.tier === equippedTier);
  const identifiedCount = veinState.cells.filter((cell) => cell.identified).length;
  const fieldExhausted = identifiedCount >= veinContent.tuning.gridCells;
  const targetCell = veinState.cells[veinState.characterCell];

  const sceneSurface =
    tab === "forest" ? (
      <ForestScene ref={forestSceneRef} />
    ) : tab === "mine" ? (
      <VeinField cells={veinState.cells} characterCell={veinState.characterCell} />
    ) : (
      <StationScene kind={tab === "workshop" ? "crafting" : tab} />
    );

  const product = (id: string) => (RECIPE_NOUNS[id] ?? steamRecipeLabel(id)).replace(/\b[a-z]/g, c => c.toUpperCase());
  const productionRows: ProductionRow[] = [];
  if (station === "workbench") {
    productionRows.push(...craftingRows.map(row => ({ ...row, noun: row.noun.replace("pickaxe","Pickaxe") + " (Mine)" })));
  }
  for (const recipe of steamContent.recipes) {
    const install = recipe.installsStationId;
    if (station === "build" ? !install || !STATION_ROW_NAMES[install] : recipe.stationId !== station) continue;
    const action = allTabAction("recipe-" + recipe.id);
    if (!action) continue;
    const row = {
      id: action.id, noun: product(recipe.id), icon: rowIconName(action),
      inputsText: action.inputsText, outputsText: action.outputsText,
      verb: station === "build" ? "Build" : station === "furnace" ? "Smelt" : "Craft",
      complete: action.state === "complete", completeLabel: station === "build" ? "Built" : "Crafted",
      reason: action.state === "busy" ? "Crafting in progress" : rowBlocker(action),
      onClick: () => onActionClick(action),
    };
    if (recipe.id === "craft-mortar" || recipe.id.startsWith("crush-")) productionRows.unshift(row);
    else productionRows.push(row);
  }
  if (station === "build" && !state.machines.workbench?.installed) productionRows.push(craftingRows[0]);
  if (station === "furnace") {
    for (const group of smeltingGroups) {
      productionRows.push(...group.actions.map(row => ({ ...row, noun: group.name + " (Mine)", outputsText: "+1 · Instant", icon: "ingot" })));
    }
  }

  const threshold = veinContent.tuning.identificationThreshold;
  const breaking = !targetCell.identified && (sampling || targetCell.discoveredProgress > 0);
  const justIdentified = discovery === veinState.characterCell && targetCell.identified;
  const discoveryText = (mixId: string) =>
    `Discovered ${veinContent.mixes.find((entry) => entry.id === mixId)?.displayName ?? mixId} vein.`;
  const samples = breaking ? targetCell.discoveredProgress : justIdentified ? threshold : 0;
  const prospectReason = equippedTier <= 0 ? "Craft a pickaxe first in Production."
    : fieldExhausted ? "Every cell is already prospected." : "";

  const prospect = () => {
    if (prospectReason) {
      announce("prospect", prospectReason);
      return;
    }
    if (!breaking) {
      store.dispatchVein({ kind: "discover" });
      setSampling(true);
      announce("prospect", "Break samples to identify the vein.");
      return;
    }
    const { state: next } = store.dispatchVein({ kind: "mineBlock" });
    const cell = next.cells[next.characterCell];
    if (cell.identified) {
      setDiscovery(next.characterCell);
      setSampling(false);
      announce("prospect", discoveryText(cell.mixId));
    } else {
      announce("prospect", `Sample collected. ${threshold - cell.discoveredProgress} to go.`);
    }
  };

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

  const discoveredVeinCells: { index: number; cell: VeinCell }[] = [];
  for (let index = 0; index < veinState.cells.length; index += 1) {
    const cell = veinState.cells[index];
    if (!cell.identified) continue;
    if (index === discovery) discoveredVeinCells.unshift({ index, cell });
    else discoveredVeinCells.push({ index, cell });
  }

  const veinActionResult = (index: number): ReactNode =>
    message.owner === `mine-vein-${index}` && message.text !== ""
      ? <span className="depth-note--warn">{message.text}</span>
      : null;

  const onVeinRowAction = (index: number, mixName: string, blockedNote: string | null): void => {
    if (blockedNote !== null) return;
    const transition = store.dispatchVein({ kind: "mineVein", cellIndex: index });
    if (transition.blockReason === "tool-gap") {
      announce(`mine-vein-${index}`, "Too hard for your pickaxe.");
      return;
    }
    if (!transition.state.cells[index].identified) {
      announce("veins", `${mixName} vein depleted.`);
      return;
    }
    announce(`mine-vein-${index}`, "");
  };

  const boilerControlsBlock = (
    <div id="boiler-controls" hidden={!boilerInstalled}>
      <h3>Steam boiler</h3>
      {result("boiler")}
      <div className="controls">
        <button
          className="button"
          id="toggle-steam-boiler"
          data-command="boiler"
          onClick={() => {
            if (toggleBoilerAction !== undefined) onActionClick(toggleBoilerAction, "boiler");
          }}
        >
          {toggleBoilerAction?.verb}
        </button>
        <label>
          Boiler fuel
          <select id="fuel-steam-boiler" value={selectedFuel} onChange={handleFuelChange}>
            {fuelAlternatives.map((fuel) => (
              <option key={fuel.resourceId} value={fuel.resourceId}>
                {steamResourceName(fuel.resourceId)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fuel reserve
          <input
            id="reserve-steam-boiler"
            type="number"
            value={boiler.reserve}
            min={0}
            step={1}
            inputMode="numeric"
            onChange={handleReserveChange}
          />
        </label>
      </div>
    </div>
  );

  const boilerStatusBlock = (
    <>
      <p id="boiler-status" className={boilerShortage ? "shortage" : undefined}>
        {boilerStatus}
      </p>
      <button
        className="jump"
        id="boiler-jump"
        data-jump={boilerJumpTarget?.controlId}
        hidden={boilerJumpTarget === null}
        onClick={() => {
          if (boilerJumpTarget !== null) jumpTo(boilerJumpTarget);
        }}
      >
        {boilerJumpTarget !== null ? jumpLabel(boilerJumpTarget) : null}
      </button>
      <button
        className="jump"
        id="boiler-fuel-jump"
        data-jump={fuelReserveJump?.controlId}
        hidden={fuelReserveJump === null}
        onClick={() => {
          if (fuelReserveJump !== null) jumpTo(fuelReserveJump);
        }}
      >
        {fuelReserveJump !== null ? jumpLabel(fuelReserveJump) : null}
      </button>
    </>
  );

  const utilityKv = (
    <dl className="kv" id="utility">
      <div>
        <dt>Supply</dt>
        <dd>{utilityRow !== null ? `${utilityRow.supply.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Requested</dt>
        <dd>{utilityRow !== null ? `${utilityRow.request.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Allocated</dt>
        <dd>{utilityRow !== null ? `${utilityRow.allocated.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Unused</dt>
        <dd>{utilityRow !== null ? `${utilityRow.unused.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Water available</dt>
        <dd>{waterText}</dd>
      </div>
      <div>
        <dt>Fuel selected</dt>
        <dd>{steamResourceName(selectedFuel)}</dd>
      </div>
      <div>
        <dt>Fuel reserve</dt>
        <dd>{fuelReserveText}</dd>
      </div>
      <div>
        <dt>Prepaid burn left</dt>
        <dd>{burnText}</dd>
      </div>
    </dl>
  );

  const legacyBlock = (
    <section id="legacy-plant" hidden={state.legacy === undefined}>
      <h3>Legacy Plant</h3>
      <p className="muted" id="legacy-state">
        {state.legacy !== undefined
          ? `Saved coal-first priority · ${state.legacy.labSharePercent}% lab share · ${
              state.legacy.enabled ? "Enabled" : "Paused"
            }.`
          : null}
      </p>
      <div className="controls">
        <button className="button" id="toggle-legacy-plant" data-command="legacy" onClick={handleLegacyToggle}>
          {state.legacy?.enabled ? "Pause legacy plant" : "Enable legacy plant"}
        </button>
        <label>
          <input
            type="number"
            id="legacy-share"
            min={0}
            max={100}
            step={1}
            defaultValue={state.legacy?.labSharePercent}
          />
        </label>
      </div>
      {result("legacy")}
      <dl className="kv" id="legacy-rates">
        {view.legacyRates !== null && state.legacy !== undefined ? (
          <>
            <div>
              <dt>Generators</dt>
              <dd>
                {state.legacy.generatorCount} owned · {view.legacyRates.power.toString()} power/s
              </dd>
            </div>
            <div>
              <dt>Labs</dt>
              <dd>
                {state.legacy.labCount} owned · {view.legacyRates.science.toString()} science/s
              </dd>
            </div>
            {view.legacyRates.fleets.map((fleet) => (
              <div key={fleet.oreId}>
                <dt>{steamResourceName(fleet.oreId)} drills</dt>
                <dd>
                  {fleet.owned} owned · {fleet.rate.toString()}/s
                </dd>
              </div>
            ))}
          </>
        ) : null}
      </dl>
    </section>
  );

  const processorBody = (
    <>
      <div className="controls" id="processor-controls">
        <span>
          <button
            className="button"
            id="run-steam-processor"
            data-command="once"
            aria-describedby="run-reason"
            aria-disabled={Boolean(runAction?.blocker)}
            onClick={() => {
              if (runAction !== undefined) onActionClick(runAction, "processor");
            }}
          >
            {runAction?.verb}
          </button>
          <small id="run-reason" style={{ display: "block" }}>
            {runReasonText || null}
          </small>
        </span>
        <button
          className="button"
          id="repeat-steam-processor"
          data-command="repeat"
          hidden={repeatAction?.visible !== true}
          aria-disabled={Boolean(repeatAction?.blocker)}
          onClick={() => {
            if (repeatAction !== undefined) onActionClick(repeatAction, "processor");
          }}
        >
          Repeat batches
        </button>
        <button
          className="button"
          id="toggle-steam-processor"
          data-command="processor"
          hidden={processor.runMode === "off"}
          onClick={() => {
            if (toggleProcessorAction !== undefined) onActionClick(toggleProcessorAction, "processor");
          }}
        >
          {toggleProcessorAction?.verb}
        </button>
        <button
          className="button"
          id="stop-repeat-steam-processor"
          data-command="stop"
          hidden={processor.runMode !== "repeat"}
          onClick={() => {
            if (stopAction !== undefined) onActionClick(stopAction, "processor");
          }}
        >
          Finish current batch
        </button>
      </div>
      {result("processor", runReasonText)}
      <p id="processor-status" className={processorShortage ? "shortage" : undefined}>
        {processorStatus}
      </p>
      <button
        className="jump"
        id="processor-jump"
        data-jump={processorJump?.controlId}
        hidden={processorJump === null}
        onClick={() => {
          if (processorJump !== null) jumpTo(processorJump);
        }}
      >
        {processorJump !== null ? jumpLabel(processorJump) : null}
      </button>
      <div className="progress">
        <small id="processor-progress">{processorProgress}</small>
        <progress
          aria-label="Steam batch progress"
          id="processor-meter"
          max={batch?.durationTicks ?? 5}
          value={processorElapsed}
        />
      </div>
      <div className="progress">
        <small id="proof-label">
          {clampCurrent(view.proof.ticks, view.proof.ticksTarget)}/{view.proof.ticksTarget} productive s
        </small>
        <progress
          aria-label="Uninterrupted Steam proof in seconds"
          id="proof-meter"
          max={view.proof.ticksTarget}
          value={clampCurrent(view.proof.ticks, view.proof.ticksTarget)}
        />
        <small id="proof-batches">
          {clampCurrent(view.proof.batches, view.proof.batchesTarget)}/{view.proof.batchesTarget} repeat batches
        </small>
      </div>
      <div className="notice" id="victory" hidden={!view.proof.won}>
        <h3>Steam Age complete</h3>
        <p>
          Six consecutive repeat batches deposited 12 copper ingots in 30 productive seconds. Future LV machines will
          turn Steam into electrical power.
        </p>
      </div>
    </>
  );

  const inInventory = tab === "inventory";
  const stockPanel = (
    <section className="panel stock-panel" id="stock" tabIndex={-1} data-requirements="M02 M04">
      <div className="work-switch">
        <button className="button" aria-pressed={stockOnly} onClick={() => setStockOnly(true)}>All resources</button>
        <button className="button" aria-pressed={!stockOnly} onClick={() => setStockOnly(false)}>Gather by hand</button>
      </div>
      <details id="stock-details" open className={stockOnly ? "" : "secondary-pane"}>
        <summary>All resources</summary>
        <small>Every resource · available, reserved and net rate</small>
        <ul className="ledger" id="ledger">
          {view.stockRows.map((row) => {
            const materialSprite = spriteCell("material", row.resourceId);
            return (
              <li key={row.resourceId}>
                <span className="pixel-ledger-name">
                  {materialSprite !== null ? <OreSprite cell={materialSprite} /> : <PixelIcon name={row.resourceId} />}
                  {row.name}
                </span>
                <div>
                  <b>{row.available}</b>
                  {(row.reserved !== "" || row.net !== "") && (
                    <small>{[row.reserved, row.net].filter((part) => part !== "").join(" · ")}</small>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </details>
      <div className={stockOnly ? "secondary-pane" : ""}>
      <small id="inventory-phase">{phaseText}</small>
      <div className="production-head" aria-hidden="true">
        <span>Item</span>
        <span>Output / cost</span>
        <span>Action</span>
      </div>
      <div id="inventory-gather">
        {inInventory ? gatherRows.map((action) => renderRow(action, true)) : null}
      </div>
      <small id="inventory-steam-rate">{steamRateText}</small>
      </div>
    </section>
  );

  const workDiv = (
    <div className="work stack">
      <section className="compact-worksite" id="inventory" role="tabpanel" aria-labelledby="tab-inventory" hidden={!inInventory}>
        <h2>Inventory</h2>
        {inInventory ? <div className="scene-surface">{sceneSurface}</div> : null}
        {stockPanel}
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
      <section id="gathering" role="tabpanel" aria-labelledby="tab-gathering" hidden={topTab !== "gathering"}>
        <nav className="rail" role="tablist" aria-label="Gathering locations" aria-orientation="vertical"
          onKeyDown={(event) => {
            let next: LocationId;
            if (event.key === "Home") next = "forest";
            else if (event.key === "End") next = "mine";
            else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
              next = location === "forest" ? "mine" : "forest";
            } else return;
            event.preventDefault();
            setLocation(next);
            document.getElementById(`tab-${next}`)?.focus();
          }}
        >
          {LOCATIONS.map(({ id, label }) => (
            <button key={id} className="plate" role="tab" id={`tab-${id}`} title={label}
              aria-controls={id} aria-selected={location === id} tabIndex={location === id ? 0 : -1}
              onClick={() => setLocation(id)}
            >
              <PixelIcon name={id} /><span className="caption">{label}</span>
            </button>
          ))}
        </nav>
        <section className="compact-worksite" id="forest" role="tabpanel" aria-labelledby="tab-forest" data-requirements="M01 M02" hidden={tab !== "forest"}>
          <h2 className="screen-title">Forest</h2>
          {tab === "forest" ? <div className="scene-surface">{sceneSurface}</div> : null}
          <div id="forest-actions" className="panel compact-actions" aria-label="Available actions">
            {tab === "forest" ? [
              renderActionGroup("Forest edge", forestEdgeRows),
              renderActionGroup("Riverbank", riverbankVeinRows),
            ] : null}
          </div>
        </section>
        <section className="compact-worksite" id="mine" role="tabpanel" aria-labelledby="tab-mine" hidden={tab !== "mine"} data-requirements="M01 M03 M08">
          <div className="heading">
            <h2 className="screen-title">Mine</h2>
            <small id="tool-state">{equippedPick !== undefined ? equippedPick.name : "Bare hands"}</small>
          </div>
          {tab === "mine" ? <div className="scene-surface">{sceneSurface}</div> : null}
          <div className="panel">
            <div className="mine-tools">
              <section id="mine-controls" className="compact-group">
                <h3>Prospecting</h3>
                <div className="compact-row">
                  <div>
                    {equippedTier > 0 && (
                      <div className="progress">
                        <div className="compact-measure" id="identifying-progress">{samples} / {threshold} samples</div>
                        <progress aria-label="Samples" value={samples} max={threshold} />
                      </div>
                    )}
                    <small id="discover-vein-reason" className="compact-reason">{prospectReason}</small>
                    {result("prospect", prospectReason)}
                    {!prospectReason && message.owner !== "prospect" && (
                      <small>{breaking ? "Break samples to identify the vein."
                        : justIdentified ? discoveryText(targetCell.mixId) : "Search the rock field."}</small>
                    )}
                  </div>
                  <button className="button primary" id="discover-vein" aria-disabled={!!prospectReason}
                    aria-describedby={prospectReason ? "discover-vein-reason" : "identifying-progress"} onClick={prospect}>
                    {breaking ? "Break sample" : "Search for a vein"}
                  </button>
                </div>
              </section>
              <section id="mine-actions" className="compact-group">
                <h3>Loose stone</h3>
                <div className="compact-row">
                  <div>
                    <div className="pixel-row-name"><PixelIcon name="stone" /><b>{(state.inventory["stone"] ?? ZERO).toString()} Stone</b></div>
                    {result("mine-stone")}
                    {message.owner !== "mine-stone" && <small>+1 Stone per dig</small>}
                  </div>
                  <button className="button" id="mine-stone" aria-label="Dig stone" onClick={onMineStonePress}>Dig stone</button>
                </div>
              </section>
            </div>
            <div className="vein-heading">
              <p id="vein-counter">Prospected veins: {identifiedCount} of {veinContent.tuning.gridCells}</p>
              <small id="equipped-pickaxe-level">Equipped pickaxe · Level {equippedTier}</small>
            </div>
            {result("veins")}
            <div id="vein-list" ref={listRef} tabIndex={identifiedCount > 3 ? 0 : undefined}>
              {tab === "mine" ? discoveredVeinCells.map(({ index, cell }) => {
                const mix = veinContent.mixes.find((entry) => entry.id === cell.mixId);
                const mixName = mix?.displayName ?? cell.mixId;
                return (
                  <VeinDepthRow
                    key={`mine-vein-${index}`}
                    cellIndex={index}
                    cell={cell}
                    mixName={mixName}
                    equippedTier={equippedTier}
                    content={veinContent}
                    actionResult={veinActionResult(index)}
                    onAction={(blockedNote) => onVeinRowAction(index, mixName, blockedNote)}
                  />
                );
              }) : null}
            </div>
          </div>
        </section>
      </section>
      <section className="compact-worksite" id="workshop" role="tabpanel" aria-labelledby="tab-workshop" hidden={tab !== "workshop"} data-requirements="M01 M02 M03">
        {tab === "workshop" && <Production key={revision} state={state} stations={STATION_ROW_NAMES} rows={productionRows} station={station} focus={pendingFocusRef.current} open={openStation} product={product} />}
      </section>
      <section className="compact-worksite" id="power" role="tabpanel" aria-labelledby="tab-power" hidden={tab !== "power"} data-requirements="M03 M04 M08">
        <div className="heading">
          <h2>Power</h2>
        </div>
        {tab === "power" ? <div className="scene-surface">{sceneSurface}</div> : null}
        <div className="power-split">
          <div className="work-switch">
            <button className="button" aria-pressed={!budget} onClick={() => setBudget(false)}>Installation</button>
            <button className="button" aria-pressed={budget} onClick={() => setBudget(true)}>Steam budget</button>
          </div>
          <div className={"panel"+(budget ? " secondary-pane" : "")}>
          <h3>Steam supply</h3>
          <div id="power-actions">
            {tab === "power" ? rows.map((action) => renderRow(action, false)) : null}
          </div>
          {boilerControlsBlock}
          {boilerStatusBlock}
          {legacyBlock}
          </div>
          <div className={"panel"+(budget ? "" : " secondary-pane")}>
            <h3>Steam budget</h3>
            {utilityKv}
          </div>
        </div>
      </section>
      <section className="compact-worksite" id="tower" role="tabpanel" aria-labelledby="tab-tower" hidden={tab !== "tower"} data-requirements="M03 M04 M05 M09">
        <div className="heading">
          <h2>Tower</h2>
        </div>
        {tab === "tower" ? <div className="scene-surface">{sceneSurface}</div> : null}
        <div className="panel">
          <div id="tower-actions">
            {tab === "tower" ? rows.map((action) => renderRow(action, false)) : null}
          </div>
          <p className="muted">
            Steam-smelt copper uses 1 copper ore and 4 Steam per second for 5 productive seconds. Output is 2 copper
            ingots.
          </p>
          {processorBody}
        </div>
      </section>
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
          onProduction={recipeId => {
            setBookOpen(false);
            const destination = rowHomePanel("recipe-"+recipeId);
            jumpTo({tab: destination, controlId: "recipe-"+recipeId});
          }}
          onClose={() => {
            setBookOpen(false);
            document.getElementById("open-quest-book")?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
