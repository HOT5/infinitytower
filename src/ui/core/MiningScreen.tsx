import { useState } from "react";
import type { BlockDef } from "../../core/contracts";
import { itemDef } from "../../core/inventory";
import { equippedPickaxe } from "../../core/mining";
import { vanillaBaseCatalog } from "../../core/vanillaBase";
import { ForestScene } from "../components/ForestScene";
import { bootCoreKernel, useCoreKernel } from "./useCoreKernel";

function tierName(tier: number): string {
  return vanillaBaseCatalog.tiers.find((entry) => entry.tier === tier)?.name ?? `tier ${tier}`;
}

function dropLabel(block: BlockDef): string {
  return block.drops
    .map((entry) => {
      const name = itemDef(vanillaBaseCatalog, entry.item)?.name ?? entry.item;
      return entry.max > entry.min ? `${name} x${entry.min}-${entry.max}` : `${name} x${entry.min}`;
    })
    .join(", ");
}

export function MiningScreen() {
  const state = useCoreKernel();
  const kernel = bootCoreKernel();
  const [feedback, setFeedback] = useState<string | null>(null);
  const tool = equippedPickaxe(vanillaBaseCatalog, state.inventory);
  const tier = tool?.tier ?? 0;
  const toolStack = tool === undefined ? undefined : state.inventory[tool.slot];
  const currentDurability =
    toolStack?.durability ?? (tool?.def.durability !== undefined ? String(tool.def.durability) : "0");

  const mineBlock = (block: BlockDef): void => {
    if (tier < block.requiredTier) {
      setFeedback(`Nothing dropped — ${block.name} needs a ${tierName(block.requiredTier)} pickaxe or better.`);
    } else {
      setFeedback(null);
    }
    kernel.dispatch({ type: "mine:block", blockId: block.id });
  };

  return (
    <section className="core-mining" aria-labelledby="core-mining-title">
      <h2 className="screen-title" id="core-mining-title">Mining</h2>
      <div className="scene-surface">
        <ForestScene />
      </div>
      <div className="panel">
        <p className="equipped">
          {tool === undefined
            ? "Hand — no pickaxe equipped."
            : `${tool.def.name} — durability ${currentDurability}/${tool.def.durability ?? 0}`}
        </p>
        {feedback !== null ? <p className="mining-feedback">{feedback}</p> : null}
        <div className="node-grid">
          {vanillaBaseCatalog.blocks.map((block) => {
            const gated = tier < block.requiredTier;
            const progress = state.nodes?.[block.id]?.progress ?? 0;
            const clicksLeft = Math.max(1, Math.ceil(block.hardness - progress));
            return (
              <button
                key={block.id}
                type="button"
                className={`node${gated ? " gated" : ""}`}
                onClick={() => mineBlock(block)}
              >
                <span className="node-name">{block.name}</span>
                <span className="node-meta">
                  Hardness {block.hardness} · {block.requiredTier === 0 ? "hand" : `${tierName(block.requiredTier)} pickaxe+`}
                </span>
                <span className="node-drops">{dropLabel(block)}</span>
                {gated ? null : (
                  <span className="node-progress">
                    {clicksLeft} click{clicksLeft === 1 ? "" : "s"} to break
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}