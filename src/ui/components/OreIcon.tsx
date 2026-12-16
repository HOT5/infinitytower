import { ORE_COLORS } from "./oreColors";

/**
 * Per-ore illustrated icons: a shared charcoal rock chunk with a metal
 * motif in the ore's characteristic colour (nuggets, veins, facets,
 * crystal spikes, glow cracks...). ViewBox 0 0 24 24.
 */

const FALLBACK_COLORS: [string, string, string] = ["#cbd5e1", "#94a3b8", "#64748b"];

/** Rock tones: body, light facet, shade facet. */
const ROCK = ["#39414f", "#4d5668", "#272d3a"] as const;
/** Darker glassy rock for obsidian / voidstone. */
const ROCK_DARK = ["#232834", "#313847", "#171b24"] as const;

const ROCK_BODY = "M3.2 10.2 L7.6 3.4 L16.2 2.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 L3.8 16.8 Z";
const ROCK_LIGHT = "M7.6 3.4 L16.2 2.2 L21.8 8.4 L12.4 10.2 Z";
const ROCK_SHADE = "M12.4 10.2 L21.8 8.4 L19.6 17.8 L10.4 21.8 Z";

interface OreIconProps {
  oreId: string;
  size?: number;
}

export function OreIcon({ oreId, size = 16 }: OreIconProps) {
  const [m0, m1, m2] = ORE_COLORS[oreId] ?? FALLBACK_COLORS;
  const dark = oreId === "obsidian" || oreId === "voidstone";
  const [body, light, shade] = dark ? ROCK_DARK : ROCK;

  const round = {
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  let art: React.ReactNode;
  switch (oreId) {
    // Rounded nuggets embedded in the rock.
    case "copper":
      art = (
        <g>
          <circle cx="9.4" cy="10.8" r="2.7" fill={m1} />
          <circle cx="8.5" cy="9.9" r="0.9" fill={m0} />
          <circle cx="15.3" cy="14.8" r="2.1" fill={m1} />
          <circle cx="14.6" cy="14.1" r="0.7" fill={m0} />
          <circle cx="14.6" cy="7.4" r="1.4" fill={m1} />
          <path d="M6.2 15.2 L8.8 16.6" stroke={m1} strokeWidth="1.3" {...round} />
        </g>
      );
      break;
    case "tin":
      art = (
        <g>
          <g fill={m1}>
            <circle cx="7.8" cy="9.2" r="0.95" />
            <circle cx="16.8" cy="10.6" r="0.95" />
            <circle cx="9.6" cy="15.8" r="0.85" />
            <circle cx="14.6" cy="16.6" r="0.9" />
          </g>
          <circle cx="12.4" cy="6.9" r="0.8" fill={m0} />
          <path d="M6.6 12.6 L11 11.4 L15.2 13.6" stroke={m1} strokeWidth="1.3" {...round} />
        </g>
      );
      break;
    // Angular rusty chunks + rust-fleck dots.
    case "iron-ore":
      art = (
        <g>
          <path d="M8.2 8.6 L11.2 7.8 L12.4 10.6 L9.4 12.1 Z" fill={m1} />
          <path d="M14.4 13 L17 12.3 L17.9 15 L15 15.9 Z" fill={m1} />
          <circle cx="7.2" cy="15.6" r="0.85" fill={m1} />
          <circle cx="13.8" cy="6.6" r="0.75" fill={m0} />
          <circle cx="18" cy="9.6" r="0.7" fill={m0} />
        </g>
      );
      break;
    // Bright branching veins.
    case "silver":
      art = (
        <g>
          <path d="M5.9 14.9 L9.7 10.9 L13.5 12.7 L17.7 8.3" stroke={m1} strokeWidth="1.8" {...round} />
          <path d="M9.7 10.9 L9.1 7.5 M13.5 12.7 L14.7 16.3" stroke={m1} strokeWidth="1.4" {...round} />
          <circle cx="17.7" cy="8.3" r="1" fill={m0} />
          <circle cx="9.1" cy="7.5" r="0.8" fill={m0} />
        </g>
      );
      break;
    case "gold":
      art = (
        <g>
          <circle cx="10.1" cy="11.2" r="3" fill={m1} />
          <circle cx="9" cy="10.1" r="1" fill={m0} />
          <circle cx="15.7" cy="15.1" r="2.2" fill={m1} />
          <circle cx="15" cy="14.4" r="0.75" fill={m0} />
          <circle cx="15.9" cy="7.6" r="1.4" fill={m1} />
          <path d="M6.4 16.6 L8.9 17.7" stroke={m1} strokeWidth="1.3" {...round} />
        </g>
      );
      break;
    // Parallel plate sheen.
    case "titanium":
      art = (
        <g>
          <path d="M6.2 11.2 L13.8 7.6" stroke={m1} strokeWidth="1.7" {...round} />
          <path d="M8.8 18 L18.8 12.9" stroke={m1} strokeWidth="1.7" {...round} />
          <path d="M7.4 13.4 L12.6 10.9" stroke={m0} strokeWidth="0.9" {...round} />
          <circle cx="16.4" cy="16.6" r="0.9" fill={m0} />
        </g>
      );
      break;
    // Vein + sparkle stars (icy lavender-white).
    case "platinum":
      art = (
        <g>
          <path d="M6.4 13.8 L10.8 11.4 L15.4 13.2 L18 9.8" stroke={m1} strokeWidth="1.6" {...round} />
          <path d="M8.8 5.9 L9.5 7.4 L11 7.9 L9.5 8.5 L8.8 10 L8.1 8.5 L6.6 7.9 L8.1 7.4 Z" fill={m0} />
          <path d="M16.6 15.2 L17.1 16.2 L18.1 16.6 L17.1 17 L16.6 18 L16.1 17 L15.1 16.6 L16.1 16.2 Z" fill={m0} />
        </g>
      );
      break;
    // Conchoidal glass fractures + violet sheen on near-black rock.
    case "obsidian":
      art = (
        <g>
          <path d="M7.2 8.6 Q10.4 11.6 8.8 15.8" stroke="#8b93a4" strokeWidth="1.4" {...round} />
          <path d="M12.2 6.4 Q15.2 9.8 13.6 14.2" stroke="#6e7787" strokeWidth="1.4" {...round} />
          <path d="M13.4 8.2 Q14.8 9.8 14.2 11.6" stroke="#a78bfa" strokeWidth="1.1" {...round} />
          <path d="M15.4 16.8 L18.2 14.2" stroke="#4c5566" strokeWidth="1.2" {...round} />
        </g>
      );
      break;
    // Glowing green veins with soft halos.
    case "uranium":
      art = (
        <g>
          <path d="M6.2 15 L10 11.6 L13.6 13.4 L17.8 9" stroke={m1} strokeWidth="3.4" opacity="0.25" {...round} />
          <path d="M6.2 15 L10 11.6 L13.6 13.4 L17.8 9" stroke={m0} strokeWidth="1.5" {...round} />
          <circle cx="8.2" cy="8.2" r="2" fill={m1} opacity="0.3" />
          <circle cx="8.2" cy="8.2" r="1" fill={m0} />
          <circle cx="15.6" cy="16.6" r="1.8" fill={m1} opacity="0.3" />
          <circle cx="15.6" cy="16.6" r="0.9" fill={m0} />
        </g>
      );
      break;
    // Soft glowing curved vein.
    case "palladium":
      art = (
        <g>
          <path d="M6 13.6 Q9.8 10.2 13.4 12.8 Q16 14.6 18.4 11.4" stroke={m1} strokeWidth="3.2" opacity="0.22" {...round} />
          <path d="M6 13.6 Q9.8 10.2 13.4 12.8 Q16 14.6 18.4 11.4" stroke={m1} strokeWidth="1.6" {...round} />
          <circle cx="8.6" cy="16.8" r="0.9" fill={m0} />
          <circle cx="16.4" cy="7.6" r="0.8" fill={m0} />
        </g>
      );
      break;
    // Angular crystal spikes.
    case "iridium":
      art = (
        <g>
          <path d="M8.2 15.8 L10.6 8.2 L12.6 15.4 Z" fill={m1} />
          <path d="M10.6 8.2 L11.5 12.4" stroke={m0} strokeWidth="0.9" {...round} />
          <path d="M13.6 15 L16 9.4 L17.8 14.6 Z" fill={m1} />
          <path d="M16 9.4 L16.6 12.6" stroke={m0} strokeWidth="0.8" {...round} />
          <circle cx="7" cy="11.6" r="0.8" fill={m1} />
        </g>
      );
      break;
    // Dense fine speckle + vein (the heaviest metal).
    case "osmium":
      art = (
        <g>
          <path d="M6.4 10.8 L11 12.6 L15 10.6 L18.2 13" stroke={m1} strokeWidth="1.5" {...round} />
          <g fill={m1}>
            <circle cx="8" cy="15.8" r="0.8" />
            <circle cx="11.2" cy="17" r="0.75" />
            <circle cx="17.2" cy="16.6" r="0.7" />
            <circle cx="9.4" cy="7.4" r="0.75" />
          </g>
          <circle cx="14.4" cy="15.6" r="0.8" fill={m0} />
          <circle cx="13.8" cy="6.6" r="0.7" fill={m0} />
        </g>
      );
      break;
    // Teal gem facets.
    case "mythril":
      art = (
        <g>
          <path d="M9.2 7.8 L11.8 11 L9.2 14.2 L6.6 11 Z" fill={m1} />
          <path d="M9.2 7.8 L11.8 11 L6.6 11 Z" fill={m0} />
          <path d="M15 10.8 L17.2 13.4 L15 16 L12.8 13.4 Z" fill={m1} />
          <path d="M15 10.8 L17.2 13.4 L12.8 13.4 Z" fill={m0} />
          <path d="M12.9 6.2 L15.2 7.6" stroke={m0} strokeWidth="1" {...round} />
          <circle cx="7.8" cy="17" r="0.8" fill={m0} />
        </g>
      );
      break;
    // Red hex crystals.
    case "adamantite":
      art = (
        <g>
          <path d="M10.4 7.2 L13.4 9 L13.4 12.6 L10.4 14.4 L7.4 12.6 L7.4 9 Z" fill={m1} />
          <path d="M10.4 7.2 L13.4 9 L10.4 10.8 L7.4 9 Z" fill={m0} />
          <path d="M16.2 13.2 L18.2 14.4 L18.2 16.8 L16.2 18 L14.2 16.8 L14.2 14.4 Z" fill={m1} />
        </g>
      );
      break;
    // Glowing violet cracks on near-black rock.
    case "voidstone":
      art = (
        <g>
          <path d="M7 9.4 L10 12.4 L9 16.2 M10 12.4 L14 11.4 L16.6 14" stroke={m1} strokeWidth="2.8" opacity="0.25" {...round} />
          <path d="M7 9.4 L10 12.4 L9 16.2" stroke={m0} strokeWidth="1.3" {...round} />
          <path d="M10 12.4 L14 11.4 L16.6 14" stroke={m1} strokeWidth="1.2" {...round} />
          <circle cx="15.9" cy="7.9" r="2.2" fill={m1} opacity="0.3" />
          <circle cx="15.9" cy="7.9" r="1.1" fill={m2} />
        </g>
      );
      break;
    default:
      art = (
        <path d="M6.4 13.4 L10.4 10.8 L14.4 12.6 L17.8 9.6" stroke={m1} strokeWidth="1.5" {...round} />
      );
  }

  return (
    <svg className="ore-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ROCK_BODY} fill={body} />
      <path d={ROCK_LIGHT} fill={light} />
      <path d={ROCK_SHADE} fill={shade} />
      {art}
    </svg>
  );
}