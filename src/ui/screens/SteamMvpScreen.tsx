import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { steamContent } from "../../content";
import { ZERO } from "../../lib/decimal";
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
  type SteamJumpTarget,
  type SteamOfflineSummaryView,
  type SteamTabId,
  type SteamViewModel,
} from "../../state/steam-selectors";

const TABS: readonly { id: SteamTabId; label: string }[] = [
  { id: "forest", label: "Forest" },
  { id: "mine", label: "Mine" },
  { id: "workshop", label: "Workshop" },
  { id: "power", label: "Power" },
  { id: "tower", label: "Tower" },
];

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
        ? "An order is active."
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

export function SteamMvpScreen() {
  const runtime = useSyncExternalStore(store.subscribe, store.getSteam);
  const [tab, setTab] = useState<SteamTabId>("forest");
  const [pin, setPin] = useState<string>("q-wood");
  const [announcement, setAnnouncement] = useState("");
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const pendingFocusRef = useRef<string | null>(null);
  const tabRefs = useRef(new Map<SteamTabId, HTMLButtonElement | null>());
  const stockDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const prevFactsRef = useRef<Record<string, boolean> | null>(null);
  const prevCountersRef = useRef<Record<string, number> | null>(null);
  const prevPinRef = useRef<string | null>(null);
  const prevBlockerSigRef = useRef<string | null>(null);

  const state = runtime.state;
  const hasState = state !== null;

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

  const view: SteamViewModel | null = useMemo(
    () =>
      state !== null
        ? {
            ...selectSteamView(state, steamContent, tab, pin),
            offlineSummary: runtime.offlineSummary,
            recovery: runtime.recovery,
          }
        : null,
    [state, runtime, tab, pin],
  );

  useEffect(() => {
    if (view === null) return;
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
    if (state === null || view === null) return;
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
      const goal = view.goals.find((g) => g.id === pin);
      if (goal !== undefined) messages.push(`Next goal: ${goal.title}`);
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

  if (runtime.recovery !== null) {
    return (
      <div className="steam-grid">
        <section className="steam-panel steam-notice" id="recovery" aria-labelledby="recovery-title">
          <div className="steam-heading">
            <h2 id="recovery-title">Save recovery</h2>
          </div>
          <p id="recovery-reason">
            {runtime.recovery.reason} The original payload is preserved. Restore a valid save or explicitly start a
            new profile.
          </p>
          <div className="steam-controls">
            <button
              type="button"
              className="steam-button"
              id="export-original"
              onClick={() => {
                if (runtime.originalRaw !== null) downloadText("infinity-miner-steam-original.json", runtime.originalRaw);
              }}
            >
              Export original data
            </button>
            <button type="button" className="steam-button" id="new-profile" onClick={() => store.startNewSteamProfile()}>
              Start a new profile
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (view === null || state === null) return null;

  const selectTab = (id: SteamTabId, moveFocus: boolean): void => {
    setTab(id);
    if (moveFocus) tabRefs.current.get(id)?.focus();
  };

  const jumpIsHidden = (target: SteamJumpTarget): boolean => {
    if (target.tab !== tab) return false;
    return view.actions.some((a) => a.id === target.controlId && a.kind === "row");
  };

  const jumpTo = (target: SteamJumpTarget): void => {
    pendingFocusRef.current = target.controlId;
    if (target.tab !== tab) {
      setTab(target.tab);
      return;
    }
    document.getElementById(target.controlId)?.focus();
  };

  const onActionClick = (action: SteamActionView): void => {
    if (action.state === "complete") return;
    if (action.blocker !== null) {
      const target = action.blocker.jump;
      const focusId =
        action.kind === "row" && target !== null && !jumpIsHidden(target)
          ? `jump-${action.id}`
          : `reason-${action.id}`;
      pendingFocusRef.current = focusId;
      document.getElementById(focusId)?.focus();
      return;
    }
    if (action.command === null) return;
    store.dispatchSteam({ ...action.command, nowMs: Date.now() });
  };

  const handleStockJump = (): void => {
    const el = stockDetailsRef.current;
    if (el === null) return;
    el.open = true;
    el.querySelector("summary")?.focus();
  };

  const handleExport = (): void => {
    const code = store.exportSteam();
    if (code === null) return;
    downloadText("infinity-miner-steam-save.json", atob(code));
  };

  const handleExportOriginal = (): void => {
    if (runtime.originalRaw === null) return;
    downloadText("infinity-miner-steam-original.json", runtime.originalRaw);
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (file === undefined) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = store.importSteam(String(reader.result ?? ""));
      if (!result.ok) setAnnouncement(result.reason);
    };
    reader.readAsText(file);
  };

  const renderRow = (action: SteamActionView) => {
    const blocked = action.blocker !== null;
    const reasonText =
      action.blocker !== null && action.blocker.reason !== "already-installed"
        ? describeBlocker(action.blocker)
        : "";
    const target = action.blocker?.jump ?? null;
    const showJump = target !== null && !jumpIsHidden(target);
    const buttonLabel = action.state === "complete" ? `${action.label} — complete` : action.label;
    return (
      <div className="steam-row" data-state={action.state} key={action.id}>
        <div className="steam-row-info">
          <b>{action.label}</b>
        </div>
        <div className="steam-row-facts">
          <small>{action.inputsText}</small>
          <small>{action.outputsText}</small>
        </div>
        <div className="steam-row-controls">
          <button
            type="button"
            id={action.id}
            className="steam-button"
            aria-label={buttonLabel}
            aria-describedby={`reason-${action.id}`}
            aria-disabled={blocked || action.state === "complete" ? true : undefined}
            onClick={() => onActionClick(action)}
          >
            {action.state === "complete" && action.completeLabel !== null ? action.completeLabel : action.verb}
          </button>
          <small id={`reason-${action.id}`} className="steam-reason" tabIndex={-1}>
            {reasonText}
          </small>
          {showJump && target !== null && (
            <button type="button" id={`jump-${action.id}`} className="steam-jump" onClick={() => jumpTo(target)}>
              {jumpLabel(target)}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderControl = (action: SteamActionView) => {
    const reasonText = action.blocker !== null ? describeBlocker(action.blocker) : "";
    return (
      <span className="steam-control-slot" key={action.id}>
        <button
          type="button"
          id={action.id}
          className="steam-button"
          aria-label={action.label}
          aria-describedby={`reason-${action.id}`}
          aria-disabled={action.blocker !== null ? true : undefined}
          onClick={() => onActionClick(action)}
        >
          {action.verb}
        </button>
        <small id={`reason-${action.id}`} className="steam-reason" tabIndex={-1}>
          {reasonText}
        </small>
      </span>
    );
  };

  const rows = view.actions.filter((a) => a.kind === "row");
  const controls = view.actions.filter((a) => a.kind === "control");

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
  const boilerJump = boiler.displayBlocker?.jump ?? null;
  const fuelReserveJump =
    boiler.displayBlocker?.reason === "fuel-reserved" && boiler.displayBlocker.args.resourceId !== undefined
      ? steamInputJumpTarget(steamContent, String(boiler.displayBlocker.args.resourceId))
      : null;

  const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
  const utilityName =
    utilityRow !== null ? utilityRow.utilityId.charAt(0).toUpperCase() + utilityRow.utilityId.slice(1) : "Steam";
  const waterAvailable = (state.inventory["water"] ?? ZERO).toString();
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
  const manualMeterValue = manual !== null && manualRecipe !== undefined ? manualRecipe.durationTicks - manual.ticksRemaining : 0;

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
  const processorJump = processorBlock?.jump ?? null;
  const processorProgress = `${processorElapsed}/${batch?.durationTicks ?? 5} s${batch !== null ? " · Copper reserved" : ""}`;
  const runAction = controls.find((a) => a.id === "run-steam-processor");
  const repeatAction = controls.find((a) => a.id === "repeat-steam-processor");
  const toggleProcessorAction = controls.find((a) => a.id === "toggle-steam-processor");
  const stopAction = controls.find((a) => a.id === "stop-repeat-steam-processor");
  const toggleBoilerAction = controls.find((a) => a.id === "toggle-steam-boiler");

  const pinnedGoal = view.pinnedGoal;
  const pinWon = pinnedGoal !== null && pinnedGoal.isProof && pinnedGoal.complete;
  const pinJumpTarget: SteamJumpTarget | null = pinWon
    ? { tab: "tower", controlId: "run-steam-processor" }
    : (pinnedGoal?.jump ?? null);
  const pinJumpHidden = tab === "forest" && pin === "q-wood";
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

  const summary = view.offlineSummary;

  const renderPanel = (id: SteamTabId) => {
    if (id === "forest") {
      return (
        <section className="steam-panel" id="forest" role="tabpanel" aria-labelledby="tab-forest">
          <div className="steam-heading">
            <h2>Forest</h2>
            <small className="steam-coal">Hand gathering</small>
          </div>
          <p className="steam-muted">Gather wood by hand. Use it for your workbench, stone pick, and charcoal.</p>
          {rows.map(renderRow)}
          <div className="steam-route">
            <span>
              <strong>Next at the workbench</strong>
              <small>2 wood builds the bench. The stone pick needs 2 more wood and 2 loose stone.</small>
            </span>
            <button
              type="button"
              className="steam-button"
              onClick={() => jumpTo({ tab: "mine", controlId: "gather-mine-stone" })}
            >
              Go to Mine
            </button>
          </div>
        </section>
      );
    }
    if (id === "mine") {
      return (
        <section className="steam-panel" id="mine" role="tabpanel" aria-labelledby="tab-mine">
          <div className="steam-heading">
            <h2>Mine</h2>
            <small id="tool-state">{state.facts["q-pick"] === true ? "Stone pick · permanent" : "Bare hands"}</small>
          </div>
          <p className="steam-muted">
            Collect loose stone. A permanent stone pick opens copper, tin, and coal. Bronze opens iron.
          </p>
          {rows.map(renderRow)}
        </section>
      );
    }
    if (id === "workshop") {
      return (
        <section className="steam-panel" id="workshop" role="tabpanel" aria-labelledby="tab-workshop">
          <div className="steam-heading">
            <h2>Workshop</h2>
          </div>
          <p className="steam-muted">Smelt copper and tin in a furnace, then alloy bronze for Steam equipment.</p>
          <dl className="steam-kv" id="equipment">
            <div>
              <dt>Workbench</dt>
              <dd>{state.machines["workbench"]?.installed === true ? "Installed" : "Unbuilt"}</dd>
            </div>
            <div>
              <dt>Stone pick</dt>
              <dd>{state.facts["q-pick"] === true ? "Permanent" : "Uncrafted"}</dd>
            </div>
            <div>
              <dt>Furnace</dt>
              <dd>{state.machines["furnace"]?.installed === true ? "Installed" : "Unbuilt"}</dd>
            </div>
          </dl>
          <div className="steam-progress" id="manual-current" tabIndex={-1}>
            <small>{manualText}</small>
            <progress aria-label="Manual batch progress" max={manualMeterMax} value={manualMeterValue} />
          </div>
          {rows.map(renderRow)}
        </section>
      );
    }
    if (id === "power") {
      return (
        <section className="steam-panel" id="power" role="tabpanel" aria-labelledby="tab-power">
          <div className="steam-heading">
            <h2>Power</h2>
          </div>
          {rows.map(renderRow)}
          {boilerInstalled && (
            <div id="boiler-controls">
              <h3>Steam boiler</h3>
              <div className="steam-controls">
                {toggleBoilerAction !== undefined && renderControl(toggleBoilerAction)}
                <label>
                  Boiler fuel
                  <select
                    id="fuel-steam-boiler"
                    value={selectedFuel}
                    onChange={(event) =>
                      store.dispatchSteam({
                        kind: "setFuel",
                        machineId: "steam-boiler",
                        resourceId: event.target.value,
                        nowMs: Date.now(),
                      })
                    }
                  >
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
                    onChange={(event) => {
                      const amount = Number(event.target.value);
                      if (!Number.isInteger(amount) || amount < 0) {
                        setAnnouncement("Enter a nonnegative whole number.");
                        return;
                      }
                      store.dispatchSteam({ kind: "setReserve", machineId: "steam-boiler", amount, nowMs: Date.now() });
                    }}
                  />
                </label>
              </div>
            </div>
          )}
          <p id="boiler-status">{boilerStatus}</p>
          {boilerJump !== null && (
            <button type="button" id="boiler-jump" className="steam-jump" onClick={() => jumpTo(boilerJump)}>
              {jumpLabel(boilerJump)}
            </button>
          )}
          {fuelReserveJump !== null && (
            <button
              type="button"
              id="boiler-fuel-jump"
              className="steam-jump"
              onClick={() => jumpTo(fuelReserveJump)}
            >
              {jumpLabel(fuelReserveJump)}
            </button>
          )}
          <dl className="steam-kv" id="utility">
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
              <dd>{waterAvailable}</dd>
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
          {state.legacy !== undefined && view.legacyRates !== null && (
            <section id="legacy-plant">
              <h3>Legacy Plant</h3>
              <p className="steam-muted">
                Saved coal-first priority · {state.legacy.labSharePercent}% lab share ·{" "}
                {state.legacy.enabled ? "Enabled" : "Paused"}.
              </p>
              <div className="steam-controls">
                <button
                  type="button"
                  className="steam-button"
                  id="toggle-legacy-plant"
                  onClick={() => store.toggleSteamLegacy()}
                >
                  {state.legacy.enabled ? "Pause legacy plant" : "Enable legacy plant"}
                </button>
              </div>
              <dl className="steam-kv" id="legacy-rates">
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
              </dl>
            </section>
          )}
        </section>
      );
    }
    return (
      <section className="steam-panel" id="tower" role="tabpanel" aria-labelledby="tab-tower">
        <div className="steam-heading">
          <h2>Tower</h2>
        </div>
        {rows.map(renderRow)}
        <p className="steam-muted">
          Steam-smelt copper uses 1 copper ore and 4 Steam per second for 5 productive seconds. Output is 2 copper
          ingots.
        </p>
        <div className="steam-controls" id="processor-controls">
          {runAction !== undefined && renderControl(runAction)}
          {repeatAction !== undefined && repeatAction.visible && renderControl(repeatAction)}
          {toggleProcessorAction !== undefined && toggleProcessorAction.visible && renderControl(toggleProcessorAction)}
          {stopAction !== undefined && stopAction.visible && renderControl(stopAction)}
        </div>
        <p id="processor-status">{processorStatus}</p>
        {processorJump !== null && (
          <button type="button" id="processor-jump" className="steam-jump" onClick={() => jumpTo(processorJump)}>
            {jumpLabel(processorJump)}
          </button>
        )}
        <div className="steam-progress">
          <small>{processorProgress}</small>
          <progress aria-label="Steam batch progress" max={batch?.durationTicks ?? 5} value={processorElapsed} />
        </div>
        <div className="steam-progress">
          <small>
            {view.proof.ticks}/{view.proof.ticksTarget} productive s
          </small>
          <progress
            aria-label="Uninterrupted Steam proof in seconds"
            max={view.proof.ticksTarget}
            value={view.proof.ticks}
          />
          <small>
            {view.proof.batches}/{view.proof.batchesTarget} repeat batches
          </small>
        </div>
        {view.proof.won && (
          <div className="steam-notice" id="victory">
            <h3>Steam Age complete</h3>
            <p>
              Six consecutive repeat batches deposited 12 copper ingots in 30 productive seconds. Future LV machines
              will turn Steam into electrical power.
            </p>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="steam-grid">
      <nav
        className="steam-routes"
        role="tablist"
        aria-label="Worksites"
        onKeyDown={(event) => {
          const index = TABS.findIndex((t) => t.id === tab);
          let next = -1;
          if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
          else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = TABS.length - 1;
          else return;
          event.preventDefault();
          selectTab(TABS[next].id, true);
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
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
      <section className="steam-panel steam-quest" aria-labelledby="quest-title">
        <div className="steam-heading">
          <h2 id="quest-title">Quest Book</h2>
          <small className="steam-coal">
            {view.goals.filter((g) => g.complete).length} / {view.goalCount} complete
          </small>
        </div>
        {pinnedGoal !== null && (
          <>
            <strong className="steam-quest-name">{pinWon ? "Steam Age complete" : pinnedGoal.title}</strong>
            <div className="steam-progress">
              <small>
                {pinnedGoal.current} / {pinnedGoal.target}
                {pinnedGoal.isProof ? " repeat batches" : ""}
              </small>
              <progress aria-label="Pinned quest progress" max={Math.max(1, pinnedGoal.target)} value={pinnedGoal.current} />
            </div>
            <div className="steam-quest-links">
              {!pinJumpHidden && pinJumpTarget !== null && (
                <button type="button" className="steam-jump" id="pin-jump" onClick={() => jumpTo(pinJumpTarget)}>
                  {pinJumpText}
                </button>
              )}
              <button type="button" className="steam-jump" id="stock-jump" onClick={handleStockJump}>
                Stockpile
              </button>
            </div>
            <p className="steam-muted" id="pin-help">
              {pinHelp}
            </p>
          </>
        )}
      </section>
      <section className="steam-work">
        {summary !== null && !offlineDismissed && (
          <section className="steam-panel steam-notice" id="offline" aria-labelledby="offline-title">
            <div className="steam-heading">
              <h2 id="offline-title">While you were away</h2>
            </div>
            <p id="offline-summary">{offlineSummaryText(summary)}</p>
            {(summary.otherDeltas.length > 0 || summary.machineBlockers.length > 0) && (
              <ul id="offline-blockers">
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
                    {blocker.machineId === "steam-boiler" ? "Boiler" : "Processor"}: {REASON_TEXT[blocker.reason] ?? "Unavailable."}
                  </li>
                ))}
              </ul>
            )}
            <div className="steam-controls">
              <button type="button" className="steam-button" id="offline-dismiss" onClick={() => setOfflineDismissed(true)}>
                Dismiss
              </button>
              <button
                type="button"
                className="steam-button"
                id="offline-inspect"
                onClick={() => jumpTo({ tab: "tower", controlId: "run-steam-processor" })}
              >
                Inspect Tower
              </button>
            </div>
          </section>
        )}
        {renderPanel(tab)}
        <p className="steam-feedback" role="status" aria-live="polite">
          {announcement}
        </p>
      </section>
      <aside className="steam-side">
        <section className="steam-panel">
          <details ref={stockDetailsRef} open>
            <summary>Stockpile</summary>
            <small className="steam-muted">Every resource · available, reserved and net rate</small>
            <ul className="steam-ledger">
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
          </details>
        </section>
        <section className="steam-panel">
          <details>
            <summary>Quest goals</summary>
            <ul className="steam-quest-list">
              {view.goals.map((goal) => (
                <li className="steam-quest-row" key={goal.id}>
                  <span>
                    {goal.title} · {goal.current}/{goal.target}
                  </span>
                  <button
                    type="button"
                    className="steam-jump"
                    id={`goal-${goal.id}`}
                    aria-label={`${goal.complete ? "View" : "Pin"} ${goal.title}`}
                    onClick={() => setPin(goal.id)}
                  >
                    {goal.complete ? "View" : "Pin"}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </section>
        <section className="steam-panel">
          <details>
            <summary>Save settings</summary>
            <div className="steam-controls">
              <button type="button" className="steam-button" id="export-save" onClick={handleExport}>
                Export save
              </button>
              {runtime.originalRaw !== null && (
                <button type="button" className="steam-button" id="original-option" onClick={handleExportOriginal}>
                  Export original data
                </button>
              )}
              <label htmlFor="import-save">Import save</label>
              <input
                id="import-save"
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
              />
            </div>
            {runtime.storageProblem !== null && <p className="steam-fallback">{runtime.storageProblem}</p>}
          </details>
        </section>
      </aside>
    </div>
  );
}