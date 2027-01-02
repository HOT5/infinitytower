import { useState } from "react";
import { INVENTORY_SLOTS, itemDef } from "../../core/inventory";
import { vanillaBaseCatalog } from "../../core/vanillaBase";
import { d } from "../../lib/decimal";
import { ForestScene } from "../components/ForestScene";
import { bootCoreKernel, useCoreKernel } from "./useCoreKernel";

export function InventoryScreen() {
  const state = useCoreKernel();
  const kernel = bootCoreKernel();
  const [selected, setSelected] = useState<number | null>(null);

  const clickSlot = (index: number): void => {
    if (selected === null) {
      if (index < state.inventory.length) setSelected(index);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    kernel.dispatch({
      type: "inventory:move",
      from: selected,
      to: Math.min(index, state.inventory.length),
    });
    setSelected(null);
  };

  const splitSelected = (): void => {
    if (selected === null) return;
    const stack = state.inventory[selected];
    if (stack === undefined) return;
    kernel.dispatch({
      type: "inventory:split",
      slot: selected,
      count: Math.floor(d(stack.count).toNumber() / 2),
    });
    setSelected(null);
  };

  return (
    <section className="core-inventory" aria-labelledby="core-inventory-title">
      <h2 className="screen-title" id="core-inventory-title">Inventory</h2>
      <div className="scene-surface">
        <ForestScene />
      </div>
      <div className="panel">
        <div className="slot-grid">
          {Array.from({ length: INVENTORY_SLOTS }, (_, index) => {
            const stack = state.inventory[index];
            const item = stack === undefined ? undefined : itemDef(vanillaBaseCatalog, stack.itemId);
            return (
              <button
                key={index}
                type="button"
                className={`slot${stack === undefined ? " empty" : ""}${selected === index ? " selected" : ""}`}
                onClick={() => clickSlot(index)}
              >
                {stack === undefined ? null : (
                  <>
                    <span className="slot-name">{item?.name ?? stack.itemId}</span>
                    <span className="slot-count">{stack.count}</span>
                    {stack.durability !== undefined ? (
                      <span className="slot-durability">dur {stack.durability}</span>
                    ) : null}
                  </>
                )}
              </button>
            );
          })}
        </div>
        <div className="slot-actions">
          <button
            className="button"
            type="button"
            disabled={selected === null}
            onClick={splitSelected}
          >
            Split half
          </button>
        </div>
        <p className="muted">Click a stack, then click another slot to move or merge it.</p>
      </div>
    </section>
  );
}