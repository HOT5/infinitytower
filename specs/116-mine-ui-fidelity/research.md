# Phase 0 Research: Mine UI Fidelity (116)

All frozen facts come from `spec.md`; this file records the plan-level decisions
those facts force. Sources checked: `sabrefish/designs/mine-veins.html` (canonical
generator, 728 lines), `mine-veins.pxo`, `mine-veins-cell-index.csv`,
`README-mine-handoff.ru.md`, the vendored `src/ui/components/mine-ore-palettes.json`,
and the shipped 115 code (`VeinField.tsx`, `ForestScene.tsx`, `forestSceneArt.ts`,
`styles.css`, `SteamMvpScreen.tsx`, `src/content/veins.ts`).

## D1. Asset strategy — port the generator's code, export no image assets

- **Decision**: The rendering code is ported from `mine-veins.html` into a new
  repo module `src/ui/components/veinFieldArt.ts`. No PNG sheet export, no PXO
  conversion, no converter script. The PXO, CSV, and HTML stay reference-only.
- **Rationale**: The spec is binding: "graphics stay drawn in code (no external
  vein image assets); the PXO sheet and palettes serve as the exact data
  reference the code must reproduce" (Assumptions; 115 FR-001: "no external
  image assets for veins"). A PNG sheet would add an asset pipeline and violate
  the frozen constraint. Pixel-identity (SC-002/SC-003) is achieved by
  reproducing the exact drawing logic and data, not by shipping pixels.
- **Alternatives considered**: (a) export the PXO to a PNG sprite sheet + index
  JSON — rejected: external vein image asset, banned by the spec, and the game
  never samples sheet coordinates anyway; (b) bake sprites to base64 data URLs —
  rejected: same ban, plus a build step for zero benefit.

## D2. Data sources — vendored JSON covers the catalog; five constant blocks are extracted

- **Decision**: `src/ui/components/mine-ore-palettes.json` (already vendored)
  supplies everything the drawing needs from the designer catalog: per-material
  `tone` + `habit` (paint-catalog profiles), per-mix `roles` with per-role
  `tone`, `layout.scene` (400×250, cell 25, variant `120` rect),
  `screen.pickaxeColors`, `screen.cellFocus` (`#FFE3A2`),
  `fallback.missingMixRoleTone` (`#77756A`). Five authored blocks exist only in
  `mine-veins.html` and are extracted verbatim as TS constants in
  `veinFieldArt.ts`: the 7-color `rock` palette, the 5 `rims` polylines, the 4
  host `shapes` outlines, the `splitStone` polygon set (+ its 9 color tokens),
  and the pickaxe polygon/line/box coordinates (its 4 colors stay in the JSON).
- **Rationale**: Precedent — `forestSceneArt.ts` carries authored scene data as
  TS constants next to the drawing code. Hand-editing the designer-generated
  JSON to add these would desync it from its frozen source. The CSV index
  (column/row/x/y per sprite) is not needed in-repo: the JSON already carries
  those fields and the game draws code, never sampling the sheet.
- **Alternatives considered**: (a) new `mine-vein-art-data.json` — rejected:
  one more file for constants the forest precedent keeps in TS; (b) import the
  CSV — rejected: redundant with the JSON, unused by code-drawn rendering.

## D3. RNG reuse — `seededRng` is the designer's LCG exactly

- **Decision**: Reuse `seededRng` from `forestSceneArt.ts` for the backdrop
  stream (seed 3919) and every sprite stream. The designer's `random()`
  (`state = (state × 1664525 + 1013904223) mod 2³²`, return `state / 2³²`) is
  bit-identical to `seededRng`'s closure. The per-ID FNV-1a seed
  (`seedFor`) is ported; the existing `hashString` in `VeinField.tsx` is the
  same FNV-1a and moves into the art module under the designer's name.
- **Rationale**: Ladder rung 2 (already in this codebase). Determinism (FR-010,
  Constitution IV) is preserved: each draw resets its stream exactly as the
  designer does (`state = 3919` per backdrop bake; `state = seedFor(id)` per
  sprite), so output is call-order independent.
- **Alternatives considered**: porting a second LCG copy — rejected: duplicate
  of an existing identical helper.

## D4. Primitive mismatch — PaintKit's poly/segment are not pixel-exact

- **Decision**: Port the designer's `box`, `polygon` (scanline fill with
  `ceil(x−0.5)` edge rounding), and `line` (1px stepped) verbatim into
  `veinFieldArt.ts`, taking an explicit `CanvasRenderingContext2D` parameter
  (the designer used a module-global `g`). Do not reuse `makePaint`'s
  `poly`/`segment` from `forestSceneArt.ts`.
- **Rationale**: `PaintKit.poly` is an anti-aliased path fill and
  `segment` draws thick tapered quads — neither reproduces the designer's
  integer-scanline pixels, so SC-002/SC-003 pixel-identity would fail.
- **Alternatives considered**: extending PaintKit with scanline modes —
  rejected: the forest scene does not need them; a parallel module keeps the
  frozen forest code untouched.

## D5. Split stone trigger — primary-role data check, not a hardcoded mix ID

- **Decision**: A discovered vein renders the Split stone design when its mix's
  **primary role** maps (case-insensitively) to `chalcopyrite`; all other
  discovered veins render the designer's `mixArt` sprite for that mix ID. In
  current content this covers exactly the `Copper` and `CopperTin` mixes (the
  only two whose primary role is chalcopyrite).
- **Rationale**: Spec FR-005 + US2 Scenario 3 ("discovered Copper vein
  (Chalcopyrite role) → Split stone") require Split stone on the Copper vein,
  while US2 Scenario 2 requires mix sprites for the mixes. The designer's own
  rule is material-keyed (`materialArt('Chalcopyrite') → splitStone.paint()`),
  and the handoff doc records the owner pick as being "for Chalcopyrite". A
  role-data trigger keeps FR-011/Constitution II intact (adding an ore is a
  content entry; a future chalcopyrite-primary ore gets the approved design
  automatically) instead of special-casing mix IDs in rendering code. The
  Split stone sprite is fully deterministic (fixed polygons, no seed).
- **Consequence to confirm with the coordinator**: `CopperTin` also renders
  Split stone under this rule. Strictest-literal Scenario 2 reading would give
  it the `mix:CopperTin` sprite instead; FR-005 ("Chalcopyrite MUST render the
  Split stone design") supports the chosen rule. Flagged in the completion
  report.
- **Alternatives considered**: (a) `mixId === 'Copper'` hardcode — rejected:
  per-ID special case, violates the data-driven principle; (b) any-role
  chalcopyrite trigger — equivalent on current content, but the designer keys
  mix accents on `roles[0]`, so primary is the faithful trigger.

## D6. materialArt is not ported — the game never renders material sprites

- **Decision**: Port only `mixArt`, `splitStone.paint`, `host`, `crystal`,
  `shadeOf`, `seedFor`, the backdrop (`drawRock` + `ribbon` + `stoneFace`), the
  pickaxe drawing, and the primitives. The 6-habit `materialArt` switch stays
  in the reference HTML.
- **Rationale**: Game cells render mix sprites (US2 Scenario 2) or Split stone
  (FR-005); material sprites appear nowhere in the game's render paths. The
  269-entry catalog is still used for ID mapping/validation (FR-012) via the
  JSON. Ponytail rung 1: code that no render path calls does not exist.
  Upgrade path: port `materialArt` if a future spec renders material sprites.
- **Alternatives considered**: porting all 269 sprite painters for
  completeness — rejected: dead code in the shipped bundle.

## D7. Caching — offscreen backdrop (forest precedent) + per-mix sprite cache (designer precedent)

- **Decision**: The 400×250 backdrop is baked once into an offscreen canvas
  (`useRef`, same pattern as `ForestScene`'s `terrainRef`) and blitted each
  frame. Per-mix sprites are cached as `{ idle, mined }` 25×25 canvases in a
  module-level `Map` — `mined` pre-composited as idle + pickaxe exactly like
  the designer's `spriteFor`. Frames stay full redraws (backdrop blit +
  identified-cell sprites + active-cell composite + ring + character), so
  idle↔mining transitions restore exact idle pixels with zero residue
  (FR-008) and respawned cells cannot keep pickaxe residue (edge case).
- **Rationale**: The designer's own scheme (`backdrop` + `spriteCache`); the
  forest scene already proves the offscreen-once pattern in this codebase.
  Cost per frame: one 400×250 blit + ≤120 25×25 blits — trivial at 60 fps.

## D8. Focus ring and layer order — designer geometry, drawn on the single canvas

- **Decision**: Ring = `strokeRect(x + 0.5, y + 0.5, 24, 24)` with
  `strokeStyle = #FFE3A2` (from JSON `screen.cellFocus`), default 1px width —
  the designer's overlay-canvas geometry, drawn on the game's single canvas.
  Draw order per frame: backdrop → identified sprites → active-cell mining
  composite (mined sprite, or bare pickaxe when the active cell is
  undiscovered) → focus ring → game character. The 115 approximation ring
  (`strokeRect(x+1, y+1, 23, 23)`, lineWidth 2) is replaced.
- **Rationale**: The designer's ring lives on an overlay above the field, i.e.
  above the pickaxe; the character is a game-side addition drawn last
  (frozen 115 behavior). An undiscovered active cell gets backdrop + pickaxe
  only — the pickaxe is not an ore sprite, so FR-006 holds.
- **Alternatives considered**: keeping a second overlay canvas element —
  rejected: one canvas suffices; the designer's separate overlay is prototype
  chrome.

## D9. Display contract — copy the forest rule values; move the field into the scene slot

- **Decision**: `.steam-screen .vein-field` adopts the exact declarations of
  `.steam-screen #forest-scene` (`display:block; width:100%; height:auto;
  margin:0 0 12px; background:#202529; border:1px solid var(--border);
  border-radius:8px; image-rendering:pixelated`), and `<VeinField>` moves in
  `SteamMvpScreen.tsx` to directly after the Mine intro `<p className="muted">`,
  before `#vein-counter` — the slot the Forest scene occupies in its panel.
  Native canvas stays 400×250; class name, `role="img"`, and aria-label stay.
- **Rationale**: FR-001 + US1 Scenario 2 ("same framed slot position … after
  the intro text, before the action rows"). Counter, controls, rows, and all
  their behavior (FR-009) are untouched — only the field's DOM position and
  its CSS rule change. The 1280×720 fit-to-window viewport scales the panel;
  `width:100%` + `height:auto` inherits Forest's scaling with no new
  breakpoints (edge case: very narrow windows).
- **Alternatives considered**: keying a shared class/id rule for both scenes —
  rejected: touching the frozen forest rule risks the forest scene; duplicating
  eight declarations in the vein-field rule is the smaller, safer diff.

## D10. Validation placement — ui-layer module load, content layer untouched

- **Decision**: FR-012's load-time guard lives in `veinFieldArt.ts`: at module
  load, every `veinContent` mix ID and every role/material ID (case-insensitive)
  must exist in the vendored catalog; a miss throws with the offending IDs
  listed (same idiom as `src/content/veins.ts`'s
  `throw new Error("vein content invalid: …")`). `veins.ts` is not edited —
  the content layer must not import `ui/` (dependency direction).
- **Rationale**: All 21 mixes + 60 materials already map 1:1 (spec-verified),
  so the throw is a guard, not a live path. `SteamMvpScreen` statically imports
  `VeinField`, so validation runs at app load.