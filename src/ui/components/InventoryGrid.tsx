import { useLayoutEffect, useRef, useState } from "react";
import { d } from "../../lib/decimal";
import { formatDecimal } from "../../lib/format";
import type { SteamStockRow } from "../../state/steam-selectors";
import { useFilteredPagination } from "../hooks/useFilteredPagination";
import { ResourceIcon } from "./ResourceIcon";

function count(value: string) {
  const amount = d(value);
  if (amount.lt(0.01)) return "<0.01";
  if (amount.lt(10000) && value.length <= 6) return value;
  const compact = formatDecimal(amount);
  return compact.length <= 6 ? compact : formatDecimal(amount, 0);
}

function StockTip({ anchor, row }: { anchor: HTMLButtonElement; row: SteamStockRow }) {
  const tip = useRef<HTMLDivElement>(null);
  const details = [count(row.available) !== row.available && row.available, row.reserved, row.net].filter(Boolean);

  useLayoutEffect(() => {
    const node = tip.current!;
    const panel = anchor.closest("#stock")!;
    const header = document.querySelector(".steam-screen > header");
    function place() {
      const r = anchor.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      const inset = header?.getBoundingClientRect().bottom ?? 0;
      const top = Math.max(inset, bounds.top);
      const bottom = Math.min(innerHeight, bounds.bottom);
      node.hidden = r.bottom < top || r.top > bottom;
      const x = r.left + (r.width - node.offsetWidth) / 2;
      const y = r.top - node.offsetHeight - 4;
      node.style.left = Math.max(8, Math.min(x, document.documentElement.clientWidth - node.offsetWidth - 8)) + "px";
      node.style.top = Math.max(4, Math.min(y >= inset ? y : r.bottom + 4, innerHeight - node.offsetHeight - 4)) + "px";
    }
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchor, row.available, row.reserved, row.net]);

  return (
    <div id="inventory-tip" ref={tip} role="tooltip">
      {row.name}
      {details.length > 0 && <small>{details.join(" � ")}</small>}
    </div>
  );
}

export function InventoryGrid({ rows }: { rows: SteamStockRow[] }) {
  const [active, setActive] = useState<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState("");
  const { visible } = useFilteredPagination(rows, { text: query, name: row => row.name });
  const selected = active && visible.find(row => row.resourceId === active.dataset.resource);
  if (active && !selected) setActive(null);

  return (
    <section className="panel stock-panel" id="stock" tabIndex={-1} data-requirements="M02 M04">
      {rows.length === 0 && <p>Inventory is empty.</p>}
      {rows.length > 0 &&
        <input
          type="search"
          value={query}
          placeholder="Search inventory"
          aria-label="Search inventory by name"
          onChange={event => setQuery(event.target.value)}
        />}
      {rows.length > 0 && visible.length === 0 && <p>No matching items.</p>}
      <ul id="ledger" aria-label="Items">
        {visible.map(row => (
            <li key={row.resourceId}>
              <button
                type="button"
                data-resource={row.resourceId}
                aria-label={row.name + ", " + row.available}
                aria-describedby={row === selected ? "inventory-tip" : undefined}
                onPointerEnter={e => { if (e.pointerType === "mouse") setActive(e.currentTarget); }}
                onPointerLeave={e => { if (e.pointerType === "mouse") setActive(null); }}
                onFocus={e => setActive(e.currentTarget)}
                onClick={e => setActive(e.currentTarget)}
                onBlur={() => setActive(null)}
                onKeyDown={e => { if (e.key === "Escape") setActive(null); }}
              >
                <ResourceIcon id={row.resourceId} />
                {count(row.available)}
              </button>
            </li>
        ))}
      </ul>
      {active && selected && <StockTip anchor={active} row={selected} />}
    </section>
  );
}
