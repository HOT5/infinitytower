import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { SteamState } from "../../engine/model";
import { type Decimal } from "../../lib/decimal";
import { useFilteredPagination } from "../hooks/useFilteredPagination";
import { held, steamResourceName } from "../../state/steam-selectors";
import { stockPixels } from "./stockPixels";
import { PixelIcon } from "./PixelIcon";
import { StationScene } from "./StationScene";
import "../production.css";

export interface ProductionRow {
  id: string;
  noun: string;
  inputs?: Readonly<Record<string, Decimal>>;
  yieldCount?: string;
  tool?: { name: string; owned: boolean; icon: string };
  tools?: readonly { name: string; owned: boolean; icon: string }[];
  inputsText?: string;
  outputsText: string;
  verb: string;
  complete?: boolean;
  completeLabel?: string | null;
  note?: string;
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
  furnaceWorkbench?: ReactNode;
  resetKey?: number;
}

export function Production({state,station,stations,focus,open,rows,product,furnaceWorkbench,resetKey}: Props) {
  const [selection,setSelection] = useState(focus);
  const [linkedFurnaceRecipe,setLinkedFurnaceRecipe] = useState(station === "furnace" ? focus : null);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("All");
  const [prevResetKey,setPrevResetKey] = useState(resetKey);
  const search = useRef<HTMLInputElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const installed = Object.keys(stations).filter(id => state.machines[id]?.installed);
  const previous = useRef(installed);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setQuery("");
    setFilter("All");
    setSelection(focus);
    setLinkedFurnaceRecipe(station === "furnace" ? focus : null);
    previous.current = installed;
  }
  useLayoutEffect(() => {
    if (rail.current !== null) rail.current.scrollTop = 0;
    if (scrollAreaRef.current !== null) scrollAreaRef.current.scrollTop = 0;
  }, [resetKey]);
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
  const { visible } = useFilteredPagination(rows, {
    text: query,
    name: (row) => row.noun,
    matches: (row) => (!furnace || row.id === linkedFurnaceRecipe) && (!table || filter === "All" || category(row.id) === filter),
  });
  const selected = visible.find(row => row.id === selection) ?? visible[0];
  useEffect(() => {
    if (table) setSelection(selected?.id ?? null);
  }, [table, selected?.id]);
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
  const recipes = <div className="panel" data-pane-content="recipes">
    {table ? <>
      <div className="recipe-head"><h2>Recipe Book</h2>
        <span className="recipe-count">{state.manualBatch ? product(state.manualBatch.recipeId)+" / "+state.manualBatch.ticksRemaining+" s" : visible.length+" recipes"}</span>
      </div>
      <div className="recipe-filters">{["All","Tools","Materials","Equipment"].map(key =>
        <button key={key} className="filter" aria-pressed={key === filter} onClick={() => setFilter(key)}>{key}</button>)}
        <label className="search">
          <input ref={search} type="search" placeholder="Search recipes" aria-label="Search recipes" value={query} onChange={event => setQuery(event.target.value)} /><kbd>/</kbd>
        </label>
      </div>
      {selected ? <div className="book-split">
        <div className="book-list bounded scrollable" key={query+filter} ref={scrollAreaRef}>
          {visible.map(row => {
            const ready = !row.complete && !row.reason;
            return <button key={row.id} className="filter name" aria-pressed={selected.id === row.id} onClick={() => setSelection(row.id)}>
              <BookIcon id={row.icon ?? "pick"} />{row.noun}
              <span role="img" className={ready ? "good" : "meta"} aria-label={ready ? "Ready" : row.complete ? "Crafted" : "Missing requirements"}>{ready ? "\u2713" : "\u25cb"}</span>
            </button>;
          })}
        </div>
        <RecipeCard row={selected} state={state} />
      </div> : <div className="empty-recipes">No matching recipes <button className="filter" onClick={() => {
        setFilter("All");
        setQuery("");
        search.current?.focus();
      }}>Clear filters</button></div>}
    </> : <>
    <h2>{build ? "Available to build" : "Recipes"}</h2>
    {!furnace && state.manualBatch && <div className="meta" role="status">{product(state.manualBatch.recipeId)} · {state.manualBatch.ticksRemaining} s</div>}
    <div className={visible.length > 4 ? "bounded scrollable" : "bounded"} ref={scrollAreaRef}>
      {visible.map(row => {
        const blocked = !!row.reason || !!row.complete;
        return <article className="recipe" key={row.id}>
          <div className="name"><PixelIcon name={row.icon ?? "pick"} /><b>{row.noun}</b></div>
          <div className="details meta">
            <div className="recipe-inputs">{row.inputsText}</div>
            {row.outputsText !== "Instant" && <div>{row.outputsText}</div>}
            {!row.complete && <span className="constraint" id={row.id+"-reason"}>{row.reason}</span>}
          </div>
          <button className="craft" id={row.id} aria-label={row.verb+" "+row.noun} aria-disabled={blocked}
            onClick={() => { if (!blocked) row.onClick(); }}>{row.complete ? row.completeLabel : row.verb}</button>
        </article>;
      })}
      {!visible.length && <div className="empty-recipes">No matching recipes</div>}
    </div>
    </>}
  </div>;
  return <>
    <nav className="rail production-rail" aria-label="Production stations">
      {plate("build")}
      <div ref={rail} className="rail-stations">{installed.map(plate)}</div>
    </nav>
    <div className="content">
      {furnace ? <>{furnaceWorkbench}{visible.length > 0 && recipes}</> : <>
        <h2 className="screen-title">{stations[station]}</h2>
        <div className="scene-surface"><StationScene kind="crafting" /></div>
        <div className={table ? "craft-content recipe-book" : "craft-content fixed-work"}>{recipes}</div>
      </>}
    </div>
  </>;
}

function BookIcon({id}: {id: string}) {
  return <PixelIcon name={id} pixels={stockPixels[id]} />;
}

function RecipeCard({row,state}: {row: ProductionRow; state: SteamState}) {
  const blocked = !!row.complete || !!row.reason;
  const tool = row.tool;
  return <article className="book-card">
    <div className="book-output">
      <BookIcon id={row.icon ?? "pick"} />
      <div><small>Makes {row.yieldCount ?? 1}</small><h3>{row.noun}</h3></div>
    </div>
    <section>
      <h3>Materials spent</h3>
      {Object.entries(row.inputs ?? {}).map(([id,need]) => {
        const have = held(state, id);
        return <div key={id} className="book-cost">
          <BookIcon id={id} />{steamResourceName(id)}
          <span>Have {have.toString()} / Need {need.toString()}</span>
          {have.gte(need) && <b className="good" aria-label="Enough">&#10003;</b>}
        </div>;
      })}
    </section>
    {(tool !== undefined || (row.tools !== undefined && row.tools.length > 0)) && <section>
      <h3>Tool required</h3>
      {[...(tool !== undefined ? [tool] : []), ...(row.tools ?? [])].map(entry =>
        <div key={entry.name} className="book-cost"><PixelIcon name={entry.icon} />{entry.name} <small>(reusable)</small>
          <span className={entry.owned ? "good" : "warn"}>{entry.owned ? "Owned" : "Missing"}</span>
        </div>)}
    </section>}
    {row.note && <div className="meta warn">{row.note}</div>}
    <button className="craft" id={row.id} aria-disabled={blocked} onClick={() => { if (!blocked) row.onClick(); }}>
      {row.complete ? row.completeLabel : "Craft " + row.noun}
    </button>
  </article>;
}
