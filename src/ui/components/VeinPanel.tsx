import { formatInt } from "../../lib/format";
import type { NodeTypeDef, OreType } from "../../content/mining";
import type { Decimal } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { getOreBg } from "./oreColors";

export interface VeinPanelProps {
  remaining: Record<string, Decimal>;
  regenCount: number;
  nodeType: NodeTypeDef;
  shaftName: string;
  richnessTier: string;
  oreTypes: OreType[];
  oreRows?: Array<{
    id: string;
    displayName: string;
    hardnessTier: number;
    densityTier: number;
    remaining: Decimal;
    eligible: boolean;
  }>;
  hitsLanded?: number;
  hitsRequired?: number;
  blockOreName?: string | null;
  blockOreId?: string | null;
  equippedPickaxeName?: string | null;
}

export function VeinPanel({
  remaining,
  regenCount,
  nodeType,
  oreTypes,
  shaftName,
  richnessTier,
  oreRows,
  hitsLanded = 0,
  hitsRequired = 0,
  blockOreName,
  equippedPickaxeName,
}: VeinPanelProps) {
  const rows =
    oreRows ??
    oreTypes.map((ore) => ({
      id: ore.id,
      displayName: ore.displayName,
      hardnessTier: 1,
      densityTier: 1,
      remaining: remaining[ore.id],
      eligible: true,
    }));

  const pct = hitsRequired > 0 ? Math.min((hitsLanded / hitsRequired) * 100, 100) : 0;

  return (
    <section className="mine-vein" aria-label="Vein">
      {/* Left: headline + hits progress + equipped */}
      <div className="mine-vein__left">
        <h2 className="mine-vein__title">{nodeType.displayName}</h2>
        <p className="mine-vein__shaft">
          {shaftName} · {richnessTier}
          {regenCount > 0 && ` · resurveyed ×${regenCount}`}
        </p>

        {hitsRequired > 0 && blockOreName && (
          <div className="mine-vein__hits">
            <div className="mine-vein__hits-head">
              <span>Block progress</span>
              <b className="mine-vein__hits-count">{hitsLanded} / {hitsRequired} hits</b>
            </div>
            <div
              className="mine-vein__bar"
              role="progressbar"
              aria-valuenow={hitsLanded}
              aria-valuemax={hitsRequired}
              aria-label={`${hitsLanded} of ${hitsRequired} hits`}
            >
              <span className="mine-vein__bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        {equippedPickaxeName && (
          <div className="mine-vein__equipped">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 7c5-3.4 13-3.4 18 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
              <path d="M11 6 17 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
            </svg>
            <span>Equipped ·</span>
            <b className="mine-vein__equipped-name">{equippedPickaxeName}</b>
          </div>
        )}
      </div>

      {/* Right: ore channels with 3D icon boxes */}
      <div className="mine-vein__right" aria-label="Ore channels">
        {rows.map((ore) => (
          <div key={ore.id} className={`vein-channel${ore.eligible ? "" : " vein-channel--blocked"}`}>
            <span
              className="vein-channel__ico"
              style={{ background: getOreBg(ore.id) }}
            >
              <OreIcon oreId={ore.id} size={16} />
            </span>
            <div className="vein-channel__info">
              <span className="vein-channel__name">{ore.displayName}</span>
              <small className="vein-channel__sub">{ore.eligible ? "Eligible" : "Blocked"}</small>
            </div>
            <span className="vein-channel__remaining">{formatInt(ore.remaining)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
