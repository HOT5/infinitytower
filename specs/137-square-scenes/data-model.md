# Phase 1 Data Model: Square Scene Art Fill

No data entities are added or changed (spec Key Entities: none — rendering-only feature). No save-schema, state-shape, or content changes (FR-010). This note records the display constants the plan introduces and the frozen ones they interact with.

## Display constants (new, `src/ui/components/forestSceneArt.ts`)

| Constant | Value | Role |
|---|---|---|
| `SQUARE` | 500 | Square canvas edge for both scene canvases; the tiling coverage bound (design reference size). |

Offsets are component-local constants, not exported data:

| Component | Constant | Value | Derivation |
|---|---|---|---|
| `ForestScene.tsx` | `SCENE_LEFT` / `SCENE_TOP` | 36 / 116 | designer-specified (corrected reference) |
| `VeinField.tsx` | `SCENE_LEFT` / `SCENE_TOP` | 2×CELL / 5×CELL = 50 / 125 | designer-specified, in cell units |

## Frozen constants (unchanged, listed for traceability)

| Constant | Where | Value | Role in this feature |
|---|---|---|---|
| `SCENE_W` / `SCENE_H` | `forestSceneArt.ts` | 400 / 250 | original Forest art region = the mirrored tile unit |
| `CANVAS_W` / `CANVAS_H` | `veinFieldArt.ts` (from `mine-ore-palettes.json` `layout.scene`) | 400 / 250 | original Mine art region = the mirrored tile unit; still sizes the baked backdrop source |
| `CELL` | `veinFieldArt.ts` | 25 | grid pitch; offsets derive from it |
| `GRID` (`variants["120"]`) | `mine-ore-palettes.json` | left 0, top 1, 15×8 | authored grid offsets inside the translated context — untouched |
| `CROP_X` / `CROP_W` | `ForestScene.tsx` | 68 / 250 | `fell()` candidate window in art coordinates — still used, no longer a render crop |
| `seededRng(3919)` | `veinFieldArt.ts` | — | backdrop determinism — untouched |

## Validation rules

- Tile coverage: for both offsets, the `paintExtended` loop must span `[0, SQUARE]²` (verified in research D4: 3×3 tiles each).
- Original-region identity: the col=0/row=0 tile is unflipped at exactly `(left, top)` — the SC-003 pixel-match guarantee.
- No runtime validation added: both scenes already guard `getContext("2d") === null` (jsdom-safe); `extendBackdrop` keeps the same guard.