import { FALLBACK_COLORS, ORE_COLORS } from "./oreColors";

/**
 * Per-ore illustrated icons: a shared charcoal rock chunk with a metal
 * motif in the ore's characteristic colour (nuggets, veins, facets,
 * crystal spikes, glow cracks...). ViewBox 0 0 24 24.
 */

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
    // Angular rusty chunks + rust-fleck dots. `iron` reuses the legacy
    // iron-ore art (id renamed in 026 — research R2, one-line fallthrough).
    case "iron":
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
    // 027 (preview-v2, owner-approved): dedicated motifs for the remaining
    // current-universe ores, mechanically converted from the design
    // reference (research R3 — ${a}/${b}/${c} → {m0}/{m1}/{m2}, ${R} →
    // round, kebab attrs → camelCase, hardcoded sheen hex copied as-is).
    // Copper/gold/iron art lives above, untouched.
    case "lignite":
      art = (
        <g>
          <path d="M8 9 L11.4 8.2 L12.2 11 L9 12 Z" fill={m1} />
          <path d="M14 13.4 L16.6 12.8 L17.2 15.4 L14.6 16 Z" fill={m2} stroke={m1} strokeWidth="0.6" />
          <path d="M6.6 15 L8.6 16" stroke={m1} strokeWidth="1.1" {...round} />
        </g>
      );
      break;
    case "coal":
      art = (
        <g>
          <path d="M8.6 8 L12 7 L13.6 10.4 L10 12 Z" fill="#111827" stroke={m1} strokeWidth="0.7" />
          <path d="M13.8 13 L17 12.2 L17.8 15.4 L14.8 16.2 Z" fill="#0b0f19" stroke={m1} strokeWidth="0.7" />
          <path d="M9.4 8.8 L11.4 8.2" stroke="#9ca3af" strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "chalcopyrite":
      art = (
        <g>
          <path d="M7.8 10.6 L11.6 8.4 L14.8 10.4 L13.4 13.8 L9.2 14 Z" fill={m1} />
          <path d="M8.8 11.6 Q11.4 9.4 14.4 10.8" stroke={m0} strokeWidth="0.9" {...round} />
          <path d="M9.6 13 Q12 11.6 14 12.6" stroke={m2} strokeWidth="0.7" {...round} />
        </g>
      );
      break;
    case "pyrite":
      art = (
        <g>
          <path d="M8.4 9.6 L11.6 8 L14.8 9.6 L11.6 11.2 Z" fill={m0} />
          <path d="M8.4 9.6 L11.6 11.2 L11.6 15.6 L8.4 14 Z" fill={m1} />
          <path d="M14.8 9.6 L11.6 11.2 L11.6 15.6 L14.8 14 Z" fill={m2} />
          <path d="M9 10.8 L11 12.2 M9 12.6 L11 14 M12.4 12.2 L14.2 11.2 M12.4 13.8 L14.2 12.8" stroke={m2} strokeWidth="0.5" {...round} />
        </g>
      );
      break;
    case "magnetite":
      art = (
        <g>
          <path d="M10 7.6 L12.8 11.4 L10 16.4 L7.2 11.4 Z" fill="#27272a" stroke={m1} strokeWidth="0.7" />
          <path d="M7.2 11.4 L12.8 11.4" stroke={m1} strokeWidth="0.6" />
          <path d="M10 7.6 L10 16.4" stroke={m1} strokeWidth="0.5" opacity="0.7" />
          <path d="M15 12 L17 14 L16.2 17 L14 15 Z" fill="#18181b" stroke={m1} strokeWidth="0.6" />
        </g>
      );
      break;
    case "rock-salt":
      art = (
        <g>
          <path d="M7.8 10.8 L10.6 8.4 L14.4 9 L16.4 12 L14.8 15.6 L10.2 16.2 L7.4 13.4 Z" fill={m1} />
          <path d="M10.6 8.4 L14.4 9 L12.6 12 L9.4 11.4 Z" fill={m0} />
          <path d="M12.6 12 L16.4 12 L14.8 15.6 Z" fill={m2} />
          <path d="M9 14.4 L11.4 13.4" stroke={m2} strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "salt":
      art = (
        <g>
          <path d="M8.6 9.4 L10.6 8.4 L12.6 9.4 L10.6 10.4 Z" fill={m0} />
          <path d="M8.6 9.4 L10.6 10.4 L10.6 13 L8.6 12 Z" fill={m1} />
          <path d="M12.6 9.4 L10.6 10.4 L10.6 13 L12.6 12 Z" fill={m2} />
          <path d="M13 12.6 L15 11.6 L17 12.6 L15 13.6 Z" fill={m0} />
          <path d="M13 12.6 L15 13.6 L15 16.2 L13 15.2 Z" fill={m1} />
          <path d="M17 12.6 L15 13.6 L15 16.2 L17 15.2 Z" fill={m2} />
          <path d="M7.4 15 L9 14.2 L10.6 15 L9 15.8 Z" fill={m0} />
          <path d="M7.4 15 L9 15.8 L9 17.8 L7.4 17 Z" fill={m1} />
          <path d="M10.6 15 L9 15.8 L9 17.8 L10.6 17 Z" fill={m2} />
        </g>
      );
      break;
    case "lepidolite":
      art = (
        <g>
          <path d="M7.8 11.6 L12.2 9.4 L16.6 11.4 L12.4 13.6 Z" fill={m1} />
          <path d="M9 14.2 L12.8 12.4 L16.2 14 L12.6 15.8 Z" fill={m0} />
          <path d="M16.8 7.8 L17.3 8.9 L18.4 9.4 L17.3 9.9 L16.8 11 L16.3 9.9 L15.2 9.4 L16.3 8.9 Z" fill={m0} />
        </g>
      );
      break;
    case "spodumene":
      art = (
        <g>
          <path d="M9.4 6.8 L11 7.4 L10.4 16 L8.8 15.2 Z" fill={m1} />
          <path d="M13.4 8.6 L15 9.4 L14.2 16.8 L12.6 16 Z" fill={m0} />
          <path d="M9.8 7.4 L10.6 7.8" stroke="#ffffff" strokeWidth="0.7" {...round} />
        </g>
      );
      break;
    case "cinnabar":
      art = (
        <g>
          <circle cx="9.6" cy="10.4" r="2.4" fill={m1} />
          <circle cx="8.8" cy="9.6" r="0.8" fill={m0} />
          <circle cx="15" cy="14.6" r="1.8" fill={m1} />
          <circle cx="16.4" cy="8.6" r="1.2" fill={m2} />
        </g>
      );
      break;
    case "soapstone":
      art = (
        <g>
          <path d="M8 11.6 Q8.4 9 11.6 8.8 Q15.2 8.6 16 11.4 Q16.8 14.4 13.4 15.4 Q9.6 16.2 8 11.6 Z" fill={m1} />
          <path d="M9.2 11.4 Q11.6 10 14.6 11" stroke={m0} strokeWidth="0.9" {...round} />
          <path d="M9.8 13.6 Q12.4 12.4 15 13.4" stroke={m2} strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "talc":
      art = (
        <g>
          <path d="M7.4 10.6 L12 8.4 L16.6 10.6 L12 12.8 Z" fill={m0} />
          <path d="M7.4 13.4 L12 11.2 L16.6 13.4 L12 15.6 Z" fill={m1} />
          <path d="M7.4 16.2 L12 14 L16.6 16.2 L12 18.4 Z" fill={m2} />
        </g>
      );
      break;
    case "glauconite":
      art = (
        <g>
          <circle cx="9" cy="10" r="1.5" fill={m1} />
          <circle cx="13.4" cy="8.8" r="1.2" fill={m0} />
          <circle cx="15.6" cy="12.6" r="1.5" fill={m1} />
          <circle cx="11.4" cy="14.8" r="1.3" fill={m2} />
          <circle cx="8.2" cy="16" r="1" fill={m1} />
        </g>
      );
      break;
    case "pentlandite":
      art = (
        <g>
          <g fill={m1}>
            <circle cx="9" cy="10.4" r="1.3" />
            <circle cx="11.8" cy="9.2" r="1.1" />
            <circle cx="14.4" cy="10.6" r="1.3" />
            <circle cx="10.2" cy="13.2" r="1.2" />
            <circle cx="13" cy="12.6" r="1.1" />
            <circle cx="15.4" cy="13.8" r="1" />
            <circle cx="11.6" cy="15.4" r="1" />
          </g>
          <circle cx="9" cy="10" r="0.5" fill={m0} />
          <circle cx="14.4" cy="10.2" r="0.4" fill={m0} />
        </g>
      );
      break;
    case "oilsands":
      art = (
        <g>
          <circle cx="8.4" cy="10.6" r="0.8" fill={m0} />
          <circle cx="15.6" cy="10" r="0.7" fill={m0} />
          <circle cx="12" cy="17" r="0.7" fill={m0} />
          <path d="M10.6 11.4 Q13.4 9.8 15.4 12 Q14 14.6 11 14 Z" fill={m2} />
        </g>
      );
      break;
    case "vermiculite":
      art = (
        <g>
          <path d="M7.4 14.6 L9.4 11.8 L11 14.2 L13 11.4 L14.6 13.8 L16.6 11" stroke={m1} strokeWidth="1.4" {...round} />
          <path d="M7.8 16.6 L9.8 13.8 L11.4 16.2 L13.4 13.4 L15 15.8 L17 13" stroke={m2} strokeWidth="1.2" {...round} />
          <path d="M16.8 7.4 L17.3 8.5 L18.4 9 L17.3 9.5 L16.8 10.6 L16.3 9.5 L15.2 9 L16.3 8.5 Z" fill={m0} />
        </g>
      );
      break;
    case "cassiterite":
      art = (
        <g>
          <path d="M9 8.4 L11.4 7.4 L12.6 9.8 L10.2 11 Z" fill={m1} />
          <path d="M13.6 11.6 L16.4 10.6 L17.4 13.4 L14.6 14.6 Z" fill={m1} />
          <path d="M7.6 14 L9.8 13.2 L10.6 15.6 L8.4 16.4 Z" fill={m0} />
        </g>
      );
      break;
    case "alunite":
      art = (
        <g>
          <circle cx="12" cy="12" r="2.6" fill={m1} />
          <path d="M12 6.8 L12 9 M12 15 L12 17.4 M6.8 12 L9 12 M15 12 L17.4 12 M8.4 8.4 L10 10 M15.6 8.4 L14 10 M8.4 15.6 L10 14 M15.6 15.6 L14 14" stroke={m0} strokeWidth="0.9" {...round} />
        </g>
      );
      break;
    case "basaltic-mineral-sand":
      art = (
        <g>
          <path d="M6.4 11 L17.6 9.4" stroke={m1} strokeWidth="1.6" {...round} />
          <path d="M6.8 14 L17.2 12.6" stroke={m2} strokeWidth="1.6" {...round} />
          <circle cx="9" cy="12.4" r="0.6" fill={m0} />
          <circle cx="14.6" cy="14.6" r="0.6" fill={m0} />
        </g>
      );
      break;
    case "granitic-mineral-sand":
      art = (
        <g>
          <circle cx="8.8" cy="10.2" r="0.9" fill={m0} />
          <circle cx="12.6" cy="8.8" r="0.8" fill={m2} />
          <circle cx="15.8" cy="11" r="0.9" fill={m0} />
          <circle cx="10.4" cy="13.8" r="0.8" fill={m2} />
          <circle cx="14.2" cy="15.4" r="0.9" fill={m1} />
          <circle cx="8" cy="15.8" r="0.7" fill={m2} />
          <circle cx="16.6" cy="15" r="0.7" fill={m1} />
        </g>
      );
      break;
    case "fullers-earth":
      art = (
        <g>
          <path d="M8.4 11 Q10 8.6 13 9.4 Q16.4 10.2 16 13.4 Q15.6 16.4 12.2 16.2 Q8.8 16 8.4 13 Z" fill={m1} />
          <ellipse cx="12" cy="12.6" rx="2.4" ry="1.4" fill={m2} opacity="0.5" />
        </g>
      );
      break;
    case "gypsum":
      art = (
        <g>
          <path d="M10.8 6.6 L12.6 7.2 L11.4 17 L9.6 16.2 Z" fill={m1} />
          <path d="M13.4 8 L15.2 8.8 L14 15.6 L12.4 14.8 Z" fill={m0} />
          <path d="M8.4 11.6 L16 13" stroke={m2} strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "cassiterite-sand":
      art = (
        <g>
          <path d="M6.4 11.6 L17.6 10" stroke={m1} strokeWidth="1.5" {...round} />
          <path d="M6.8 14.6 L17.2 13" stroke={m2} strokeWidth="1.5" {...round} />
          <path d="M11.6 7.6 L12.1 8.7 L13.2 9.2 L12.1 9.7 L11.6 10.8 L11.1 9.7 L10 9.2 L11.1 8.7 Z" fill={m0} />
        </g>
      );
      break;
    case "garnet-sand":
      art = (
        <g>
          <path d="M8.4 10.6 L10.2 9.4 L10.8 11.4 L9 12 Z" fill={m1} />
          <path d="M13.4 9 L15.4 8.4 L15.8 10.4 L13.8 10.8 Z" fill={m0} />
          <path d="M15 13 L17 12.4 L17.4 14.4 L15.4 15 Z" fill={m1} />
          <path d="M10.4 14 L12.2 13.4 L12.6 15.4 L10.8 15.8 Z" fill={m2} />
          <path d="M7.4 14.6 L8.8 14 L9.2 15.6 L7.8 16 Z" fill={m0} />
        </g>
      );
      break;
    case "asbestos":
      art = (
        <g>
          <path d="M6.8 10 Q12 8.4 17.2 10.4" stroke={m1} strokeWidth="1" {...round} />
          <path d="M6.6 12.6 Q12 11 17.4 13" stroke={m0} strokeWidth="1" {...round} />
          <path d="M6.8 15.2 Q12 13.6 17.2 15.6" stroke={m1} strokeWidth="1" {...round} />
          <path d="M6.8 17.8 Q12 16.2 17.2 18" stroke={m2} strokeWidth="0.9" {...round} />
        </g>
      );
      break;
    case "diatomite":
      art = (
        <g>
          <path d="M8 10.6 L12.6 8.8 L16.4 11.4 L14.8 15.6 L9.6 15 Z" fill={m1} />
          <g fill={m2}>
            <circle cx="10.4" cy="11.6" r="0.7" />
            <circle cx="13.4" cy="11" r="0.6" />
            <circle cx="12.4" cy="13.8" r="0.7" />
            <circle cx="14.6" cy="13.4" r="0.5" />
          </g>
        </g>
      );
      break;
    case "kaolinite":
      art = (
        <g>
          <path d="M7.8 11.8 L11.6 10 L12.6 13.4 L8.8 15 Z" fill={m1} />
          <path d="M13.4 9.4 L16.8 8.4 L17.6 11.4 L14.2 12.4 Z" fill={m0} />
          <path d="M12.8 14.6 L16 13.8 L16.8 16.6 L13.6 17.4 Z" fill={m2} />
          <path d="M9.4 11.2 L11 12.6 M14.4 9.6 L16 10.8" stroke={m2} strokeWidth="0.5" {...round} />
        </g>
      );
      break;
    case "zeolite":
      art = (
        <g>
          {/* preview's fill="none" is redundant with the round spread — DOM-identical */}
          <path d="M8 9.6 L12 7.6 L16 9.6 L16 14 L12 16.4 L8 14 Z" stroke={m1} strokeWidth="1.2" {...round} />
          <path d="M12 7.6 L12 12 L16 14 M12 12 L8 14" stroke={m0} strokeWidth="0.9" />
          <circle cx="12" cy="12" r="1" fill={m2} />
        </g>
      );
      break;
    case "glauconite-sand":
      art = (
        <g>
          <path d="M6.4 11.4 L17.6 9.8" stroke={m1} strokeWidth="1.5" {...round} />
          <path d="M6.8 14.4 L17.2 12.8" stroke={m2} strokeWidth="1.5" {...round} />
          <circle cx="9.4" cy="12.8" r="0.6" fill={m0} />
          <circle cx="15" cy="14" r="0.6" fill={m0} />
        </g>
      );
      break;
    case "kyanite":
      art = (
        <g>
          <path d="M8.6 7.4 L10.4 8 L9 16.6 L7.4 15.8 Z" fill={m1} />
          <path d="M12.8 6.6 L14.6 7.4 L13.4 15.4 L11.8 14.6 Z" fill={m0} />
          <path d="M16.4 9.4 L17.8 10.2 L17 14.6 L15.6 13.8 Z" fill={m1} />
        </g>
      );
      break;
    case "mica":
      art = (
        <g>
          <path d="M7.6 15.4 Q9.8 9.6 15.8 8.8 Q18.4 8.6 18 11.4 Q17.6 14.4 13.4 15.8 Q10 16.8 7.6 15.4 Z" fill={m1} />
          <path d="M15.8 8.8 Q18.4 8.6 18 11.4 Q16.2 12.6 14.4 11.4 Q14.8 9.4 15.8 8.8 Z" fill={m0} />
          <path d="M9.4 13.8 Q11.4 11 14.6 10.4" stroke={m0} strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "pollucite":
      art = (
        <g>
          <path d="M9.6 9.4 Q12 8 14.4 9.4 Q16 11.8 14.4 14.4 Q12 16 9.6 14.4 Q8 11.8 9.6 9.4 Z" fill={m1} />
          <path d="M9.6 9.4 Q12 8 14.4 9.4 L12 11.6 Z" fill={m0} />
          <path d="M14.4 9.4 Q16 11.8 14.4 14.4 L12 11.6 Z" fill={m2} />
        </g>
      );
      break;
    case "dolomite":
      art = (
        <g>
          <path d="M8.2 9.8 Q11 7.4 13.4 10.2 Q12.4 13.6 9 12.8 Z" fill={m1} />
          <path d="M13 12.6 Q15.8 10.8 17.4 13.4 Q16.4 16.4 13.4 15.6 Z" fill={m0} />
        </g>
      );
      break;
    case "wollastonite":
      art = (
        <g>
          <path d="M12 12.6 L7.4 9 M12 12.6 L16.8 9.4 M12 12.6 L8 16.4 M12 12.6 L16.4 16" stroke={m1} strokeWidth="1.1" {...round} />
          <circle cx="12" cy="12.6" r="1" fill={m0} />
        </g>
      );
      break;
    case "trona":
      art = (
        <g>
          <path d="M8.8 9.8 L12.2 8.4 L13.8 11.4 L10.4 12.8 Z" fill={m1} />
          <path d="M13.6 13 L16.6 12 L17.2 15 L14.2 16 Z" fill={m0} />
          <path d="M9.6 9.6 L11.6 8.9" stroke="#ffffff" strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "andradite":
      art = (
        <g>
          <path d="M9.4 8 L14.6 8.6 L16.8 12.6 L14.4 16.4 L9.6 16 L7.4 12 Z" fill={m1} />
          <path d="M9.4 8 L14.6 8.6 L12.4 11.8 Z" fill={m0} />
          <path d="M14.6 8.6 L16.8 12.6 L12.4 11.8 Z" fill={m2} />
          <path d="M7.4 12 L12.4 11.8 L9.6 16 Z" fill={m2} opacity="0.7" />
        </g>
      );
      break;
    case "magnesite":
      art = (
        <g>
          <path d="M8.4 12 Q8.8 9.2 11.8 9 Q14.8 8.8 15.4 11.6 Q15.8 14.4 12.6 15 Q9.4 15.6 8.4 12 Z" fill={m1} />
          <path d="M9.6 11 Q10.8 13.4 13.4 14" stroke={m2} strokeWidth="0.8" {...round} />
          <path d="M11 9.8 Q12.6 11.6 15 12" stroke={m2} strokeWidth="0.7" {...round} />
        </g>
      );
      break;
    case "sulfur":
      art = (
        <g>
          <path d="M8.4 15.6 L9.8 9.8 L11.4 15.2 Z" fill={m1} />
          <path d="M11 15.4 L12.8 8.6 L14.4 15 Z" fill={m0} />
          <path d="M14 15.6 L15.6 10.6 L16.8 15.4 Z" fill={m2} />
          <path d="M7.6 16.4 L17.2 16.8" stroke={m2} strokeWidth="1" {...round} />
        </g>
      );
      break;
    case "opal":
      art = (
        <g>
          <path d="M8.6 11.4 Q9.4 8.6 12.4 9 Q15.6 9.4 15.4 12.4 Q15.2 15.2 12 15 Q8.8 14.8 8.6 11.4 Z" fill={m0} />
          <circle cx="11" cy="11.6" r="1.4" fill={m1} />
          <circle cx="13.8" cy="13.2" r="1.1" fill={m2} />
        </g>
      );
      break;
    case "brown-limonite":
      art = (
        <g>
          <path d="M6.6 10.6 Q12 8.8 17.4 10.2" stroke={m1} strokeWidth="1.7" {...round} />
          <path d="M6.8 13.2 Q12 11.4 17.2 12.8" stroke={m2} strokeWidth="1.7" {...round} />
          <path d="M7 15.8 Q12 14.2 17 15.4" stroke={m0} strokeWidth="1.1" {...round} />
        </g>
      );
      break;
    case "yellow-limonite":
      art = (
        <g>
          <circle cx="10" cy="12.4" r="2.6" fill={m1} />
          <circle cx="14.6" cy="11" r="2.1" fill={m0} />
          <circle cx="13.4" cy="15" r="1.8" fill={m2} />
          <circle cx="9.2" cy="11.4" r="0.8" fill={m0} />
        </g>
      );
      break;
    case "banded-iron":
      art = (
        <g>
          <path d="M6.4 10.2 L17.6 8.8" stroke={m0} strokeWidth="1.6" {...round} />
          <path d="M6.6 12.8 L17.4 11.4" stroke={m1} strokeWidth="1.6" {...round} />
          <path d="M6.8 15.4 L17.2 14" stroke={m2} strokeWidth="1.6" {...round} />
        </g>
      );
      break;
    case "malachite":
      art = (
        <g>
          <circle cx="12" cy="12" r="4.6" fill={m2} />
          <circle cx="12" cy="12" r="3.2" fill={m1} />
          <circle cx="12" cy="12" r="1.8" fill={m0} />
        </g>
      );
      break;
    case "vanadium-magnetite":
      art = (
        <g>
          <path d="M8.2 11.4 Q8.8 8.8 12 9 Q15.4 9.2 16 12 Q16.4 14.8 13 15.6 Q9.4 16.2 8.2 11.4 Z" fill={m1} />
          <path d="M9.4 11 Q11.4 9.6 14 10.4" stroke={m0} strokeWidth="1" {...round} />
          <path d="M10 13.4 Q12.4 12.2 15 13" stroke={m0} strokeWidth="0.8" {...round} />
        </g>
      );
      break;
    case "ruby":
      art = (
        <g>
          <path d="M10.8 6.6 L13.6 8.2 L13.6 15.4 L10.8 17 L8 15.4 L8 8.2 Z" fill={m1} />
          <path d="M10.8 6.6 L13.6 8.2 L10.8 9.8 L8 8.2 Z" fill={m0} />
          <path d="M10.8 9.8 L13.6 8.2 L13.6 15.4 L10.8 17 Z" fill={m2} />
        </g>
      );
      break;
    case "redstone":
      art = (
        <g>
          <circle cx="9.4" cy="10.8" r="2.6" fill={m1} opacity="0.3" />
          <circle cx="9.4" cy="10.8" r="1.6" fill={m1} />
          <circle cx="14.6" cy="14.4" r="2.2" fill={m1} opacity="0.3" />
          <circle cx="14.6" cy="14.4" r="1.3" fill={m1} />
          <circle cx="15.6" cy="8.4" r="0.9" fill={m0} />
          <circle cx="8.6" cy="16.4" r="0.8" fill={m0} />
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