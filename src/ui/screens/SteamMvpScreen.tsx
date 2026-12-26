import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { ForestScene, type ForestSceneHandle } from "../components/ForestScene";
import { VeinField } from "../components/VeinField";
import { cellMinable, equippedLevel } from "../../engine/vein";
import { steamContent, veinContent } from "../../content";
import { createInitialSteamState } from "../../engine/steam";
import { VEIN_SAVE_KEY } from "../../engine/save/schema";
import { ZERO, d } from "../../lib/decimal";
import { store } from "../../state/store";
import {
  selectSteamView,
  steamInputJumpTarget,
  steamRecipeLabel,
  steamResourceName,
  steamSourceLabel,
  steamUnit,
  type SteamActionView,
  type SteamBlockerView,
  type SteamGoalView,
  type SteamJumpTarget,
  type SteamOfflineSummaryView,
  type SteamTabId,
  type SteamViewModel,
} from "../../state/steam-selectors";

type ScreenTab = SteamTabId | "inventory";

const SCREEN_TABS: readonly { id: ScreenTab; label: string }[] = [
  { id: "forest", label: "Forest" },
  { id: "mine", label: "Mine" },
  { id: "workshop", label: "Workshop" },
  { id: "power", label: "Power" },
  { id: "tower", label: "Tower" },
  { id: "inventory", label: "Inventory" },
];

const SOURCE_TABS: readonly SteamTabId[] = ["forest", "mine", "workshop", "power", "tower"];

const RECIPE_NOUNS: Readonly<Record<string, string>> = {
  "build-workbench": "Workbench",
  "craft-stone-pick": "Stone pick",
  "build-furnace": "Furnace",
  "make-charcoal": "Charcoal",
  "smelt-copper": "Copper ingot",
  "smelt-tin": "Tin ingot",
  "alloy-bronze": "Bronze ingot",
  "build-boiler": "Steam boiler",
  "build-processor": "Steam processor",
};

const OVERVIEW_GATHER_IDS: readonly string[] = [
  "gather-forest-wood",
  "gather-mine-stone",
  "gather-mine-copper",
  "gather-mine-tin",
  "gather-mine-coal",
  "gather-mine-iron",
];

const OVERVIEW_WORKSHOP_IDS: readonly string[] = ["recipe-build-workbench", "recipe-craft-stone-pick", "recipe-build-furnace"];

const OVERVIEW_PROCESSING_IDS: readonly string[] = [
  "recipe-make-charcoal",
  "recipe-smelt-copper",
  "recipe-smelt-tin",
  "recipe-alloy-bronze",
];

const PROCESSING_ROW_IDS: ReadonlySet<string> = new Set(OVERVIEW_PROCESSING_IDS);
const POWER_TOWER_ROW_IDS: ReadonlySet<string> = new Set(["gather-spring-water", "recipe-build-boiler", "recipe-build-processor"]);
const AWAITING_WITHOUT_PICK: readonly string[] = ["gather-mine-copper", "gather-mine-tin", "gather-mine-coal", "recipe-build-furnace"];

const REASON_TEXT: Readonly<Record<string, string>> = {
  locked: "Locked.",
  "missing-input": "Missing inputs.",
  busy: "Busy.",
  "already-installed": "Complete",
  disabled: "Paused.",
  "no-order": "No order.",
  "no-water": "No water.",
  "no-fuel": "No fuel.",
  "fuel-reserved": "Fuel reserved.",
  "insufficient-utility": "Insufficient Steam.",
  "invalid-command": "Unavailable.",
};

interface QuickEntry {
  key: string;
  label: string;
  value: string;
  unit: string;
}

function useNarrowLayout(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => undefined;
      const mql = window.matchMedia("(max-width: 959px)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => (typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 959px)").matches : false),
    () => false,
  );
}

function describeBlocker(
  blocker: SteamBlockerView,
  context?: { machineId?: string; view?: SteamViewModel },
): string {
  switch (blocker.reason) {
    case "locked": {
      const gateLabel = String(blocker.args.gateLabel ?? "");
      if (blocker.jump?.controlId === "recipe-build-workbench") return "Needs a workbench.";
      return `Requires ${gateLabel}.`;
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

function offlineSummaryText(summary: SteamOfflineSummaryView): string {
  const ingotNumber = summary.ingotDelta.toNumber();
  const hasIngot = ingotNumber !== 0;
  const awaySuffix =
    summary.elapsedMs >= 1000 * (summary.simulatedTicks + 1)
      ? ` of ${Math.floor(summary.elapsedMs / 1000)} s away`
      : "";
  const totalSuffix =
    summary.totalBatches > summary.repeatBatches ? `, ${summary.totalBatches} total batches` : "";
  const ingotSuffix = hasIngot
    ? `, ${ingotNumber > 0 ? "+" : ""}${steamUnit(ingotNumber, "copper-ingot")}`
    : "";
  return `${summary.simulatedTicks} s simulated${awaySuffix}, ${summary.repeatBatches} repeat batches${totalSuffix}${ingotSuffix}${
    summary.won ? ", Steam Age complete." : "."
  }`;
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
  noun: string;
  detail: string;
  inputsText: string;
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

export function SteamMvpScreen() {
  const runtime = useSyncExternalStore(store.subscribe, store.getSteam);
  const veinRuntime = useSyncExternalStore(store.subscribe, store.getVein);
  const narrow = useNarrowLayout();
  const [tab, setTab] = useState<ScreenTab>("forest");
  const [pin, setPin] = useState<string>("q-wood");
  const [announcement, setAnnouncement] = useState("");
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [quickChanges, setQuickChanges] = useState<Readonly<Record<string, string>>>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const pendingFocusRef = useRef<string | null>(null);
  const tabRefs = useRef(new Map<ScreenTab, HTMLButtonElement | null>());
  const settingsChipRef = useRef<HTMLButtonElement | null>(null);
  const prevFactsRef = useRef<Record<string, boolean> | null>(null);
  const prevCountersRef = useRef<Record<string, number> | null>(null);
  const prevPinRef = useRef<string | null>(null);
  const prevBlockerSigRef = useRef<string | null>(null);
  const prevQuickRef = useRef<Record<string, string> | null>(null);
  const lastActionRef = useRef<string | null>(null);
  const pinClickRef = useRef(false);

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
      ...selectSteamView(state, steamContent, baseTab, pin),
      offlineSummary: runtime.offlineSummary,
      recovery: runtime.recovery,
    }),
    [state, runtime, baseTab, pin],
  );

  const allTabViews = useMemo(
    () => SOURCE_TABS.map((sourceTab) => selectSteamView(state, steamContent, sourceTab, pin)),
    [state, pin],
  );

  useEffect(() => {
    const goal = view.goals.find((g) => g.id === pin);
    if (goal !== undefined && !goal.complete) return;
    const next = view.goals.find((g) => !g.complete);
    if (next !== undefined) {
      setPin(next.id);
      return;
    }
    if (view.goals.length > 0) setPin(view.goals[view.goals.length - 1].id);
  }, [view, pin]);

  useEffect(() => {
    const messages: string[] = [];
    const prevFacts = prevFactsRef.current;
    const prevCounters = prevCountersRef.current;
    if (prevCounters !== null) {
      for (const goal of steamContent.goals) {
        goal.events.forEach((event, index) => {
          if (event.kind !== "recipe") return;
          const key = `${goal.id}#${index}`;
          const delta = (state.counters[key] ?? 0) - (prevCounters[key] ?? 0);
          if (delta > 0) {
            messages.push(`${steamRecipeLabel(event.recipeId)} complete${delta > 1 ? ` ×${delta}` : ""}`);
          }
        });
      }
    }
    if (prevFacts !== null) {
      for (const goal of steamContent.goals) {
        const isProof = goal.events.some((event) => event.kind === "proof");
        if (isProof && state.facts[goal.id] === true && prevFacts[goal.id] !== true) {
          messages.push("Steam Age complete");
        }
      }
    }
    if (prevPinRef.current !== null && prevPinRef.current !== pin) {
      if (pinClickRef.current) pinClickRef.current = false;
      else {
        const goal = view.goals.find((g) => g.id === pin);
        if (goal !== undefined) messages.push(`Next goal: ${goal.title}`);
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
    prevPinRef.current = pin;
    prevBlockerSigRef.current = sig;
    if (messages.length > 0) setAnnouncement(messages.join(" · "));
  }, [state, view, pin]);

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
    const close = (): void => {
      setSettingsOpen(false);
      setResetArmed(false);
      chip?.focus();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") close();
    };
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (chip !== null && target instanceof Node && chip.contains(target)) return;
      close();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [settingsOpen]);

  const quickEntries = useMemo<readonly QuickEntry[]>(() => {
    const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
    const isRunning = utilityRow !== null && utilityRow.allocated.gt(ZERO);
    const isBronze = state.facts["q-bronze"] === true;
    const isPick = state.facts["q-pick"] === true;
    const boilerDef = steamContent.machines.find((m) => m.id === "steam-boiler");
    const fuelAlternatives = boilerDef?.fuelAlternatives ?? [];
    const boilerView = view.machineViews["steam-boiler"];
    const fuel = boilerView !== undefined ? (boilerView.selectedFuel ?? fuelAlternatives[0]?.resourceId ?? "") : "";
    const water = (state.inventory["water"] ?? ZERO).toString();
    const wood = (state.inventory["wood"] ?? ZERO).toString();
    const ingots = (state.inventory["copper-ingot"] ?? ZERO).toString();
    const supply = utilityRow !== null ? utilityRow.supply.toString() : "0";
    const request = utilityRow !== null ? utilityRow.request.toString() : "0";
    const completed = steamContent.goals.filter((goal) => state.facts[goal.id] === true).length;
    if (isBronze) {
      return [
        {
          key: "copper",
          label: "Copper ore",
          value: (state.inventory["copper"] ?? ZERO).toString(),
          unit: isRunning ? "−0.2/s" : "per batch",
        },
        {
          key: fuel,
          label: steamResourceName(fuel),
          value: (state.inventory[fuel] ?? ZERO).toString(),
          unit: isRunning ? "−0.1/s" : "selected fuel",
        },
        { key: "water", label: "Water", value: water, unit: isRunning ? "−1/s" : "boiler" },
        { key: "copper-ingot", label: "Copper ingots", value: ingots, unit: isRunning ? "+0.4/s" : "output" },
        { key: "steam", label: "Steam", value: `${supply} / ${request}`, unit: "supply / demand" },
        {
          key: "proof",
          label: "Steam proof",
          value: `${view.proof.batches} / ${view.proof.batchesTarget}`,
          unit: `${view.proof.ticks} / ${view.proof.ticksTarget} s`,
        },
      ];
    }
    return [
      { key: "wood", label: "Wood", value: wood, unit: "+1 / gather" },
      { key: "stone", label: "Loose stone", value: (state.inventory["stone"] ?? ZERO).toString(), unit: "+1 / gather" },
      {
        key: "bench",
        label: "Workbench",
        value: state.machines["workbench"]?.installed === true ? "Built" : "—",
        unit: "2 wood",
      },
      { key: "pick", label: "Stone pick", value: isPick ? "Crafted" : "—", unit: "2 wood · 2 stone" },
      {
        key: "copper",
        label: "Copper ore",
        value: (state.inventory["copper"] ?? ZERO).toString(),
        unit: isPick ? "+1 / mine" : "Requires pick",
      },
      { key: "goals", label: "Quests", value: `${completed} / ${steamContent.goals.length}`, unit: "completed" },
    ];
  }, [state, view]);

  useEffect(() => {
    const prev = prevQuickRef.current;
    const next: Record<string, string> = {};
    for (const entry of quickEntries) next[entry.key] = entry.value;
    prevQuickRef.current = next;
    if (prev === null) return;
    const lastAction = lastActionRef.current;
    setQuickChanges((old) => {
      let changed = false;
      const nextFlags: Record<string, string> = {};
      for (const entry of quickEntries) {
        let attr: string | undefined;
        if (prev[entry.key] !== undefined && prev[entry.key] !== entry.value) attr = "true";
        else if (lastAction !== null && lastAction !== entry.key) attr = "false";
        else attr = old[entry.key];
        if (attr !== old[entry.key]) changed = true;
        if (attr !== undefined) nextFlags[entry.key] = attr;
      }
      return changed ? nextFlags : old;
    });
  }, [quickEntries]);

  const selectTab = (id: ScreenTab, moveFocus: boolean): void => {
    setTab(id);
    if (moveFocus) tabRefs.current.get(id)?.focus();
  };

  const pick = state.facts["q-pick"] === true;
  const bronze = state.facts["q-bronze"] === true;
  const furnaceInstalled = state.machines["furnace"]?.installed === true;
  const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
  const running = utilityRow !== null && utilityRow.allocated.gt(ZERO);
  const supplyText = utilityRow !== null ? utilityRow.supply.toString() : "0";
  const allocatedText = utilityRow !== null ? utilityRow.allocated.toString() : "0";
  const woodText = (veinRuntime.state.stock["wood"] ?? ZERO).toString();
  const flintText = (veinRuntime.state.stock["flint"] ?? ZERO).toString();
  const copperIngotText = (veinRuntime.state.stock["copperIngot"] ?? ZERO).toString();
  const ironIngotText = (veinRuntime.state.stock["ironIngot"] ?? ZERO).toString();
  const waterText = (state.inventory["water"] ?? ZERO).toString();

  const awaitingIds = new Set<string>();
  if (!pick && state.legacy === undefined) {
    for (const id of AWAITING_WITHOUT_PICK) awaitingIds.add(id);
  }
  if (!bronze && state.legacy === undefined) awaitingIds.add("gather-mine-iron");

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
  const workshopRows = OVERVIEW_WORKSHOP_IDS.map((id) => allTabAction(id)).filter(
    (a): a is SteamActionView => a !== undefined,
  );
  const processingRows = OVERVIEW_PROCESSING_IDS.map((id) => allTabAction(id)).filter(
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
      if (POWER_TOWER_ROW_IDS.has(id)) return { panel: "steam", hidden: !bronze };
      if (PROCESSING_ROW_IDS.has(id)) return { panel: "main", hidden: !furnaceInstalled };
      if (OVERVIEW_GATHER_IDS.includes(id) || OVERVIEW_WORKSHOP_IDS.includes(id)) {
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

  const manual = state.manualBatch;
  const manualRecipe = manual !== null ? steamContent.recipes.find((r) => r.id === manual.recipeId) : undefined;
  const manualText =
    manual !== null && manualRecipe !== undefined
      ? `${steamRecipeLabel(manual.recipeId)} · ${manual.ticksRemaining} s remaining`
      : "Manual slot empty";
  const manualMeterMax = manualRecipe?.durationTicks ?? 1;
  const manualMeterValue =
    manual !== null && manualRecipe !== undefined ? manualRecipe.durationTicks - manual.ticksRemaining : 0;
  const manualLaneText =
    manual !== null && manualRecipe !== undefined
      ? `${steamRecipeLabel(manual.recipeId)} · ${manual.ticksRemaining} s`
      : furnaceInstalled
        ? "Furnace idle"
        : "";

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

  const pinnedGoal = view.pinnedGoal;
  const pinWon = pinnedGoal !== null && pinnedGoal.isProof && pinnedGoal.complete;
  const pinJumpTarget: SteamJumpTarget | null = pinWon
    ? { tab: "tower", controlId: "run-steam-processor" }
    : (pinnedGoal?.jump ?? null);
  const pinJumpHidden = (tab === "forest" || tab === "inventory") && pin === "q-wood";
  const pinJumpText = pinWon
    ? "Inspect Tower"
    : pinJumpTarget !== null
      ? `Go to ${jumpLabel(pinJumpTarget).replace(/^Go to /, "").toLowerCase()}`
      : "";
  const pinHelp = pinWon
    ? "LV remains a future milestone."
    : view.pinnedHelpBlocker !== null
      ? describeBlocker(view.pinnedHelpBlocker)
      : "";

  const eraText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : "Stone Age";
  const phaseText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : pick ? "Ore processing" : "Hand gathering";
  const steamRateText = running
    ? `${supplyText} supplied · ${allocatedText} allocated`
    : utilityRow !== null && utilityRow.request.gt(ZERO)
      ? "Awaiting Steam"
      : "No active demand";

  const summary = view.offlineSummary;
  const offlineHidden = !(summary !== null && !offlineDismissed);

  const onActionClick = (action: SteamActionView): void => {
    if (action.blocker !== null) {
      setAnnouncement(action.kind === "row" ? describeBlocker(action.blocker) : runReasonText || "An order is active.");
      return;
    }
    if (action.command === null) return;
    const command = action.command;
    if (action.id === "gather-forest-wood") forestSceneRef.current?.fell();
    store.dispatchSteam({ ...command, nowMs: Date.now() });
    const source = command.kind === "gather" ? steamContent.sources.find((s) => s.id === command.sourceId) : undefined;
    lastActionRef.current =
      command.kind === "gather" && source !== undefined ? Object.keys(source.gain)[0] : null;
    let accepted = `${action.label} accepted.`;
    if (command.kind === "gather" || command.kind === "startRecipe") {
      const fresh = store.getSteam().state;
      if (fresh !== null) {
        const goalsAfter = selectSteamView(fresh, steamContent, baseTab, pin).goals;
        const current = goalsAfter.find((g) => g.id === pin);
        if (current === undefined || current.complete) {
          const next = goalsAfter.find((g) => !g.complete) ?? goalsAfter[goalsAfter.length - 1] ?? null;
          if (next !== null && next.id !== pin) {
            accepted += ` Next goal: ${next.title}.`;
            pinClickRef.current = true;
          }
        }
      }
    }
    setAnnouncement(
      command.kind === "gather" || command.kind === "startRecipe"
        ? accepted
        : command.kind === "runMachine"
          ? command.mode === "once"
            ? "Single batch ordered."
            : "Repeat enabled."
          : command.kind === "stopRepeat"
            ? "Repeat ends after the current batch."
            : "Controls updated.",
    );
  };

  const handleStockJump = (): void => {
    if (tab === "inventory") {
      const el = document.getElementById("stock");
      el?.focus();
      el?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    pendingFocusRef.current = "stock";
    setTab("inventory");
  };

  const handleGoalClick = (goal: SteamGoalView): void => {
    setPin(goal.id);
    if (goal.jump !== null) jumpTo(goal.jump);
  };

  const handleExport = (): void => {
    const code = store.exportSteam();
    if (code === null) return;
    downloadText("steam-save-v22.json", atob(code));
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
        setAnnouncement("Save imported.");
        document.getElementById(`tab-${tab}`)?.focus();
      } else {
        setAnnouncement(result.reason);
      }
    };
    reader.readAsText(file);
  };

  const handleNewProfile = (): void => {
    store.startNewSteamProfile();
    document.getElementById("tab-forest")?.focus();
  };

  const handleResetProgress = (): void => {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetArmed(false);
    setSettingsOpen(false);
    let storageOk = true;
    try {
      localStorage.removeItem(VEIN_SAVE_KEY);
    } catch {
      storageOk = false;
    }
    store.reinitVein();
    store.startNewSteamProfile();
    setTab("forest");
    document.getElementById("tab-forest")?.focus();
    setAnnouncement(storageOk ? "Progress reset." : "Storage unavailable — reset applies to this session only.");
  };

  const handleOfflineDismiss = (): void => {
    setOfflineDismissed(true);
    document.getElementById(`tab-${tab}`)?.focus();
  };

  const handleLegacyToggle = (): void => {
    store.toggleSteamLegacy();
    lastActionRef.current = null;
    setAnnouncement("Controls updated.");
  };

  const handleFuelChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    store.dispatchSteam({
      kind: "setFuel",
      machineId: "steam-boiler",
      resourceId: event.target.value,
      nowMs: Date.now(),
    });
    lastActionRef.current = null;
    setAnnouncement("Controls updated.");
  };

  const handleReserveChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const amount = Number(event.target.value);
    if (!Number.isInteger(amount) || amount < 0) {
      setAnnouncement("Enter a nonnegative whole number.");
      return;
    }
    store.dispatchSteam({ kind: "setReserve", machineId: "steam-boiler", amount, nowMs: Date.now() });
    lastActionRef.current = null;
    setAnnouncement("Controls updated.");
  };

  const rowNoun = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) {
      const source = steamContent.sources.find((s) => `gather-${s.id}` === action.id);
      const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
      return gain !== undefined ? steamResourceName(gain) : action.label;
    }
    return RECIPE_NOUNS[action.id.slice("recipe-".length)] ?? action.label;
  };

  const rowDetail = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) return "Gather by hand";
    const recipe = steamContent.recipes.find((r) => `recipe-${r.id}` === action.id);
    if (recipe === undefined) return "";
    if (recipe.stationId === "hand") return "Hand installation";
    return recipe.stationId === "workbench" ? "Workbench" : "Furnace";
  };

  const renderRow = (action: SteamActionView, inInventory: boolean) => {
    const blocked = action.blocker !== null;
    const complete = action.state === "complete";
    const reasonText =
      action.blocker !== null && action.blocker.reason !== "already-installed"
        ? describeBlocker(action.blocker)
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
    return (
      <div className={rowClasses} data-state={action.state} key={action.id}>
        <div>
          <b>{rowNoun(action)}</b>
          <small>{rowDetail(action)}</small>
        </div>
        <div>
          <small>{action.inputsText}</small>
          <small>{hideHeld ? "" : action.outputsText}</small>
        </div>
        <div>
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
            {complete && action.completeLabel !== null ? action.completeLabel : action.verb}
          </button>
          <small id={`${action.id}-reason`} className="reason">
            {reasonText || null}
          </small>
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
        </div>
      </div>
    );
  };

  const onVeinGather = (sourceId: string, label: string): void => {
    if (sourceId === "forest-wood") forestSceneRef.current?.fell();
    store.dispatchVein({ kind: "gather", sourceId });
    setAnnouncement(`${label} accepted.`);
  };

  const renderVeinRow = (row: VeinRow) => {
    const complete = row.complete === true;
    const reasonText = !complete && (row.reason ?? "") !== "" ? (row.reason ?? "") : "";
    return (
      <div
        className={`row action-row${row.primary === true ? " forest-gather" : ""}`}
        data-state={complete ? "complete" : "ready"}
        key={row.id}
      >
        <div>
          <b>{row.noun}</b>
          <small>{row.detail}</small>
        </div>
        <div>
          <small>{row.inputsText}</small>
          <small>{row.outputsText}</small>
        </div>
        <div>
          <button
            className={row.primary === true ? "button primary" : "button"}
            id={row.id}
            aria-describedby={`${row.id}-reason`}
            aria-disabled={reasonText !== "" || complete}
            aria-label={complete ? `${row.verb} — complete` : row.verb}
            onClick={row.onClick}
          >
            {complete && row.completeLabel != null ? row.completeLabel : row.verb}
          </button>
          <small id={`${row.id}-reason`} className="reason">
            {reasonText || null}
          </small>
        </div>
      </div>
    );
  };

  const forestVeinRows: VeinRow[] = [
    {
      id: "vein-gather-wood",
      noun: "Wood",
      detail: "Trees at the forest edge",
      inputsText: "by hand",
      outputsText: "+1 Wood",
      verb: "Cut wood",
      primary: true,
      onClick: () => onVeinGather("forest-wood", "Cut wood"),
    },
    {
      id: "vein-gather-flint",
      noun: "Flint",
      detail: "Loose stones along the path",
      inputsText: "by hand",
      outputsText: "+1 Flint",
      verb: "Gather flint",
      onClick: () => onVeinGather("forest-flint", "Gather flint"),
    },
  ];

  const workshopVeinRows: VeinRow[] = [];
  for (const recipe of veinContent.smeltRecipes) {
    const ingotLabel = INGOT_LABELS[recipe.ingotId] ?? recipe.ingotId;
    for (const oreId of recipe.sources) {
      const material = veinContent.materials.find((entry) => entry.id === oreId);
      const materialName = material?.displayName ?? oreId;
      const enough = (veinRuntime.state.stock[oreId] ?? ZERO).gte(d(1));
      const needText = `Need 1 ${materialName}.`;
      workshopVeinRows.push({
        id: `smelt-${oreId}`,
        noun: materialName,
        detail: `Smelts to ${ingotLabel.toLowerCase()}`,
        inputsText: `1 ${materialName}`,
        outputsText: `+1 ${ingotLabel}`,
        verb: "Smelt",
        reason: enough ? "" : needText,
        onClick: () => {
          if (!enough) {
            setAnnouncement(needText);
            return;
          }
          store.dispatchVein({ kind: "smelt", oreId });
          setAnnouncement(`${materialName} smelted into ${ingotLabel.toLowerCase()}.`);
        },
      });
    }
  }
  for (const def of veinContent.pickaxes) {
    const owned = veinRuntime.state.pickaxesOwned.includes(def.tier);
    const prereqDef =
      def.prerequisiteTier !== null
        ? veinContent.pickaxes.find((entry) => entry.tier === def.prerequisiteTier)
        : undefined;
    const prereqOwned = def.prerequisiteTier === null || veinRuntime.state.pickaxesOwned.includes(def.prerequisiteTier);
    const missing: string[] = [];
    for (const [id, qty] of Object.entries(def.inputs)) {
      if ((veinRuntime.state.stock[id] ?? ZERO).lt(qty)) {
        missing.push(`${qty.toString()} ${STOCK_LABELS[id] ?? id}`);
      }
    }
    const missingText = `Needs ${missing.join(" and ")}.`;
    const prereqText = `Craft the ${prereqDef?.name ?? "previous pickaxe"} first.`;
    const reason = owned ? "" : !prereqOwned ? prereqText : missing.length > 0 ? missingText : "";
    workshopVeinRows.push({
      id: `craft-pickaxe-${def.tier}`,
      noun: def.name,
      detail: "Equips automatically when owned",
      inputsText: Object.entries(def.inputs)
        .map(([id, qty]) => `${qty.toString()} ${STOCK_LABELS[id] ?? id}`)
        .join(" · "),
      outputsText: owned ? "Owned" : `Mines level ${def.level} materials`,
      verb: "Craft",
      complete: owned,
      completeLabel: "Crafted",
      reason,
      onClick: () => {
        if (owned) {
          setAnnouncement(`${def.name} is already crafted.`);
          return;
        }
        if (!prereqOwned) {
          setAnnouncement(prereqText);
          return;
        }
        if (missing.length > 0) {
          setAnnouncement(missingText);
          return;
        }
        store.dispatchVein({ kind: "craftPickaxe", tier: def.tier });
        setAnnouncement(`${def.name} crafted.`);
      },
    });
  }

  const veinState = veinRuntime.state;
  const equippedTier = equippedLevel(veinState);
  const equippedPick = veinContent.pickaxes.find((entry) => entry.tier === equippedTier);
  const identifiedCount = veinState.cells.filter((cell) => cell.identified).length;
  const fieldExhausted = identifiedCount >= veinContent.tuning.gridCells;

  const handleDiscover = (): void => {
    if (fieldExhausted) {
      setAnnouncement("Every cell is already discovered.");
      return;
    }
    store.dispatchVein({ kind: "discover" });
    setAnnouncement("You walk toward an unknown cell.");
  };

  const handleMineBlock = (): void => {
    if (equippedTier <= 0) {
      setAnnouncement("Bare hands move no rock.");
      return;
    }
    store.dispatchVein({ kind: "mineBlock" });
    setAnnouncement("You break a block.");
  };

  const discoveredVeinRows: VeinRow[] = [];
  for (let index = 0; index < veinState.cells.length; index += 1) {
    const cell = veinState.cells[index];
    if (!cell.identified) continue;
    const mix = veinContent.mixes.find((entry) => entry.id === cell.mixId);
    const mixName = mix?.displayName ?? cell.mixId;
    const minable = cellMinable(cell, equippedTier, veinContent);
    const remainText = (cell.remainders[cell.layerIndex] ?? ZERO).toString();
    discoveredVeinRows.push({
      id: `mine-vein-${index}`,
      noun: `${mixName} vein`,
      detail: `Layer ${cell.layerIndex + 1}, ${remainText} blocks left`,
      inputsText: "your pickaxe",
      outputsText: "+1 ore",
      verb: "Mine",
      reason: minable ? "" : "Too hard for your pickaxe.",
      onClick: () => {
        if (!minable) {
          setAnnouncement("Too hard for your pickaxe.");
          return;
        }
        store.dispatchVein({ kind: "mineVein", cellIndex: index });
        setAnnouncement(`You mine the ${mixName} vein.`);
      },
    });
  }

  const flintPick = veinContent.pickaxes[0];
  const flintPickText = `A flint pickaxe needs ${flintPick.inputs["flint"]?.toString()} flint and ${flintPick.inputs["wood"]?.toString()} wood.`;

  const manualCurrentBlock = (
    <div className="progress" id="manual-current" tabIndex={-1}>
      <small id="manual-text">{manualText}</small>
      <progress id="manual-meter" aria-label="Manual batch progress" max={manualMeterMax} value={manualMeterValue} />
    </div>
  );

  const boilerControlsBlock = (
    <div id="boiler-controls" hidden={!boilerInstalled}>
      <h3>Steam boiler</h3>
      <div className="controls">
        <button
          className="button"
          id="toggle-steam-boiler"
          data-command="boiler"
          onClick={() => {
            if (toggleBoilerAction !== undefined) onActionClick(toggleBoilerAction);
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
              if (runAction !== undefined) onActionClick(runAction);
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
            if (repeatAction !== undefined) onActionClick(repeatAction);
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
            if (toggleProcessorAction !== undefined) onActionClick(toggleProcessorAction);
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
            if (stopAction !== undefined) onActionClick(stopAction);
          }}
        >
          Finish current batch
        </button>
      </div>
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
          {view.proof.ticks}/{view.proof.ticksTarget} productive s
        </small>
        <progress
          aria-label="Uninterrupted Steam proof in seconds"
          id="proof-meter"
          max={view.proof.ticksTarget}
          value={view.proof.ticks}
        />
        <small id="proof-batches">
          {view.proof.batches}/{view.proof.batchesTarget} repeat batches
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

  const powerRowList = ["gather-spring-water", "recipe-build-boiler"]
    .map((id) => allTabAction(id))
    .filter((a): a is SteamActionView => a !== undefined);
  const towerRowList = ["recipe-build-processor"]
    .map((id) => allTabAction(id))
    .filter((a): a is SteamActionView => a !== undefined);

  const inInventory = tab === "inventory";

  const questPanel = (
    <section className="panel quest" aria-labelledby="quest-title" data-requirements="M01 M03 M05 M06">
      <div className="heading">
        <h2 id="quest-title">Quest Book</h2>
        <small className="coal" id="quest-total">
          {view.goals.filter((g) => g.complete).length} / {view.goalCount} complete
        </small>
      </div>
      <strong className="quest-name" id="pin-name">
        {pinWon ? "Steam Age complete" : (pinnedGoal?.title ?? "")}
      </strong>
      <div className="progress">
        <small id="pin-progress">
          {pinnedGoal !== null
            ? `${pinnedGoal.current} / ${pinnedGoal.target}${pinnedGoal.isProof ? " repeat batches" : ""}`
            : ""}
        </small>
        <progress
          aria-label="Pinned quest progress"
          id="pin-meter"
          max={Math.max(1, pinnedGoal?.target ?? 1)}
          value={pinnedGoal?.current ?? 0}
        />
      </div>
      <div className="quest-links">
        <button
          className="jump"
          id="pin-jump"
          data-jump={pinJumpTarget?.controlId}
          hidden={pinJumpHidden || pinJumpTarget === null}
          onClick={() => {
            if (pinJumpTarget !== null && !pinJumpHidden) jumpTo(pinJumpTarget);
          }}
        >
          {pinJumpTarget !== null ? pinJumpText : null}
        </button>
        <button className="jump" id="stock-jump" onClick={handleStockJump}>
          Stockpile
        </button>
      </div>
      <p className="muted" id="pin-help">
        {pinHelp || null}
      </p>
    </section>
  );

  const stockPanel = (
    <section className="panel stock-panel" id="stock" tabIndex={-1} data-requirements="M02 M04">
      <div className="heading">
        <h2>Stockpile</h2>
      </div>
      <small>Every resource · available, reserved and net rate</small>
      <ul className="ledger" id="ledger">
        {view.stockRows.map((row) => (
          <li key={row.resourceId}>
            <span>{row.name}</span>
            <div>
              <b>{row.available}</b>
              {(row.reserved !== "" || row.net !== "") && (
                <small>{[row.reserved, row.net].filter((part) => part !== "").join(" · ")}</small>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  const goalsPanel = (
    <section className="panel goals-panel" data-requirements="M06">
      <details id="goal-details">
        <summary>Quest goals</summary>
        <ul className="quest-list" id="quest-goals">
          {view.goals.map((goal) => (
            <li className="quest-row" key={goal.id}>
              <span>
                {goal.title} · {goal.current}/{goal.target}
              </span>
              <button
                className="jump"
                id={`goal-${goal.id}`}
                data-goal={goal.id}
                aria-label={`${goal.complete ? "View" : "Pin"} ${goal.title}`}
                onClick={() => handleGoalClick(goal)}
              >
                {goal.complete ? "View" : "Pin"}
              </button>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );

  const workDiv = (
    <div className="work stack">
      <section id="quick-stock" className="panel quick-stock" aria-label="Live stock and milestones">
        <div id="quick-stats">
          {quickEntries.map((entry) => (
            <div className="quick-stat" data-stat={entry.key} data-change={quickChanges[entry.key]} key={entry.key}>
              <small>{entry.label}</small>
              <b>{entry.value}</b>
              <small>{entry.unit}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="stack" id="inventory" role="tabpanel" aria-labelledby="tab-inventory" hidden={!inInventory}>
        {stockPanel}
        <section className="panel">
          <div className="heading inventory-heading">
            <h2>Production overview</h2>
            <small id="inventory-phase">{phaseText}</small>
          </div>
          <div className="production-head" aria-hidden="true">
            <span>Item</span>
            <span>Output / cost</span>
            <span>Action</span>
          </div>
          <div id="inventory-gather">
            {inInventory ? gatherRows.map((action) => renderRow(action, true)) : null}
          </div>
          <div className="lane-label">
            <strong>Workshop</strong>
            <small id="inventory-manual">{manualLaneText || null}</small>
          </div>
          <div id="inventory-workshop">
            {inInventory ? workshopRows.map((action) => renderRow(action, true)) : null}
          </div>
          <div id="inventory-processing" hidden={!furnaceInstalled}>
            {inInventory ? manualCurrentBlock : null}
            {inInventory ? processingRows.map((action) => renderRow(action, true)) : null}
          </div>
        </section>
        <section className="panel" id="inventory-steam" hidden={!bronze}>
          <div className="heading inventory-heading">
            <h2>Steam line</h2>
            <small id="inventory-steam-rate">{steamRateText}</small>
          </div>
          <div id="inventory-power">
            {inInventory ? powerRowList.map((action) => renderRow(action, true)) : null}
            {inInventory ? boilerControlsBlock : null}
            {inInventory ? boilerStatusBlock : null}
            {inInventory ? utilityKv : null}
          </div>
          <div className="lane-label">
            <strong>Processor</strong>
            <small>1 copper ore → 2 copper ingots · 5 productive s</small>
          </div>
          <div id="inventory-tower">
            {inInventory ? towerRowList.map((action) => renderRow(action, true)) : null}
            {inInventory ? processorBody : null}
          </div>
        </section>
      </section>
      <section className="panel notice" id="offline" hidden={offlineHidden} aria-labelledby="offline-title" data-requirements="M07 M10">
        <div className="heading">
          <h2 id="offline-title">While you were away</h2>
        </div>
        <p id="offline-summary">{summary !== null ? offlineSummaryText(summary) : null}</p>
        <ul id="offline-blockers">
          {summary !== null ? (
            <>
              {summary.otherDeltas.length > 0 && (
                <li>
                  Other stock changes:{" "}
                  {summary.otherDeltas
                    .map(
                      (delta) =>
                        `${delta.qty.toNumber() > 0 ? "+" : ""}${steamUnit(delta.qty.toNumber(), delta.resourceId)}`,
                    )
                    .join(", ")}
                </li>
              )}
              {summary.machineBlockers.map((blocker) => (
                <li key={blocker.machineId}>
                  {blocker.machineId === "steam-boiler" ? "Boiler" : "Processor"}:{" "}
                  {REASON_TEXT[blocker.reason] ?? "Unavailable."}
                </li>
              ))}
            </>
          ) : null}
        </ul>
        <div className="controls">
          <button className="button" id="offline-dismiss" onClick={handleOfflineDismiss}>
            Dismiss
          </button>
          <button
            className="button"
            data-jump="run-steam-processor"
            id="offline-inspect"
            onClick={() => jumpTo({ tab: "tower", controlId: "run-steam-processor" })}
          >
            Inspect Tower
          </button>
        </div>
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
      <section className="panel" id="forest" role="tabpanel" aria-labelledby="tab-forest" data-requirements="M01 M02" hidden={tab !== "forest"}>
        <div className="heading">
          <h2>Forest</h2>
          <small className="coal">Hand gathering</small>
        </div>
        <p className="muted">Cut wood and gather flint by hand. Both feed your mining stockpile.</p>
        {tab === "forest" ? <ForestScene ref={forestSceneRef} /> : null}
        <div id="forest-actions">
          {tab === "forest" ? forestVeinRows.map(renderVeinRow) : null}
        </div>
        <div className="forest-route">
          <span>
            <strong>Next in the Workshop</strong>
            <small>{flintPickText} Then walk the Mine to discover veins.</small>
          </span>
          <button
            className="button"
            data-jump="craft-pickaxe-1"
            onClick={() => jumpTo({ tab: "workshop", controlId: "craft-pickaxe-1" })}
          >
            Go to Workshop
          </button>
        </div>
      </section>
      <section className="panel" id="mine" role="tabpanel" aria-labelledby="tab-mine" hidden={tab !== "mine"} data-requirements="M01 M03 M08">
        <div className="heading">
          <h2>Mine</h2>
          <small id="tool-state">{equippedPick !== undefined ? `${equippedPick.name} · equipped` : "Bare hands"}</small>
        </div>
        <p className="muted">
          Walk the rock field to find veins and break blocks to identify them. Discovered veins can be mined from anywhere.
        </p>
        {tab === "mine" ? <VeinField cells={veinState.cells} characterCell={veinState.characterCell} /> : null}
        <p id="vein-counter">
          discovered veins: {identifiedCount} of max ({veinContent.tuning.gridCells})
        </p>
        <div className="controls" id="mine-controls">
          <button
            className="button primary"
            id="discover-vein"
            aria-describedby="discover-vein-reason"
            aria-disabled={fieldExhausted}
            onClick={handleDiscover}
          >
            Discover a new vein
          </button>
          <small id="discover-vein-reason" className="reason">
            {fieldExhausted ? "Every cell is already discovered." : null}
          </small>
          <button className="button" id="mine-block" aria-describedby="mine-block-reason" onClick={handleMineBlock}>
            Mine block
          </button>
          <small id="mine-block-reason" className="reason">
            {equippedTier <= 0 ? "Bare hands move no rock. Craft a pickaxe in the Workshop." : null}
          </small>
        </div>
        <div id="vein-list">
          {tab === "mine" ? discoveredVeinRows.map(renderVeinRow) : null}
        </div>
      </section>
      <section className="panel" id="workshop" role="tabpanel" aria-labelledby="tab-workshop" hidden={tab !== "workshop"} data-requirements="M01 M02 M03">
        <div className="heading">
          <h2>Workshop</h2>
        </div>
        <p className="muted">Smelt ores into ingots, then craft a better pickaxe. This Workshop is your furnace and bench.</p>
        <div id="workshop-actions">
          {tab === "workshop" ? workshopVeinRows.map(renderVeinRow) : null}
        </div>
      </section>
      <section className="panel" id="power" role="tabpanel" aria-labelledby="tab-power" hidden={tab !== "power"} data-requirements="M03 M04 M08">
        <div className="heading">
          <h2>Power</h2>
        </div>
        <div id="power-actions">
          {tab === "power" ? rows.map((action) => renderRow(action, false)) : null}
        </div>
        {!inInventory ? boilerControlsBlock : null}
        {!inInventory ? boilerStatusBlock : null}
        {!inInventory ? utilityKv : null}
        {legacyBlock}
      </section>
      <section className="panel" id="tower" role="tabpanel" aria-labelledby="tab-tower" hidden={tab !== "tower"} data-requirements="M03 M04 M05 M09">
        <div className="heading">
          <h2>Tower</h2>
        </div>
        <div id="tower-actions">
          {tab === "tower" ? rows.map((action) => renderRow(action, false)) : null}
        </div>
        <p className="muted">
          Steam-smelt copper uses 1 copper ore and 4 Steam per second for 5 productive seconds. Output is 2 copper
          ingots.
        </p>
        {!inInventory ? processorBody : null}
      </section>
      <p className="actions-feedback" id="feedback" role="status" aria-live="polite">
        {announcement || null}
      </p>
    </div>
  );

  return (
    <div className="steam-screen">
      <header>
        <div className="bar">
          <span className="mark" aria-hidden="true">
            ⚒
          </span>
          <h1 className="brand">Infinity Miner</h1>
          <span className="era" id="era">
            {eraText}
          </span>
          <div className="wallet">
            <span className="token coal">
              <i aria-hidden="true">◆</i>
              <small>Wood</small>
              <b id="bar-wood" aria-label={`Wood ${woodText}`}>
                {woodText}
              </b>
            </span>
            <span className="token energy">
              <i aria-hidden="true">◇</i>
              <small>Flint</small>
              <b id="bar-flint" aria-label={`Flint ${flintText}`}>
                {flintText}
              </b>
            </span>
            <span className="token science">
              <i aria-hidden="true">⬢</i>
              <small>Cu ingot</small>
              <b id="bar-copper-ingot" aria-label={`Copper ingots ${copperIngotText}`}>
                {copperIngotText}
              </b>
            </span>
            <span className="token science">
              <i aria-hidden="true">⬡</i>
              <small>Fe ingot</small>
              <b id="bar-iron-ingot" aria-label={`Iron ingots ${ironIngotText}`}>
                {ironIngotText}
              </b>
            </span>
          </div>
          <div className="settings-chip">
            <button
              className="button settings-toggle"
              id="settings-toggle"
              ref={settingsChipRef}
              aria-expanded={settingsOpen}
              aria-controls="settings-popover"
              onClick={() => {
                setResetArmed(false);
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
                  {resetArmed ? "Confirm reset?" : "Reset progress"}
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
            const fromId = SCREEN_TABS.find((t) => target.id === `tab-${t.id}`)?.id ?? tab;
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
              aria-selected={tab === t.id}
              tabIndex={tab === t.id ? 0 : -1}
              ref={(el) => {
                tabRefs.current.set(t.id, el);
              }}
              onClick={() => selectTab(t.id, false)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main data-requirements="M01 M02 M03 M04 M05 M06 M07 M08 M09 M10">
        {narrow ? (
          tab === "inventory" ? (
            <>
              {workDiv}
              {questPanel}
              {goalsPanel}
            </>
          ) : (
            <>
              {questPanel}
              {workDiv}
              {goalsPanel}
            </>
          )
        ) : (
          <>
            <aside className="summary" aria-label="Quest and goals">
              <div className="side-ledger">
                {questPanel}
                {goalsPanel}
              </div>
            </aside>
            {workDiv}
          </>
        )}
      </main>
    </div>
  );
}