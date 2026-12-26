# Phase 1 Data Model: Mine UI Fidelity (116)

No state-shape changes: the save schema (v22) and the vein engine are frozen.
Everything below is render-side data — read-only inputs to the canvas module.

## Entities

### VeinCell (existing, `src/engine/model.ts` — unchanged)

Render inputs: grid position (index in the 15×8 layout), `identified` flag,
`mixId`. `layerIndex` remains engine state but is no longer a render input:
the exact sprite is per-mix (US2 Scenario 2), and 115's per-layer color
lookup (`VEIN_LAYER_ROLE_KEYS` + `oreColorsFor`) is deleted with the
approximation code.

### Atlas catalog entry (vendored, `src/ui/components/mine-ore-palettes.json`)

269 sprites keyed `type:id` (`mix:<id>` / `material:<id>`). Fields the port
consumes:

| Field | Used for |
|---|---|
| `sprites[].type` / `.id` | mix/material lookup maps (case-insensitive) |
| `sprites[].roles.{primary,secondary,inBetween,sporadic}.tone` | `mixArt` role tones (order: primary→sporadic) |
| `sprites[].habit` (material) | mix habit accent (`mixArt` switch on primary role's habit) |
| `layout.scene.{width,height,cell}` + `.variants["120"]` | canvas 400×250, cell 25, grid rect `[0,25,375,200]` |
| `screen.pickaxeColors` | pickaxe silhouette/handle/metal/glint |
| `screen.cellFocus` | focus ring `#FFE3A2` |
| `fallback.missingMixRoleTone` | designer neutral fallback `#77756A` |

`screen.slatePixels` / `gridRGBA` / `cssHexColors` are histogram/reference
data — the port uses the extracted constants (below) instead.

### Extracted art constants (new, TS in `src/ui/components/veinFieldArt.ts`)

Verbatim copies from `mine-veins.html` (reference-only source):

| Constant | Content | Feeds |
|---|---|---|
| `ROCK` | 7-color slate palette `#222b34…#96a6a8` | backdrop base, rim faces, speckles |
| `RIMS` | 5 rim polylines (12–16 points each) | `stoneFace`/`ribbon` layered faces |
| `HOST_SHAPES` | 4 host-rock outlines (10–11 points) | `host()` in `mixArt` |
| `SPLIT_STONE` | 6 polygons + 3 polylines + 1 box, tokens `#292a2b #494847 #64625a #827c6b #393a39 #685131 #c99f57 #f9dda0 #54766f` | Chalcopyrite sprite (FR-005) |
| `PICKAXE` | silhouette polygon, 2 handle/head polylines, 1 glint box; colors from JSON | mining overlay (FR-007) |

### Sprite cache entry (new, module-level `Map<string, {idle, mined}>`)

Key `mix:<id>`. `idle` = 25×25 canvas with the exact sprite (Split stone when
the primary role is chalcopyrite, else `mixArt` output). `mined` = `idle` +
pickaxe composited at (0,0), mirroring the designer's `spriteFor`. Immutable
after first build; ≤21 entries in current content.

### Sprite state machine (per cell, per frame — no persistence)

| Cell state | Rendered pixels |
|---|---|
| undiscovered | backdrop slice only (FR-006) |
| identified, not active | bare `idle` sprite (exact designer pixels) |
| active (character's cell), identified | `mined` composite (idle + pickaxe) + focus ring |
| active, undiscovered | backdrop + pickaxe overlay + focus ring (no ore sprite) |

Transition rule (FR-008): every frame is a full redraw from the baked
backdrop, so leaving the mining state restores exact idle pixels with zero
residue; a respawned cell (identified → unknown) renders bare slate.

## Validation rules (FR-012, module load in `veinFieldArt.ts`)

- Every `veinContent.mixes[].id` exists as an atlas `mix` sprite
  (case-insensitive match).
- Every role material ID across all mixes, and every
  `veinContent.materials[].id`, exists as an atlas `material` sprite
  (case-insensitive match).
- Any miss → `throw new Error(...)` listing the offending IDs (the
  `veins.ts` load-time idiom). Current content passes: 21 mixes + 60 materials
  all map 1:1 (spec-verified).
- Unmapped role tone fallback `#77756A` applies only where authored (the
  designer's `mixArt` default); with full mapping it is a guard, not a path.

## Determinism rules (FR-010, Constitution IV)

- Backdrop stream: `seededRng(3919)` (LCG, reused from `forestSceneArt.ts`),
  reset per bake; lamp glow at (348,84) is deterministic pixel math.
- Sprite stream: `seededRng(seedFor("mix:" + id))` — FNV-1a per mix ID;
  reset per sprite build, so cache order cannot shift pixels.
- Split stone: no randomness (fixed polygons).
- No `Math.random()` and no `Date.now()` in the art module; the walk
  interpolation (`performance.now()` in `VeinField.tsx`) is frozen 115
  movement chrome, outside the sprite/backdrop pixel paths.