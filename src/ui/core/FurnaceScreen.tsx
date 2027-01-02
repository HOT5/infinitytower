import { useEffect } from "react";
import { availableOf } from "../../core/crafting";
import { SMELT_TICKS_PER_ITEM, smeltRecipeFor } from "../../core/furnace";
import { itemDef } from "../../core/inventory";
import { vanillaBaseCatalog } from "../../core/vanillaBase";
import { ForestScene } from "../components/ForestScene";
import { bootCoreKernel, useCoreKernel } from "./useCoreKernel";

function nameOf(itemId: string): string {
  return itemDef(vanillaBaseCatalog, itemId)?.name ?? itemId;
}

function itemsLabel(burnTicks: number): string {
  const items = burnTicks / SMELT_TICKS_PER_ITEM;
  const value = Number.isInteger(items) ? String(items) : items.toFixed(1);
  return `${value} item${items === 1 ? "" : "s"}`;
}

export function FurnaceScreen() {
  const state = useCoreKernel();
  const kernel = bootCoreKernel();
  const furnace = state.furnace;
  const input = furnace?.input ?? null;
  const fuelTicks = furnace?.fuelTicks ?? 0;
  const progress = furnace?.progress ?? 0;
  const recipe = input === null ? undefined : smeltRecipeFor(vanillaBaseCatalog, input.itemId);
  const active = input !== null && fuelTicks > 0 && recipe !== undefined;
  const wholeSmelts = Math.floor(fuelTicks / SMELT_TICKS_PER_ITEM);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      kernel.dispatch({ type: "time:advance", dtMs: 50 });
    }, 50);
    return () => window.clearInterval(id);
  }, [active, kernel]);

  const status =
    input === null
      ? "Idle — load an ore below."
      : recipe === undefined
        ? `Idle — ${nameOf(input.itemId)} has no furnace recipe.`
        : fuelTicks <= 0
          ? `Paused — fuel exhausted; progress retained at ${progress}/${SMELT_TICKS_PER_ITEM} ticks.`
          : `Smelting — ${progress}/${SMELT_TICKS_PER_ITEM} ticks into the current item.`;

  return (
    <section className="core-furnace" aria-labelledby="core-furnace-title">
      <h2 className="screen-title" id="core-furnace-title">Furnace</h2>
      <div className="scene-surface">
        <ForestScene />
      </div>
      <div className="panel">
        <div className="furnace-status">
          <p className="furnace-slot">
            Input: {input === null ? "empty" : `${nameOf(input.itemId)} ×${input.count}`}
          </p>
          <p className="furnace-slot">
            Fuel burn: {fuelTicks} ticks left — {wholeSmelts} full smelt{wholeSmelts === 1 ? "" : "s"} remaining
          </p>
          <p className={`furnace-smelt${active ? " smelting" : ""}`}>{status}</p>
          <div className="furnace-bar" aria-hidden="true">
            <div className="furnace-bar-fill" style={{ width: `${(progress / SMELT_TICKS_PER_ITEM) * 100}%` }} />
          </div>
        </div>
        <div className="furnace-recipes">
          {(vanillaBaseCatalog.smelting ?? []).map((entry) => {
            const blocked = input !== null && input.itemId !== entry.input;
            const canLoad = !blocked && availableOf(state.inventory, entry.input) > 0;
            return (
              <div key={entry.id} className="furnace-row">
                <span className="furnace-row-label">
                  {nameOf(entry.input)} → {nameOf(entry.output)}
                </span>
                <button
                  type="button"
                  className="button"
                  disabled={!canLoad}
                  aria-label={`Load ${nameOf(entry.input)}`}
                  onClick={() => kernel.dispatch({ type: "furnace:load-input", itemId: entry.input })}
                >
                  Load
                </button>
              </div>
            );
          })}
        </div>
        <div className="furnace-fuels">
          {(vanillaBaseCatalog.fuels ?? []).map((fuel) => {
            const canLoad = availableOf(state.inventory, fuel.itemId) > 0;
            return (
              <div key={fuel.itemId} className="furnace-row">
                <span className="furnace-row-label">
                  {nameOf(fuel.itemId)} — burns {fuel.burnTicks} ticks ({itemsLabel(fuel.burnTicks)})
                </span>
                <button
                  type="button"
                  className="button"
                  disabled={!canLoad}
                  aria-label={`Load ${nameOf(fuel.itemId)}`}
                  onClick={() => kernel.dispatch({ type: "furnace:load-fuel", itemId: fuel.itemId })}
                >
                  Load
                </button>
              </div>
            );
          })}
        </div>
        <p className="muted">
          Load an ore and a fuel — the furnace smelts one item per {SMELT_TICKS_PER_ITEM} burn ticks and pauses when fuel runs out.
        </p>
      </div>
    </section>
  );
}