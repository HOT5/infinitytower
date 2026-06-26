import { VeinPanel } from "./VeinPanel";
import { SwingButton } from "./SwingButton";
import type { ShaftItem, OreChannel } from "./types";
import { fmt } from "./format";

export interface MineScreenProps {
  shafts: ShaftItem[];
  activeShaftId: string;
  nodeTypeName: string;
  shaftName: string;
  richnessTier: string;
  regenCount?: number;
  channels: OreChannel[];
  depleted?: boolean;
  lastYield?: number | null;
  lastChannelName?: string | null;
  floatKey?: number;
  hitsLanded?: number;
  hitsRequired?: number;
  blockOreName?: string | null;
  blockOreId?: string | null;
  equippedPickaxeName?: string;
  canRefresh?: boolean;
  refreshLabel?: string;
  /** "ready" | "not-depleted" | "insufficient-funds" */
  refreshReason?: string;
  onSelectShaft?: (id: string) => void;
  onSwing?: () => void;
  onRefresh?: () => void;
}

export function MineScreen({
  shafts,
  activeShaftId,
  nodeTypeName,
  shaftName,
  richnessTier,
  regenCount = 0,
  channels,
  depleted = false,
  lastYield = null,
  lastChannelName = null,
  floatKey = 0,
  hitsLanded = 0,
  hitsRequired = 0,
  blockOreName = null,
  blockOreId = null,
  equippedPickaxeName = "Rusty Pickaxe",
  canRefresh = false,
  refreshLabel = "Resurvey · Free",
  refreshReason = "not-depleted",
  onSelectShaft,
  onSwing,
  onRefresh,
}: MineScreenProps) {
  return (
    <div className="mine-screen">
      <div className="mine-screen__shaft-col">
        <section className="shaft-selector sketch-card" aria-label="Shaft selector">
          <h2 className="shaft-selector__title">Shafts</h2>
          <ul className="shaft-selector__list">
            {shafts.map((shaft) => (
              <li key={shaft.id}>
                <button
                  type="button"
                  className={`shaft-selector__item${activeShaftId === shaft.id ? " shaft-selector__item--active" : ""}`}
                  disabled={shaft.locked}
                  onClick={() => onSelectShaft?.(shaft.id)}
                >
                  <span className="shaft-selector__name">{shaft.displayName}</span>
                  <span className="shaft-selector__meta">
                    {shaft.locked
                      ? shaft.unlockHint ?? "Locked"
                      : `${shaft.richnessTier ?? ""} · ${(shaft.dominantOreIds ?? []).join(", ")}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mine-screen__right">
        <div className="mine-screen__top">
          <VeinPanel
            nodeTypeName={nodeTypeName}
            shaftName={shaftName}
            richnessTier={richnessTier}
            regenCount={regenCount}
            channels={channels}
          />
        </div>
        <div className="mine-screen__bottom">
          <SwingButton
            depleted={depleted}
            lastYield={lastYield}
            lastChannelName={lastChannelName}
            floatKey={floatKey}
            hitsLanded={hitsLanded}
            hitsRequired={hitsRequired}
            blockOreName={blockOreName}
            blockOreId={blockOreId}
            onSwing={onSwing}
          />
          <div className="mine-bottom-row">
            <span className="mine-equipped-label">⛏ {equippedPickaxeName}</span>
            <button
              type="button"
              className={`mine-refresh sketch-btn mine-refresh--${refreshReason}`}
              onClick={onRefresh}
              disabled={!canRefresh}
              aria-label="Resurvey mine"
            >
              {refreshLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
