# Phase 0 Research: Square Scene Art Fill

All NEEDS CLARIFICATION from the Technical Context resolved; the spec carried none (checklist confirmed). Decisions below are grounded in the live source on `HOT5/137-square-scenes` (tip f4130de) and the corrected designer reference.

## D1 — Reference of record: the corrected resize-only mockup, ported verbatim

- **Decision**: `C:/Users/danii/orca/workspaces/infinitytower/tripodfish/designs/infiniti-square-scenes-resize-only.html` is the ONLY art reference. Its scene code (`SQUARE = 500`, `paintExtended`, `extendBackdrop`, Forest `SCENE_LEFT$1 = 36` / `SCENE_TOP$1 = 116`, Mine `SCENE_LEFT = 2 * CELL` / `SCENE_TOP = 5 * CELL`, square 500×500 canvases, static-base + shaken-copy forest draw) is transcribed exactly. The withdrawn `infiniti-square-scenes.html` is not read or used.
- **Rationale**: the spec binds the corrected reference as the source of truth; the designer verified its properties offline (square without bands at 1440/390/320, inert added background, tree collection works, pixel-perfect Mine region in both identification states). Verbatim transcription is the lowest-risk path and keeps the implement step a port, not an invention.
- **Alternatives considered**: re-deriving offsets from centering math — rejected; the designer's offsets are the contract, and centering would deviate from the verified mockup.

## D2 — Square size is a code constant, not palette-JSON config

- **Decision**: `export const SQUARE = 500` lives in `forestSceneArt.ts`. `mine-ore-palettes.json` `layout.scene` stays `{ width: 400, height: 250, cell: 25, variants }` — it describes the original art region, which is precisely the unit that gets mirrored.
- **Rationale**: ponytail rung 1/5 — one immutable design value with no variant axis does not earn a config key; the reference itself hardcodes `const SQUARE = 500`. Keeping `layout.scene` at the art-region size also keeps `CANVAS_W`/`CANVAS_H` meaningful as the baked-source dimensions in `VeinField.tsx`.
- **Alternatives considered**: adding `layout.scene.square: 500` to the JSON — rejected as config for a value that never changes (ladder rung 1).

## D3 — Helpers land in the existing shared art module; no new file

- **Decision**: `SQUARE`, `paintExtended`, `extendBackdrop` are added to `src/ui/components/forestSceneArt.ts` (additive; every existing export frozen). `ForestScene.tsx` extends its existing import from that module; `VeinField.tsx` imports the two helpers from it directly.
- **Rationale**: ponytail rung 2 — the codebase already treats `forestSceneArt.ts` as the shared art-utility module: `veinFieldArt.ts` imports `seededRng` from it today (116 research/plan record this cross-import as precedent). Zero new files, zero new import seams.
- **Alternatives considered**: a standalone `sceneExtend.ts` (naming purity) — rejected: one more file and one more seam for ~30 lines that two consumers already have a precedent path to. Rejected too: duplicating the tile loop per scene (ladder rung 6 fails; the math is identical for both).

## D4 — Mirrored-tiling math is ported as-is and guarantees the pixel-match

- **Decision**: keep the reference loop exactly: `flipX = Math.abs(col) % 2`, `flipY = Math.abs(row) % 2`, translate to `left + (col + flipX) * width`, `scale(±1, ±1)`, clip to the tile rect, paint.
- **Rationale**: a flipped tile extends leftward/upward from its translate point while an unflipped tile extends rightward/downward, so tiles never overlap or gap; the col=0/row=0 tile is unflipped and lands exactly at `(left, top)` via `drawImage(source, 0, 0)` inside the clip — the original region is therefore bit-identical (SC-003). Coverage check for both offsets at 400×250 source: Forest (36,116) → 3×3 tiles spanning x∈[−364,836], y∈[−134,616]; Mine (50,125) → 3×3 spanning x∈[−350,850], y∈[−125,625] — both fully cover [0,500]².
- **Alternatives considered**: edge-clamp or stretch-to-fill — rejected (cropping/distortion violate FR-001); repeat without mirroring — rejected (visible seams; the designer verified mirrored tiling).

## D5 — Designer offsets are taken as given

- **Decision**: Forest art at (36, 116); Mine grid origin offset at (2×CELL, 5×CELL) = (50, 125). The grid itself keeps its authored `variants["120"]` offsets (left 0, top 1 → GRID_X 0, GRID_Y 25) inside the translated context, so cell positions relative to the grid are unchanged (FR-003).
- **Rationale**: the task brief and the reference agree on these values; the spec's Assumptions allow planning to confirm them "against the existing art modules" — confirmed: both offsets are consistent with `CELL=25`, `SCENE_W=400`, `SCENE_H=250`, and the full-square-with-smaller-foreground consequence is accepted designer behavior (spec edge cases).
- **Alternatives considered**: none — offsets are designer-specified, not derived.

## D6 — Forest draw order follows the reference: static base fill + shaken copy

- **Decision**: the forest draw gains a `ctx.drawImage(terrain, 0, 0)` **before** `save()` (unshaken base of the extended backdrop), then keeps the existing shake `save()`/translate with a second terrain draw inside it; water is drawn through `paintExtended` at the (36,116) anchor; the tree layer and falling trees draw under `translate(36, 116)`.
- **Rationale**: verbatim reference behavior. The static base keeps the extended mirrored backdrop covering the canvas edges while the shaken copy displaces up to ±3px, so shake can never expose gaps at the canvas border; the shaken copy still makes terrain, water, trees, and particles move together as today. This is the one deliberate visual refinement over the current single-pass draw, and it exists inside the designer-verified reference the spec binds.
- **Alternatives considered**: shaking the base too (current behavior, single pass) — rejected because edge gaps during shake would show the `#202529` background as bands, contradicting FR-001's no-bands intent at the exact moment of impact.

## D7 — Behavior surfaces have no canvas geometry dependencies (verified)

- **Decision**: no click/pointer mapping exists on either canvas — tree felling is driven by the DOM "Cut wood" row calling `forestSceneRef.current?.fell()` (`SteamMvpScreen.tsx:574`), and `fell()` selects among standing trees within the frozen `CROP_X..CROP_X+CROP_W` art-coordinate window; mining is driven by DOM buttons (`#mine-controls`, discovered-vein rows). The marker walk consumes art-local coordinates produced by `centerOf`/`cellOrigin` and is drawn inside the same translated context.
- **Rationale**: grep of `SteamMvpScreen.tsx` + both scene components confirms zero `getBoundingClientRect`/`clientX` canvas mapping; therefore resizing the canvases cannot desynchronize any hit test. `CROP_X`/`CROP_W` remain defined and used solely by the `fell()` filter.
- **Alternatives considered**: none needed — this is a verification finding, not a choice.

## D8 — Verification is DOM + in-page pixels, text-only

- **Decision**: Playwright on a temp Vite server (free port, never 5173): square-surface + canvas-attribute measurements at 1440/959/470/365; Mine region pixel-match via `getImageData` against a baseline capture from the pre-change build (f4130de) in both identification states; scripted tree-felling via the DOM row; zero screenshots per owner rule.
- **Rationale**: SC-001–SC-004 are all measurable without screenshots; the pixel-match baseline is the only way to prove FR-003/SC-003 "same look" objectively, and jsdom cannot do it (no real canvas — `getContext` returns null), so it must run in Chromium.
- **Alternatives considered**: visual screenshot review — banned by owner rule; unit-test golden pixels — rejected (jsdom has no canvas rasterizer).