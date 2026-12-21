import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { OreIcon } from "./OreIcon";
import { MinerIcon } from "./icons";
import { MaterialsRow } from "./ToolBits";

/**
 * Right-hand operations column: haul summary, next-pickaxe recipe preview,
 * automation status. Shared by the Mine and Shop screens (spec 022 US1).
 * Read-only presentation over store state; dispatches nothing.
 *
 * 028 (SC-002): the credit-price progress bar is gone — the panel previews
 * the next tier's recipe materials (have/need coloring) and points at
 * Equipment for crafting.
 */
export function OpsColumn() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const mine = state.mine;

  const haul = content.oreTypes
    .map((ore) => ({ ore, bal: mine.inventory[ore.id] }))
    .filter((r) => r.bal && r.bal.gt(0))
    .sort((a, b) => (b.bal!.gt(a.bal!) ? 1 : -1))
    .slice(0, 4);

  const equippedTier = content.pickaxes.find((p) => p.id === mine.equippedPickaxeId)?.tier ?? 1;
  const nextPick = content.pickaxes.find((p) => p.tier === equippedTier + 1) ?? null;

  const miners = mine.ownedMiners
    .map((owned) => ({ owned, tier: content.autoMiners.find((t) => t.id === owned.tierId) }))
    .filter((r): r is { owned: typeof r.owned; tier: NonNullable<typeof r.tier> } => Boolean(r.tier));

  return (
    <div className="ops-col" aria-label="Operations summary">
      <section className="panel-face ops-panel">
        <header className="panel-face__head">
          <span className="eyebrow">Haul</span>
        </header>
        <div className="panel-face__body">
          {haul.length === 0 && <p className="ops-hint">Swing your pickaxe to fill the haul.</p>}
          {haul.map(({ ore, bal }) => (
            <div className="ops-row" key={ore.id}>
              <OreIcon oreId={ore.id} size={26} />
              <span className="ops-row__name">{ore.displayName}</span>
              <span className="ops-row__val">{formatInt(bal!)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-face ops-panel">
        <header className="panel-face__head">
          <span className="eyebrow">Next pickaxe</span>
        </header>
        <div className="panel-face__body">
          {nextPick ? (
            <>
              <div className="ops-value-line">
                <span>{nextPick.displayName}</span>
              </div>
              <MaterialsRow entries={nextPick.recipe ?? []} inventory={mine.inventory} className="ops-mats" />
              <p className="ops-hint">
                Yield {formatInt(nextPick.yieldMin)}–{formatInt(nextPick.yieldMax)} per swing · craft it in Equipment.
              </p>
            </>
          ) : (
            <p className="ops-hint">Ladder complete — top tier in hand.</p>
          )}
        </div>
      </section>

      <section className="panel-face ops-panel">
        <header className="panel-face__head">
          <span className="eyebrow">Automation</span>
        </header>
        <div className="panel-face__body">
          {miners.length === 0 && <p className="ops-hint">No auto-miners yet. The Store sells them.</p>}
          {miners.map(({ owned, tier }) => {
            const shaft = content.mines.find((m) => m.id === owned.assignedShaftId);
            return (
              <div className="ops-row" key={owned.tierId}>
                <span className="ops-row__ico ops-row__ico--miner">
                  <MinerIcon minerId={tier.id} size={14} />
                </span>
                <span className="ops-row__name">
                  {tier.displayName}
                  <span className="ops-row__sub">{shaft ? shaft.displayName : "Idle"}</span>
                </span>
                <span className="ops-row__val">{Math.round(tier.swingIntervalMs / 1000)}s</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}