import { ORE_COLORS } from "./oreColors";

/**
 * 3D ingot icons for smelted bars (033) — the bar-side companion to OreIcon:
 * perspective top face + specular highlight, tinted from the bar ore's
 * ORE_COLORS trio (the 027 curated palette). ViewBox 0 0 24 24, geometry
 * adapted from the 033 mockup. Round 4 (owner): every smelting bar gets its
 * ingot — one shared geometry, the tint is the material signal. Bars are NOT
 * ore: OreIcon's rock-chunk base does not apply, so the two id namespaces
 * stay in separate components.
 */
interface IngotIconProps {
  barId: string;
  size?: number;
}

/** The 9 smeltable bars (round 4): barId = `${oreId}-bars`. Anything else —
 *  unknown ids, future alloys — renders nothing (seam, not speculation). */
const SMELTABLE_BAR_ORES = new Set([
  "copper",
  "iron",
  "magnetite",
  "cassiterite",
  "cinnabar",
  "sulfur",
  "ruby",
  "gold",
  "redstone",
]);

export function IngotIcon({ barId, size = 16 }: IngotIconProps) {
  const oreId = barId.endsWith("-bars") ? barId.slice(0, -"-bars".length) : "";
  if (!SMELTABLE_BAR_ORES.has(oreId)) return null;
  const [light, body, shade] = ORE_COLORS[oreId];
  return (
    <svg className="ingot-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {/* Perspective top face (body), specular sliver along its far edge
          (light), flared front face in shade — lit from above. */}
      <polygon points="7.5,6.5 16.5,6.5 19,10 5,10" fill={body} />
      <polygon points="8.5,7.4 15.5,7.4 16.4,8.7 7.6,8.7" fill={light} />
      <polygon points="5,10 19,10 21,17.5 3,17.5" fill={shade} />
    </svg>
  );
}