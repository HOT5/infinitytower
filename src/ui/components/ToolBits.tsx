/**
 * 028 tool-rework display bits shared by ToolPanel / EquipmentScreen /
 * OpsColumn: the durability readout (bar + `current / max` + worn chip) and
 * recipe-materials rows. Presentation only — enablement lives in
 * toolChecks.ts and the reducers; this file stays components-only.
 *
 * T002 frontend-design gate: reuses the `.bar`/`.bar-fill` progress idiom
 * and the `.eq-slot-label` chip pattern; two discrete fill states (green
 * healthy / ember worn band), no gradient interpolation.
 */
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import { formatInt, formatPair, xpFillPercent } from "../../lib/format";
import type { OreCost, PickaxeTier } from "../../content/mining";
import { OreIcon } from "./OreIcon";

/**
 * Durability readout: fill bar + `current / max` + "Worn" chip in the band.
 * `compact` (037 design-notes D1): omit the bar — pair + chip only, for the
 * dense mine-screen equipped row. Same worn rule, same classes.
 */
export function DurabilityReadout({
  tier,
  current,
  compact = false,
}: {
  tier: PickaxeTier;
  current: Decimal;
  compact?: boolean;
}) {
  // Worn band = resolver §4 mirror: below `wornThresholdFraction × max`.
  const worn = current.lt(tier.durabilityMax.mul(content.tuning.wornThresholdFraction));
  const pct = xpFillPercent(current, tier.durabilityMax);
  return (
    <div className="dur-readout">
      {!compact && (
        <div
          className="bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-label={`${tier.displayName} durability`}
        >
          <span
            className={`bar-fill dur-bar__fill${worn ? " dur-bar__fill--worn" : ""}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      <span className="dur-readout__pair">{formatPair(current, tier.durabilityMax)}</span>
      {worn && <span className="dur-chip">Worn</span>}
    </div>
  );
}

/**
 * Materials row: `icon have/need` per entry — green covered, danger short.
 * `shortOnly` narrows to the entries stock does NOT cover (the disabled-
 * craft missing-materials list, FR-004).
 */
export function MaterialsRow({
  entries,
  inventory,
  shortOnly = false,
  className,
}: {
  entries: OreCost[];
  inventory: Record<string, Decimal>;
  shortOnly?: boolean;
  className?: string;
}) {
  const shown = shortOnly
    ? entries.filter((e) => (inventory[e.oreId] ?? ZERO).lt(e.qty))
    : entries;
  if (shown.length === 0) return null;
  return (
    <span className={`mat-row${className ? ` ${className}` : ""}`}>
      {shown.map((e) => {
        const have = inventory[e.oreId] ?? ZERO;
        const ok = have.gte(e.qty);
        return (
          <span
            className={`mat-row__item ${ok ? "mat-row__item--ok" : "mat-row__item--short"}`}
            key={e.oreId}
          >
            <OreIcon oreId={e.oreId} size={14} />
            {formatInt(have)}/{formatInt(e.qty)}
          </span>
        );
      })}
    </span>
  );
}