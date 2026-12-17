/** Neutral rock-grey accent for ore ids not in ORE_COLORS (026 widened the
 *  ore universe to 49 channels; D5 curates accents for the common ones only). */
export const FALLBACK_COLORS: [string, string, string] = ["#cbd5e1", "#94a3b8", "#64748b"];

export const ORE_COLORS: Record<string, [string, string, string]> = {
  // 026 (design-notes D5): accents for the GTNH channels that render most
  // (starter-shaft + bulk channels). Legacy fantasy entries stay — dead
  // keys are harmless and OreIcon art still references them.
  lignite:       ['#7c5a3a', '#5d4027', '#3f2c1a'], // dark brown
  chalcopyrite:  ['#fcd34d', '#eab308', '#a16207'], // brassy yellow
  iron:          ['#e8b483', '#b45309', '#7c2d12'], // rust family (was iron-ore)
  redstone:      ['#fca5a5', '#ef4444', '#991b1b'], // red
  ruby:          ['#fb7185', '#e11d48', '#9f1239'], // crimson
  coal:       ['#cbd5e1', '#94a3b8', '#64748b'],
  copper:     ['#fdba74', '#fb923c', '#c2410c'],
  tin:        ['#e2e8f0', '#a5b4c8', '#637a8a'],
  'iron-ore': ['#e8b483', '#b45309', '#7c2d12'],
  silver:     ['#f1f5f9', '#cbd5e1', '#94a3b8'],
  gold:       ['#fde68a', '#fbbf24', '#d97706'],
  platinum:   ['#ede9fe', '#c4b5fd', '#8b5cf6'],
  obsidian:   ['#94a3b8', '#475569', '#1e293b'],
  titanium:   ['#93c5fd', '#60a5fa', '#2563eb'],
  uranium:    ['#bef264', '#a3e635', '#65a30d'],
  palladium:  ['#a5f3fc', '#22d3ee', '#0891b2'],
  iridium:    ['#fed7aa', '#ea580c', '#7c2d12'],
  osmium:     ['#93c5fd', '#3b82f6', '#1e3a8a'],
  mythril:    ['#99f6e4', '#2dd4bf', '#0f766e'],
  adamantite: ['#fca5a5', '#ef4444', '#991b1b'],
  voidstone:  ['#e9d5ff', '#c084fc', '#7e22ce'],
};
