# Direction A token plan: PICKEL (pixel-craft mining rig)

Built with the frontend-design skill process: plan first, self-critique against the known AI-design defaults and the current Charcoal Forge baseline, then build. This file is binding for `docs/mocks/038/pickel/index.html`.

## Identity

Name: PICKEL (pixel pickaxe). Subject: a 16-bit era mining rig terminal, the game as a cave-terminal toy. Audience: the owner reviewing design directions. Job of the page: make the incremental mining loop feel like a chunky handheld mining game.

## Colour tokens (5 named hex)

| Token | Hex | Role |
| ----- | --- | ---- |
| cave-ink | #131722 | deep blue-black stage background |
| tunnel-slate | #232C42 | panels, rails, slot wells |
| torch-amber | #FFB454 | primary accent: actions, XP, warm light |
| mineral-cyan | #52D6C8 | secondary accent: ore rarity, market, links |
| bone-white | #EDE8DA | text and numbers |

Rarity highs may borrow a gem rose #E86A92 as a sixth, reserved strictly for epic+ rarity chips. Danger: #FF6B6B, reserved for reset/worn states.

Type is not colour: the palette is indigo-anchored with three warm/cool accents, unlike the current warm-charcoal-plus-gold theme.

## Typography (3 roles)

- Display: "Press Start 2P" (bitmap), used with restraint: direction name, screen titles, big numerals only.
- Body: "IBM Plex Mono" 15/1.55, the terminal voice.
- Utility: "IBM Plex Mono" 11px uppercase, letter-spacing 0.08em, for labels and chips.
- Fallback stack: monospace/system so the page degrades offline.

## Layout concept

One sentence: a game HUD, not a website: a left slot rail for shafts and screens, a central cave viewport panel, a fixed bottom action bar with the chunky swing button.

```text
+--------------------------------------------------------------+
| PICKEL  [credits][RP]  [rail: MINE INV EQP SHOP MKT FUR RES]  |
+--------+-----------------------------------------------+-----+
| shaft  |            CAVE VIEWPORT                      |     |
| slots  |   dithered vein bands, ore chips, swing fx    |     |
| [S]   +-----------------------------------------------+     |
| [I]   | XP bar ====----   level 12   pick durability  |     |
| [E]   +-----------------------------------------------+     |
| [S]   | bottom action bar: [ SWING ]  resurvey        |     |
+--------+-----------------------------------------------+-----+
```

Screen switching: hash navigation (`#mine`, `#inventory`, ...); the rail highlights the active slot with an amber pixel notch.

## Signature element

Quantized vein chart: every vein renders as dithered pixel bands (CSS repeating-gradient Bayer-style dither, 2px grid) whose colour encodes the dominant ore, with a 1-frame white hit flash and debris pixels on swing. The mine screen is a cave you read in pixels, not a table of numbers.

## Motion (seed; formal effects note comes in US3)

Swing button: fast press-in, 1-frame hero flash, debris pixels fall. XP bar ticks in discrete steps. Smelt progress: ember ramp pixels. All CSS keyframes, no JS timers, no `Math.random()` in motion; `prefers-reduced-motion` disables flashes.

## Self-critique (required before build)

Checked against the three known AI-design defaults:

1. Cream + serif + terracotta: not close. Dark indigo stage, bitmap type, amber/cyan accents.
2. Near-black + single acid accent: the background is dark, but the direction carries three accent families (amber, cyan, rose) and a full pixel vocabulary; the risk of reading as the default is the darkness itself. Mitigation: tunnel-slate panels sit visibly above cave-ink, the amber dominates, and the pixel dither/scanline atmosphere is subject-specific, not a mood wash. Accepted as a justified deviation: the brief asks for a pixel-craft mining rig, and 16-bit cave games live on dark stages.
3. Broadsheet hairlines: opposite. Everything is chunky: 2px+ borders, zero radius, hard shadows.

Checked against the current Charcoal Forge baseline (SC-004): current is warm charcoal + gold/ember with a handwritten display face and smooth 8px radii. PICKEL is indigo + bitmap + zero radius + dither. Distinct on palette hue family, typeface role, layout skeleton (HUD vs top-bar pill nav), and brand.

Independence note (T006): shares no defining element with IRONWORKS (light zinc industrial, condensed signage) or ORBITAL SURVEY (light starfield, geometric cosmic). Dark-vs-light separates A from both; A vs B/C differ on type, layout skeleton, and brand.

## Ceiling note

Deliberate ceiling: single-file static mock with hash navigation only. If this direction is ever picked for the real app, navigation and state move into the app shell.
## Logo concept (T012, fast track)

**"Pixel rig"**: a pickaxe head built from 16px grid squares. Raised centre row, wide band, hooked ends, and a one-cell-wide diagonal handle. Amber #FFB454 on transparent, zero radius, zero curves: the mark is made of the same squares as the vein dither, so brand and UI share one vocabulary.

- `symbol.svg`: viewBox 0 0 256 256, 16x16 grid, run-merged rects, optically centred (translate -8,40). Audit: 100/100, 1 colour.
- `lockup.svg`: symbol at 0.66 scale left, "PICKEL" as a 5-row block wordmark in bone-white #EDE8DA right. Audit: 99/100.
- 16px test: silhouette is a chunky band plus diagonal, both survive as solid blocks at small size. One-colour test: single amber fill already.

## Brand distinction (T015)

Against the current Infinity Miner brand (smooth curved pickaxe glyph, charcoal plus gold/ember, Space Grotesk with Excalifont): this mark is bitmap-quantised, not curved, and its amber sits on cave-ink indigo with a cyan secondary the current brand lacks. Against IRONWORKS: squares versus hexagons and strokes, dark versus light. Against ORBITAL SURVEY: a tool mark versus an orbit mark, no violet anywhere. At 16px the three read differently: blocky pickaxe silhouette, bolted hex plate, ring plus dot.

## Motion effects notes (T016, pixelfx vocabulary)

All four moments use hard ramp steps, one focal point each, fast-in/slow-out via `steps()`, no `Math.random()` anywhere, and everything gated behind `prefers-reduced-motion: no-preference`. Durations 80-240ms.

- **Swing hit**: one-frame white flash on the struck vein band (2px inset overlay toggled for a single frame), then 3-4 amber debris squares stepping along a quantised diagonal with `steps(4)`; the debris fade is a two-step hard ramp, never a smooth opacity tween.
- **Smelt completion**: the furnace chip's background steps through four hard levels as the bar timer advances; on completion the chip fires one torch-amber flash frame and a `steps(2)` scale pop (1 to 1.06 to 1). Single focal point: the queue row only.
- **Sale payoff**: the credits chip value swaps in quantised jumps (no interpolated counting), one amber flash frame on the chip, wallet chip is the only moving element.
- **Mine level-up**: XP bar fills in hard steps, then the LV label flashes a one-frame mineral-cyan border and swaps its number. Scanlines stay static; the stage never moves.
