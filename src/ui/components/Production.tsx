import { useEffect, useRef, useState } from "react";
import { steamContent } from "../../content";
import type { SteamState } from "../../engine/model";
import { PixelIcon } from "./PixelIcon";
import { StationScene } from "./StationScene";
import "../production.css";

export interface ProductionRow {
  id: string;
  noun: string;
  inputsText?: string;
  outputsText: string;
  verb: string;
  complete?: boolean;
  completeLabel?: string | null;
  reason?: string;
  onClick: () => void;
  icon?: string;
}

function category(id: string) {
  if (/pick|axe|hammer|file|saw|wrench|screwdriver|crowbar|mortar/.test(id)) return "Tools";
  return /bucket|gloves/.test(id) ? "Equipment" : "Materials";
}

interface Props {
  stations: Readonly<Record<string,string>>;
  focus: string | null;
  state: SteamState;
  station: string;
  open: (station: string, focus?: string) => void;
  rows: ProductionRow[];
  product: (id: string) => string;
}

export function Production({state,station,stations,focus,open,rows,product}: Props) {
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("All");
  const [pane,setPane] = useState(focus?.startsWith("recipe-") ? "Recipes" : "Furnaces");
  const search = useRef<HTMLInputElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const installed = Object.keys(stations).filter(id => state.machines[id]?.installed);
  const previous = useRef(installed);
  useEffect(() => {
    const added = installed.find(id => !previous.current.includes(id));
    previous.current = installed;
    if (added && rail.current) {
      const row = rail.current.children[installed.indexOf(added)];
      if (row instanceof HTMLElement) rail.current.scrollTop = row.offsetTop + row.offsetHeight - rail.current.clientHeight;
    }
  });
  const table = station === "workbench";
  const furnace = station === "furnace";
  const build = station === "build";
  const idle = state.furnaces.filter(slot => !slot).length;
  const full = furnace && !idle;
  const visible = rows.filter(row => (!table || filter === "All" || category(row.id) === filter) &&
    row.noun.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    if (!table) return;
    function shortcut(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('[role="dialog"]') || event.target === search.current) return;
      event.preventDefault();
      search.current?.focus();
      search.current?.select();
    }
    document.addEventListener("keydown",shortcut);
    return () => document.removeEventListener("keydown",shortcut);
  },[table]);
  function plate(id: string) {
    return <button key={id} className="plate" aria-pressed={id === station} onClick={() => open(id)} title={stations[id]}>
      <PixelIcon name={id === "build" ? "tower" : id === "coke-oven" ? "ore" : id === "lathe" ? "wood" : id === "primitive-blast-furnace" ? "steam" : id} /><span className="caption">{stations[id]}</span>
      {id === "furnace" && state.furnaces.length > 1 && <span className="count">×{state.furnaces.length}</span>}
    </button>;
  }
  const recipes = <div className={`panel ${pane === "Recipes" ? "" : "pane-inactive"}`} data-pane-content="recipes">
    {table ? <>
      <div className="recipe-head"><h2>Recipes</h2><label className="search">
        <input ref={search} type="search" placeholder="Search recipes" aria-label="Search recipes" value={query} onChange={event => setQuery(event.target.value)} /><kbd>/</kbd>
      </label></div>
      <div className="recipe-filters">{["All","Tools","Materials","Equipment"].map(key =>
        <button key={key} className="filter" aria-pressed={key === filter} onClick={() => setFilter(key)}>{key}</button>)}
        <span className="recipe-count">{state.manualBatch ? product(state.manualBatch.recipeId)+" · "+state.manualBatch.ticksRemaining+" s" : visible.length+" recipes"}</span>
      </div>
    </> : <h2>{build ? "Available to build" : "Recipes"}</h2>}
    {!table && !furnace && state.manualBatch && <div className="meta" role="status">{product(state.manualBatch.recipeId)} · {state.manualBatch.ticksRemaining} s</div>}
    {full && <div role="status" className="meta warn">All furnaces are busy</div>}
    <div key={query+filter} className={visible.length > 4 ? "bounded scrollable" : "bounded"}>
      {visible.map(row => {
        const tool = row.id.startsWith("recipe-crush-") || row.id === "recipe-grind-redstone";
        const blocked = !!row.reason || !!row.complete || full;
        return <article className="recipe" key={row.id}>
          <div className="name"><PixelIcon name={row.icon ?? "pick"} /><b>{row.noun}</b></div>
          <div className="details meta">
            <div className="recipe-inputs">{row.inputsText}{tool && <span className="recipe-tool">Tool <b>Mortar</b></span>}</div>
            {row.outputsText !== "Instant" && <div>{row.outputsText}</div>}
            {!full && !row.complete && <span className="constraint" id={row.id+"-reason"}>{tool && !state.machines.mortar?.installed ? "Requires Mortar" : row.reason}</span>}
          </div>
          <button className="craft" id={row.id} aria-label={row.verb+" "+row.noun} aria-disabled={blocked}
            onClick={() => { if (!blocked) row.onClick(); }}>{row.complete ? row.completeLabel : row.verb}</button>
        </article>;
      })}
      {!visible.length && <div className="empty-recipes">No matching recipes</div>}
    </div>
  </div>;
  return <>
    <nav className="rail production-rail" aria-label="Production stations">
      {plate("build")}
      <div ref={rail} className="rail-stations">{installed.map(plate)}</div>
    </nav>
    <div className="content">
      <h2 className="screen-title">{stations[station]}</h2>
      <div className="scene-surface"><StationScene kind="crafting" /></div>
      <div className="craft-content fixed-work">
        {furnace ? <div className="split-work">
          <div className="pane-tabs">{["Furnaces","Recipes"].map(key =>
            <button key={key} className="filter" aria-pressed={pane === key} onClick={() => setPane(key)}>{key}</button>)}</div>
          <div className={`panel ${pane === "Furnaces" ? "" : "pane-inactive"}`} data-pane-content="furnaces">
            <div className="furnace-head"><h2>Furnaces</h2><span className="meta">{state.furnaces.length-idle} working · {idle} idle</span>
              <button className="filter" onClick={() => open("build","recipe-build-furnace")}>Build another Furnace</button>
            </div>
            <div className={"furnace-list bounded"+(state.furnaces.length > 4 ? " scrollable" : "")}>
              {state.furnaces.map((slot,i) => {
                const duration = steamContent.recipes.find(r => r.id === slot?.recipeId)?.durationTicks ?? 1;
                return <div key={i} className={slot ? "furnace-unit is-working" : "furnace-unit"}>
                  <b className="name"><PixelIcon name="furnace" />Furnace {i+1}</b>
                  <div className="unit-job meta">{slot && <>{product(slot.recipeId)}
                    <progress className="progress" max={duration} value={duration-slot.ticksRemaining} /></>}</div>
                  <span className="unit-state meta">{slot ? slot.ticksRemaining+" s" : "Idle"}</span>
                </div>;
              })}
            </div>
          </div>
          {recipes}
        </div> : recipes}
      </div>
    </div>
  </>;
}
