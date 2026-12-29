import { type ChangeEvent, type ReactNode } from "react";
import { StationScene } from "../../components/StationScene";
import { steamContent } from "../../../content";
import { type SteamState } from "../../../engine/model";
import { store, type SteamTransition } from "../../../state/store";
import {
  held,
  steamInputJumpTarget,
  steamJumpLabel,
  steamResourceName,
  type SteamActionView,
  type SteamJumpTarget,
  type SteamViewModel,
} from "../../../state/steam-selectors";
import { type ScreenTab, describeBlocker } from "./shared";

export interface PowerPanelProps {
  tab: ScreenTab;
  state: SteamState;
  view: SteamViewModel;
  budget: boolean;
  setBudget: (value: boolean) => void;
  toggleBoilerAction: SteamActionView | undefined;
  onActionClick: (action: SteamActionView, owner?: string) => SteamTransition | null;
  announce: (owner: string, text: string) => void;
  result: (owner: string, existing?: string) => ReactNode;
  jumpTo: (target: SteamJumpTarget) => void;
  renderRow: (action: SteamActionView) => ReactNode;
}

export function PowerPanel({
  tab,
  state,
  view,
  budget,
  setBudget,
  toggleBoilerAction,
  onActionClick,
  announce,
  result,
  jumpTo,
  renderRow,
}: PowerPanelProps) {
  const boiler = view.machineViews["steam-boiler"];
  const boilerInstalled = boiler.installed;
  const boilerDef = steamContent.machines.find((m) => m.id === "steam-boiler");
  const fuelAlternatives = boilerDef?.fuelAlternatives ?? [];
  const selectedFuel = boiler.selectedFuel ?? fuelAlternatives[0]?.resourceId ?? "";
  const boilerStatus = !boilerInstalled
    ? "Boiler unlocks after bronze."
    : boiler.displayBlocker !== null
      ? describeBlocker(boiler.displayBlocker, { view })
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

  const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
  const utilityName =
    utilityRow !== null ? utilityRow.utilityId.charAt(0).toUpperCase() + utilityRow.utilityId.slice(1) : "Steam";
  const waterText = held(state, "water").toString();
  const fuelReserveText = `${boiler.reserve} ${steamResourceName(selectedFuel).toLowerCase()}`;
  const burnText =
    boiler.paidBurnTicks > 0 && selectedFuel !== ""
      ? `${boiler.paidBurnTicks} s · ${steamResourceName(selectedFuel)}`
      : `${boiler.paidBurnTicks} s`;

  const rows = view.actions.filter((a) => a.kind === "row");

  const handleLegacyToggle = (): void => {
    store.toggleSteamLegacy();
    announce("legacy", "Controls updated.");
  };

  const handleFuelChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    store.dispatchSteam({
      kind: "setFuel",
      machineId: "steam-boiler",
      resourceId: event.target.value,
    });
    announce("boiler", "Controls updated.");
  };

  const handleReserveChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const amount = Number(event.target.value);
    if (!Number.isInteger(amount) || amount < 0) {
      announce("boiler", "Enter a nonnegative whole number.");
      return;
    }
    store.dispatchSteam({ kind: "setReserve", machineId: "steam-boiler", amount });
    announce("boiler", "Controls updated.");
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
        {boilerJumpTarget !== null ? steamJumpLabel(boilerJumpTarget) : null}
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
        {fuelReserveJump !== null ? steamJumpLabel(fuelReserveJump) : null}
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

  return (
    <section className="compact-worksite" id="power" role="tabpanel" aria-labelledby="tab-power" hidden={tab !== "power"} data-requirements="M03 M04 M08">
      <div className="heading">
        <h2>Power</h2>
      </div>
      {tab === "power" ? <div className="scene-surface"><StationScene kind="power" /></div> : null}
      <div className="power-split">
        <div className="work-switch">
          <button className="button" aria-pressed={!budget} onClick={() => setBudget(false)}>Installation</button>
          <button className="button" aria-pressed={budget} onClick={() => setBudget(true)}>Steam budget</button>
        </div>
        <div className={"panel"+(budget ? " secondary-pane" : "")}>
        <h3>Steam supply</h3>
        <div id="power-actions">
          {tab === "power" ? rows.map((action) => renderRow(action)) : null}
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
  );
}
