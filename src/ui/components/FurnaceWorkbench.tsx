import { useLayoutEffect, useRef, useState } from "react";
import { isWholeAmount } from "../../engine/furnace";
import type { SteamState } from "../../engine/model";
import { d, ONE, ZERO, type Decimal } from "../../lib/decimal";
import { focusById } from "../../lib/focus";
import { useFilteredPagination } from "../hooks/useFilteredPagination";
import { held, selectFurnaceView, steamResourceName } from "../../state/steam-selectors";
import type { SteamCommandInput } from "../../state/store";
import { PixelIcon } from "./PixelIcon";
import { stockPixels } from "./stockPixels";
import "./furnace-workbench.css";

const pageSize = 6;
const statuses = ["All", "Idle", "Working", "Out of fuel"];
const presets = ["1", "10", "Max"] as const;
const smeltAction = "Smelt";

function presetLabel(preset: (typeof presets)[number]) {
  return preset === "Max" ? "Set all quantities to the max held" : `Set all quantities to ${preset}`;
}

function presetAmount(preset: (typeof presets)[number], heldAmount: Decimal): string {
  const target = preset === "Max" ? heldAmount : preset === "10" ? d(10) : ONE;
  return heldAmount.lt(target) ? heldAmount.toString() : target.toString();
}

interface Props {
  state: SteamState;
  dispatch: (command: SteamCommandInput) => void;
  build: () => void;
  resetKey?: number;
}

function quantity(text: string) {
  const value = /^\d+$/.test(text) ? d(text) : ZERO;
  return isWholeAmount(value) ? value : ZERO;
}

export function FurnaceWorkbench({ state, dispatch, build, resetKey }: Props) {
  const [selected, setSelected] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [drawer, setDrawer] = useState<"all" | "one" | null>(null);
  const [fuelQuery, setFuelQuery] = useState("");
  const [pendingFuel, setPendingFuel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  const oreListRef = useRef<HTMLDivElement>(null);

  const view = selectFurnaceView(state);
  const installed = view.installed;
  const numberQuery = query.replace(/^\s*(?:furnace\s*)?#?/i, "").replace(/,/g, "").trim();
  const roster = useFilteredPagination(view.units.map((_, i) => i), {
    text: numberQuery,
    pageSize,
    matches: (i, q) => (filter === "All" || view.units[i].status === filter) && String(i + 1).startsWith(q),
  });
  const fuelRows = useFilteredPagination(view.owned, {
    text: fuelQuery,
    name: (fuel) => fuel.name,
  });
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setSelected(0);
    roster.setPage(0);
    setQuery("");
    setFilter("All");
    setDrawer(null);
    setFuelQuery("");
    setPendingFuel(null);
    setConfirm(false);
    setAmounts({});
  }
  useLayoutEffect(() => {
    if (oreListRef.current !== null) oreListRef.current.scrollTop = 0;
  }, [resetKey]);
  if (!installed) return null;
  const shared = view.shared;
  const working = view.working;
  const index = Math.min(selected, Math.max(0, installed - 1));
  const unit = view.units[index];
  const plan = unit.plan;
  const name = (id: string | undefined) => id ? steamResourceName(id) : "Choose fuel";
  const fuelId = plan?.fuelId;
  const owned = view.owned;
  const choice = pendingFuel ?? shared;
  const choiceOwned = choice !== undefined && held(state,choice).gt(ZERO);
  const currentChoice = drawer === "all" ? choice : fuelId;
  const matchingFuel = fuelRows.matches.sort((a, b) => Number(b.resourceId === currentChoice) - Number(a.resourceId === currentChoice) ||
    a.name.localeCompare(b.name));
  const { visible, matches, page: activePage, setPage } = roster;

  function toggleDrawer(scope: "one" | "all") {
    setDrawer(drawer === scope ? null : scope);
    setFuelQuery("");
  }

  function chooseFuel(resourceId: string | null) {
    if (drawer === "all") {
      setPendingFuel(resourceId);
      setConfirm(false);
    } else dispatch({ kind: "setFurnaceFuel", index, resourceId });
    setDrawer(null);
    focusById(drawer === "all" ? "furnace-fuel-all" : "furnace-fuel-one");
  }

  function catalog() {
    return <section className="fw-catalog" aria-label="Choose fuel" onKeyDown={event => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setDrawer(null);
        focusById(drawer === "all" ? "furnace-fuel-all" : "furnace-fuel-one");
      }
    }}>
      <div className="fw-line"><h3>Choose fuel</h3>
        {drawer === "one" && unit.unitFuel && shared && held(state,shared).gt(ZERO) &&
          <button className="filter" onClick={() => chooseFuel(null)}>Use shared · {name(shared)}</button>}
      </div>
      {owned.length ? <>
        <input type="search" value={fuelQuery} placeholder="Search fuel in inventory" aria-label="Search fuel by name"
          onChange={event => setFuelQuery(event.target.value)} />
        <div className="fw-fuel-list" tabIndex={0} role="group" aria-label="Matching fuels">
          {matchingFuel.length ? matchingFuel.map(fuel => <button key={fuel.resourceId} className="fw-fuel-row filter"
            aria-pressed={currentChoice === fuel.resourceId} onClick={() => chooseFuel(fuel.resourceId)}>
            <span className="fw-icon-text"><PixelIcon name={fuel.resourceId} pixels={stockPixels[fuel.resourceId]} /><span><b>{fuel.name}</b>
              <small>{fuel.orePerUnitText} ore per unit</small></span></span>
            <span className="meta">{fuel.heldText} held</span>
          </button>) : <p className="meta">No matching fuel in inventory.</p>}
        </div>
        <span className="meta">{matchingFuel.length} fuel {matchingFuel.length === 1 ? "type" : "types"}</span>
      </> : <p className="meta" role="status">No fuel in inventory.</p>}
    </section>;
  }

  return <section className="furnace-workbench">
    <header className="fw-banner">
      <div><small>Production / Furnace</small><h2 className="screen-title">Furnace</h2></div>
      <div className="fw-banner-art" aria-hidden="true">{Array.from({ length: 4 }, (_, i) =>
        <PixelIcon key={i} name="furnace" />)}</div>
      <span className="fw-count">{working} working · {installed-working} free</span>
    </header>
    <div className="fw-global">
      <div className="fw-line">
        <div><span className="meta">Fuel for all furnaces</span><div className="fw-actions">
          <button className="filter" id="furnace-fuel-all" aria-expanded={drawer === "all"}
            aria-label="Choose fuel for all furnaces" onClick={() => toggleDrawer("all")}>
            {choiceOwned ? <><PixelIcon name={choice} /> {name(choice)}</> : "Choose fuel"} ▾
          </button>
          <button className="filter" disabled={!choiceOwned} onClick={() => { setConfirm(true); setDrawer(null); }}>Set all {installed}</button>
        </div></div>
        <span className="meta">Shared setting · {name(shared)}</span>
      </div>
      {drawer === "all" && catalog()}
      {confirm && <div className="fw-actions" role="group" aria-label="Confirm fuel for all furnaces">
        <span className="warn">Replace fuel settings for all {installed} furnaces?</span>
        <button className="filter" disabled={!choiceOwned} onClick={() => {
          if (choice) dispatch({ kind: "setAllFurnaceFuel", resourceId: choice });
          setConfirm(false);
        }}>Confirm</button>
        <button className="filter" onClick={() => setConfirm(false)}>Cancel</button>
      </div>}
      <div className="fw-stock meta"><b>Fuel stock</b>{owned.slice(0,4).map(fuel => <span key={fuel.resourceId}>
        <PixelIcon name={fuel.resourceId} pixels={stockPixels[fuel.resourceId]} /> {fuel.name} <b>{fuel.heldText}</b></span>)}
        {owned.length > 4 && <span>+{owned.length-4} more</span>}
        {!owned.length && <span>None available</span>}
      </div>
    </div>
    <div className="fw-layout">
      <section className="fw-panel">
        <div className="fw-line"><h3>Furnaces</h3><span className="meta">{working} working</span></div>
        <div className="fw-search">
          <input type="search" aria-label="Find furnace by number" placeholder="Find furnace #" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }}/>
          <select aria-label="Furnace status filter" value={filter} onChange={event => { setFilter(event.target.value); setPage(0); }}>
            {statuses.map(status => <option key={status}>{status}</option>)}
          </select>
        </div>
        <div className="fw-roster">{visible.map(i => {
          const slot = view.units[i];
          return <button className="fw-fuel-row filter" key={i} aria-pressed={i === index} onClick={() => {
            setSelected(i); if (drawer === "one") setDrawer(null);
          }}><span className="fw-icon-text"><PixelIcon name="furnace" /><span><b>Furnace #{i+1}</b>
            <small>{name(slot.unitFuel ?? shared)} · {slot.oreCount}</small></span></span>
            {slot.status !== "Idle" && <small className="fw-unit-status">{slot.status}</small>}
          </button>;
        })}</div>
        {!visible.length && <p className="meta">No matching furnaces.</p>}
        <div className="fw-line meta"><span>{visible.length ? `${activePage*pageSize+1}–${activePage*pageSize+visible.length} of ${matches.length}` : "0 of 0"}</span>
          <div className="fw-actions">
            <button className="filter" disabled={!activePage} aria-label="Previous furnaces" onClick={() => setPage(activePage-1)}>←</button>
            <button className="filter" disabled={(activePage+1)*pageSize>=matches.length} aria-label="Next furnaces" onClick={() => setPage(activePage+1)}>→</button>
          </div>
        </div>
        <button className="filter" onClick={build}>Build another Furnace</button>
      </section>
      <section className="fw-panel">
        <div className="fw-line"><h3 className="fw-icon-text"><PixelIcon name="furnace" /> Furnace #{index+1}</h3>
          <span className={unit.status === "Idle" ? "good" : "warn"}>{unit.status}</span>
        </div>
        {unit.hasFire && <div className="fw-well"><b>Smelting one item per second</b>
          <p className="meta">{unit.fireSmelted} smelted · {unit.capacityText} ore of heat left</p>
        </div>}
        {unit.legacy && <p className="meta">Working · {unit.legacy.label} · {unit.legacy.ticks} s</p>}
        <section className="fw-well">
          <div className="fw-line"><div className="fw-icon-text">{fuelId && <PixelIcon name={fuelId} />}<span><b>{name(fuelId)}</b>
            <small>{!unit.unitFuel && "Shared · "}{plan && `${plan.orePerUnitText} ore per unit · ${plan.hasHeld ? plan.heldText+" held" : "Out of stock"}`}</small></span></div>
            <button className="filter" id="furnace-fuel-one" aria-expanded={drawer === "one"} onClick={() => toggleDrawer("one")}>{drawer === "one" ? "Done" : "Change fuel"}</button>
          </div>
          {drawer === "one" && catalog()}
        </section>
        <div className="fw-well fw-flow">
          <div><div className="fw-line"><h3>Loaded ore</h3><span className="warn">{unit.oreCount}</span></div>
            {unit.ores.map(ore => <div className="fw-line" key={ore.oreId}><span className="fw-icon-text"><PixelIcon name={ore.oreId} pixels={stockPixels[ore.oreId]} />
              {ore.name} ×{ore.amountText}</span><button className="filter" aria-label={`Take ${ore.amountText} ${ore.name}`}
                onClick={() => dispatch({ kind: "takeFurnaceOre", index, oreId: ore.oreId })}>Take {ore.amountText}</button></div>)}
          </div>
          <span className="fw-arrow" aria-hidden="true">→</span>
          <div><h3>{unit.nextIngotId ? "Next item" : "Output to inventory"}</h3>
            {unit.nextIngotId ? <p className="fw-icon-text"><PixelIcon name={unit.nextIngotId} pixels={stockPixels[unit.nextIngotId]} />{name(unit.nextIngotId)}</p>
              : <p className="meta">Smelt ore to see the result.</p>}
            {unit.hasRemaining && <p className="warn">{unit.remainingText} ore will remain.</p>}
          </div>
        </div>
        <section className="fw-well"><div className="fw-line"><h3>Load from inventory</h3>
            <div className="fw-presets" role="group" aria-label="Quantity presets">
              {presets.map(preset => <button key={preset} className="filter" aria-label={presetLabel(preset)}
                onClick={() => setAmounts(Object.fromEntries(view.oreRows.map(row => [row.oreId, presetAmount(preset, held(state, row.oreId))])))}>
                {preset}
              </button>)}
            </div>
          </div>
          <div className="fw-ore-list" ref={oreListRef} tabIndex={view.oreRows.length + view.firingRows.length > 4 ? 0 : undefined}>
            {view.oreRows.map(row => {
              const amount = quantity(amounts[row.oreId] ?? "1");
              return <div className="fw-ore-row" key={row.oreId}><span className="fw-icon-text"><PixelIcon name={row.oreId} pixels={stockPixels[row.oreId]} /><span><b>{name(row.oreId)}</b>
                <small>{held(state,row.oreId).toString()} in inventory · makes {name(row.ingotId).toLowerCase()}</small></span></span>
                <input aria-label={`Quantity of ${name(row.oreId)} to load`} inputMode="numeric" value={amounts[row.oreId] ?? "1"}
                  onChange={event => setAmounts({ ...amounts, [row.oreId]: event.target.value })} />
                <button className="filter" id={`smelt-${row.oreId}`} aria-label={`${smeltAction} ${name(row.oreId)}`}
                  disabled={amount.lt(ONE) || amount.gt(held(state,row.oreId))}
                  onClick={() => {
                    dispatch({ kind: "loadFurnaceOre", index, oreId: row.oreId, amount });
                    if (unit.freshStart) dispatch({ kind: "startFurnace", index });
                    setAmounts({ ...amounts, [row.oreId]: "1" });
                  }}>{smeltAction}</button>
              </div>;
            })}
            {view.firingRows.map(row =>
              <div className="fw-ore-row fw-fire-row" key={row.recipeId}><span className="fw-icon-text"><PixelIcon name={row.oreId} pixels={stockPixels[row.oreId]} /><span><b>{row.label}</b>
                <small>{held(state,row.oreId).toString()} in inventory · makes {name(row.outputId).toLowerCase()}</small></span></span>
                <button className="filter" aria-label={`${smeltAction} ${name(row.oreId)}`} disabled={held(state,row.oreId).lt(row.need) || !view.slotFree || (view.firingFuel !== null && held(state,view.firingFuel.resourceId).lt(view.firingFuel.amount))}
                  onClick={() => dispatch({ kind: "startRecipe", recipeId: row.recipeId })}>{smeltAction}</button>
              </div>)}
          </div>
          {!view.oreRows.length && !view.firingRows.length && <p className="meta">No smeltable ore in inventory.</p>}
        </section>
        {unit.loaded && plan && <div className="fw-line meta"><span>Fuel needed</span>
          <span>{plan.unitsText} × {name(plan.fuelId)}</span></div>}
        {unit.hasShortage && unit.hasLoadedOre && !unit.hasFire && <p className="warn">Need {unit.shortageText} more {name(fuelId).toLowerCase()}.</p>}
        {unit.loaded && <button className="craft fw-start" id="furnace-start" disabled={!unit.canStart}
          onClick={() => dispatch({ kind: "startFurnace", index })}>Start smelting in #{index+1}</button>}
      </section>
    </div>
  </section>;
}