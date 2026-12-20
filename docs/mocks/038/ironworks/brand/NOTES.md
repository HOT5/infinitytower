# Direction B token plan: IRONWORKS (industrial machine-room)

Built with the frontend-design skill process: plan first, self-critique against the known AI-design defaults and the current Charcoal Forge baseline, then build. This file is binding for `docs/mocks/038/ironworks/index.html`.

## Identity

Name: IRONWORKS. Subject: the mine as a factory floor: machine signage, instrument panels, safety markings. Audience: the owner reviewing design directions. Job of the page: make the mining loop read as running heavy machinery, every panel an instrument you operate.

## Colour tokens (6 named hex)

| Token | Hex | Role |
| ----- | --- | ---- |
| zinc-paper | #E8EAED | cool light-gray stage background |
| steel-ink | #202A33 | text, plate borders, structure |
| blueprint-navy | #173A5E | headers, nav strip, structural panels |
| safety-yellow | #F2C230 | hazard accent: active states, warnings, primary buttons |
| machine-teal | #17858B | secondary accent: ore, progress, links |
| alert-red | #D2494A | danger only: reset, worn tools |

The palette is cool light industrial, three accents, no warm cream anywhere.

## Typography (3 roles)

- Display: "Big Shoulders Display" (condensed signage), uppercase, heavy weights: plate headers, big numerals.
- Body: "Public Sans" 15/1.55.
- Utility: "Public Sans" 11px uppercase, letter-spacing 0.1em, on navy strips and engraved plate labels.
- Fallback stack: system sans/condensed so the page degrades offline.

## Layout concept

One sentence: a factory signage board: a bolted navy header plate carries the brand and a horizontal switchboard strip of toggle-tab screens; content is a dense grid of instrument cards with engraved nameplates.

```text
+--------------------------------------------------------------+
| [IRONWORKS plate]   [MINE][INV][EQP][SHOP][MKT][FURN][RES]    |
|  strip lights: ●ops ●market ●furnace        [cr 1,240][RP 30] |
+--------------------------------------------------------------+
| +------------------+ +------------------+ +------------------+
| | SHAFT SELECTOR   | | FURNACE GAUGES   | | MARKET TICKER    |
| | [Surface] (on)   | | ( dial )( dial ) | | row row row      |
| | [Iron]  (75 cr)  | | heat  queue 1/1  | | bar row          |
| | [Gold]  (2500 cr)| +------------------+ +------------------+
| +------------------+ +------------------+ +------------------+
| | SWING CONTROL: chunky lever button + durability gauge      |
| +------------------------------------------------------------+
```

Screen switching: hash navigation; the switchboard tab lights a yellow status lamp when active.

## Signature element

Gauge cluster: round SVG dial gauges (arc scale, tick marks, needle) for pickaxe durability, furnace heat, and market momentum; needles tick in discrete steps. Every card is a bolted plate: 2px steel border, corner bolt dots, engraved uppercase nameplate, small 4px radius.

## Motion (seed; formal effects note comes in US3)

Swing: lever button depresses, gauge needle jumps, one status lamp blinks. Furnace progress: needle sweeps with the queue bar. Market: ticker numbers flip. All CSS keyframes/transitions, no `Math.random()` in motion; `prefers-reduced-motion` freezes needles.

## Self-critique (required before build)

Checked against the three known AI-design defaults:

1. Cream + serif + terracotta: no. The background is cool zinc gray, type is condensed signage sans, accents are yellow/navy/teal.
2. Near-black + single acid accent: no. Light stage, three accents, industrial vocabulary.
3. Broadsheet hairlines: no. Heavy 2px borders, bolted plates, signage lamps: the opposite of hairline density. Risk noted: a dense grid of cards can read as generic dashboard. Mitigation: the gauge cluster, engraved nameplates, and switchboard lamps are subject-specific machine-room devices; cards vary in span like a real control panel instead of an even grid.

Checked against the current Charcoal Forge baseline (SC-004): current is dark warm charcoal + gold/ember, smooth radii, handwritten display. IRONWORKS is light cool zinc + navy/yellow/teal, condensed signage type, bolted plates. Distinct on palette family, typeface role, layout skeleton (dense plate grid + horizontal switchboard vs top-bar pill nav), and brand (hex-and-pickaxe mark vs curved pickaxe glyph).

Independence note (T006): light vs PICKEL's dark; industrial signage vs cosmic geometric for ORBITAL SURVEY (both light, but hue families, type, layout skeleton, and brand all differ).

## Ceiling note

Deliberate ceiling: single-file static mock with hash navigation only; gauges are static SVG needles at fixed angles, not live data. If this direction is picked for the real app, navigation and state move into the app shell.
## Logo concept (T013, fast track)

**"Bolt plate"**: a flat-top hex bolt head in blueprint-navy #173A5E carrying a safety-yellow #F2C230 pickaxe: horizontal blade band, two hooked end squares, and a diagonal handle stroke. The hex is the machine-room fastener every shaft is built from; the yellow pickaxe inside reads as stamped steel.

- `symbol.svg`: viewBox 0 0 256 256, exact 60-degree hexagon vertices, 2 colours, 24 anchors. Audit: 99/100. The handle is a stroke-based element; the master keeps it as a stroke for crisp small-size rendering.
- `lockup.svg`: symbol at 0.625 scale left, "IRONWORKS" as a square condensed signage wordmark in navy, stroke 16, miter joins, R leg snapped to 75 degrees. Audit: 99/100.
- 16px test: hex plate plus bold yellow bar reads as one solid shape; one-colour test: single navy fill keeps the hex silhouette.

## Brand distinction (T015)

Against the current Infinity Miner brand (smooth curved pickaxe glyph, charcoal plus gold/ember): this mark inverts the light/dark relationship (light zinc stage, navy plate) and swaps the curved tool for a rectilinear fastener. Against PICKEL: hexagon and stroke geometry versus pixel squares, navy/yellow versus amber/cyan, signage caps versus bitmap block letters. Against ORBITAL SURVEY: industrial hardware versus cosmic orbits, square joins versus rounded monoline. At 16px: A is a blocky silhouette, B is a solid hex plate, C is a thin ring plus dot.

## Motion effects notes (T017, pixelfx vocabulary)

The machine room moves discretely: needles tick, lamps blink, meters step. No continuous tweens, no `Math.random()`, everything under `prefers-reduced-motion: no-preference` (with reduced motion, values simply swap).

- **Swing hit**: the durability gauge needle advances one discrete tick (rotate jumps by the step angle, `steps(1)` per tick), and the vein status lamp blinks once. Focal point: the swing console card only.
- **Smelt completion**: the heat gauge needle steps up, the queue row's nameplate highlight flashes one frame, then the row swaps. Meters fill in four hard steps, never smoothly.
- **Sale payoff**: the totals column in the exchange table updates in discrete value jumps and the "next re-roll" lamp toggles. No animated counters.
- **Mine level-up**: the level gauge needle steps and the XP strip fills in hard steps; the header plate stays bolted still.
