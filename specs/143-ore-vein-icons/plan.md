# Implementation Plan: Ore/Vein Icon Set Swap

**Branch**: `HOT5/143-ore-vein-icons` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the game's code-drawn ore art with the UI designer's actual 269-cell GTNH specimen set, visual-only. A one-shot extraction procedure (PowerShell `Expand-Archive` + a small Node script) cuts the layer-1 raster of `designs/mine-veins.pxo` — verified raw RGBA, 25 px grid pitch from cel-local origin, no edge clipping — into one clean 400×425 PNG atlas sheet under `public/assets/veins/` and a vendored 269-entry JSON cell index under `src/ui/components/` (the `mine-ore-palettes.json` precedent). A tiny `veinAtlas` loader module (lazy shared `Image` + case-insensitive `spriteCell(type, id)` lookup) feeds two swap sites: (1) `veinFieldArt.oreCellArt` draws the cell's `mix:<Id>` sprite instead of the coin, keeping `drawCoin` as the FR-007 fallback for unknown ids; (2) a new 25×25 `OreSprite` component (class `pixel-icon`, so existing 26/20 px CSS sizing and `image-rendering: pixelated` apply unchanged) replaces `PixelIcon` on `mine-vein-{i}` rows (mix lookup, via a new `VeinRow.spriteId`) and on inventory-ledger rows (material lookup — exactly copper/tin/iron/coal/gold hit; every documented gap id was probed absent from the index, so gaps keep their current chrome with zero extra code). `tests/unit/vein-field-art.test.ts` coin goldens are swept in the same change; no other test encodes the old appearance. Zero changes under `designs/`, `src/engine/`, `src/content/`, `src/state/`, `src/lib/`; no save bump; the unmounted `MineScreen` subtree is untouched; contracts 116/118/136/137/138/140 preserved.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18.3, Canvas 2D, Vite 5. Extraction script: plain Node ESM (`.mjs`) using only `node:fs`/`node:zlib` built-ins.

**Primary Dependencies**: none added. Runtime reuses the repo's existing pixel-art integration pattern — `public/assets/**` served via `${import.meta.env.BASE_URL}` (VillageView precedent) — plus a plain `Image` for Canvas2D/DOM blitting. Ponytail rungs 2/3/4 hold throughout.

**Storage**: N/A — no save-schema, migration, or version bump (v21 coal / v22 steam unchanged; FR-008).

**Testing**: CI-only per owner policy — the suite is never run locally. Local gates: `npm run typecheck`, `npm run lint`, `npm run build`. Test sweep in `tests/unit/vein-field-art.test.ts` (rewrite) + `tests/unit/vein-atlas.test.ts` (new mapping coverage). Visual verification via text-only subagent per owner rule (memory: never read screenshots in main context).

**Target Platform**: desktop Chromium + phone widths (existing 136/137 viewports); the swap changes only sprite pixels inside already-sized icon slots.

**Project Type**: web game (Vite + React SPA), fixed 1280×720-scaled viewport.

**Performance Goals**: unchanged — one 1:1 `drawImage` per identified cell per frame (replacing polygon rasterization, strictly cheaper); one extra lazy image request (~269 cells, one 400×425 PNG) at first Mine-tab render.

**Constraints**: visual-only (FR-008); `designs/` read-only; no code comments (owner rule — overrides the `ponytail:` marker habit, 137/142 precedent); npm only, never pnpm; untracked `pnpm-lock.yaml`/`pnpm-workspace.yaml` leftovers stay untouched; tests CI-only; `/frontend-design` gate (Principle XII) MUST run before implement begins — it owns the mixed-icon-language review and may reject a surface (that surface then keeps chrome per FR-006).

**Scale/Scope**: two new source files (`veinAtlas.ts`, `OreSprite.tsx`), two edited (`veinFieldArt.ts`, `VeinField.tsx`) plus `SteamMvpScreen.tsx` call sites; one new vendored JSON + one new PNG asset; one one-shot script (`scripts/extract-vein-atlas.mjs`); two test files (one rewritten, one new). No CSS changes (the `pixel-icon` class carries all sizing).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Spec-Driven Development | PASS — spec 143 final on branch (0d0c4cc); this plan follows specify → plan → tasks → implement. |
| II. Data-Driven Content | PASS — the 269-cell index is vendored declarative data; id→sprite matching is one generic lookup, not per-id branches. No content-table change. |
| III. Decimal Everywhere | PASS — no gameplay quantities touched; the diff is pixels only. |
| IV. Deterministic Engine | PASS — `src/engine/` untouched; extraction is a deterministic one-shot procedure (fixed source files, no RNG, no clock); no engine randomness involved. |
| V. Save Compatibility | PASS — no state-shape change, no migration, no version bump (v21/v22 stay). |
| VI. Incremental Slice | PASS — US1 (field, P1) and US2 (rows/ledger, P2) share the asset pipeline but are independently verifiable; US3 is the regression gate. All land in one visual swap per the owner's single complaint. |
| VII. Player-Respecting Design | PASS — the swap delivers exactly what the designer authored; unknown ids degrade to the current art (FR-007), never a blank tile. No dark patterns, no combat. |
| VIII. Project Knowledge Capture | RETIRED (constitution v3.0.0) — result recorded in the Feature Ledger at implement time. |
| IX. Model-Tiered Delegation | N/A — single dispatched worker for this plan step; implement routes per the coordinator. |
| X. Ponytail Minimalism | PASS — ponytail active. Ladder: extraction uses native `Expand-Archive` + `node:zlib` (rung 3) instead of a zip/PNG dependency (rung 4 refused); the atlas rides the existing `public/assets` + BASE_URL pattern (rung 2); `OreSprite` reuses the `pixel-icon` class so zero CSS is written (rung 2/4); `drawCoin` stays as the already-written fallback instead of new fallback art; the gap exclusion is data-driven (verified: no gap id exists in the index) instead of an allowlist (rung 1). The one-shot script is deleted-or-kept per FR-013 (kept — it IS the documented re-extraction procedure). `/ponytail-debt` runs post-implementation; the zero-comments owner rule replaces `ponytail:` markers for this diff. |
| XI. Composable Extraction | PASS — resolver and stages untouched; no combat code (smoke combat-regex gate unaffected — no UI text changes). |
| XII. Frontend-Design Skill Gate | PASS (planned) — `/frontend-design` MUST be invoked before any implement-step code (first task in tasks.md); it owns the mixed-icon-language review (designer sprites beside kept chrome). This plan records the mapping and mechanics; the gate's binding output governs the surfaces at implement time. |
| XIII. Power Allocation | N/A — no power/allocation semantics touched. |

No violations — Complexity Tracking not needed. Post-design re-check: Phase 1 artifacts (data-model, contracts, quickstart) introduce no new principle surface; gate stands.

## Project Structure

### Documentation (this feature)

```text
specs/143-ore-vein-icons/
├── plan.md              # This file
├── research.md          # Phase 0 output (D1–D9)
├── data-model.md        # Phase 1 output (index shape, lookup semantics, VeinRow extension)
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── ui-contract.md   # Phase 1 output (module seams + preserved contracts)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
designs/                                  # READ-ONLY — extraction sources only
├── mine-veins.pxo                        # layer-1 raw RGBA cel 394×417 @ (3,4) — authoritative art
├── mine-veins-cell-index.csv             # 269 cells: index,type,id,name,column,row,x,y
└── mine-veins.html                       # verification reference (visual, procedural)

public/assets/veins/
└── ore-atlas.png                         # NEW — one-shot extraction output: clean 400×425 sheet,
                                          # 16×17 slots of 25×25 at (col*25, row*25), 3 empty slots
                                          # (13–15,16) transparent

scripts/
└── extract-vein-atlas.mjs                # NEW — documented one-shot procedure (FR-013): reads the
                                          # unzipped layer-1 raw RGBA + the CSV, writes the PNG (node:zlib)
                                          # and the vendored JSON; deterministic, no deps

src/ui/components/
├── mine-vein-cells.json                  # NEW — vendored 269-entry index (script-generated from the CSV;
                                          # same folder + import precedent as mine-ore-palettes.json)
├── veinAtlas.ts                          # NEW — lazy shared Image (BASE_URL path), onAtlasLoad subscription,
                                          # case-insensitive spriteCell("mix"|"material", id) lookup
├── OreSprite.tsx                         # NEW — 25×25 canvas sprite blit, className "pixel-icon" (existing
                                          # CSS sizing + image-rendering: pixelated), repaints on atlas load
├── veinFieldArt.ts                       # EDIT — oreCellArt: mix sprite when atlas ready, drawCoin fallback
│                                         # kept verbatim (FR-007); drawPickaxe/buildBackdrop/mixTone untouched
├── VeinField.tsx                         # EDIT — one effect: redraw current frame when the atlas finishes loading
└── PixelIcon.tsx                         # UNTOUCHED — chrome masks and gap ids keep rendering exactly as today

src/ui/screens/
└── SteamMvpScreen.tsx                    # EDIT — VeinRow gains optional spriteId (set from cell.mixId for
                                          # mine-vein rows); renderVeinRow and the ledger row pick OreSprite
                                          # when spriteCell hits, PixelIcon otherwise. No other site changes.

tests/
├── unit/vein-field-art.test.ts           # EDIT — sweep coin-appearance goldens (FR-010); keep seedFor/
│                                         # shadeOf/polygon/mixTone goldens (buildBackdrop + fallback still use them)
└── unit/vein-atlas.test.ts               # NEW — index mapping coverage: 21 mixes, 5 ledger materials,
                                          # case-insensitivity, gap ids → null, sheet geometry
```

**Structure Decision**: single-project web app layout (unchanged). Assets follow the existing `public/assets/**` + `BASE_URL` pattern (VillageView); the vendored index follows the `mine-ore-palettes.json` verbatim-JSON precedent; the one-shot script is the only new top-level folder.

## Complexity Tracking

> None — Constitution Check passed with no violations.