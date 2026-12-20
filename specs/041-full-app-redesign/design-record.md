# Design Record: 041 Full App Redesign — Singularity UI

**Gate**: Constitution Principle XII / tasks T002 — binding design decisions for all mock markup.
**Date**: 2026-12-20 · **Revised**: 2026-12-20 (v2 — hub-map paradigm) · **Branch**: `HOT5/041-redesign` · **Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

This record decides the FREE axes only. Everything the spec pins is restated in §0 as
non-negotiable; no decision below overrides it. `tokens.css` is carried unchanged; `base.css`
(T004) and the map/strip blocks (T005–T006) transcribe this record; surface tasks (T008–T014)
apply it without re-deciding.

---

## 0. Pinned — non-negotiable (restated from the spec)

- Anchors: backdrop `#0a0e18`, accent 1 `#58c4dd` (cyan), accent 2 `#9d7bd8` (violet) (FR-015).
- IBM Plex Mono is the sole typeface family, every role, base64-inlined (FR-016).
- Signature motifs: softly glowing tabular counters; ring-fill gauge around the Mine hero action, relocated into the Mine panel (FR-009/FR-017).
- Phone-first portrait single-column flows; hub-map home (connected nodes over an SVG edge layer) + persistent status strip only — no tab rails anywhere; navigation BY SPACE (FR-008/FR-010).
- Family feel: Idling to Rule the Gods / Revolution Idle — dark backdrop, luminous compact numbers, always-visible progression state, per-system accents, dense rows with tap-level detail (FR-019). The family's persistent tabbed panels are NOT carried (FR-010).
- Quality floor: visible focus, reduced motion respected, no hover-only affordances, targets ≥ 44 px (FR-022/SC-003).

## 1. Per-system accent map (free axis — decided)

**Derivation rule**: hues placed on the extended band from the cyan anchor (191°) to the
violet anchor (262°), separated by lightness steps; the furnace system takes the single
out-of-band heat accent at 298° (magenta), derived from the violet anchor by hue rotation
at the same lightness/saturation neighborhood. Every accent traces to an anchor.

| System | Token | Hex | HSL | Derivation | Surfaces it colors |
|---|---|---|---|---|---|
| mine | `--accent-mine` | `#58c4dd` | 191° 67% 61% | the cyan anchor itself | Mine section titles, ring fill, MINE hero, XP bar, credits chip glow |
| inventory | `--accent-inventory` | `#5093ce` | 208° 56% 56% | azure step down-band, darker = storage depth | Inventory titles, capacity meter fill, stash accents |
| tools | `--accent-tools` | `#6f99e2` | 218° 66% 66% | bright steel step (tools = metal) | Equipment titles, pickaxe hero border, craft button |
| trade | `--accent-trade` | `#6874de` | 234° 64% 64% | indigo step (commerce) — L64 keeps 4.7:1 on bg | Shop + Market titles, Sell-everything button tint, rig rows |
| furnace | `--accent-furnace` | `#d678d9` | 298° 56% 66% | **heat accent** — violet rotated +36°, same L/S family | Furnace titles, queue hero, ingot tint, smelt actions |
| research | `--accent-research` | `#9d7bd8` | 262° 55% 66% | the violet anchor itself | Research titles, RP chip glow, convert button, locked-node names |
| shell | `--accent-shell` | `#7b9ca3` | 191° 18% 56% | cyan desaturated toward bg = quiet chrome | Gear, sheet/dialog headers, dividers that need a tint |

**The one aesthetic risk, justified**: furnace magenta is the only warm point in an
all-cool set. Subject justification: the furnace is where raw ore collapses into bars —
the game's accretion disk; magenta-on-near-black is exactly the Singularity vocabulary
(the black-hole image family). It sits in the violet anchor's L/S neighborhood, so the
family holds. If it ever reads off-family, the fallback is `#c77fd0` (same hue, −8% sat).

Node + panel tinting (v2): each map node's badge ring + label renders in its surface's
accent (FR-018 "recognizable at a glance"); the pushed panel's title renders in the same
accent. Quiet chrome (hints, captions) stays `--text-muted`/`--text-secondary`.

## 2. Type scale + weight decision (free axis — decided)

**Weight decision: 400 + 600 only. No 700.** IBM Plex Mono 600 at 13–22 px on the dark
backdrop with glow already carries full hierarchy; 700 would add ~20 KB base64 for punch
that size, tracking, and color already deliver, and monospace bold blurs at small sizes.
If the owner ever wants more punch: raise the hero counter to 24 px before adding a weight.

Sole family: `'IBM Plex Mono', monospace` on `body`, inherited everywhere. All counters
get `font-variant-numeric: tabular-nums` (belt-and-braces on an already-monospace face;
the contract requires the recipe).

| Role | Size | Weight | Tracking | Case | Color |
|---|---|---|---|---|---|
| Hero counter (ring remainder, surface hero number) | 22 px | 600 | −0.01em | — | `--text-primary` + glow, tabular |
| Chip counter (status strip: credits, RP) | 14 px | 600 | 0 | — | accent + glow, tabular |
| Hero action label (MINE) | 15 px | 600 | 0.18em | upper | accent + glow |
| Section title | 12 px | 600 | 0.14em | upper | surface system accent |
| Tab label | 13 px | 600 | 0.08em | upper | active: surface accent · inactive: `--text-secondary` |
| Row label | 13 px | 400 | 0 | — | `--text-primary` |
| Row value | 13 px | 600 | 0 | — | semantic color (§7), tabular |
| Guidance line | 12 px | 400 | 0 | — | `--guidance` (path) / `--need` (shortfall qty) |
| Caption | 11 px | 400 | 0.02em | — | `--text-muted` |
| Button label (dominant/secondary) | 13 px | 600 | 0.1em | upper | see §8 button idiom |
| Sheet/dialog title | 14 px | 600 | 0.1em | upper | `--text-primary` |
| Body / textarea | 13 px | 400 | 0 | — | `--text-primary` |

Uppercase + tracking on titles/tabs/buttons is the instrument-panel voice — it encodes
"control surface", true to the subject (a mining cockpit), not decoration. Row labels and
values stay sentence-case: they are read, not scanned.

## 3. Ring-gauge recipe (free axis — decided)

**Decision: SVG `stroke-dasharray`/`stroke-dashoffset`, NOT conic-gradient.** Rationale:
rounded linecaps, crisp track+fill boundary on a dark backdrop (conic aliasing shows),
exact geometry control, scales cleanly at 320 px, and the fill binds to one inline style
property the micro-sim updates (contract C5). Conic buys nothing here.

Geometry (Mine hero):

- SVG box 208×208, `viewBox="0 0 208 208"`; circles `cx=cy=104`, `r=101`, `stroke-width=6`
  (outer edge exactly at the box edge, inner edge r=98).
- Track circle: stroke `--border` `#202b46`, full circle.
- Progress circle: stroke `--accent-mine`, `stroke-linecap="round"`,
  `transform="rotate(-90 104 104)"` (fill starts at 12 o'clock),
  `stroke-dasharray = C ≈ 634.60` (2π×101), `stroke-dashoffset = C × (1 − fill)`.
  Start fill = 103/146 ≈ 0.70 (§A). Glow: `filter: drop-shadow(0 0 6px rgba(88,196,221,.55))`.
- Transition: `stroke-dashoffset 150ms ease` (reduced-motion: none — instant update).
- Hero button: 152×152 circle centered in the ring (`border-radius: 50%`), bg
  `--surface-raised`, border 1px `rgba(88,196,221,.35)`. Inside, stacked:
  MINE label (15 px hero-action role) over the remainder "103/146" — "103" as the hero
  counter (22 px, tabular, glow), "/146" as caption (11 px `--text-muted`).
- 208 + 2×12 surface padding = 232 px < 320 px viewport ✓.
- (v2: the ring wraps the Mine panel's hero action — relocated per FR-009; geometry unchanged.)

## 4. Glow recipe (free axis — decided)

```
.counter            { font-variant-numeric: tabular-nums; }
.glow-cyan          { text-shadow: 0 0 6px rgba(88,196,221,.5), 0 0 18px rgba(88,196,221,.22); }
.glow-violet        { text-shadow: 0 0 6px rgba(157,123,216,.5), 0 0 18px rgba(157,123,216,.22); }
/* every accent gets the same 2-layer recipe at its own rgba (.5 near / .22 far) */
```

Two-layer stack: tight 6 px halo + wide 18 px bleed = "softly glowing", never blurry.
Glow rides the counter's semantic color (wallet chip cyan, RP chip violet, haul cyan,
hero remainder cyan). Ring glow uses `drop-shadow` (§3); no `box-shadow` glows anywhere
(shadows stay for depth only: popover/dialog `0 8px 24px rgba(0,0,0,.5)`).

**Motion budget — one orchestrated moment**: the swing. Float rise-fade (900 ms), ring
dashoffset (150 ms), button press scale (0.97, 120 ms). Ambient exception: `.counter--hero`
gets a slow 4 s glow breathe (alpha .5/.22 → .35/.15), max two elements (Mine remainder,
Market haul total). **Map↔panel transition (v2)**: 150 ms fade + 6 px rise on panel enter
(CSS animation, display-swap triggered); the map fades out instantly (no exit animation);
reduced-motion instant (§10). Everything else is static. Reduced motion (§10) kills all of it.

## 5. Tap-opened popover pattern (free axis — decided)

FR-011: the review device has no hover; row detail opens on tap.

- **Trigger**: the whole row. Rows carrying detail are real `<button class="row">` with a
  6 px accent dot marker at the right edge (CSS shape, not a glyph) signaling tappability.
  Rows without detail stay non-interactive `<div>`s.
- **Container**: one shared fixed-position `#popover` element, repositioned per open via
  `getBoundingClientRect()` at open time (fixed = no scroll-offset math).
- **Placement**: below the trigger row, left-aligned to it, width = `min(row width, 320 px)`;
  if the row sits in the lower half of the viewport, place above instead; clamp left/right
  to the viewport with 8 px margins.
- **Close**: ✕ button (U+00D7, latin-subset covered; 44×44 px hit area), tap-outside
  (document click handler), window scroll, or route change. No hover-close.
- **Content**: detail lines as label/value pairs (row-label/row-value roles) — tooltip-level
  density: price bands, held qty, estimates, block-hit math, hardness/density meanings.
  One popover per trigger; opening another replaces content.
- **A11y**: trigger `aria-expanded`; popover `role="dialog"` + `aria-label`; ✕ is the first
  focus target? No — keep focus on the trigger (mock simplicity), ✕/outside/scroll close it.
  (Ceiling noted for adoption: full focus-trap is the upgrade path if adopted.)
- **Where**: Mine vein rows (block-hit detail), Market ore rows (band + estimate),
  Equipment durability row (wear threshold), Inventory carried rows (estimate math).
  At least one per surface that has detail; verify C6 samples them.

## 6. Wireframes — single-column portrait (free axis — decided)

Global frame: app column `max-width: 480px`, centered (desktop = centered column, phone =
full-bleed). Status strip sticky top (52 px); NO tab strip — the hub map replaces it
(FR-010). Content padded below (map: 12 px gap under the strip; panels: sticky panel
header under the strip, §6.3). Depth stack: page `--bg` < chrome `--surface` < cards
`--surface` < popovers `--surface-raised`; wells (vein panel interior, export code) `--sunk`.

### 6.1 Status strip (surface 8 — persistent frame)

```
┌───────────────────────────────────────────┐
│ [mark]    1.2K CR   0 RP   Lv 8 ▓▓░░░  [gear] │  surface bg, 52px, sticky
└───────────────────────────────────────────┘
```

- `[mark]` = 18 px inline SVG hexagonal facet (ore-chip) in cyan stroke — a NEUTRAL
  placeholder until the owner picks a logo concept (US4); no wordmark at any width
  (320 px budget: mark 18 + chips ~170 + gear 44 + gaps fits with room).
- Chips: value 14 px 600 tabular glow (credits cyan, RP violet) + 11 px muted unit label.
  Chips are display-only (non-interactive); the gear (44×44 SVG) is the only chrome control.
- XP mini-bar: 40×4 px, track `--border`, fill cyan, beside "Lv 8" (13 px 600).
- Gear → `#settings`. The strip is the ONLY persistent chrome; there is no tab rail
  anywhere (FR-010) — navigation is by space (map → panel → back).

### 6.2 Hub map (home — `#map`, the signature surface)

```
┌─────────────────────────────────────────────┐
│ strata band 1 (crust)                       │
│                 ╭─hex─╮                     │
│                 │ MINE │  ← hero node 68px  │
│                 ╰─103/146─╯                 │
│  ────────────── spine ──────────────        │
│  ╭─╮ INVENTORY          ╭─╮ EQUIPMENT       │
│  │ │ 213/400            │ │ ● RIG IDLE      │
│  ╰─╯                    ╰─╯                 │
│  ╭─╮ SHOP               ╭─╮ MARKET          │
│  │ │                    │ │ +595 cr         │
│  ╰─╯                    ╰─╯                 │
│  ╭─╮ FURNACE            ╭─╮ RESEARCH        │
│  │ │ 0:41               │ │                 │
│  ╰─╯                    ╰─╯                 │
│ strata band 4 (deep)                        │
└─────────────────────────────────────────────┘
```

- **Coordinate layout** (one `NODES` table in router.js drives placement AND the edge
  layer): design space ≈ 390×640; positions are percentages of the map container
  (aspect-ratio 390/640; each node centered on its point).

| Node | x | y | Badge | Accent | Hint / alert (§A.5) |
|---|---|---|---|---|---|
| mine | 50% | 12% | hero 68 px | cyan | 103/146 |
| inventory | 24% | 35% | 56 px | inventory azure | 213/400 |
| equipment | 76% | 35% | 56 px | steel-blue | ● RIG IDLE |
| shop | 24% | 58% | 56 px | trade indigo | — |
| market | 76% | 58% | 56 px | trade indigo | +595 cr |
| furnace | 24% | 81% | 56 px | furnace magenta | 0:41 |
| research | 76% | 81% | 56 px | violet anchor | — |

  All 7 unlocked (§A.5); the locked-node variant is authored in CSS but NOT exercised
  (deliberate — the mock's state has everything unlocked).
- **Node anatomy** (badge shape decision): hexagonal facet badge — inline SVG hexagon
  (viewBox 56/68), 2 px accent stroke ring + accent-tinted fill (~16% alpha) + one quiet
  inner facet line; echoes the ore-chip brand mark (§7.2) and the game's crystal
  vocabulary. Hero badge 68 px, normal 56 px (≥ 44 px hit floor, SC-003). Below the
  badge: label (13 px 600 uppercase 0.08em, node accent) then hint (12 px tabular
  `--text-muted`); alert row = 6 px orchid dot + 11 px 600 uppercase `--need` word.
- **Spine** (glow decision): central vertical spine from the mine down to the last row,
  horizontal elbow branches to the paired nodes, rounded corners (`stroke-linejoin:
  round`), stroke = cyan→violet linear gradient along the descent (y 12%→81%), 2 px crisp
  stroke over a 6 px `rgba(88,196,221,.12)` underlay — soft glow without any blur filter.
- **Strata bands**: the map container paints 4 discrete horizontal bands — tints/shades
  of `#0a0e18` only: `rgba(20,28,46,.40)` (surface tint) → `rgba(16,23,38,.35)` →
  `rgba(11,16,28,.30)` → `rgba(6,9,17,.50)` (toward sunk), each 25% of the container height.
- **No map title**: "‹ Map" is the only map wording in rendered copy; nodes speak for
  themselves (labels are surface names, FR-008/FR-010). Node tap → panel hash (§9).

### 6.3 Pushed panel frame (R9)

```
┌───────────────────────────────────────────┐
│ ‹ Map            SURFACE TITLE            │  sticky under the strip, 44px, surface bg
├───────────────────────────────────────────┤
│ panel content (single vertical scroll)    │
└───────────────────────────────────────────┘
```

- Panel header = back control ("‹ Map", 13 px 600, `--text-secondary`, hover brightens;
  44×44 hit) + surface title (12 px 600 uppercase 0.14em, system accent) — the panel's
  identity in the system accent (FR-018).
- The panel REPLACES the map in the content column; the strip stays fixed on top; ONE
  vertical scroll (no nested scroll containers — C3).
- Enter transition: 150 ms opacity 0→1 + translateY 6→0 (display-swap triggered CSS
  animation); reduced-motion instant (§10). The map has no exit animation.
- Each surface wireframe below opens with this header row ("‹ Map  MINE" etc.), then the
  surface's content blocks.

### Mine (surface 1 — hero surface, detailed)

```
‹ Map  MINE                                     ← panel header (§6.3)
SHAFTS                                          ← title, mine accent
┌─────────────────────────────────────────────┐
│ Surface Shafts                    open      │  row: state word right
│ Iron Shafts                  ACTIVE ●      │  active row: accent tint bg
│ Gold Shafts        Earn 2500 cr to unlock  │  guidance line (need color on 2500)
└─────────────────────────────────────────────┘
              ╭───────────────╮
              │     MINE      │               ← ring 208px (§3) around 152px hero
              │    103/146    │               ← hero counter + caption
              ╰───────────────╯
VEIN PANEL                           103/146   ← title + summary counter
┌─────────────────────────────────────────────┐
│ ● Magnetite            78/110   hits 6/9 · │  dot = ore chip (§7.2); popover: block-hit detail
│ ● Iron                 19/24   ·          │
│ ● Vanadium Magnetite    6/12   ·          │
└─────────────────────────────────────────────┘
MINING   Lv 8        69/976  ▓░░░░░░░░░░░░░   ← XP bar idiom (MineScreen formatPair)
HAUL                                              ← title
┌─────────────────────────────────────────────┐
│ Carried            213/400 · 53%            │
│ Haul value              +595 cr (glow hero)  │
│ Next pickaxe           Tungsten              │
│ Automation      2 rigs · 1 idle              │
└─────────────────────────────────────────────┘
depleted state (after ~11 taps): MINE blocked (disabled visual) +
guidance "Vein depleted" + [ Resurvey ] secondary button (resets the sim vein)
```

### Inventory (surface 2)

```
‹ Map  INVENTORY                                ← panel header (§6.3)
CAPACITY                                        ← title, inventory accent
┌─────────────────────────────────────────────┐
│ Backpack            213/400 · 53% ▓▓░░░░░   │  meter + hero counter
│ Upgrade to 550          468.75 cr  [ Buy ]  │  buy row (dominant-small button)
└─────────────────────────────────────────────┘
pointer row: "Haul +595 cr · sell at Market"   ← guidance (FR-012 cross-ref)
CARRIED ORE                                      ← title
┌─────────────────────────────────────────────┐
│ ● Magnetite          84 · est 179.76 cr  ·  │  7 rows: qty + estimate + popover
│ ● Iron               46 · est 86.02 cr   ·  │
│ ● Vanadium Magnetite 24 · est 201.60 cr  ·  │
│ ● Brown Limonite     28 · est 67.76 cr   ·  │
│ ● Banded Iron        16 · est 26.08 cr   ·  │
│ ● Yellow Limonite     9 · est 17.46 cr   ·  │
│ ● Malachite           6 · est 16.26 cr   ·  │
└─────────────────────────────────────────────┘
HELD BARS: (Iron Bar ×2) (Magnetite Bar ×5)     ← ingot chips (§7.2)
ROBOT PACKS                                     ← title
┌─────────────────────────────────────────────┐
│ Crawler Drone     idle · Assign a shaft     │  guidance
│ Mining Bot        Iron Shafts · 34/50 Mag   │
└─────────────────────────────────────────────┘
ALL ORES (49)                                   ← title
2-col tile grid: name (11px, wraps) + qty/est or dimmed;
undiscovered tiles dimmed; guidance under grid:
"Deeper shafts · better pickaxes"
```

Estimate values shown are qty × pinned market price (§A carries the prices); T011 computes
each to 2 decimals from the pinned price — arithmetic, not new data.

### Equipment (surface 3)

```
‹ Map  EQUIPMENT                                ← panel header (§6.3)
EQUIPPED                                        ← title, tools accent
┌─────────────────────────────────────────────┐
│ Steel Pickaxe                    tier 3      │  hero card, tools-accent border
│ Yield 8–12/swing · 3 hits/swing             │
│ Hardness Stony (H4) · Density Solid (D4)    │  popover: what H4/D4 mean
│ Durability  412/600 ▓▓▓▓▓░░░░               │
│ REPAIR — Iron 46/15 ok · Coal 0/8 need      │  ok=cyan, need=orchid
│ "Coal is mined at Surface Shafts"            │  guidance (FR-012)
└─────────────────────────────────────────────┘
NEXT TIER · CRAFT                               ← title
┌─────────────────────────────────────────────┐
│ Tungsten Pickaxe                            │  hero card
│ Magnetite 40 · have 84 ok                   │
│ Vanadium Magnetite 20 · have 24 ok          │
│ [ Craft ]                                   │  dominant button (tools accent)
└─────────────────────────────────────────────┘
LADDER (8 rows, 44px): wood/iron owned · steel equipped ·
tungsten craftable · diamond "Own Tungsten Pickaxe" · plasma "Own Diamond Pickaxe" ·
quantum "Own Plasma Pickaxe" · neutronium → locked, names research
"Neutronium Forging", NOT craftable (US2 SA5)
RIGS                                            ← title
┌─────────────────────────────────────────────┐
│ Crawler Drone   idle · Assign a shaft       │
│ Mining Bot      Iron Shafts · upgrade rows  │
└─────────────────────────────────────────────┘
```

### Shop (surface 4)

```
‹ Map  SHOP                                     ← panel header (§6.3)
RIGS            "Rigs sold here, managed in Equipment"  ← cross-ref caption (direction 8)
┌─────────────────────────────────────────────┐
│ Crawler Drone        OWNED · 50 cr          │  owned state: cyan "Owned"
│ Mining Bot           OWNED · 500 cr         │
│ Industrial Rig       6K cr   need 4.8K more │  guidance (need orchid on qty)
│ Quantum Array        100K cr — Own Industrial Rig first │
└─────────────────────────────────────────────┘
row detail (popover): swing interval 10s/6s/3s/1.5s · backpack 50/150/400/1000 · tool tier
```

### Market (surface 5)

```
‹ Map  MARKET                                   ← panel header (§6.3)
18:24 to refresh                                ← frozen countdown, caption role
ORES                                            ← title, trade accent
┌─────────────────────────────────────────────┐
│ ● Magnetite        2.14 · 84 held · 179.76 · │  49 rows; carried rows: price + held + est
│ ○ Chalcopyrite     0.92                       │  undiscovered: dimmed name + price
│ … (all 49, names from OreType.displayName)   │  popover on carried rows: band + math
└─────────────────────────────────────────────┘
┌─────────────────────────────────────────────┐
│ Haul +595 cr (hero counter, glow)           │
│ [ Sell everything ]                         │  dominant button (trade accent), 52px
└─────────────────────────────────────────────┘
BARS                                            ← title, trade accent
┌─────────────────────────────────────────────┐
│ Copper Bar        30 cr                       │  9 flat-price rows, 44px
│ Iron Bar          45 cr                       │
│ Magnetite Bar     45 cr                       │
│ Cassiterite Bar   45 cr                       │
│ Cinnabar Bar      70 cr                       │
│ Sulfur Bar        70 cr                       │
│ Ruby Bar          130 cr                      │
│ Gold Bar          1700 cr                     │
│ Redstone Bar      850 cr                      │
└─────────────────────────────────────────────┘
held: (Iron Bar ×2) (Magnetite Bar ×5)          ← ingot chips (§7.2)
[ Sell everything · +315 cr ]                   ← dominant button (trade accent)
```

Sub-tabs are FORBIDDEN (FR-010): the ORES and BARS sections stack in ONE scroll — no
segmented control, no per-surface sub-tabs anywhere (C2 fixes exactly 11 routes).

### Furnace (surface 6)

```
‹ Map  FURNACE                                  ← panel header (§6.3)
┌─────────────────────────────────────────────┐
│ Basic Furnace · queue 1/1 · speed ×1        │  header card, furnace accent
│ Improved Furnace 500 cr        [ Upgrade ]  │  affordable row (wallet 1.2K)
└─────────────────────────────────────────────┘
SMELT QUEUE (hero card — the surface's dominant block)
┌─────────────────────────────────────────────┐
│ ● Copper  →▮ 1 Copper Bar · 0:41 left       │  icon-flow idiom (§7.2); progress bar
│ ▓▓▓▓▓░░░░░░░ 19/60 s                        │
└─────────────────────────────────────────────┘
RECIPES (9 rows, icon-flow: ore dot → svg arrow → ingot chip → name → cost → [Smelt]/state)
┌─────────────────────────────────────────────┐
│ ● Copper →▮ Copper Bar    10 in · 60 s  [Smelt] │
│ ● Iron   →▮ Iron Bar     …  [Smelt]          │  available rows
│ ● Ruby   →▮ Ruby Bar     0/10 Ruby · found in Gold Shafts │  shortfall (need orchid)
│ ● Gold   →▮ Gold Bar     locked · Gold Smelting research  │
│ ● Redstone →▮ …        locked · Redstone Smelting research │
└─────────────────────────────────────────────┘
```

Arrow between chips = inline SVG (12 px), never a glyph (unslop rule 33 + latin coverage).

### Research (surface 7)

```
‹ Map  RESEARCH                                 ← panel header (§6.3)
┌─────────────────────────────────────────────┐
│ 0 RP   Convert: 10,000 cr to 25 RP          │  hero card, research accent
│ need 8.8K more credits        [ Convert ]   │  disabled button + guidance
└─────────────────────────────────────────────┘
TREE (5 rows, display order)
┌─────────────────────────────────────────────┐
│ Efficient Mining   researched (Done, violet)│  description from content
│ Gold Smelting      50 RP · convert 50 RP    │  available, short (guidance)
│ Deep Drilling      60 RP · convert 60 RP    │  available, short
│ Redstone Smelting  locked · needs Gold Smelting │
│ Neutronium Forging locked · needs Deep Drilling + Gold Smelting │
└─────────────────────────────────────────────┘
```

Node descriptions quoted from `researchNodes` content at T016 (caption role under each name).

### Settings / dialogs / admin (surfaces 9–11)

```
#settings — bottom sheet over the CURRENT view (map or panel; backdrop dims content area;
strips stay above it in DOM, sheet max-height 80vh, top radius 14px, slide-up 180ms)
┌─────────────────────────────────────────────┐
│ SETTINGS                              [×]   │  sheet header
│ UI size                          Large  ·   │  52px entry rows (§A order, App.tsx truth)
│ Cloud save                             ·   │
│ Export save                            ·   │  → export dialog overlay
│ Import save                            ·   │  → import dialog overlay
│ Admin panel (dev)                       ·   │  → #admin
│ Reset progress                           ·   │  → reset-confirm dialog overlay
└─────────────────────────────────────────────┘

#dialogs — review route: the three dialog states STACKED in content flow,
each in a labeled card: "Reset confirmation" (text + Reset/Cancel),
"Export save" (read-only code block in --sunk well + Copy),
"Import save · error state" (textarea + Import + error line in --need)

#admin — route with DEV ONLY chip (violet border/text, 11px 600 upper) at top;
grant console categories per AdminScreen.tsx (verify at T017): currency, ores,
equipment, backpack, robots, shafts — each a card of grant rows (44px buttons)
```

Dialog overlay pattern (from settings entries): fixed centered card
`width: min(340px, 100vw − 32px)`, radius 12, own backdrop above the sheet,
actions right-aligned (Cancel secondary / primary accent), ✕-free (actions close).

## 7. Derived tint/shade set + semantics (free axis — decided)

### 7.1 Neutrals — every value derived from the bg anchor (H223 S41 L7)

| Token | Hex | HSL derivation | Use |
|---|---|---|---|
| `--bg` | `#0a0e18` | anchor (given) | page backdrop |
| `--sunk` | `#05080f` | 222° 48% 4% (bg darker) | wells: vein interior, code blocks |
| `--surface` | `#141c2e` | 222° 40% 13% (bg tinted up) | chrome strips, cards |
| `--surface-raised` | `#18243e` | 222° 44% 17% | popovers, hero button, dialogs |
| `--border` | `#202b46` | 222° 38% 20% | card borders, row separators, meter tracks |
| `--border-strong` | `#293a60` | 222° 40% 27% | secondary buttons, emphasized edges |
| `--text-primary` | `#e2e7f4` | 222° 44% 92% (bg inverted light) | row labels, headings |
| `--text-secondary` | `#98a5c3` | 222° 26% 68% | inactive tabs, secondary text |
| `--text-muted` | `#8591ad` | 222° 22% 60% | captions, units, dimmed tiles |
| `--guidance` | `#8bd4e4` | 191° 62% 72% (cyan tinted lighter) | exit-guidance text (FR-012) |
| `--need` | `#cb98cd` | 298° 34% 70% (furnace magenta desaturated) | shortfall quantities, locked hints |

Contrast on `--surface` (verified): text-primary 13.7:1 · guidance 10.2:1 · need 7.2:1 ·
text-secondary 6.9:1 · text-muted ~5.3:1 — all ≥ 4.5:1 (AA). Accents on `--bg`:
cyan 9.5:1 · inventory 5.9:1 · tools 6.7:1 · trade 4.7:1 · furnace 6.9:1 · violet 5.8:1.

### 7.2 Chips and shapes (structure encodes truth)

- **Ore chip**: 8 px CSS circle. Discovered/carried: `--accent-shell` `#7b9ca3`.
  Undiscovered/empty: `#2a3550` dimmed (border-tone). The game's warm `ORE_COLORS` map is
  NOT reused — 49 warm dots would break the cool family; ore identity is carried by NAME
  in mono type (the instrument-panel way), color stays chrome-quiet.
- **Bar/ingot chip**: 10×7 px rounded rect (shape distinguishes bar from ore), fill
  `--text-secondary`; in furnace rows the border takes the furnace tint
  `rgba(214,120,217,.45)` ("tinted ingot", T015).
- **State dots**: 6 px CSS circles — no glyph characters anywhere (latin subset coverage, §10).
- **Arrows**: inline SVG only (furnace icon-flow, none elsewhere).
- **Brand mark**: 18 px inline SVG hexagonal facet, cyan stroke (placeholder until US4).

### 7.3 Semantic state colors

| State | Color | Where |
|---|---|---|
| ok / have-enough / owned | cyan `#58c4dd` | "46/15 ok", "Owned", researched-adjacent confirms |
| done / researched | violet `#9d7bd8` | research "Done" chip, efficient-mining row |
| shortfall / need-more | orchid `#cb98cd` on the quantity | "0/8", "need 4.8K more", locked hints |
| path guidance | `--guidance` cyan-tint | "Coal is mined at Surface Shafts", "Assign a shaft", "Deeper shafts · better pickaxes" |
| blocked action | disabled visual (border `--border`, text `--text-muted`) + guidance line below | depleted MINE, unaffordable Convert |

Blocked buttons never hide the reason: the guidance line sits directly under the control.

## 8. Layout, spacing, buttons, meters

- **Grid**: 4 px base. Surface padding 12 px; card padding: rows full-bleed (10 px 12 px
  each), hero cards 12 px; card gap 12 px; section title margin 16 px 0 8 px.
- **Rows**: min-height 44 px; dense idiom = label left (13 px 400) / value right
  (13 px 600 tabular); optional second line = guidance (12 px) or caption (11 px);
  row separators 1 px `--border` (none on last); detail rows get the §5 dot marker.
- **Radii**: cards 10 px · popovers 12 px · dialogs 12 px · sheet top 14 px · chips pill
  (999) · hero button circle · meters 3 px (6 px track height, 4 px XP).
- **Buttons**: dominant = 52 px tall, pill, bg accent @16% alpha + 1px accent border +
  accent text (button role) + glow text-shadow; pressed = bg @26%. Secondary = transparent,
  1px `--border-strong`, `--text-secondary`. Disabled = `--border` / `--text-muted`, no
  pointer, guidance below. All ≥ 44 px in the smallest dimension (SC-003).
- **Sticky chrome (v2)**: status strip 52 px sticky top; panel header 44 px sticky below
  it (panels only); map content starts 12 px below the strip. No tab rail.
- **Desktop** (≥ 600 px): centered 480 px column; nothing else changes; no overflow.

## 9. Router contract (T007 implements; C2 fixes the route list)

- Routes (11): `#map` (default home) · `#mine #inventory #equipment #shop #market #furnace
  #research` (pushed panels) · `#settings` (sheet over the CURRENT view) · `#dialogs`
  (stacked review route) · `#admin` (dev chip). Empty/unknown → `#map`.
- Node tap (map) → panel hash; panel back control ("‹ Map") → `#map`. `#settings`: keep the
  underlying view (map or panel) visible behind the sheet; the underlying view stays put.
- Gear → `#settings`; sheet ✕/backdrop → close (return to the view beneath); settings
  entries → dialog overlays (state, not routes) except Admin → `#admin`; deep links open
  the panel with strip + back intact.
- Vanilla JS, no `Math.random()` (deterministic mocks), no `Date.now()`-derived display
  values (countdowns frozen per §A).

## 10. Quality floor + glyph rules

- `:focus-visible`: `outline: 2px solid #58c4dd; outline-offset: 2px` on every interactive
  element. Never bare `outline: none`.
- `@media (prefers-reduced-motion: reduce)`: `animation: none !important; transition: none
  !important` globally; pulse off; float element appears/disappears without animation (JS
  timeout still removes it — the number updates carry the information); ring dashoffset
  updates instantly; sheet has no slide; tab scrollIntoView behavior `auto`.
- No hover-only affordance anywhere: hover states may brighten (opacity .9) but never
  carry information; all information is visible at rest or reachable by tap.
- **Glyph coverage (binding for all copy)**: latin-subset only — A–Z a–z 0–9, basic
  punctuation, `·` (U+00B7), `×` (U+00D7), `‹` (U+2039, within the latin subset's
  U+2000–206F range), `–` `—` (U+2013/2014). NO arrow glyphs (unslop
  rule 33 + not in subset), NO `✓ ✗ ● ○ ⚙` etc. (not in subset → tofu). State markers are
  CSS shapes, words ("ok"/"need"/"locked"), or inline SVG. Icons are hand-authored SVG.
- `viewport` meta: `width=device-width, initial-scale=1`; `theme-color: #0a0e18`; `lang="en"`.

## 11. Self-critique (gate review pass — v2)

- **AI-default check**: a node-graph map IS a common pattern — the descent framing is the
  subject-specific answer: nodes sit on strata bands of the mine's depth, the spine is the
  shaft descent, the hexagonal facet badges echo the ore-chip brand mark (§7.2), and the
  cyan→violet spine traces the palette anchors. Nothing here is a generic dashboard map.
- **The risk, spent once**: furnace magenta (§1). The map adds one more glow source (the
  spine) — kept as a 2 px crisp stroke over a 6 px quiet underlay, never a blur filter.
- **Accessory removal**: no map title ("‹ Map" is the only map wording in rendered copy),
  no node icons beyond the facet badge, no box-shadow glows, hints quiet-muted, no ambient
  decoration beyond the spine underlay.
- **Specificity check**: selectors stay class-scoped (`.node`, `.panel-header`, `.spine`);
  base.css owns map chrome/layout, the map block owns node markup, tokens.css owns values only.

---

**Binding for**: T003–T004 (scaffold transcribes §1–§8, §10), T005–T007 (map/strip/router per
§6 + §9), T008–T014 (surfaces per §6 wireframes + §A values), T015 (overlays per §6),
T016 (logo presentation sits on §7.1 neutrals), T019–T020 (verify asserts §3 ring geometry,
§4 glow classes, §10 floors). Values in §A of tasks.md remain the only content source.