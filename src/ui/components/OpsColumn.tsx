import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { OreIcon } from "./OreIcon";
import { getOreBg } from "./oreColors";
import { MinerIcon } from "./icons";

/**
 * Right-hand operations column: haul summary, next-pickaxe progress,
 * automation status. Shared by the Mine and Shop screens (spec 022 US1).
 * Read-only presentation over store state; dispatches nothing.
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
  const cost = nextPick?.upgradeCost ?? null;
  const pct = cost && cost.gt(0) ? Math.min(Number(mine.credits.div(cost).toNumber()) * 100, 100) : 0;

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
              <span className="ops-row__ico" style={{ background: getOreBg(ore.id) }}>
                <OreIcon oreId={ore.id} size={14} />
              </span>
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
          {nextPick && cost ? (
            <>
              <div className="ops-value-line">
                <span>{nextPick.displayName}</span>
                <b>{formatInt(cost)} cr</b>
              </div>
              <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Credits toward next pickaxe">
                <span className="bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <p className="ops-hint">
                Yield {formatInt(nextPick.yieldMin)}–{formatInt(nextPick.yieldMax)} per swing · hits {nextPick.hitsPerSwing}
              </p>
            </>
          ) : (
            <p className="ops-hint">Ladder complete — top-tier steel in hand.</p>
          )}
        </div>
      </section>

      <section className="panel-face ops-panel">
        <header className="panel-face__head">
          <span className="eyebrow">Automation</span>
        </header>
        <div className="panel-face__body">
          {miners.length === 0 && <p className="ops-hint">No auto-miners yet. The Shop sells them.</p>}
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