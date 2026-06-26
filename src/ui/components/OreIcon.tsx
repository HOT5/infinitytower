import { ORE_COLORS } from "./oreColors";

const FALLBACK_COLORS: [string, string, string] = ['#cbd5e1', '#94a3b8', '#64748b'];

interface OreIconProps {
  oreId: string;
  size?: number;
}

export function OreIcon({ oreId, size = 16 }: OreIconProps) {
  const [c0, c1, c2] = ORE_COLORS[oreId] ?? FALLBACK_COLORS;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1l6 4-6 4-6-4z" fill={c0} />
      <path d="M2 5v6l6 4V9z" fill={c1} />
      <path d="M14 5v6l-6 4V9z" fill={c2} />
    </svg>
  );
}
