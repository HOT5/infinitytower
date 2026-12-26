# Display Contract: Mine Field (116)

The contract the implementation must satisfy. This feature has no external
API; the binding contracts are the DOM/CSS display contract and the canvas
render contract below.

## 1. Display contract (FR-001, US1)

`<canvas class="vein-field">` inside `.steam-screen #mine`, styled by
`.steam-screen .vein-field` with exactly the Forest scene's treatment —
the same declarations as `.steam-screen #forest-scene`:

```css
.steam-screen .vein-field { display: block; width: 100%; height: auto; margin: 0 0 12px; background: #202529; border: 1px solid var(--border); border-radius: 8px; image-rendering: pixelated; }
```

DOM slot (US1 Scenario 2): directly after the Mine intro
`<p className="muted">`, before `<p id="vein-counter">` — the position the
Forest scene occupies relative to its intro text. `#vein-counter`,
`#mine-controls`, `#vein-list` and all their behavior keep their 115 markup
and logic (FR-009); only the field's position and CSS rule change.

Canvas attributes kept from 115: `width={400} height={250}`, `role="img"`,
the existing aria-label template, `className="vein-field"`.

## 2. Geometry contract (FR-002)

- Native canvas: 400×250 (unchanged from 115 and from the designer's field).
- Cells: 25×25. Active grid: variant `120` — 15 cols × 8 rows, pixel rect
  `[0,25,375,200]`; cell origin for grid index `i`:
  `x = (i % 15) * 25`, `y = 25 + floor(i / 15) * 25`.
- Margin around the grid (top row band y<25, right column band x≥375) shows
  bare slate backdrop.
- All geometry values are read from the vendored palette JSON
  (`layout.scene`), not hardcoded.

## 3. Render contract (FR-003…FR-008, FR-010)

Per frame, draw order on the single canvas:

1. **Backdrop** — blit of the baked 400×250 offscreen image. The bake
   reproduces the designer's `drawRock()` exactly: base fill `ROCK[2]`;
   5 `RIMS` polylines as `stoneFace` layered faces; lamp glow at (348,84)
   over rows 27–142 (`strength = max(0, 4 − floor(hypot((x−348)×0.95,
   (y−84)×1.15)/17))`, RGB shift `+5s/+2s/−2s`); 1640 seeded speckle
   polygons with lit-speckle colors `#596268 #646e73 #758184` inside the
   lamp radius. Stream: LCG seed 3919 (`seededRng(3919)`).
2. **Ore sprites** — for each `identified` cell: blit its cached 25×25
   `idle` sprite at the cell origin. Sprite = Split stone design when the
   mix's primary role maps to `chalcopyrite` (FR-005); otherwise the
   designer's `mixArt` output for `mix:<id>` (FR-004): host outline from
   `HOST_SHAPES` (seeded), four role-tone ore layers with seeded
   bend/dip/mirror variation, primary-habit accent (crown/cubes/bands/
   pocket/nugget), 6 seeded glint specks, neutral tone `#77756A` for an
   unmapped role. Stream: `seededRng(seedFor("mix:" + id))`, FNV-1a.
3. **Mining composite** — the active cell (character's cell) additionally
   carries the designer's pickaxe (25×25, colors from
   `screen.pickaxeColors`: `#17222C #EDB879 #EFFBFF #FFFFFF` at the
   designer's exact coordinates), composited over the idle sprite — or over
   bare backdrop when the active cell is undiscovered (FR-006, FR-007).
4. **Focus ring** — `strokeRect(x + 0.5, y + 0.5, 24, 24)`,
   `strokeStyle` = `screen.cellFocus` (`#FFE3A2`), default 1px width, at the
   active cell (FR-007).
5. **Character** — the frozen 115 game-side character sprite at the
   interpolated walk position, drawn last, over everything (edge case:
   draws on top without altering backdrop/sprite pixels).

State semantics (FR-008): full redraw every frame; the mining state is the
pre-composited `mined` cache entry, the idle state the bare `idle` entry —
toggling back restores exact idle pixels, and depleted/respawned cells can
show no residue.

Determinism (FR-010): every pixel derives from the seeds above; no
unseeded randomness anywhere in the art module.

## 4. Data contract (FR-011, FR-012)

- Tones, habits, role orders, colors, and layout come from the vendored
  catalog JSON and the extracted constants (research D2) — adding a game ore
  is a content entry plus its catalog entry, never an edit to the render
  code.
- Load-time guard: unmapped mix/material IDs throw at module load, listing
  the offenders (data-model validation rules).

## 5. Frozen-out contract

No diff permitted under: the vein engine (generation, layers, roles,
identification threshold, tier gating, respawn), save schema v22, the
discover-walk flow and 240ms interpolation, reduced-motion snapping, the
counter/controls/rows behavior, and the steam economy (FR-009, SC-004).