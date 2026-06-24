/**
 * VeinPanel — multi-channel vein (design-notes.md §4.1, FR-022).
 *
 * One row per authored `OreType`, each with display name + current remaining.
 * Above the rows is a composition bar that visually splits the track in
 * proportion to each channel's remaining (flex-grow does the math; no JS).
 *
 * 013 changes vs 012:
 *  - Renders per-channel rows instead of a single aggregate progress bar.
 *  - The "Vein depleted" indicator is GONE (FR-022 — US2 auto-regen makes
 *    sustained-depleted unreachable in normal play).
 *  - A `resurveyed × N` badge appears only when `regenCount > 0` (US2 — the
 *    component takes the prop now; until T035 it's permanently 0).
 *
 * Stateless: props are the per-channel `remaining` map + the authored
 * `OreType[]` (iteration order = authored insertion order = render order).
 * Store binding happens in `<MineScreen>`.
 */
import { formatInt } from "../../lib/format";
import type { NodeTypeDef, OreType } from "../../content/mining";
import type { Decimal } from "../../lib/decimal";

export interface VeinPanelProps {
  /** Per-channel remaining, keyed by `OreType.id`. Every authored channel
   *  has an entry (the resolver/state-init contract guarantees it). */
  remaining: Record<string, Decimal>;
  /** Lifetime regen count for this site. Badge shows only when > 0. */
  regenCount: number;
  nodeType: NodeTypeDef;
  shaftName: string;
  richnessTier: string;
  /** Authored channel list — drives row order + composition-bar segments. */
  oreTypes: OreType[];
  oreRows?: Array<{
    id: string;
    displayName: string;
    hardnessTier: number;
    densityTier: number;
    remaining: Decimal;
    eligible: boolean;
  }>;
}

export function VeinPanel({
  remaining,
  regenCount,
  nodeType,
  oreTypes,
  shaftName,
  richnessTier,
  oreRows,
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
  return (
    <section className="mine-vein sketch-card" aria-label="Vein">
      <h2 className="mine-vein__title">{nodeType.displayName}</h2>
      <p className="mine-vein__shaft">{shaftName} · {richnessTier}</p>
      {regenCount > 0 && (
        <span
          className="mine-vein__regen-badge"
          aria-label={`Resurveyed ${regenCount} times`}
        >
          resurveyed × {regenCount}
        </span>
      )}
      <div className="vein-channel-bar" aria-hidden="true">
        {rows.map((ore) => {
          // Decimal → number for flex-grow; MVP remainders are O(100). Larger
          // magnitudes (Tier 1+) would need a log-scale; not this spec.
          const grow = Math.max(0, Number(ore.remaining.toString()));
          return (
            <div
              key={ore.id}
              className={`vein-channel-bar__seg vein-channel-bar__seg--${ore.id}`}
              style={{ flexGrow: grow }}
            />
          );
        })}
      </div>
      <dl className="vein-channel-list">
        {rows.map((ore) => (
          <div key={ore.id} className={`vein-channel${ore.eligible ? "" : " vein-channel--blocked"}`}>
            <dt className="vein-channel__name">
              {ore.displayName}
              <span className="vein-channel__req">
                H{ore.hardnessTier}/D{ore.densityTier}
              </span>
            </dt>
            <dd className="vein-channel__remaining">{formatInt(ore.remaining)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
