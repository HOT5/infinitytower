import { useRef } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { Decimal, ZERO } from "../../lib/decimal";
import { selectActiveMineOreRows, selectRefreshQuote, selectShaftSelectorItems, store } from "../../state/store";
import { OpsColumn } from "../components/OpsColumn";
import { SwingButton, type FloatItem } from "../components/SwingButton";
import { VeinPanel } from "../components/VeinPanel";
import { backpackHeadroom } from "../../engine/mining/backpack";
import { formatInt } from "../../lib/format";

function firstSite(activeShaftId: string) {
  const shaft = content.mines.find((m) => m.id === activeShaftId);
  if (!shaft || shaft.sites.length === 0) throw new Error(`active shaft "${activeShaftId}" has no sites`);
  return shaft.sites[0];
}

function sumDecimalMap(map: Record<string, Decimal>): Decimal {
  return Object.values(map).reduce((a, x) => a.add(x), ZERO);
}

interface YieldFloat {
  items: FloatItem[];
  key: number;
}

export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const shaftItems = selectShaftSelectorItems(state);
  const activeShaftId = state.mine.activeShaftId;
  const siteDef = firstSite(activeShaftId);
  const shaftDef = content.mines.find((m) => m.id === activeShaftId);
  const site = state.mine.sites[siteDef.id];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType || !shaftDef) throw new Error("missing shaft content");

  const remainingTotal = sumDecimalMap(site.remaining);
  const oreRows = selectActiveMineOreRows(state);
  const refreshQuote = selectRefreshQuote(state);

  const bp = site.blockProgress;
  const blockOre = bp ? (content.oreTypes.find((o) => o.id === bp.oreId) ?? null) : null;
  const hitsRequired = blockOre ? blockOre.densityTier * content.tuning.hitsPerDensityTier : 0;
  const hitsLanded = bp?.hitsLanded ?? 0;
  const equippedPickaxe = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);

  const prevInvRef = useRef<Record<string, Decimal>>(state.mine.inventory);
  const floatRef = useRef<YieldFloat>({ items: [], key: 0 });
  const gained: FloatItem[] = [];
  for (const ore of content.oreTypes) {
    const before = prevInvRef.current[ore.id] ?? ZERO;
    const now = state.mine.inventory[ore.id] ?? ZERO;
    if (now.gt(before)) gained.push({ oreId: ore.id, name: ore.displayName, value: now.sub(before) });
  }
  if (gained.length > 0) {
    floatRef.current = { items: gained, key: floatRef.current.key + 1 };
  }
  prevInvRef.current = state.mine.inventory;

  return (
    <div className="mine-screen">
      {/* Left: shaft list */}
      <div className="mine-screen__shaft-col">
        <section className="shaft-selector" aria-label="Shaft selector">
          <ul className="shaft-selector__list">
            {shaftItems.map((shaft) => (
              <li key={shaft.id}>
                <button
                  type="button"
                  className={`shaft-selector__item${activeShaftId === shaft.id ? " shaft-selector__item--active" : ""}`}
                  disabled={shaft.locked}
                  onClick={() => store.dispatch({ type: "setActiveShaft", shaftId: shaft.id })}
                >
                  <span className="shaft-selector__name">{shaft.displayName}</span>
                  <span className="shaft-selector__meta">
                    {shaft.locked
                      ? shaft.unlockHint ?? "Locked"
                      : `${shaft.richnessTier} · ${shaft.dominantOreIds.map((id) => content.oreTypes.find((o) => o.id === id)?.displayName ?? id).join(", ")}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Middle: vein panel above the action row */}
      <div className="mine-screen__top">
        <VeinPanel
          remaining={site.remaining}
          regenCount={site.regenCount}
          nodeType={nodeType}
          oreTypes={content.oreTypes}
          shaftName={shaftDef.displayName}
          richnessTier={shaftDef.summary.richnessTier}
          oreRows={oreRows}
          hitsLanded={hitsLanded}
          hitsRequired={hitsRequired}
          blockOreName={blockOre?.displayName ?? null}
          blockOreId={blockOre?.id ?? null}
          equippedPickaxeName={equippedPickaxe?.displayName ?? null}
        />
      </div>
      <OpsColumn />
      {/* Action row: MINE + Resurvey */}
      <div className="mine-screen__bottom">
        <SwingButton
          depleted={remainingTotal.lte(0)}
          full={backpackHeadroom(state.mine.backpackCapacity, state.mine.inventory).lte(ZERO)}
          floats={floatRef.current.items}
          floatKey={floatRef.current.key}
          onSwing={() => store.dispatch({ type: "swing" })}
          hitsLanded={hitsLanded}
          hitsRequired={hitsRequired}
          blockOreName={blockOre?.displayName ?? null}
          blockOreId={blockOre?.id ?? null}
        />
        <button
          type="button"
          className={`mine-refresh mine-refresh--${refreshQuote.reason}`}
          onClick={() => store.dispatch({ type: "refreshMine" })}
          disabled={!refreshQuote.canRefresh}
          aria-label="Resurvey mine"
        >
          <strong>Resurvey</strong>
          <span>{refreshQuote.cost.eq(0) ? "Free" : `${formatInt(refreshQuote.cost)} cr`}</span>
        </button>
      </div>
    </div>
  );
}
