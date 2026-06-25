# Shop + Equipment Screen Redesign

## Screenshots taken (current state)

Three screens captured at session start:
- **Equipment** — thin card, 90% empty space below
- **Shop / Pickaxes** — tier list inside a card, bottom half dead
- **Shop / Automation** — 4 narrow rows in a wide dark screen

---

## Design Critique

### Equipment Screen
| Finding | Severity | Fix |
|---------|----------|-----|
| ~90% of screen is empty dark void | 🔴 Critical | 2-column layout: hero card left + upgrade preview right |
| No upgrade path visible | 🔴 Critical | Show "Next: Iron Pickaxe — costs 15 cr" with Shop CTA |
| No pickaxe icon | 🟡 Moderate | Quiverai: `pickaxe` icon, 48px, stroke style |
| Stats (Firm/Packed) have no visual weight | 🟡 Moderate | Icon + label + value layout, larger type |
| Screen tells you what you have but not what to do | 🟡 Moderate | Add "→ Go to Shop" button when upgrade is available |

### Shop — Pickaxes Tab
| Finding | Severity | Fix |
|---------|----------|-----|
| Inner card floats in top third, bottom half dead | 🔴 Critical | Remove card wrapper, use full screen height |
| Reuses mine's tool-panel look exactly — not a shop | 🔴 Critical | Distinct layout: left = equipped hero, right = buy list |
| Credits balance not visible inline | 🟡 Moderate | Show `{credits} cr` above the buy buttons column |
| "Firm · Packed" stats are jargon without visual hint | 🟡 Moderate | Icon per stat + tooltip or clearer label |
| No pickaxe icon on rows | 🟡 Moderate | Quiverai: `pickaxe` per row (can reuse same icon) |
| Tab nav is padded/floating, not edge-anchored | 🟢 Minor | Make tab nav flush with screen-area edges |

### Shop — Automation Tab
| Finding | Severity | Fix |
|---------|----------|-----|
| 4 thin rows in a wide screen — wasted canvas | 🔴 Critical | 2×2 feature card grid |
| Each miner looks the same as a pickaxe row | 🔴 Critical | Distinct card treatment per tier |
| No icons — drone/bot/rig/quantum are all just text | 🔴 Critical | Quiverai: 4 distinct icons (see below) |
| cr/s rate buried in small text | 🟡 Moderate | Make it the headline stat on each card |

---

## Icons Needed (quiverai)

Generate all in stroke style, consistent with the rest of the UI (`stroke="currentColor"`, no fill, strokeWidth ~1.8, 24×24 or 32×32 viewBox).

| Usage | Prompt suggestion | Size |
|-------|-------------------|------|
| Pickaxe (rows + nav) | `pickaxe mining tool` | 24px |
| Pickaxe (hero card) | `pickaxe mining tool` | 48px |
| Crawler Drone | `insect drone robot small` | 32px |
| Mining Bot | `robot humanoid worker` | 32px |
| Industrial Rig | `drill tower industrial machine` | 32px |
| Quantum Array | `atom circuit quantum energy` | 32px |
| Equipped / Active checkmark badge | already in codebase — reuse `✓` | — |

The nav already has icon slots (`tab-nav__icon`) wired up — just need the SVG paths.

---

## Redesign Layout Plans

### Equipment Screen
```
┌─────────────────────────────────────────────────────────────┐
│  [EQUIPPED]                                                  │
│                                                             │
│  ┌──────────────────────────┐  ┌────────────────────────┐  │
│  │  ⛏ (large icon 48px)     │  │  NEXT UPGRADE          │  │
│  │                          │  │                        │  │
│  │  Rusty Pickaxe           │  │  ⛏ Iron Pickaxe        │  │
│  │  Tier 1                  │  │  Tier 2                │  │
│  │                          │  │                        │  │
│  │  YIELD    1–2 / swing    │  │  +2–3 / swing          │  │
│  │  HARDNESS Firm           │  │  Firm → Hard           │  │
│  │  DENSITY  Packed         │  │  Packed → Heavy        │  │
│  │                          │  │                        │  │
│  └──────────────────────────┘  │  [Buy · 15 cr →]       │  │
│                                └────────────────────────┘  │
│  (no pickaxe yet: show "No tool equipped." centered)        │
└─────────────────────────────────────────────────────────────┘
```

**Classes to create:** `.eq-screen` (already exists, needs grid), `.eq-hero`, `.eq-upgrade-preview`

### Shop / Pickaxes Tab
```
┌──────────────────────────────────────────────────────────────┐
│  [Pickaxes] [Automation]   (tab nav, flush to edges)         │
├──────────────────────────────────────────────────────────────┤
│  Balance: 0 cr                                               │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ ⛏ 1  Rusty Pickaxe   1–2/sw  Firm · Packed  EQUIPPED  │  │
│  ├────────────────────────────────────────────────────────┤  │
│  │ ⛏ 2  Iron Pickaxe    3–5/sw  Hard · Heavy   Buy·15cr  │  │  ← next up, highlighted
│  ├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┤  │
│  │ ⛏ 3  Steel Pickaxe   ...                         🔒   │  │
│  │ ⛏ 4  Tungsten ...                                🔒   │  │
│  │  ...                                                   │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### Shop / Automation Tab
```
┌──────────────────────────────────────────────────────────────┐
│  [Pickaxes] [Automation]                                     │
├──────────────────────────────────────────────────────────────┤
│  Auto Miners — earn credits from a free shaft while away     │
│                                                              │
│  ┌────────────────┐  ┌────────────────┐                     │
│  │  🐛 (icon)      │  │  🤖 (icon)      │                     │
│  │  Crawler Drone  │  │  Mining Bot     │                     │
│  │  0.2 cr/s       │  │  1.5 cr/s       │                     │
│  │  [Buy · 50 cr]  │  │  🔒 500 cr      │                     │
│  └────────────────┘  └────────────────┘                     │
│                                                              │
│  ┌────────────────┐  ┌────────────────┐                     │
│  │  🏭 (icon)      │  │  ⚛  (icon)     │                     │
│  │  Industrial Rig │  │  Quantum Array  │                     │
│  │  12 cr/s        │  │  100 cr/s       │                     │
│  │  🔒 6K cr        │  │  🔒 100K cr     │                     │
│  └────────────────┘  └────────────────┘                     │
└──────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Files to change
1. `src/ui/screens/EquipmentScreen.tsx` — full rewrite, 2-column layout
2. `src/ui/screens/ShopScreen.tsx` — full rewrite, tab nav flush + credits inline + auto miner grid
3. `src/ui/styles.css` — new classes: `.eq-hero`, `.eq-upgrade-preview`, `.shop-balance`, `.miner-grid`, `.miner-card`, `.miner-card__icon`, `.miner-card__rate`, `.miner-card__status`

### CSS approach
- Equipment 2-column: `display: grid; grid-template-columns: 360px 1fr; gap: 1rem;`
- Miner card grid: `display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;`
- Miner card: `display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.25rem;`
- Icons: pass as SVG path in a component, `width: 40px; height: 40px; color: var(--accent-amber)` for owned, muted for locked

### Icon component pattern (after quiverai)
```tsx
// src/ui/components/icons.tsx  (new file)
export function PickaxeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      {/* paste quiverai path here */}
    </svg>
  );
}
// + CrawlerDroneIcon, MiningBotIcon, IndustrialRigIcon, QuantumArrayIcon
```

### Nav icon slots
`Sidebar.tsx` already renders `tab-nav__icon` wrappers — just need to add the pickaxe SVG to the Shop nav item.

---

## Design tokens already available
```
--accent-amber:  #f5c842   (prices, active state, "you can afford")
--accent-green:  #4ade80   (owned/equipped, "active")
--accent-violet: #a78bfa   (credits, secondary)
--accent-danger: #f87171   (can't afford)
--ink-soft:      #7e7a8e   (locked/dimmed text)
--paper:         #21213a   (card backgrounds)
--paper-edge:    #2b2b46   (row alternates, inset bg)
```

---

## Quiverai session notes
- MCP is `quiverai` with 7 tools — connected in claude code CLI session
- Not visible in this agent's tool registry (session boundary)
- Must be used from an interactive `claude` terminal session
- Suggested workflow: generate icons → copy SVG `<path>` data → paste into `src/ui/components/icons.tsx`
