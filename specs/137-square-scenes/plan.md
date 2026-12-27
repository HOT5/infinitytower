# Implementation Plan: Square Scene Art Fill

**Branch**: `HOT5/137-square-scenes` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

The Forest and Mine scene canvases must completely fill the shared square scene surface (136 contract: square box + `object-fit: contain`) with no letterbox bands. The adopted approach, ported verbatim from the designer-verified corrected reference (`tripodfish/designs/infiniti-square-scenes-resize-only.html`): both canvases become square 500×500 (`SQUARE` constant); the original 400×250 art region keeps its exact pixels and is placed at a designer offset (Forest 36/116; Mine 2×CELL/5×CELL = 50/125) inside the square canvas, with the surrounding space filled by mirrored tiling of the original artwork (`paintExtended`/`extendBackdrop`). Zero CSS, engine, save, content, palette-JSON, hit/fall, or ore-art changes — the diff is two scene components plus additive helpers in the shared art module.

## Technical Context

**Language/Version**: TypeScript 5.5, React 18.3, Canvas 2D (no PixiJS in these scenes), Vite 5.

**Primary Dependencies**: none added. Plain Canvas 2D transforms (`save`/`translate`/`scale`/`clip`/`drawImage`) only — ponytail ladder rungs 2/6 (extend the existing art modules, no new library, no renderer refactor).

**Storage**: N/A — rendering-only; no save-schema, state-shape, or vein-state change (FR-010).

**Testing**: one appended geometry check in `tests/unit/ui/forestScene.test.ts` (recording-ctx pattern); full suite CI-only per owner policy; `npm run typecheck` + `npm run lint` locally.

**Target Platform**: desktop Chromium via Playwright at 1440×900; phone widths 959/470/365 (verification text-only, zero screenshots per owner rule).

**Project Type**: web game (Vite + React SPA).

**Performance Goals**: none new — the backdrop/terrain extension is baked once into an offscreen canvas exactly as today; per-frame draw cost is unchanged (same draw calls, new offsets).

**Constraints**: resize-only owner scope; zero code comments anywhere (owner rule — overrides any `ponytail:` marker habit); animations/art style/behavior frozen (FR-006); 119 discoverability + 136 surface contracts held; npm only; never touch the owner's dev server (5173) or other worktrees.

**Scale/Scope**: three edited source files (`forestSceneArt.ts` additive, `ForestScene.tsx`, `VeinField.tsx`), one test file appended, zero CSS/JSON/engine diffs.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Spec-Driven Development | PASS — spec 137 final on branch (f4130de); this plan follows specify → plan → tasks → implement. |
| II. Data-Driven Content | PASS — no content change; `mine-ore-palettes.json` untouched (its `layout.scene` stays the 400×250 art-region descriptor; the square size is one immutable design constant, not config — see research D2). |
| III. Decimal Everywhere | N/A — no gameplay quantities touched. |
| IV. Deterministic Engine | PASS — `src/engine/` untouched; all draws stay seeded/deterministic (`seededRng(3919)` backdrop, lattice field); tiling is pure geometry. |
| V. Save Compatibility | PASS — no state shape change, no migration, no version bump (FR-010); every existing profile sees the fill. |
| VI. Incremental Slice | PASS — one independently shippable rendering change on top of 136. |
| VII. Player-Respecting Design | PASS — no bands, nothing cropped; original Mine art preserved pixel-for-pixel in both identification states; no combat, no countdowns. |
| VIII. Project Knowledge Capture | RETIRED (constitution v3.0.0). |
| IX. Model-Tiered Delegation | N/A — single-worker step. |
| X. Ponytail Minimalism | PASS — reuse of existing art modules and drawing helpers (`seededRng` precedent, `box`/`polygon`/`line`, baked offscreen canvases); the reference's tile functions are ported as-is (~30 additive lines); no renderer refactor, no new file, no new dependency. A standalone `sceneExtend.ts` module was rejected — see research D3. |
| XI. Composable Extraction | N/A — resolver untouched; no combat anywhere. |
| XII. Frontend-Design Skill Gate | PLAN RECORDS THE GATE — `/frontend-design` MUST be invoked before any code edit in the implement step (blocking). `pixelorama` / `pixelfx` are named for the art redraw per the spec's Implementation Gates. This plan step touches no code. |
| XIII. Power Allocation | N/A — no gameplay semantics touched. |

No violations — Complexity Tracking not needed.

> **Superseded (151 audit note)**: "no bands, nothing cropped" above no longer holds for Forest — the Forest scene is CSS-cropped (`object-fit: cover` in a clamped-height `.forest-frame`), owner-approved; Mine keeps the uncropped square fill. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

## Project Structure

### Documentation (this feature)

```text
specs/137-square-scenes/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (constants note — no entities)
├── quickstart.md        # Phase 1 validation guide
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

No `contracts/` directory — the surface contract is the existing 136 CSS rule (unchanged, FR-008) and the spec's SC-002/SC-003 already pin the canvas-attribute and pixel-match targets; 136 set the precedent of skipping contracts for scene-surface work.

### Source Code (repository root)

```text
src/ui/
├── styles.css                       # UNTOUCHED — 136 rule block (1149–1151, 1233) stays in force
├── screens/SteamMvpScreen.tsx       # UNTOUCHED — scene-surface wiring (1803), fell() call (574), tab swap (996–1000)
├── engine/ · content/ · state/      # UNTOUCHED — FR-010
└── components/
    ├── forestSceneArt.ts            # EDIT (additive only): + SQUARE, paintExtended, extendBackdrop; all existing exports frozen
    ├── ForestScene.tsx              # EDIT: square canvas, offsets, mirrored backdrop, water tiling; hit/fall code frozen
    ├── VeinField.tsx                # EDIT: square canvas, grid offset translate, mirrored backdrop; geometry frozen
    ├── veinFieldArt.ts              # UNTOUCHED — CANVAS_W/CANVAS_H stay 400/250 (the art region)
    └── mine-ore-palettes.json       # UNTOUCHED — layout.scene stays 400×250
tests/unit/ui/
└── forestScene.test.ts              # EDIT: append one mirror-tiling geometry describe
```

**Structure Decision**: single-project web app; no new source files, no new directories.

## The Change (precise map, grounded in live source)

### A. Additive helpers in `src/ui/components/forestSceneArt.ts` (ported verbatim from the reference)

```ts
export const SQUARE = 500;

export function paintExtended(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  left: number,
  top: number,
  paint: () => void,
): void {
  for (let row = -1; row < Math.ceil((SQUARE - top) / height); row += 1) {
    for (let col = -1; col < Math.ceil((SQUARE - left) / width); col += 1) {
      const flipX = Math.abs(col) % 2;
      const flipY = Math.abs(row) % 2;
      ctx.save();
      ctx.translate(left + (col + flipX) * width, top + (row + flipY) * height);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      paint();
      ctx.restore();
    }
  }
}

export function extendBackdrop(source: HTMLCanvasElement, left: number, top: number): HTMLCanvasElement {
  const extended = document.createElement("canvas");
  extended.width = SQUARE;
  extended.height = SQUARE;
  const ctx = extended.getContext("2d");
  if (ctx === null) return extended;
  ctx.imageSmoothingEnabled = false;
  paintExtended(ctx, source.width, source.height, left, top, () => ctx.drawImage(source, 0, 0));
  return extended;
}
```

The tiling math: even rows/cols draw unflipped, odd rows/cols mirrored, so mirrored tiles extend leftward/upward from their translate point and unflipped tiles rightward/downward — the original tile lands **unflipped exactly at (left, top)**, which is what guarantees the SC-003 pixel-match of the original region. Coverage spans the full square for both offsets (Forest: 3×3 tile grid; Mine: 3×3). All existing exports (`SCENE_W=400`, `SCENE_H=250`, painters, fall simulation, audio, `seededRng`) are frozen.

### B. `ForestScene.tsx` (US2 + FR-001/002/005/006)

- New constants `SCENE_LEFT = 36`, `SCENE_TOP = 116` (designer-specified offsets).
- Terrain bake (existing `useEffect`): after `buildTerrain(terrainCtx)`, set `terrainRef.current = extendBackdrop(terrain, SCENE_LEFT, SCENE_TOP)` — the offscreen terrain canvas becomes the 500×500 mirrored extension; `buildTerrain` itself unchanged (still draws into the 400×250 canvas).
- Canvas element: `width={SQUARE} height={SQUARE}` (was `CROP_W`×`SCENE_H` = 250×250).
- `drawRef.current` body (reference-exact order):
  1. `ctx.drawImage(terrain, 0, 0)` — static base fill of the extended backdrop **before** `save()` (reference behavior; keeps canvas edges covered during shake — research D6).
  2. `save()` + existing shake translate (unchanged math).
  3. `ctx.drawImage(terrain, 0, 0)` again — shaken copy.
  4. `paintExtended(ctx, SCENE_W, SCENE_H, SCENE_LEFT, SCENE_TOP, () => drawWater(ctx, timeRef.current, glintsRef.current))` — the river band is mirrored into the extension (replaces the plain `drawWater` call; `drawWater` itself frozen).
  5. `ctx.translate(SCENE_LEFT, SCENE_TOP)` (replaces `ctx.translate(-CROP_X, 0)`), then `rebakeLayer()` + `ctx.drawImage(layer, 0, 0)` + falling-tree loop + `drawParticles` — all unchanged code, now in art coordinates under the offset.
  6. `restore()`.
- `CROP_X = 68` / `CROP_W = 250` **stay**: the `fell()` candidate filter (standing trees within the x-window) is untouched — tree collection behaves identically (FR-006, SC-004). The canvas no longer crops: the full 400-wide artwork is visible at the offset; the foreground taking a smaller share of the panel is accepted designer behavior (spec edge case).
- `rebakeLayer`, fall stepping, particles, audio, reduced-motion path: untouched.

### C. `VeinField.tsx` (US1 + FR-001/002/003/004/007)

- New constants `SCENE_LEFT = 2 * CELL`, `SCENE_TOP = 5 * CELL` (= 50 / 125 at CELL=25; designer-specified).
- `getBackdrop()`: after `buildBackdrop(bctx)`, set `backdropRef.current = extendBackdrop(baked, SCENE_LEFT, SCENE_TOP)` — the baked 400×250 rock backdrop becomes the 500×500 mirrored stone field. `buildBackdrop` (lamps, ridgelines, speckles, `seededRng(3919)`) untouched; `CANVAS_W`/`CANVAS_H` still size the baked source.
- `drawScene()`: keep `ctx.drawImage(backdrop, 0, 0)` (now the extended square), then wrap the existing cell/pickaxe/focus-ring/character drawing in `save()` / `ctx.translate(SCENE_LEFT, SCENE_TOP)` / `restore()`. Every draw call inside keeps its current art-local coordinates — `cellOrigin`, `GRID` (`variants["120"]`: left 0, top 1), `CELL=25`, ring geometry (`active.x + 0.5` etc.), `drawCharacter` offsets are all frozen (FR-003).
- Canvas attributes: `width={SQUARE} height={SQUARE}` (was `CANVAS_W`×`CANVAS_H`); `aria-label` string unchanged (119 readout contract).
- The 119 rules live in this function's logic, which is untouched: `oreCellArt` renders only for `cell.identified` (FR-007 undiscovered = plain rock), the X/10 readout and prospect/pickaxe gate are DOM-side in `SteamMvpScreen.tsx` (untouched).
- Marker walk interpolation (`prevPosRef`, 240ms step, reduced-motion skip): untouched — `centerOf` still returns art-local coordinates, consumed inside the same translated context.
- The extended field is passive decor only (FR-004): `drawScene` draws no cells, hits, or interactive art outside the grid region; interaction stays on the DOM buttons (`#mine-controls`, discovered-vein rows).

### D. Explicitly unchanged (the "stays" list)

- `src/ui/styles.css` — **zero diff**. The 136 block (`.steam-screen .scene-surface { aspect-ratio: 1 / 1 }` + canvas `width/height: 100%; object-fit: contain`, lines 1149–1150) stays in force; a square 500×500 bitmap under `contain` yields an exact fill with no residual bands (FR-002, FR-008). The `#202529` backgrounds (lines 1151, 1233) remain as inert fallbacks — no bands remain to paint. `image-rendering: pixelated` keeps the art crisp at every breakpoint (FR-009: square canvas scales proportionally, never crops).
- `mine-ore-palettes.json` — `layout.scene` stays `{ width: 400, height: 250, cell: 25, variants }`: it describes the original art region, which is exactly what gets mirrored. No JSON key is added for the square size (research D2).
- `veinFieldArt.ts`, all ore art (`oreCellArt`, `drawCoin`, `host`, tones), `buildBackdrop`, `PICKAXE`, `FOCUS_COLOR` — frozen.
- `ForestScene` hit/fall simulation (`createFall`, `stepFall`, `strikeFall`, `cedarProject`), particles, glints, audio — frozen; only placement/dimensions change.
- `SteamMvpScreen.tsx`, `OutpostMap.tsx` (already square 192×192), `MineScreen.tsx`, engine, content, state, save schema — frozen (FR-010).

## Requirements → module map

| Requirement | Where it lands |
|---|---|
| FR-001 fill, no bands/crop | `ForestScene.tsx` + `VeinField.tsx` square canvases; `extendBackdrop` fills to the edges |
| FR-002 square canvas under 136 `contain` | `SQUARE` attribute pair in both canvases; CSS untouched |
| FR-003 grid geometry + original look | `cellOrigin`/`GRID`/`CELL` frozen; `translate(SCENE_LEFT, SCENE_TOP)` preserves relative positions |
| FR-004 passive extended stone field | `extendBackdrop(baked, 50, 125)` — mirrored rock only; `drawScene` adds no interactive art outside the grid |
| FR-005 forest mirrored extension + water | `extendBackdrop(terrain, 36, 116)` + `paintExtended`-wrapped `drawWater` |
| FR-006 animations/behavior frozen | fall/step/particle/shake code identical; only canvas dims + offsets change; `fell()` filter keeps `CROP_X/CROP_W` |
| FR-007 119 discoverability | `drawScene` identification logic untouched; aria-label unchanged; DOM readout/gate untouched |
| FR-008 136 CSS contract | zero diff to `styles.css` |
| FR-009 breakpoints 959/470/365 | square canvas + `contain` scales proportionally at every width |
| FR-010 no engine/save/test-schema change | diff confined to `src/ui/components/` + one test append |

## Test sweep (assertions on canvas sizes / art geometry)

| Test file | Verdict |
|---|---|
| `tests/unit/ui/forestScene.test.ts` | "canvas geometry" asserts `SCENE_W===400`, `SCENE_H===250` — **still true** (art region frozen); passes as-is. **Append** one describe for the tiling helpers (below). |
| `tests/unit/vein-field-art.test.ts` | sprite/tone asserts only, no canvas dims — passes as-is. |
| `tests/unit/ui/SteamMvpScreen.test.tsx` | id-presence checks (`#forest-scene`, `canvas.vein-field`) + `canvas[width="192"]` (OutpostMap, unchanged) — no Forest/Mine attribute asserts — passes as-is. |
| `tests/smoke/steam-mvp.test.tsx`, `tests/smoke/app.test.tsx` | CSS-string + combat-regex gates; no CSS/text change — passes as-is. |
| jsdom note | `getContext("2d")` returns null in jsdom; both components and `extendBackdrop` already guard null (reference-exact), so render tests are unaffected. |

**New check (one, minimal)**: append a describe to `tests/unit/ui/forestScene.test.ts` using the recording-ctx pattern from `vein-field-art.test.ts` — assert `paintExtended` emits a tile transform whose unflipped placement is exactly `(left, top)` and that the loop covers the square for both authored offsets (36/116 and 50/125 at 400×250). Non-trivial flip/coverage math earns exactly this one runnable check; no per-function suites.

## Implementation Order (for the tasks/implement steps)

1. `/frontend-design` gate (Constitution XII) — **blocking, before any code edit**; `pixelorama` / `pixelfx` invoked for the art-redraw pass per the spec's Implementation Gates.
2. Additive helpers in `forestSceneArt.ts` (section A, verbatim port).
3. `ForestScene.tsx` rewiring (section B).
4. `VeinField.tsx` rewiring (section C).
5. Append the tiling-geometry describe to `forestScene.test.ts`.
6. `npm run typecheck` + `npm run lint` (expect 0 new issues; the 2 pre-existing exhaustive-deps warnings in `VeinField.tsx` are known).
7. Verification per [quickstart.md](./quickstart.md): Playwright DOM + in-page pixel checks at 1440/959/470/365, text-only, temp server on a free port (never 5173).
8. `/ponytail-debt` (expect 0 markers — zero code comments per owner rule), Feature Ledger update, commit + push on `HOT5/137-square-scenes` (verify with `git show --stat` that only intended files landed).

## Verification Plan (text-only, per owner no-screenshot rule)

Full runnable detail in [quickstart.md](./quickstart.md); the mapping:

- **SC-001/FR-009**: six-tab square-surface measurement at 1440/959/470/365 (136 baseline widths re-checked; surface square and identical across tabs).
- **SC-002/FR-002**: `#forest-scene` and `canvas.vein-field` attributes `width === height === 500`; computed `object-fit: contain`; square bitmap under contain ⇒ rendered content rect equals the element box — no band geometry at any breakpoint.
- **SC-003/FR-003**: in-page `getImageData` comparison of the original art region — baseline (pre-change build at f4130de, canvas 400×250, region `(0,0,400,250)`) vs feature build (region `(50,125,400,250)`) — byte-identical in both identification states (fresh all-rock field; after first identification), with draws settled (reduced-motion or post-animation wait).
- **SC-004/FR-006**: scripted "Cut wood" click on the Forest tab → wood readout increases, `fell()` animation path runs, zero console errors.
- **FR-007 spot-check**: zero ore-host tone pixels in the grid region on a fresh field; ore pixels present after the first identification.
- **SC-005**: typecheck + lint green locally; suite CI-only.

## Complexity Tracking

No constitution violations — table not filled.