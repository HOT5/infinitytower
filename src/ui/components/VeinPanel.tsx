/**
 * VeinPanel — renders the active site (Tier 0: one vein in "Abandoned Mine").
 *
 * Stateless and pure: takes the site, its starting capacity, and the node type
 * via props. The store + content lookups happen in `<MineScreen>` so this
 * component is straightforward to render in isolation under test.
 *
 * Visuals follow `specs/012-mining-pivot/design-notes.md` §4.1: a `.sketch-card`
 * holding a `.xp-bar`-themed `<progress>` for the depleting vein + a
 * `{remaining} / {starting} ore left` count. A status row appears when the
 * vein is depleted (FR-015 UX hint — the swing button does the actual gating).
 */
import { formatInt } from "../../lib/format";
import type { SiteState } from "../../engine/model";
import type { NodeTypeDef } from "../../content/mining";
import type { Decimal } from "../../lib/decimal";

export interface VeinPanelProps {
  site: SiteState;
  startingRemaining: Decimal;
  nodeType: NodeTypeDef;
}

export function VeinPanel({ site, startingRemaining, nodeType }: VeinPanelProps) {
  // Native <progress> needs JS numbers. Decimal → number is safe here because
  // MVP veins are O(100); large-magnitude veins (Tier 1+) would need a custom
  // bar (formatDecimal already handles >1e33 for the label).
  const max = Number(startingRemaining.toString());
  const value = Math.max(0, Number(site.remaining.toString()));
  const depleted = site.remaining.lte(0);

  return (
    <section className="mine-vein sketch-card" aria-label="Vein">
      <h2 className="mine-vein__title">{nodeType.displayName}</h2>
      <progress
        className="xp-bar mine-vein__bar"
        max={max}
        value={value}
        aria-label="Ore remaining"
      />
      <p className="mine-vein__count">
        <span className="mine-vein__remaining">{formatInt(site.remaining)}</span>
        {" / "}
        {formatInt(startingRemaining)} ore left
      </p>
      {depleted && (
        <p className="mine-vein__depleted" role="status">
          Vein depleted.
        </p>
      )}
    </section>
  );
}
