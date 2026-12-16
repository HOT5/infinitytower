import { formatInt } from "../../lib/format";
import { DENSITY_LABELS, HARDNESS_LABELS, type NodeTypeDef, type OreType } from "../../content/mining";
import { ZERO, type Decimal } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { getOreBg } from "./oreColors";
import { oreRarity, rarClass } from "./rarity";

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
  const veinTotal = rows.reduce((acc, row) => acc.add(row.remaining ?? ZERO), ZERO);

  return (
    <section className="mine-vein" aria-label="Vein">
      {/* Left: headline + hits progress + equipped */}
      <div className="mine-vein__left">
        <h2 className="mine-vein__title">{nodeType.displayName}</h2>
        <p className="mine-vein__shaft">
          {shaftName} · {richnessTier}
          {regenCount > 0 && ` · resurveyed ×${regenCount}`}
        </p>
        <p className="mine-vein__total">
          <b>{formatInt(veinTotal)}</b>
          <span>ore in vein</span>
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
        {rows.map((ore) => {
          const full = oreTypes.find((o) => o.id === ore.id);
          return (
            <div
              key={ore.id}
              className={`vein-channel ${rarClass(full ? oreRarity(full) : "common")}${ore.eligible ? "" : " vein-channel--blocked"}`}
              tabIndex={0}
            >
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
              <span className="tip tip--below" role="tooltip">
                <span className="tip__title">{ore.displayName}</span>
                <span className="tip__row"><span>Hardness</span><b>{HARDNESS_LABELS[ore.hardnessTier] ?? ore.hardnessTier}</b></span>
                <span className="tip__row"><span>Density</span><b>{DENSITY_LABELS[ore.densityTier] ?? ore.densityTier}</b></span>
                <span className="tip__row"><span>Remaining</span><b>{formatInt(ore.remaining)}</b></span>
                <span className="tip__row"><span>Status</span><b>{ore.eligible ? "Eligible" : `Blocked by ${blockOreName ?? "vein"}`}</b></span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
