# Direction C token plan: ORBITAL SURVEY (bright cosmic survey)

Built with the frontend-design skill process: plan first, self-critique against the known AI-design defaults and the current Charcoal Forge baseline, then build. This file is binding for `docs/mocks/038/orbital-survey/index.html`.

## Identity

Name: ORBITAL SURVEY. Subject: the mine as a survey mission: shafts are orbits around the planet, every panel is an instrument with a reticle, the loop is a trajectory. Audience: the owner reviewing design directions. Job of the page: make progression feel like climbing an orbital survey chart, from surface orbits to deep-space claims.

## Colour tokens (6 named hex)

| Token | Hex | Role |
| ----- | --- | ---- |
| starlight | #F4F7FB | cool white stage background with a faint starfield |
| void-navy | #0E1830 | text, deep-space panels, orbit rings |
| nebula-violet | #6C5CE7 | primary accent: active instruments, research, links |
| ion-cyan | #0FB5CE | secondary accent: ore, market, progress traces |
| lunar-slate | #64748B | muted text, secondary labels |
| nova-red | #E5484D | danger only: reset, worn tools |

A light, airy palette with two cool accents; no warm cream, no gold.

## Typography (3 roles)

- Display: "Unbounded" (rounded geometric), 600-700 weight: direction name, screen titles, big numerals.
- Body: "Manrope" 15/1.6.
- Utility: "Manrope" 11px uppercase, letter-spacing 0.12em, tabular numerals for data.
- Fallback stack: system rounded/geometric sans so the page degrades offline.

## Layout concept

One sentence: a mission-control survey chart: a full-bleed starfield stage carries floating rounded instrument panels with reticle corner marks, navigation is a trajectory bar whose dots are the loop steps, and the shaft selector is concentric orbit rings.

```text
+--------------------------------------------------------------+
|  .  *     ORBITAL SURVEY        [cr 1,240] [RP 30]      .  *  |
|     *        .   MINE/INV/EQP/SHOP/MKT/FURN/RES  (trajectory) |
|  .    +---------------------------------+      .             |
| *     |  ORBIT RINGS (shafts)           |  *     .          |
|   .   |   (o) Surface  (o) Iron  (o) Gold|     +----------+  |
|  .    |    \___ rings widen with tier    |  .  | PANEL    +  |
|       +---------------------------------+     | reticle  |  |
|  *     +---------------------------------+     | corners  |  |
| .      |  VEIN TRACE: dither-free smooth |     +----------+  |
|        |  survey readout, XP trajectory  |   .        *      |
+--------------------------------------------------------------+
```

Screen switching: hash navigation; the trajectory bar lights the active dot and draws the connecting arc in ion-cyan.

## Signature element

Concentric orbit-ring shaft selector: tier-grouped shafts are orbital shells around a small planet glyph; the active shell glows violet, locked shells show their unlock cost as a dashed trajectory segment. Combined with reticle crosshair corner marks on every active instrument panel, the mine screen reads as a survey chart, not a menu.

## Motion (seed; formal effects note comes in US3)

Swing: a cyan trace arc shoots from the planet to the active orbit and back, panel reticle spins 90 degrees. XP: trajectory dot slides along the bar. Smelt: soft glow pulse on the furnace panel. Starfield drifts very slowly (one CSS animation, 120s loop). All CSS keyframes, no `Math.random()` in motion (star positions are authored constants); `prefers-reduced-motion` freezes the drift and arcs.

## Self-critique (required before build)

Checked against the three known AI-design defaults:

1. Cream + serif + terracotta: no. Cool white starfield stage, geometric display type, violet/cyan accents.
2. Near-black + single acid accent: no, except the void-navy panels; the stage is light and carries two cool accents plus slate.
3. Broadsheet hairlines: no. Rounded 14px panels, soft shadows, generous air: the opposite of dense hairline columns. Risk noted: a light cosmic theme with a starfield can drift toward "AI space app". Mitigation: the orbital-ring selector and reticle marks are subject-specific survey devices tied to tier-grouped shafts; the starfield stays faint (authored dots, low opacity) and the type is a distinctive rounded geometric face, not a stock grotesk.

Checked against the current Charcoal Forge baseline (SC-004): current is dark warm charcoal + gold/ember, handwritten display, smooth 8px radii with dense panels. ORBITAL SURVEY is light cool starlight + violet/cyan, rounded geometric display, airy floating panels. Distinct on palette family, typeface role, layout skeleton (orbit-chart stage vs top-bar pill nav), and brand (ringed-planet mark vs curved pickaxe glyph).

Independence note (T006): dark-vs-light separates PICKEL; against IRONWORKS (also light) the hue families (violet/cyan vs navy/yellow/teal), type (rounded geometric vs condensed signage), layout skeleton (floating orbit chart vs dense bolted plate grid), and brand all differ.

## Ceiling note

Deliberate ceiling: single-file static mock with hash navigation only; orbits are static SVG rings with fixed states, not live game data. If this direction is picked for the real app, navigation and state move into the app shell.
## Logo concept (T014, fast track)

**"Survey orbit"**: a nebula-violet core planet with an ion-cyan comet dot riding an elliptical trajectory ring tilted -24 degrees. The shafts become orbital shells, so the brand mark is the survey chart itself: core, ring, one bright body. Three shapes, no tool imagery at all.

- `symbol.svg`: viewBox 0 0 256 256, ellipse stroke 10, core circle r40, comet dot r13 positioned by exact ring math (parametric angle -40 deg, rotated -24). Audit: 98/100, dot coordinates computed, never hand-waved.
- `lockup.svg`: symbol at 0.586 scale left, "ORBITAL SURVEY" as a rounded monoline wordmark in void-navy #0E1830, stroke 14, round caps and joins; diagonals snapped to 60/75 degree families (R leg 60, A and V 74.8, Y 60 exact). Audit: 98/100. Extra-wide ratio 4.9:1; a stacked variant is a ponytail ceiling, add it only if the wordmark ever needs a narrow slot.
- 16px test: ring plus core plus dot survives as three separated shapes; one-colour test: single violet fill keeps the orbit readable.

## Brand distinction (T015)

Against the current Infinity Miner brand (smooth curved pickaxe glyph, charcoal plus gold/ember): this direction drops the tool entirely for an orbit metaphor and runs bright starlight instead of dark charcoal. Against PICKEL: cosmic rounded geometry versus bitmap squares, violet/cyan versus amber/cyan, monoline strokes versus solid blocks. Against IRONWORKS: airy floating panels versus dense bolted cards, rounded joins versus square miter joins, no yellow anywhere. At 16px: A is a blocky silhouette, B is a solid hex plate, C is a thin ring with a dot.

## Motion effects notes (T018, pixelfx vocabulary)

Cosmic motion stays gentle but never aimless: one focal point per moment, fast-in/slow-out cubic-bezier(0.2, 0, 0, 1), no `Math.random()` (the starfield dot positions are authored and frozen), everything under `prefers-reduced-motion: no-preference` (reduced motion gets instant state swaps).

- **Swing hit**: the active panel's reticle corner marks pulse opacity once (0.9 to 1 to 0.9 over 160ms), and the comet dot on the orbit ring advances one fixed arc step. Only the mine panel reacts.
- **Smelt completion**: the queue meter fills with fast-in/slow-out over 200ms, then a single ion-cyan ring ripple expands once from the bar chip (scale plus fade, no loop, no echo).
- **Sale payoff**: the wallet pill number swaps and its shadow bloom flares once and decays over 240ms. The pill is the only moving element; panels never float.
- **Mine level-up**: the orbit-ring dot steps outward one shell radius with a 180ms ease, and the trajectory wire dash offsets by one dash period. The starfield never moves.
