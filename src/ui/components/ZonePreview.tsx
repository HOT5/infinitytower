import type { ZonePreview as ZonePreviewData } from "../../engine/preview";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";

interface ZonePreviewProps {
  id?: string;
  zoneName: string;
  preview: ZonePreviewData;
}

/** "20" when min === max, else "20–40". */
function range(min: Decimal, max: Decimal): string {
  return min.eq(max) ? formatInt(min) : `${formatInt(min)}–${formatInt(max)}`;
}

function countRange(min: number, max: number): string {
  return min === max ? min.toString() : `${min}–${max}`;
}

/**
 * Zone preview popover (US4): recommended target stats, average drop, and the enemy roster
 * (each type's min–max stats) for a hovered/focused zone (FR-017). It is **centered on the
 * screen** with a dimmed spotlight backdrop so it becomes the focal point. Display-only — every
 * value comes from the pure `zonePreview` selector. The overlay is non-interactive
 * (`pointer-events: none` in CSS) so it never interrupts the hover/focus that triggered it.
 * Shown for locked zones too (informs while the zone stays non-selectable).
 */
export function ZonePreview({ id, zoneName, preview }: ZonePreviewProps) {
  const { quantity, recommended, averageDrop, roster, unlocked } = preview;
  return (
    <div className="zone-preview-overlay">
      <div className="zone-preview sketch-card" role="tooltip" id={id}>
        {!unlocked && (
          <span className="zone-preview__lock" aria-label="Locked">
            🔒
          </span>
        )}
        <p className="zone-preview__title">{zoneName}</p>
        <p className="zone-preview__line">
          <span className="zone-preview__label">Enemies</span>
          {countRange(quantity.min, quantity.max)} possible
        </p>
        <p className="zone-preview__line">
          <span className="zone-preview__label">Recommended</span>
          Atk {formatInt(recommended.attack)} · Def {formatInt(recommended.defence)} · HP{" "}
          {formatInt(recommended.hp)}
        </p>
        <p className="zone-preview__line">
          <span className="zone-preview__label">Avg drop</span>
          {formatInt(averageDrop.avgXp)} XP · {formatInt(averageDrop.avgStones)} ✦
        </p>
        <ul className="zone-preview__roster">
          {roster.map((r) => (
            <li key={r.name} className="zone-preview__enemy">
              <span className="zone-preview__enemy-name">
                {r.name}
                {r.count > 1 ? ` ×${r.count}` : ""}
              </span>
              <span className="zone-preview__enemy-stats">
                HP {range(r.minHp, r.maxHp)} · ATK {range(r.minAttack, r.maxAttack)} · DEF{" "}
                {range(r.minDefence, r.maxDefence)}
              </span>
              <span className="zone-preview__enemy-stats">
                XP {range(r.minXpReward, r.maxXpReward)} · ✦{" "}
                {range(r.minStonesReward, r.maxStonesReward)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
