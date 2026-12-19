# UI Contract: 033 — Furnace Pure-A Recipe Rows (V2 "Pipeline strip")

The two recipe-row shapes `FurnaceScreen` must render. Classes are the
contract; exact visual values (sizes, weights, colors beyond the palette
rule) are set by the `/frontend-design` gate within these constraints.

**Revision (2026-12-19)**: owner rejected attempts 1–2 and approved variant
V2 "Pipeline strip" from `recipe-row-variants.html`. The row is a single
flex line — the craft-track column, the sheen animation, the held/needed
counter and the 176px reason column are deleted. The `/frontend-design` gate
record: zero new hex values — arrow stroke = `--txt` (mockup `#e8ecf3` ≈ the
token, via `currentColor`); cost chip reuses the old chip idiom
(`--mut` text on `--surf`/`--edge`, 11px, 99px radius); the running strip is
the app's melt-bar identity (`--ember` → `--gold` gradient) instead of the
mockup's flat accent; dimmed Queue = existing `mkt-row__sell--no`. Deliberate
deviations from the mockup: full ore name in the chip ("10 Copper" — no
abbreviation field exists in content) and the app's 8×10 row padding idiom.

## §1. Flow row (`iconFlow: true` — copper only)

```html
<div class="furn-recipe-row furn-recipe-row--flow [furn-recipe-row--run] [furn-recipe-row--short]">
  <div class="furn-recipe-row__who">           <!-- ONE line: flow → title → cost chip -->
    <div class="furn-flow">                    <!-- ore → arrow → ingot, 16px gaps -->
      <svg class="ore-icon" width="40" height="40" aria-hidden="true">…</svg>
      <svg class="furn-flow__arrow" width="22" height="22" aria-hidden="true">…</svg>
      <svg class="ingot-icon" width="40" height="40" aria-hidden="true">…</svg>
    </div>
    <span class="furn-recipe-row__name furn-flow__name">Copper Bar</span>
    <span class="furn-recipe-row__cost">10 Copper</span>
  </div>
  <span class="furn-recipe-row__duration">…</span>   <!-- unchanged -->
  <button class="mkt-row__sell furn-recipe-row__queue …">Queue</button>
</div>
```

Rules:

- **FR-001**: exactly one flow line — ore icon, bold chunky arrow (SVG,
  stroke-width 3, round caps), ingot icon; ore and ingot render in the same
  size box (40px, matching every row's `OreIcon`); 16px breathing gaps.
- **FR-002 (V2)**: the row is a single line — icon flow, product title and
  cost chip share one row. No stacked title block, no `.furn-flow__sub`
  conversion sub-line (the element is deleted).
- **FR-003 (V2)**: `.furn-recipe-row__cost` carries the batch cost —
  `formatInt(inputQty) {ore displayName}` ("10 Copper") — in the chip idiom.
- **FR-004 (V2)**: the right cluster is timer + button only. No
  `.furn-recipe-row__held` counter, no `.furn-recipe-row__track` strip
  anywhere. The Queue button label is always "Queue"; when disabled it wears
  `mkt-row__sell--no` (dimmed) and the reason (`Need N more X` / `Queue full`)
  lives in its `title` tooltip + `aria-label`.
- **Running underline**: the row wears `furn-recipe-row--run` while its next
  batch is smelting; `.furn-recipe-row--run .furn-recipe-row__name::after`
  draws the static accent strip (62% width, 2px, ember→gold) under the title.
  No animation — idle rows carry nothing.
- **Shortage**: the row wears `furn-recipe-row--short` when held < input;
  `.furn-recipe-row--short .ore-icon` desaturates the ore icon (drop-shadow
  idiom preserved). Queue-full does NOT desaturate the icon (button dims only).
- **FR-006**: ingot art — 3D look (perspective top face + specular
  highlight), colors drawn from `ORE_COLORS.copper` only
  (`#fdba74` / `#fb923c` / `#c2410c`), geometry adapted from mockup v5.
- **FR-010 / a11y**: the arrow and both icons are `aria-hidden`; the action
  button keeps `aria-label` `Queue Copper` (enabled) or
  `Copper: <reason>` (disabled) — recipe identity survives the icon-only row.

## §2. Classic row (all other recipes — iron included)

Layout unchanged: `__who` = `OreIcon` + column(`__name`, `__detail`), then
the same right cluster (timer + Queue button). Only the `__name` text differs
(bare ore name). No `.furn-flow*` elements appear on classic rows
(FR-007/FR-008); no cost chip (the `__detail` line already carries the cost).
Row-wide V2 rules still apply: no track/sheen/held counter, running
underline under `__name`, dimmed Queue + desaturated ore icon on shortage.

## §3. CSS additions (styles.css)

- `.furn-recipe-row` — `display: flex; gap: 16px` (the grid template and the
  176px reason column are gone); `__who` = `flex: 1 1 auto; min-width: 0`,
  gap 16px.
- `.furn-recipe-row__name` — `display: inline-block; position: relative;
  padding-bottom: 4px` (the underline zone is reserved always — the strip
  never shifts layout; inline-block keeps the 62% width relative to the
  title text, not the detail line).
- `.furn-recipe-row__cost` — chip idiom (11px `--mut`, `--surf` bg, `--edge`
  border, 99px radius, `nowrap`).
- `.furn-recipe-row--run .furn-recipe-row__name::after` — static 2px strip,
  `width: 62%`, `linear-gradient(90deg, var(--ember), var(--gold))`.
- `.furn-recipe-row--short .ore-icon` — `filter: saturate(0.15)` composed
  with the existing drop-shadow.
- `.furn-flow` — centered flex row, **16px** gap, `flex-shrink: 0`.
- `.furn-flow__arrow` — 22×22 SVG, `color: var(--txt)` (stroke =
  currentColor), `display: block`.
- `.ingot-icon` — `display: block` (match `.ore-icon`).
- Deleted: `.furn-recipe-row__held`, `.furn-recipe-row__track*`,
  `@keyframes furn-track-sheen`, `.furn-flow__sub`, the
  `--flow .furn-recipe-row__who` column override.
- Edge case (spec): no overlap/wrap at 1280×720 — the copper who block
  (~320px) + right cluster (~130px) fit the standard viewport with room.

## §4. Out of contract (must not change)

- Queue-section rows (text conversion + progress bars stay), header, unlock
  gating, `queueBatch` behavior, Market/Inventory screens.