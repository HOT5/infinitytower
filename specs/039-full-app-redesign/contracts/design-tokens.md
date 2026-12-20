# Contract: Design Tokens (Singularity)

Binding record of the frontend-design gate decision (research R2). Consumers:
every section of `index.html`. Implement writes NO unrecorded color, type,
spacing, or geometry decision — anything missing here gets added to this
contract first.

## Color

Mandated exact values (FR-005 — audit-checked by walk): background `#0a0e18`,
accent `#58c4dd`, accent `#9d7bd8`. All other colors are hue-locked
derivations: cyan family ≈ `hsl(191 …)`, violet family ≈ `hsl(262 …)`,
background family ≈ `hsl(210–222 …)` desaturated. **No other saturated hue
exists in the file.**

```css
:root {
  /* base */
  --bg:          #0a0e18;                    /* mandated — page background   */
  --bg-panel:    hsl(222 40% 11%);           /* raised panels / cards        */
  --bg-inset:    hsl(222 40% 8%);            /* wells: ring track, inputs    */
  --line:        hsl(222 30% 22%);           /* hairline borders / dividers  */
  --txt:         hsl(210 30% 88%);           /* primary text                 */
  --txt-mut:     hsl(215 18% 62%);           /* secondary text, units        */
  --txt-dim:     hsl(217 14% 45%);           /* eyebrows, disabled, hints    */

  /* cyan family (hue 191) */
  --cyan:        hsl(191 66% 61%);           /* = #58c4dd — Mine, ring gauge */
  --cyan-bright: hsl(191 72% 74%);           /* Ore/Shop/Market, credits, ▲ */
  --cyan-deep:   hsl(191 58% 48%);           /* Tools/Smelt                  */

  /* violet family (hue 262) */
  --violet:      hsl(262 54% 66%);           /* = #9d7bd8 — Research         */
  --violet-bright: hsl(262 60% 78%);         /* level / XP progression       */

  /* semantics */
  --neg:         hsl(215 15% 55%);           /* ▼ negative delta (desaturated) */
  --scrim:       hsl(222 40% 6% / .72);      /* overlay backdrop              */
}
```

### Per-system accent map (FR-008)

| Surface family | Accent token |
|---|---|
| Mine (core action, ring, shafts) | `--cyan` |
| Ore / Inventory, Shop, Market (economy) | `--cyan-bright` |
| Tools / Equipment, Smelt / Furnace (processing) | `--cyan-deep` |
| Research | `--violet` |
| Progression (level, XP) | `--violet-bright` |

Section roots set `--accent: <token>`; every surface-colored element (active
tab, section title rule, chip border, row hover) consumes `--accent` — never
a raw hue.

## Type (FR-006 — IBM Plex Mono only)

```css
--font: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
```

| Role | Size | Weight | Tracking | Numeric |
|---|---|---|---|---|
| Big counter (strip chips, swing float) | 20–32px | 700 | normal | `tabular-nums` + glow |
| Surface title | 20px | 600 | normal | — |
| Strip value / row value | 16 / 13px | 600 | normal | `tabular-nums` |
| Body / rows | 13px | 400 | normal, lh 1.45 | — |
| Eyebrow / label | 11px | 600 | UPPERCASE, `.08em` | — |
| Thumb-bar label | 9px | 600 | `.04em` | — |

Glow recipe (FR-007): `text-shadow: 0 0 10px <accent @ 45% opacity>` on
counters only; ring fill uses `filter: drop-shadow(0 0 6px var(--cyan))`.
Compact notation for large values (K/M/B… then e-notation) — matches the
app's existing formatter output style.

## Layout constants (FR-011)

| Constant | Value |
|---|---|
| Column | single, `max-width: 600px`, centered, padding 16px |
| Breakpoint | 720px — below: bottom thumb bar; at/above: top tab rail |
| Nav slot | 7 equal slots, icon 20px + label 9px, min-height 56px, min-width ≥ 44px |
| Tab labels | Mine · Ore · Tools · Shop · Market · Smelt · Research (FR-004 order) |
| Card | radius 10px, bg `--bg-panel`, 1px `--line` border |
| Chip | radius 999px, bg `--bg-inset`, 1px `--line` |
| Row | min-height 44px (interactive), gap 8px, dense: value right-aligned tabular |
| Ring gauge | svg 200px phone / 240px desktop; track stroke 10 `--bg-inset`; fill stroke 12 round-cap `--cyan`; start 12 o'clock (`rotate(-90deg)`); readout "Vein NN%" under button |
| Swing button | ≥ 96px circle inside ring, `--cyan` border+glow, label "Swing" |
| Orbit field | concentric circles behind Mine hero only, `--cyan`/`--violet` ≤ 5% opacity |

## Motion

No ambient animation. Swing feedback only: ring `stroke-dashoffset`
transition 200ms ease-out; float text 600ms rise+fade; counter tick
instant. All inside `@media (prefers-reduced-motion: no-preference)`;
reduced-motion users get instant state changes, no float text.

## Accessibility floor

Visible `:focus-visible` outline (`--cyan`, 2px, offset 2px); overlays keep
focus inside while open; `aria-label` on icon-only buttons (gear, close,
tabs); ring gauge exposes `role="img"` + `aria-label="Vein remaining 62%"`
updated on swing; contrast: `--txt` on `--bg` ≥ 7:1, `--txt-mut` ≥ 4.5:1.

## License

IBM Plex Mono is SIL OFL 1.1 — `docs/mocks/039/fonts/OFL.txt` ships the
license text alongside the redistributed base64-inlined fonts (research R3).