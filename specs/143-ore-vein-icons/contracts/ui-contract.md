# UI Contract: Ore/Vein Icon Set Swap

Module seams this feature adds or touches, and the frozen contracts it must preserve.

## New seams

### `veinAtlas.ts` (loader + lookup)

- `spriteCell(type: "mix" | "material", id: string): AtlasCell | null` — case-insensitive id match against the vendored index; `null` on miss (the FR-007 / gap mechanism). Type is explicit at every call site (mix/material ids collide; research D7).
- `atlasImage(): HTMLImageElement | null` — the shared lazily-created sheet image; `null` until loading starts/succeeds.
- `onAtlasLoad(callback: () => void): () => void` — subscribe to the loaded event (idempotent unsubscribe); fires at most once. Consumers treat "not loaded" as "use fallback", never as an error.

### `OreSprite.tsx` (DOM sprite)

- Props: `{ cell: AtlasCell; className?: string }`. Renders a 25×25 `aria-hidden` canvas with base class `pixel-icon` (inherits all existing sizing: 26×26 rows, 20×20 ledger, 20×20 mobile, `image-rendering: pixelated`). Repaints on atlas load; no-ops safely when `getContext` returns null (jsdom parity with `PixelIcon`).

### `scripts/extract-vein-atlas.mjs` (one-shot, build-time only)

- Inputs: unzipped `image_data/frames/1/layer_1` (raw RGBA 394×417) + `designs/mine-veins-cell-index.csv`. Outputs: `public/assets/veins/ore-atlas.png` + `src/ui/components/mine-vein-cells.json`. Deterministic; no RNG, no clock, no dependencies; never invoked by build/dev/test scripts — it exists solely as the documented re-extraction procedure (FR-013).

## Changed seam (signature preserved)

### `veinFieldArt.oreCellArt(ctx, x, y, mixId, index)`

- Identical signature and call sites (`VeinField.drawScene`). Behavior: atlas loaded + `mix` hit → 1:1 `drawImage` of the 25×25 slot at (x, y); otherwise the unchanged `drawCoin` path. `drawCoin`, `mixTone`, `HOST_OUTLINE`, `VEIN_PATH`, `COIN_HOST_TONES`, and the index alternation remain exported/used exactly as today.
- `buildBackdrop`, `drawPickaxe`, `extendBackdrop` usage, grid geometry (`CELL`, `GRID`, `SCENE_LEFT/TOP`), focus ring, and character rendering: untouched.

### `VeinField.tsx`

- One added effect: on atlas load, redraw the current frame (same `draw` path, last marker position). No prop, geometry, or animation-timing change.

### `SteamMvpScreen.tsx`

- `VeinRow.spriteId?: string` set only on `mine-vein-{i}` rows; `renderVeinRow` and the ledger `<li>` choose `OreSprite` on lookup hit, current `PixelIcon` on miss. No dispatch, announcement, gating, or copy change.

## Preserved frozen contracts (FR-009 / SC-004)

| Contract | Guarantee |
|---|---|
| 116 — display-only canvas | The vein-field canvas stays strictly display-only; all interaction remains DOM/row-driven. The swap adds no canvas event handling. |
| 118 — six-tab shell | Tab rail, header, stamps, Quest Book heading chrome masks untouched. |
| 136 — square scene surface | Scene surface geometry untouched. |
| 137 — square canvas fill + geometry | Canvas size, `SCENE_LEFT/TOP` offsets, `CELL`/`GRID` math, and CSS upscaling (`object-fit: contain`, `image-rendering: pixelated`) untouched; sprites blit 1:1 into existing 25×25 slots. |
| 138 — tree fall | Forest scene untouched. |
| 140 — river flow | Riverbank art/flow untouched. |

## Scope guards (diff-level, verified at review)

- Zero diff under `designs/`, `src/engine/`, `src/content/`, `src/state/`, `src/lib/`.
- Save schema untouched (v21 coal / v22 steam).
- The unmounted `MineScreen` subtree (`ProductionOverview`, `CoalResearchPanel`, `PowerPanel`, `VillagePanel`, `VillageView`, `SwingButton`) is not modified (FR-011).
- `PixelIcon.tsx`, `styles.css`, wallet tokens, smelt/pickaxe-craft rows, action-row stamps: untouched.
- Smoke combat-regex gate: no UI text changes, stays green.