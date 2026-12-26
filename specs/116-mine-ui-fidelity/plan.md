# Implementation Plan: Mine UI Fidelity

**Branch**: `HOT5/116-mine-ui-fidelity` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Make the Mine screen match the Forest screen's size contract and reproduce
the UI designer's frozen art exactly. Two work items: (1) display alignment —
the 400×250 field canvas adopts the `.steam-screen #forest-scene` CSS
contract (full panel width, aspect-preserving, pixelated, 8px radius, dark
backing) and moves into the same framed slot (after the intro text);
(2) exact rendering — port the designer's canonical generator
(`sabrefish/designs/mine-veins.html`) drawing logic into a new pure canvas
module `src/ui/components/veinFieldArt.ts`: LCG-3919 slate backdrop with rim
faces, lamp glow and 1640 speckles; per-mix-ID FNV-1a-seeded 25×25 sprites
(host shape, four role-tone layers, habit accent, glints) from the vendored
palette JSON; the owner-approved Split stone design for chalcopyrite-primary
veins; the designer's pickaxe overlay and `#FFE3A2` focus ring. No image
assets are exported (the spec freezes code-drawn graphics; the PXO/CSV/HTML
stay reference-only), no engine/save/content edits, and all 115 loop
behavior is untouched.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite — the existing app stack.

**Primary Dependencies**: None new. Canvas 2D only (no PixiJS). RNG reuses
`seededRng` from `forestSceneArt.ts` (bit-identical to the designer's LCG).
Catalog data reuses the vendored `src/ui/components/mine-ore-palettes.json`.

**Storage**: Unchanged — localStorage save v22 (`STEAM_SAVE_KEY`); no schema
or migration work (FR-009).

**Testing**: Vitest, CI-only per owner policy (workers never run the suite
locally; local gates are typecheck + lint). One small unit test file for the
ported pure pieces (seedFor / shadeOf / scanline polygon golden via a stub
context), per Constitution X.

**Target Platform**: Web (desktop-first 1280×720 fit-to-window viewport,
`src/lib/viewport.ts`); the field scales via the Forest CSS contract with no
new breakpoints.

**Project Type**: Web game (single Vite app).

**Performance Goals**: 60 fps field repaint during the 240ms walk — one
400×250 backdrop blit + ≤120 25×25 sprite blits per frame, backdrop baked
once, sprites cached (trivially within budget).

**Constraints**: No code comments anywhere (owner rule). npm only. The vein
engine, save schema v22, walk flow, counter/controls/rows behavior, and the
steam economy are frozen (no diff under them). Designer materials under
`sabrefish/designs/` are read-only reference. Pixel-identity targets:
SC-002/SC-003 (0 differing pixels vs the frozen reference).

**Scale/Scope**: One new module (~ported generator logic), edits to two
existing files (`VeinField.tsx`, `SteamMvpScreen.tsx` markup position), one
CSS rule, one new test file. No content-table work (all 21 mixes + 60
materials already map 1:1).

## Constitution Check

*Gates evaluated against Constitution v3.1.1 (Principles I–XIII).*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | PASS | Spec 116 approved on this branch; this plan is SDD step 2 of 4. |
| II. Data-Driven Content | PASS | Tones/habits/roles/layout read from the vendored catalog JSON + extracted designer constants; adding an ore = content + catalog entry, no render-code edit (FR-011). Split stone triggers on role data, not a hardcoded mix ID (research D5). |
| III. Decimal Everywhere | N/A | No gameplay quantities; rendering-only feature. |
| IV. Deterministic Engine | PASS | No engine edits. Render determinism: seeded LCG 3919 backdrop, FNV-1a per-mix sprite seeds, Split stone fully fixed; no `Math.random()` in the art module (FR-010). The walk's `performance.now()` interpolation is frozen 115 movement chrome outside pixel paths. |
| V. Save Compatibility | PASS | No state-shape change; v22 saves load untouched (spec edge case). |
| VI. Incremental Slices | PASS | US1 (CSS + DOM slot) is independently shippable/verifiable; US2 renders exact art; US3 completes the state machine. Tasks sequence P1 → P2. |
| VII. Player-Respecting | N/A | No dark patterns introduced; visuals only. |
| VIII. (RETIRED) | N/A | No KB capture required (constitution v3.0.0). |
| IX. Model-Tiered Delegation | PASS | Implement work is Sonnet-tier (clear ported logic); verification chores (gates, playtest) route per the matrix; orchestration stays with the coordinator. |
| X. Ponytail Minimalism | PASS | Ponytail active for all implementation tasks. Ladder applied: reuse `seededRng` (rung 2), no new deps (rung 4), no asset pipeline (rung 1), `materialArt` not ported because no render path calls it (research D6), forest CSS values duplicated in one rule rather than refactoring the frozen forest rule (research D9). Shortest diff: 1 new module + 2 edited files + 1 CSS rule + 1 test file. `/ponytail-debt` runs after implement; no `ponytail:` comments expected (no deliberate shortcuts — the port is verbatim). |
| XI. Composable Extraction | PASS | No resolver/mining-loop edits; no combat; rendering reads existing cell state. |
| XII. Frontend-Design Skill Gate | PASS (gate recorded) | `/frontend-design` MUST run before any UI code is written at implement time (VeinField.tsx / SteamMvpScreen.tsx / styles.css changes). `/pixelorama` also gates the work (code-drawn pixel art from a Pixelorama project, per constitution v3.1.1 "other mandatory skill gates"); `/web-game-playtest` gates the playable-build verification. Data-only extraction (constants/JSON reading) may precede the gates. See "Skill gates at implement time" below. |
| XIII. Power Allocation | N/A | No power/goal/economy changes. |

No violations — Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/116-mine-ui-fidelity/
├── plan.md              # This file
├── research.md          # Phase 0 decisions D1–D10
├── data-model.md        # Phase 1 render-side entities + validation rules
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── display-contract.md  # Display/render/data contract
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── veins.ts                     # UNTOUCHED (validation guard lives in ui layer)
├── engine/                          # UNTOUCHED (frozen; no save/schema diff)
└── ui/
    ├── styles.css                   # EDIT: .steam-screen .vein-field rule → forest contract values
    ├── screens/
    │   └── SteamMvpScreen.tsx       # EDIT: move <VeinField> after the Mine intro <p>, before #vein-counter
    └── components/
        ├── veinFieldArt.ts          # NEW: ported designer generator (backdrop, mix sprites,
        │                            #       Split stone, pickaxe, primitives, constants, FR-012 guard)
        ├── VeinField.tsx            # EDIT: draw via veinFieldArt; baked offscreen backdrop +
        │                            #       sprite cache; keep walk/interp/character/aria as-is
        ├── mine-ore-palettes.json   # UNTOUCHED (vendored catalog data source)
        ├── ForestScene.tsx          # UNTOUCHED (frozen)
        └── forestSceneArt.ts        # UNTOUCHED (seededRng reused by import)

tests/
└── unit/
    └── vein-field-art.test.ts       # NEW: one small file — seedFor/shadeOf goldens +
                                     #       scanline-polygon fillRect golden (stub ctx)
```

**Structure Decision**: Single web app; art module follows the existing
`ForestScene.tsx` + `forestSceneArt.ts` split (React shell + pure art/data
module) so the forest precedent stays the template.

## Implementation Approach

### A. New module `src/ui/components/veinFieldArt.ts` (US2 + US3 rendering)

Ported verbatim from `mine-veins.html` (reference-only; no comments per owner
rule), with an explicit `ctx` parameter instead of the designer's module-
global `g`:

1. Primitives: `box`, `polygon` (scanline), `line` (1px stepped) — the
   designer's exact pixel rasterization (research D4).
2. Constants: `ROCK`, `RIMS`, `HOST_SHAPES`, `SPLIT_STONE`, `PICKAXE`
   geometry (research D2); colors `cellFocus` / `pickaxeColors` /
   `missingMixRoleTone` read from the vendored JSON.
3. `seedFor` (FNV-1a; absorbs 115's `hashString`), `shadeOf`; RNG stream via
   imported `seededRng` (research D3).
4. Backdrop: `ribbon` + `stoneFace` + `buildBackdrop(ctx)` reproducing
   `drawRock()` — base fill, 5 rim faces, lamp glow (348,84) pixel pass,
   1640 speckles, LCG reset to 3919 (FR-003).
5. `host`, `crystal`, `mixArt(mix)` — role tones `[primary, secondary,
   inBetween, sporadic]` from the JSON mix entry, habit accent from the
   primary material's JSON `habit`, neutral `#77756A` fallback (FR-004).
   `materialArt` is NOT ported (research D6).
6. `splitStonePaint(ctx)` — the fixed polygon design (FR-005).
7. `mixSpriteFor(mixId)` → cached `{ idle, mined }` 25×25 canvases;
   `idle` = Split stone when the mix's primary role maps to
   `chalcopyrite`, else `mixArt`; `mined` = idle + `drawPickaxe` composite
   (FR-007/FR-008, research D5/D7).
8. `drawPickaxe(ctx, x, y)` — designer coordinates + JSON colors (FR-007).
9. FR-012 load-time guard: all `veinContent` mix IDs and material/role IDs
   exist in the catalog (case-insensitive); throw listing offenders —
   `veins.ts` idiom, ui layer (research D10).

### B. `VeinField.tsx` rewire (US2 + US3, keeping 115 chrome)

- Delete the approximation code: `drawRock`/`drawOre`/`drawPickaxeGlyph`/
  `oreColorsFor`/`hashString`/`mulberry`/`SLATE_COLORS` and the
  `VEIN_LAYER_ROLE_KEYS` import (layerIndex is no longer a render input).
- Bake the backdrop once into an offscreen canvas (`useRef`, ForestScene
  `terrainRef` pattern); blit per frame.
- `drawScene`: backdrop blit → `idle` sprite per identified cell → active
  cell `mined` composite (or bare pickaxe when undiscovered) → focus ring
  (`strokeRect(x+0.5, y+0.5, 24, 24)`, `#FFE3A2`, 1px) → frozen
  `drawCharacter` at the interpolated position.
- UNCHANGED: cell-origin math (already reads the JSON `120` variant —
  FR-002 satisfied), the 240ms walk interpolation + `requestAnimationFrame`
  effects, reduced-motion snapping, canvas attributes, `role="img"`,
  aria-label, full-redraw-per-frame semantics (FR-008 residue-free).

### C. Display contract (US1)

- `styles.css`: `.steam-screen .vein-field` rule values ← the
  `#forest-scene` declarations (research D9); the forest rule itself is
  untouched.
- `SteamMvpScreen.tsx`: move the `{tab === "mine" ? <VeinField .../> : null}`
  line to directly after the Mine intro `<p className="muted">`, before
  `<p id="vein-counter">`. No other markup change; counter/controls/rows
  untouched (FR-009).

### D. Test (Constitution X)

`tests/unit/vein-field-art.test.ts`: golden FNV-1a `seedFor` value, golden
`shadeOf` derivations, and the scanline `polygon` rasterization asserted via
a stub `CanvasRenderingContext2D` recording `fillRect` calls for one known
Split-stone polygon. CI-only execution.

## Requirement → File Map

| Requirement | File(s) |
|---|---|
| FR-001 display contract | `src/ui/styles.css` (`.vein-field` rule), `src/ui/screens/SteamMvpScreen.tsx` (DOM slot) |
| FR-002 native geometry | `veinFieldArt.ts` + `VeinField.tsx` cell math (JSON `layout.scene.variants["120"]`; already correct, kept) |
| FR-003 exact backdrop | `veinFieldArt.ts` (`buildBackdrop`, `stoneFace`, `ribbon`, `ROCK`, `RIMS`), baked in `VeinField.tsx` |
| FR-004 exact mix sprites | `veinFieldArt.ts` (`mixArt`, `host`, `crystal`, `shadeOf`, `seedFor`, `HOST_SHAPES`) + `mine-ore-palettes.json` |
| FR-005 Split stone | `veinFieldArt.ts` (`SPLIT_STONE`, `splitStonePaint`, primary-role trigger) |
| FR-006 undiscovered = slate | `VeinField.tsx` drawScene (sprite only when `identified`) |
| FR-007 pickaxe + ring | `veinFieldArt.ts` (`PICKAXE`, `drawPickaxe`, `mixSpriteFor.mined`, JSON `cellFocus`), `VeinField.tsx` ring geometry |
| FR-008 idle restoration | `VeinField.tsx` full-redraw + cached composite sprites |
| FR-009 115 behavior frozen | no diff under `src/engine/`, `src/content/`, save schema; `VeinField.tsx` walk effects kept; `SteamMvpScreen.tsx` counter/controls/rows kept |
| FR-010 determinism | `veinFieldArt.ts` (seeded streams only; `seededRng` reuse) |
| FR-011 data-driven | catalog JSON + extracted constants; role-data Split stone trigger |
| FR-012 unmapped-ID guard | `veinFieldArt.ts` module-load validation (throws; `veins.ts` untouched) |
| SC-001…SC-005 verification | `quickstart.md` (playtest + frozen-reference diffs; gates) |

## Skill gates at implement time (recorded, per Constitution XII)

Run **before** any UI code is written:

1. `/frontend-design` — mandatory gate for the VeinField/SteamMvpScreen/
   styles.css changes (the design decision here is reproduction of the
   frozen designer contract; the gate records that decision).
2. `/pixelorama` — code-drawn pixel art from a Pixelorama project (the
   sprites are reproduced from `mine-veins.pxo`'s designer logic).
3. `/web-game-playtest` — before declaring the playable build verified
   (quickstart scenarios with real inputs).
4. Ponytail (`ponytail` skill active while coding; `/ponytail-debt` after).

Data-only extraction (constants from the reference HTML, JSON reading) may
proceed before the gates; component/CSS code may not.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.