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
  coal:       ['#9ca3af', '#4b5563', '#1f2937'], // near-black + sheen (027 preview-v2; sheen lives in the motif)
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
  // 027 (preview-v2, owner-approved): curated accents for the remaining
  // current-universe channels — copied verbatim from the design reference.
  pyrite:                ['#fde047', '#ca8a04', '#854d0e'],
  magnetite:             ['#a1a1aa', '#52525b', '#27272a'],
  'rock-salt':           ['#e7e5e4', '#a8a29e', '#78716c'],
  salt:                  ['#fafaf9', '#d6d3d1', '#a8a29e'],
  lepidolite:            ['#fbcfe8', '#f472b6', '#db2777'],
  spodumene:             ['#fdf2f8', '#fbcfe8', '#f472b6'],
  cinnabar:              ['#fca5a5', '#dc2626', '#991b1b'],
  soapstone:             ['#cbd5cf', '#94a39a', '#647a6e'],
  talc:                  ['#f8fafc', '#e2e8f0', '#94a3b8'],
  glauconite:            ['#86efac', '#22c55e', '#15803d'],
  pentlandite:           ['#fbbf24', '#b45309', '#78350f'],
  oilsands:              ['#a8a29e', '#57534e', '#1c1917'],
  vermiculite:           ['#fde68a', '#d97706', '#92400e'],
  cassiterite:           ['#cbd5e1', '#64748b', '#334155'],
  alunite:               ['#f1f5f9', '#cbd5e1', '#94a3b8'],
  'basaltic-mineral-sand': ['#78716c', '#44403c', '#1c1917'],
  'granitic-mineral-sand': ['#fecdd3', '#fb7185', '#e11d48'],
  'fullers-earth':       ['#d6d3d1', '#a8a29e', '#78716c'],
  gypsum:                ['#fafaf9', '#e7e5e4', '#a8a29e'],
  'cassiterite-sand':    ['#e2e8f0', '#94a3b8', '#475569'],
  'garnet-sand':         ['#f87171', '#b91c1c', '#7f1d1d'],
  asbestos:              ['#e7e5e4', '#a8a29e', '#71717a'],
  diatomite:             ['#f5f5f4', '#d6d3d1', '#a8a29e'],
  kaolinite:             ['#f1f5f9', '#cbd5e1', '#94a3b8'],
  zeolite:               ['#e0f2fe', '#7dd3fc', '#0284c7'],
  'glauconite-sand':     ['#86efac', '#4ade80', '#166534'],
  kyanite:               ['#93c5fd', '#3b82f6', '#1d4ed8'],
  mica:                  ['#fde68a', '#f59e0b', '#b45309'],
  pollucite:             ['#fce7f3', '#f9a8d4', '#db2777'],
  dolomite:              ['#f5f5f4', '#d6d3d1', '#a8a29e'],
  wollastonite:          ['#f8fafc', '#e2e8f0', '#94a3b8'],
  trona:                 ['#e0f2fe', '#bae6fd', '#7dd3fc'],
  andradite:             ['#e0a06a', '#b45309', '#7c2d12'],
  magnesite:             ['#f5f5f4', '#d6d3d1', '#a8a29e'],
  sulfur:                ['#fef08a', '#facc15', '#ca8a04'],
  opal:                  ['#67e8f9', '#e879f9', '#4ade80'], // iridescent trio
  'brown-limonite':      ['#d6a35c', '#a16207', '#713f12'],
  'yellow-limonite':     ['#fde047', '#eab308', '#a16207'],
  'banded-iron':         ['#e5e7eb', '#dc2626', '#4b5563'],
  malachite:             ['#86efac', '#16a34a', '#166534'],
  'vanadium-magnetite':  ['#60a5fa', '#334155', '#0f172a'],
};
