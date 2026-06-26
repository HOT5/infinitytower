export const ORE_COLORS: Record<string, [string, string, string]> = {
  coal:       ['#cbd5e1', '#94a3b8', '#64748b'],
  copper:     ['#fdba74', '#fb923c', '#c2410c'],
  tin:        ['#e2e8f0', '#a5b4c8', '#637a8a'],
  'iron-ore': ['#e7e5e4', '#d6d3d1', '#a8a29e'],
  silver:     ['#f1f5f9', '#cbd5e1', '#94a3b8'],
  gold:       ['#fde68a', '#fbbf24', '#d97706'],
  platinum:   ['#e0d8f8', '#a78bfa', '#7c3aed'],
  obsidian:   ['#94a3b8', '#475569', '#1e293b'],
  titanium:   ['#93c5fd', '#60a5fa', '#2563eb'],
  uranium:    ['#bef264', '#a3e635', '#65a30d'],
  palladium:  ['#a5f3fc', '#22d3ee', '#0891b2'],
  iridium:    ['#fed7aa', '#fb923c', '#c2410c'],
  osmium:     ['#93c5fd', '#3b82f6', '#1e3a8a'],
  mythril:    ['#bfdbfe', '#60a5fa', '#1d4ed8'],
  adamantite: ['#fca5a5', '#ef4444', '#991b1b'],
  voidstone:  ['#e9d5ff', '#c084fc', '#7e22ce'],
};

export const ORE_BG: Record<string, string> = {
  coal:       'linear-gradient(135deg,#475569,#1e293b)',
  copper:     'linear-gradient(135deg,#ea580c,#9a3412)',
  tin:        'linear-gradient(135deg,#64748b,#334155)',
  'iron-ore': 'linear-gradient(135deg,#a8a29e,#57534e)',
  silver:     'linear-gradient(135deg,#cbd5e1,#64748b)',
  gold:       'linear-gradient(135deg,#f59e0b,#b45309)',
  platinum:   'linear-gradient(135deg,#7c3aed,#3b0764)',
  obsidian:   'linear-gradient(135deg,#334155,#0f172a)',
  titanium:   'linear-gradient(135deg,#2563eb,#1e3a8a)',
  uranium:    'linear-gradient(135deg,#65a30d,#365314)',
  palladium:  'linear-gradient(135deg,#0891b2,#164e63)',
  iridium:    'linear-gradient(135deg,#ea580c,#7c2d12)',
  osmium:     'linear-gradient(135deg,#1d4ed8,#1e3a8a)',
  mythril:    'linear-gradient(135deg,#3b82f6,#1e40af)',
  adamantite: 'linear-gradient(135deg,#dc2626,#7f1d1d)',
  voidstone:  'linear-gradient(135deg,#7e22ce,#3b0764)',
};

const FALLBACK_COLORS: [string, string, string] = ['#cbd5e1', '#94a3b8', '#64748b'];
const FALLBACK_BG = 'linear-gradient(135deg,#475569,#1e293b)';

export function getOreBg(oreId: string): string {
  return ORE_BG[oreId] ?? FALLBACK_BG;
}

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
