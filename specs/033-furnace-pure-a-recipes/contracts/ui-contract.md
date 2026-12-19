# UI Contract: 033 — Furnace Pure-A Recipe Rows (V2 "Pipeline strip", round 4)

The recipe-row shape `FurnaceScreen` must render. Classes are the contract;
exact visual values (sizes, weights, colors beyond the palette rule) are set
by the `/frontend-design` gate within these constraints.

**Revision 3 (2026-12-19)**: owner rejected attempts 1–2 and approved variant
V2 "Pipeline strip" from `recipe-row-variants.html`. The row is a single
flex line — the craft-track column, the sheen animation, the held/needed
counter and the 176px reason column are deleted. Gate record: zero new hex
values — arrow stroke = `--txt` (mockup `#e8ecf3` ≈ the token, via
`currentColor`); cost chip reuses the old chip idiom (`--mut` text on
`--surf`/`--edge`, 11px, 99px radius); dimmed pill = existing
`mkt-row__sell--no`. Deliberate deviations from the mockup: full ore name in
the chip ("10 Copper" — no abbreviation field exists in content) and the
app's 8×10 row padding idiom.

**Revision 4 (2026-12-19, owner review round 4)**: four changes, one pass —
(1) the running underline is deleted entirely: the row carries NO progress
expression, idle or running; (2) the flow arrow grows 22×22/stroke-3 →
28×28/stroke-3.5, longer shaft; (3) every smelting recipe is a flow row —
`iconFlow: true` on all 9 entries, `IngotIcon` tints the shared 3D geometry
from the 027 `ORE_COLORS` trio per ore; (4) the action button becomes an
icon-only smelt glyph with "Smelt …" accessible naming. Gate record for 4:
the flame glyph is a single `currentColor` path (14×14, 16-viewBox) so it
inherits the pill's text colour — dark ink on gold when enabled, `--mut` on
the dimmed `--no` state — no new hex; ingot tints are the curated 027
palettes only (iron rust `#b45309` body, magnetite zinc, cassiterite slate,
cinnabar/sulfur/ruby/gold/redstone families).

## §1. Flow row (`iconFlow: true` — all 9 smelting recipes)

```html
<div class="furn-recipe-row furn-recipe-row--flow [furn-recipe-row--short]">
  <div class="furn-recipe-row__who">           <!-- ONE line: flow → title → cost chip -->
    <div class="furn-flow">                    <!-- ore → arrow → ingot, 16px gaps -->
      <svg class="ore-icon" width="40" height="40" aria-hidden="true">…</svg>
      <svg class="furn-flow__arrow" width="28" height="28" aria-hidden="true">…</svg>
      <svg class="ingot-icon" width="40" height="40" aria-hidden="true">…</svg>
    </div>
    <span class="furn-recipe-row__name furn-flow__name">Copper Bar</span>
    <span class="furn-recipe-row__cost">10 Copper</span>
  </div>
  <span class="furn-recipe-row__duration">…</span>   <!-- unchanged -->
  <button class="mkt-row__sell furn-recipe-row__queue …"><!-- smelt glyph, icon-only -->
    <svg class="furn-recipe-row__queue-glyph" width="14" height="14" aria-hidden="true">…</svg>
  </button>
</div>
```

Rules:

- **FR-001 (round 4)**: exactly one flow line on EVERY row — ore icon, bold
  chunky arrow (SVG, 28×28, stroke-width 3.5, round caps, `--txt`), ingot
  icon; ore and ingot render in the same size box (40px); 16px breathing
  gaps. The ingot is tinted from the ore's 027 `ORE_COLORS` trio; unknown
  bar ids render nothing (seam).
- **FR-002 (round 4)**: the row is a single line — icon flow, product title
  (bar display name, e.g. "Copper Bar"), and cost chip share one row. No
  stacked title block, no `.furn-flow__sub` sub-line (deleted), no classic
  layout for any current entry.
- **FR-003**: `.furn-recipe-row__cost` carries the batch cost —
  `formatInt(inputQty) {ore displayName}` ("10 Copper") — in the chip idiom.
- **FR-004 (round 4)**: the right cluster is timer + button only. No
  `.furn-recipe-row__held` counter, no `.furn-recipe-row__track` strip, no
  `.furn-recipe-row--run` class and no title underline — the row carries no
  progress expression at all; batch progress lives in the queue rows.
- **Action button (round 4, item 41 e558)**: icon-only smelt glyph (flame,
  `currentColor`). The visible label never says "Queue"; the accessible name
  is `Smelt <recipe>` (enabled) or `Smelt <recipe>: <reason>` (disabled),
  the tooltip keeps the bare reason. A shortage dims the pill
  (`mkt-row__sell--no`) — the label is the glyph in every state, so rows
  stay width-aligned. The queue panel's own head (Queue eyebrow + chip) is
  a separate element, untouched.
- **Shortage**: the row wears `furn-recipe-row--short` when held < input;
  `.furn-recipe-row--short .ore-icon` desaturates the ore icon (drop-shadow
  idiom preserved). Queue-full does NOT desaturate the icon (pill dims only).
- **FR-006 (round 4)**: ingot art — 3D look (perspective top face + specular
  highlight), one shared geometry for all nine metals, colors drawn from the
  ore's `ORE_COLORS` trio only.
- **FR-010 / a11y**: the arrow, ingot and glyph are `aria-hidden`; the
  button's `aria-label` carries the recipe identity and state (see above).
- **Gating**: research-locked recipes (gold/redstone) stay hidden until
  researched; the flow row applies once a row is shown.

## §2. Classic row (dormant seam — no current entry uses it)

The `iconFlow`-absent shape survives in code as the data seam (Principle II):
`__who` = `OreIcon` + column(`__name`, `__detail`), same right cluster. No
content entry sets it absent today; adding one is a data edit, not a code
edit.

## §3. CSS (styles.css)

- `.furn-recipe-row` — `display: flex; gap: 16px` (no grid, no reserved
  columns); `__who` = `flex: 1 1 auto; min-width: 0`, gap 16px.
- `.furn-recipe-row__name` — the established `display: block` token; no
  reserved underline zone (round 4 deleted the strip and its padding).
- `.furn-recipe-row__cost` — chip idiom (11px `--mut`, `--surf` bg, `--edge`
  border, 99px radius, `nowrap`).
- `.furn-recipe-row__queue` — `inline-flex; align-items: center` (icon-only
  pill; the glyph inherits the button's text colour).
- `.furn-recipe-row--short .ore-icon` — `filter: saturate(0.15)` composed
  with the existing drop-shadow.
- `.furn-flow` — centered flex row, **16px** gap, `flex-shrink: 0`.
- `.furn-flow__arrow` — 28×28 SVG (attrs in TSX), `color: var(--txt)`
  (stroke = currentColor), `display: block`.
- `.ingot-icon` — `display: block` (match `.ore-icon`); fill tints come from
  `ORE_COLORS`, not CSS.
- Deleted: `.furn-recipe-row__held`, `.furn-recipe-row__track*`,
  `@keyframes furn-track-sheen`, `.furn-flow__sub`,
  `.furn-recipe-row--run .furn-recipe-row__name::after` (round 4), the
  `--flow .furn-recipe-row__who` column override.
- Edge case (spec): no overlap/wrap at 1280×720 — the widest flow block
  (~140px with the 28px arrow) + title + chip + right cluster fit the
  standard viewport with room.

## §4. Out of contract (must not change)

- Queue-section rows (text conversion + progress bars + Queue head), header,
  unlock gating, `queueBatch` behavior, Market/Inventory screens.