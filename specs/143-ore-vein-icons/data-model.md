# Phase 1 Data Model: Ore/Vein Icon Set Swap

No engine, state, or save entities change. The feature adds one vendored data shape and one optional UI-view field.

## AtlasCell (vendored index entry)

`src/ui/components/mine-vein-cells.json` — array of 269 entries, script-generated from `designs/mine-veins-cell-index.csv` (read-only source):

| Field | Type | Meaning | Validation |
|---|---|---|---|
| `index` | number | 1-based source order (1–269) | unique, dense 1–269 |
| `type` | `"mix" \| "material"` | cell kind | exactly 79 `mix` (indices 1–79, source order first) then 190 `material` |
| `id` | string | designer id, PascalCase | unique within `type`; matching is case-insensitive |
| `name` | string | display name from the CSV | carried for future tooltips; unused by the swap |
| `column`, `row` | number | 0-based grid position in the 16×17 layout | 0≤column≤15, 0≤row≤16; the 3 empty slots (13–15, row 16) never appear |
| `x`, `y` | number | pixel position in the 400×425 atlas sheet | `x = column*25`, `y = row*25` (verified identity, research D1) |
| `width`, `height` | number | sprite size | always 25, 25 |

Invariants (enforced by `tests/unit/vein-atlas.test.ts`, guaranteed by construction from the CSV):

- All 21 game mixes (`veinContent.mixes` ids) resolve via case-insensitive `mix` lookup — spec mapping table, indices 1–21.
- The five ledger resource ids (`copper`, `tin`, `iron`, `coal`, `gold`) resolve via case-insensitive `material` lookup to indices 124/247/162/121/146.
- No documented gap id (`wood`, `flint`, `stone`, `water`, `clay`, `gravel`, `dirt`, `charcoal`, `science`, `*ingot`) exists in the index — verified absent (research D5); lookup miss is the exclusion mechanism.

## Atlas sheet

`public/assets/veins/ore-atlas.png` — 400×425 RGBA PNG. Slot (column, row) occupies pixels `(column*25, row*25)`–`(column*25+24, row*25+24)`. Pixels come from the .pxo layer-1 cel ("Idle ores - 269 specimens", raw RGBA 394×417, cel offset (3,4) — offset excluded from cropping, research D1); the 3 empty slots are fully transparent; the hidden pickaxe layer (layer 2) is never read.

## VeinRow (UI view shape — one optional field added)

`SteamMvpScreen.tsx` local interface:

| Field | Change | Meaning |
|---|---|---|
| `spriteId?: string` | **new, optional** | the cell's `mixId` for `mine-vein-{i}` rows; set only where `cell.mixId` is in scope. Absent for forest/riverbank/smelt/craft rows — those keep `PixelIcon` (FR-006/FR-012). |

No other view shape changes; `veinRowIconName`/`veinRowStampName` keep their current bodies (the sprite branch is chosen at the render site before the fallback name is used).

## veinAtlas module state (runtime, not persisted)

- One lazily-created shared `HTMLImageElement` for the sheet, requested from `${import.meta.env.BASE_URL}assets/veins/ore-atlas.png` (VillageView path pattern). Never persisted; never touches save state.
- A lowercase-key lookup map per type (`mix:<id>` / `material:<id>`), built once from the JSON at module load.
- A subscriber set for atlas-load notification (field redraw, DOM sprite repaint). No load event → every consumer renders its existing fallback (FR-007), so a missing/failed asset degrades to today's art, never a blank.

## State transitions

None — the swap is read-only over existing state (`VeinCell.mixId`, `identified`, stock row `resourceId`). No save schema, migration, or version change (v21/v22 unchanged).