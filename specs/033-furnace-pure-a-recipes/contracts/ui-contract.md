# UI Contract: 033 — Furnace Pure-A Recipe Rows

The two recipe-row shapes `FurnaceScreen` must render. Classes are the
contract; exact visual values (sizes, weights, colors beyond the palette
rule) are set by the `/frontend-design` gate within these constraints.

## §1. Flow row (`iconFlow: true` — copper only)

```html
<div class="furn-recipe-row furn-recipe-row--flow">
  <div class="furn-recipe-row__who">           <!-- column: flow over sub-line -->
    <div class="furn-flow">                    <!-- ore → arrow → ingot -->
      <svg class="ore-icon" width="40" height="40" aria-hidden="true">…</svg>
      <span class="furn-flow__arrow" aria-hidden="true">→</span>
      <svg class="ingot-icon" width="40" height="40" aria-hidden="true">…</svg>
    </div>
    <span class="furn-flow__sub">10 Copper → 1 Copper Bar</span>
  </div>
  <span class="furn-recipe-row__duration">…</span>   <!-- unchanged -->
  <span class="furn-recipe-row__held">…</span>        <!-- unchanged -->
  <button class="mkt-row__sell furn-recipe-row__queue …">…</button> <!-- unchanged -->
</div>
```

Rules:

- **FR-001**: exactly one flow line — ore icon, arrow, ingot icon; ore and
  ingot render in the same size box (40px, matching every row's `OreIcon`).
- **FR-002**: no `.furn-recipe-row__name` element on the flow row.
- **FR-003**: `.furn-flow__sub` carries the same conversion string the
  classic `__detail` line builds (`formatInt(inputQty) {ore} →
  formatInt(outputQty) {bar}`), in small muted text.
- **FR-006**: ingot art — 3D look (perspective top face + specular
  highlight), colors drawn from `ORE_COLORS.copper` only
  (`#fdba74` / `#fb923c` / `#c2410c`), geometry adapted from mockup v5.
- **FR-010 / a11y**: the arrow and both icons are `aria-hidden`; the action
  button keeps `aria-label` `Queue Copper` (enabled) or
  `Copper: <reason>` (disabled) — recipe identity survives the removed title.
- **FR-004**: `__duration`, `__held` and the button JSX are the shared,
  unchanged right cluster — identical classes, order and states (orange
  Queue / disabled reason) as today.

## §2. Classic row (all other recipes — iron included)

Unchanged shape: `__who` = `OreIcon` + column(`__name`, `__detail`), then the
same right cluster. Only the `__name` text differs (bare ore name). No
`.furn-flow*` elements appear on classic rows (FR-007/FR-008).

## §3. CSS additions (styles.css)

- `.furn-recipe-row--flow .furn-recipe-row__who` — column layout
  (`flex-direction: column; align-items: flex-start;` small gap).
- `.furn-flow` — centered flex row, small gap between the three items.
- `.furn-flow__arrow` — big, bold, copper-toned glyph (mockup v5: ~22px/800;
  gate confirms).
- `.furn-flow__sub` — small muted text (mockup v5: ~12px `--mut`).
- `.ingot-icon` — `display: block` (match `.ore-icon`).
- The `.furn-recipe-row` grid template stays as-is (first column already
  absorbs the wider flow block via `minmax(0, 1.6fr)`; right-cluster columns
  keep alignment across rows — the existing comment's rationale still holds).
  If the gate finds overflow on the standard viewport, adjust only inside
  these rules (spec edge case: no overlap/wrap at 1280×720).

## §4. Out of contract (must not change)

- Queue-section rows (text conversion stays), header, unlock gating,
  `queueBatch` behavior, Market/Inventory screens.