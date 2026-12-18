import { ORE_COLORS } from "./oreColors";

/**
 * 3D ingot icons for smelted bars (033) — the bar-side companion to OreIcon:
 * perspective top face + specular highlight, tinted from the bar ore's
 * ORE_COLORS trio. ViewBox 0 0 24 24, geometry adapted from the 033 mockup.
 * Bars are NOT ore: OreIcon's rock-chunk base does not apply, so the two id
 * namespaces stay in separate components.
 */
interface IngotIconProps {
  barId: string;
  size?: number;
}

export function IngotIcon({ barId, size = 16 }: IngotIconProps) {
  // 033: copper only — the iron cycle adds its own case here (seam, not
  // speculation); unknown bar ids render nothing.
  if (barId !== "copper-bars") return null;
  const [light, body, shade] = ORE_COLORS.copper;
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