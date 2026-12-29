import { useState } from "react";
import { steamContent } from "../../content";
import { furnaceFiringRecipes, furnaceFuelPlan, furnaceFuels, furnaceLoad, furnaceOreCount, furnaceOres, isWholeAmount } from "../../engine/furnace";
import { furnaceFuelSpend } from "../../engine/steam";
import type { SteamCommand, SteamState } from "../../engine/model";
import { d, ONE, ZERO, type Decimal } from "../../lib/decimal";
import { steamRecipeLabel, steamResourceName } from "../../state/steam-selectors";
import { PixelIcon } from "./PixelIcon";
import { stockPixels } from "./stockPixels";
import "./furnace-workbench.css";

const fuels = furnaceFuels(steamContent);
const firingRecipes = furnaceFiringRecipes(steamContent);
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

function oreCountLabel(count: Decimal): string {
  if (count.eq(ZERO)) return "0";
  return `${count.toString()} ${count.eq(ONE) ? "ore" : "ores"}`;
}

interface Props {
  state: SteamState;
  dispatch: (command: SteamCommand) => void;
  build: () => void;
}

function quantity(text: string) {
  const value = /^\d+$/.test(text) ? d(text) : ZERO;
  return isWholeAmount(value) ? value : ZERO;
}

function statusOf(state: SteamState, index: number) {
  const load = state.furnaceWork[index];
  if (state.furnaces[index] || load?.fire) return "Working";
  return load?.exhausted ? "Out of fuel" : "Idle";
}

export function FurnaceWorkbench({ state, dispatch, build }: Props) {
  const [selected, setSelected] = useState(0);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [drawer, setDrawer] = useState<"all" | "one" | null>(null);
  const [fuelQuery, setFuelQuery] = useState("");
  const [pendingFuel, setPendingFuel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [limitDraft, setLimitDraft] = useState<string | null>(null);

  const installed = state.furnaces.length;
  const shared = state.machines.furnace?.selectedFuel ?? fuels[0]?.resourceId;
  const index = Math.min(selected, Math.max(0, installed - 1));
  const unit = furnaceLoad(state, index);
  const plan = furnaceFuelPlan(state, steamContent, unit);
  const legacy = state.furnaces[index];
  const held = (id: string) => state.inventory[id] ?? ZERO;
  const name = (id: string | undefined) => id ? steamResourceName(id) : "Choose fuel";
  const fuelId = plan?.fuel.resourceId;
  const owned = fuels.filter(fuel => held(fuel.resourceId).gt(ZERO));
  const choice = pendingFuel ?? shared;
  const choiceOwned = choice !== undefined && held(choice).gt(ZERO);
  const currentChoice = drawer === "all" ? choice : fuelId;
  const matchingFuel = owned.filter(fuel => name(fuel.resourceId).toLowerCase().includes(fuelQuery.trim().toLowerCase()))
    .sort((a, b) => Number(b.resourceId === currentChoice) - Number(a.resourceId === currentChoice) ||
      name(a.resourceId).localeCompare(name(b.resourceId)));
  const numberQuery = query.replace(/^\s*(?:furnace\s*)?#?/i, "").replace(/,/g, "").trim();
  const matches: number[] = [];
  let working = 0;
  state.furnaces.forEach((_, i) => {
    const status = statusOf(state, i);
    if (status === "Working") working++;
    if ((filter === "All" || status === filter) && String(i + 1).startsWith(numberQuery)) matches.push(i);
  });
  const activePage = Math.min(page, Math.max(0, Math.ceil(matches.length / pageSize) - 1));
  const visible = matches.slice(activePage * pageSize, (activePage + 1) * pageSize);
  const count = furnaceOreCount(unit);
  const fire = unit.fire;
  const freshStart = !fire && !legacy && count.eq(ZERO);
  const idleLoaded = !fire && !legacy && count.gt(ZERO);
  const fireRate = fuels.find(fuel => fuel.resourceId === fire?.resourceId)?.orePerUnit ?? ZERO;
  const capacity = fire ? fire.heat.add(fire.reserved.mul(fireRate)).floor() : plan?.capacity ?? ZERO;
  const remaining = count.sub(capacity).max(ZERO);
  const nextOre = Object.keys(unit.ores)[0];
  const oreRows = Object.entries(furnaceOres).filter(([id]) => held(id).gte(ONE));
  const firingRows = firingRecipes.flatMap(recipe => {
    const input = Object.entries(recipe.inputs)[0];
    const output = Object.entries(recipe.outputs)[0];
    if (!input || !output || held(input[0]).lt(ONE)) return [];
    return [{ recipe, oreId: input[0], need: input[1], outputId: output[0] }];
  });
  const firingFuel = furnaceFuelSpend(state, steamContent);
  const slotFree = state.furnaces.some((batch, i) => !batch && !state.furnaceWork[i]?.fire);
  const shortage = plan ? plan.units.sub(held(plan.fuel.resourceId)).max(ZERO) : ZERO;
  const canStart = !fire && !legacy && count.gt(ZERO) && !!plan && plan.capacity.gt(ZERO) && shortage.eq(ZERO);

  function toggleDrawer(scope: "one" | "all") {
    setDrawer(drawer === scope ? null : scope);
    setFuelQuery("");
  }

  function changeLimit(value: string) {
    setLimitDraft(value);
    const limit = quantity(value);
    if (limit.gt(ZERO)) dispatch({ kind: "setFurnaceFuelLimit", index, limit, nowMs: Date.now() });
  }

  function chooseFuel(resourceId: string | null) {
    if (drawer === "all") {
      setPendingFuel(resourceId);
      setConfirm(false);
    } else dispatch({ kind: "setFurnaceFuel", index, resourceId, nowMs: Date.now() });
    setDrawer(null);
    const trigger = document.getElementById(drawer === "all" ? "furnace-fuel-all" : "furnace-fuel-one");
    trigger?.focus();
  }

  function catalog() {
    return <section className="fw-catalog" aria-label="Choose fuel" onKeyDown={event => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setDrawer(null);
        document.getElementById(drawer === "all" ? "furnace-fuel-all" : "furnace-fuel-one")?.focus();
      }
    }}>
      <div className="fw-line"><h3>Choose fuel</h3>
        {drawer === "one" && unit.fuel && shared && held(shared).gt(ZERO) &&
          <button className="filter" onClick={() => chooseFuel(null)}>Use shared · {name(shared)}</button>}
      </div>
      {owned.length ? <>
        <input type="search" value={fuelQuery} placeholder="Search fuel in inventory" aria-label="Search fuel by name"
          onChange={event => setFuelQuery(event.target.value)} />
        <div className="fw-fuel-list" tabIndex={0} role="group" aria-label="Matching fuels">
          {matchingFuel.length ? matchingFuel.map(fuel => <button key={fuel.resourceId} className="fw-fuel-row filter"
            aria-pressed={currentChoice === fuel.resourceId} onClick={() => chooseFuel(fuel.resourceId)}>
            <span className="fw-icon-text"><PixelIcon name={fuel.resourceId} pixels={stockPixels[fuel.resourceId]} /><span><b>{name(fuel.resourceId)}</b>
              <small>{fuel.orePerUnit.toString()} ore per unit</small></span></span>
            <span className="meta">{held(fuel.resourceId).toString()} held</span>
          </button>) : <p className="meta">No matching fuel in inventory.</p>}
        </div>
        <span className="meta">{matchingFuel.length} fuel {matchingFuel.length === 1 ? "type" : "types"}</span>
      </> : <p className="meta" role="status">No fuel in inventory.</p>}
    </section>;
  }

  if (!installed) return null;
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
          if (choice) dispatch({ kind: "setAllFurnaceFuel", resourceId: choice, nowMs: Date.now() });
          setConfirm(false);
        }}>Confirm</button>
        <button className="filter" onClick={() => setConfirm(false)}>Cancel</button>
      </div>}
      <div className="fw-stock meta"><b>Fuel stock</b>{owned.slice(0,4).map(fuel => <span key={fuel.resourceId}>
        <PixelIcon name={fuel.resourceId} pixels={stockPixels[fuel.resourceId]} /> {name(fuel.resourceId)} <b>{held(fuel.resourceId).toString()}</b></span>)}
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
          const slot = furnaceLoad(state, i);
          return <button className="fw-fuel-row filter" key={i} aria-pressed={i === index} onClick={() => {
            setSelected(i); setLimitDraft(null); if (drawer === "one") setDrawer(null);
          }}><span className="fw-icon-text"><PixelIcon name="furnace" /><span><b>Furnace #{i+1}</b>
            <small>{name(slot.fuel ?? shared)} · {oreCountLabel(furnaceOreCount(slot))}</small></span></span>
            {statusOf(state,i) !== "Idle" && <small className="fw-unit-status">{statusOf(state,i)}</small>}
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
          <span className={statusOf(state,index) === "Idle" ? "good" : "warn"}>{statusOf(state,index)}</span>
        </div>
        {fire && <div className="fw-well"><b>Smelting one item per second</b>
          <p className="meta">{fire.smelted.toString()} smelted · {capacity.toString()} ore of heat left</p>
        </div>}
        {legacy && <p className="meta">Working · {steamRecipeLabel(legacy.recipeId)} · {legacy.ticksRemaining} s</p>}
        <section className="fw-well">
          <div className="fw-line"><div className="fw-icon-text">{fuelId && <PixelIcon name={fuelId} />}<span><b>{name(fuelId)}</b>
            <small>{!unit.fuel && "Shared · "}{plan && `${plan.fuel.orePerUnit.toString()} ore per unit · ${held(plan.fuel.resourceId).gt(ZERO) ? held(plan.fuel.resourceId).toString()+" held" : "Out of stock"}`}</small></span></div>
            <button className="filter" id="furnace-fuel-one" aria-expanded={drawer === "one"} onClick={() => toggleDrawer("one")}>{drawer === "one" ? "Done" : "Change fuel"}</button>
          </div>
          {drawer === "one" && catalog()}
          <div className="fw-line"><div className="fw-actions">
            <label className="meta" htmlFor="furnace-fuel-limit">Fuel unit limit</label>
            <button className="filter" aria-label="Decrease fuel limit" disabled={unit.limit.lte(ONE)} onClick={() => changeLimit(unit.limit.sub(ONE).toString())}>−</button>
            <input id="furnace-fuel-limit" type="text" inputMode="numeric" value={limitDraft ?? unit.limit.toString()}
              onChange={event => changeLimit(event.target.value)} onBlur={() => setLimitDraft(null)} />
            <button className="filter" aria-label="Increase fuel limit" onClick={() => changeLimit(unit.limit.add(ONE).toString())}>+</button>
          </div>{plan && <span className="warn">{unit.limit.mul(plan.fuel.orePerUnit).toString()} ore capacity</span>}</div>
        </section>
        <div className="fw-well fw-flow">
          <div><div className="fw-line"><h3>Loaded ore</h3><span className="warn">{oreCountLabel(count)}</span></div>
            {Object.entries(unit.ores).map(([id, amount]) => <div className="fw-line" key={id}><span className="fw-icon-text"><PixelIcon name={id} pixels={stockPixels[id]} />
              {name(id)} ×{amount.toString()}</span><button className="filter" aria-label={`Take ${amount.toString()} ${name(id)}`}
                onClick={() => dispatch({ kind: "takeFurnaceOre", index, oreId: id, nowMs: Date.now() })}>Take {amount.toString()}</button></div>)}
          </div>
          <span className="fw-arrow" aria-hidden="true">→</span>
          <div><h3>{nextOre ? "Next item" : "Output to inventory"}</h3>
            {nextOre ? <p className="fw-icon-text"><PixelIcon name={furnaceOres[nextOre]} pixels={stockPixels[furnaceOres[nextOre]]} />{name(furnaceOres[nextOre])}</p>
              : <p className="meta">Smelt ore to see the result.</p>}
            {remaining.gt(ZERO) && <p className="warn">{remaining.toString()} ore will remain.</p>}
          </div>
        </div>
        <section className="fw-well"><div className="fw-line"><h3>Load from inventory</h3>
            <div className="fw-presets" role="group" aria-label="Quantity presets">
              {presets.map(preset => <button key={preset} className="filter" aria-label={presetLabel(preset)}
                onClick={() => setAmounts(Object.fromEntries(oreRows.map(([id]) => [id, presetAmount(preset, held(id))])))}>
                {preset}
              </button>)}
            </div>
          </div>
          <div className="fw-ore-list" tabIndex={oreRows.length + firingRows.length > 4 ? 0 : undefined}>
            {oreRows.map(([id, ingot]) => {
              const amount = quantity(amounts[id] ?? "1");
              return <div className="fw-ore-row" key={id}><span className="fw-icon-text"><PixelIcon name={id} pixels={stockPixels[id]} /><span><b>{name(id)}</b>
                <small>{held(id).toString()} in inventory · makes {name(ingot).toLowerCase()}</small></span></span>
                <input aria-label={`Quantity of ${name(id)} to load`} inputMode="numeric" value={amounts[id] ?? "1"}
                  onChange={event => setAmounts({ ...amounts, [id]: event.target.value })} />
                <button className="filter" id={`smelt-${id}`} aria-label={`${smeltAction} ${name(id)}`}
                  disabled={amount.lt(ONE) || amount.gt(held(id))}
                  onClick={() => {
                    dispatch({ kind: "loadFurnaceOre", index, oreId: id, amount, nowMs: Date.now() });
                    if (freshStart) dispatch({ kind: "startFurnace", index, nowMs: Date.now() });
                    setAmounts({ ...amounts, [id]: "1" });
                  }}>{smeltAction}</button>
              </div>;
            })}
            {firingRows.map(row =>
              <div className="fw-ore-row fw-fire-row" key={row.recipe.id}><span className="fw-icon-text"><PixelIcon name={row.oreId} pixels={stockPixels[row.oreId]} /><span><b>{steamRecipeLabel(row.recipe.id)}</b>
                <small>{held(row.oreId).toString()} in inventory · makes {name(row.outputId).toLowerCase()}</small></span></span>
                <button className="filter" aria-label={`${smeltAction} ${name(row.oreId)}`} disabled={held(row.oreId).lt(row.need) || !slotFree || (firingFuel !== null && held(firingFuel.resourceId).lt(firingFuel.amount))}
                  onClick={() => dispatch({ kind: "startRecipe", recipeId: row.recipe.id, nowMs: Date.now() })}>{smeltAction}</button>
              </div>)}
          </div>
          {!oreRows.length && !firingRows.length && <p className="meta">No smeltable ore in inventory.</p>}
        </section>
        {idleLoaded && plan && <div className="fw-line meta"><span>Fuel needed</span>
          <span>{plan.units.toString()} × {name(plan.fuel.resourceId)} · up to {plan.capacity.toString()} ore</span></div>}
        {shortage.gt(ZERO) && count.gt(ZERO) && !fire && <p className="warn">Need {shortage.toString()} more {name(fuelId).toLowerCase()}.</p>}
        {idleLoaded && <button className="craft fw-start" id="furnace-start" disabled={!canStart}
          onClick={() => dispatch({ kind: "startFurnace", index, nowMs: Date.now() })}>Start smelting in #{index+1}</button>}
      </section>
    </div>
  </section>;
}
