# Implementation Plan: Forest Riverbank Fidelity

**Branch**: `HOT5/142-riverbank-fidelity` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Close the owner's two reported fidelity gaps against the Forest riverbank design, UI/interaction only. (1) Give "Gather flint" a minimal button-triggered in-scene pickup response (~0.6 s, reduced-motion still pose at 0.35 s) drawn on the existing Forest canvas from existing art primitives: a resting cluster of three flint shards on the baked footpath at (90, 163) that hops with scattered dust clods on press. (2) Delete the four invisible on-canvas hotspot buttons from feature 141 and re-home the riverbank actions as four visible labeled `VeinRow`s — "Fill up bucket", "Dig clay", "Dig gravel", "Dig dirt" — in the Forest panel's existing two-column action-button grid, reusing `renderVeinRow`, the existing gather dispatch, the existing announcement wording, and the existing riverbank animation window; water stays bronze-gated with the blocker text as its visible locked reason. The scene canvas becomes strictly display-only (contract 116): `ForestScene` loses its `waterLocked`/`onGather` props and hotspot block, and gains one handle method `pulse(key)` that stamps the animation clock. Contracts 118/136/137/138/140 and the Power tab "Draw water" row are untouched. Zero engine, content, state, save-schema, or dependency changes.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18.3, Canvas 2D, Vite 5.

**Primary Dependencies**: none added — plain Canvas 2D + existing paint kit (`paint.box`/`poly`/`oval`/`segment`), existing `VeinRow`/`renderVeinRow` row system, existing `onActionClick` dispatch path. Ponytail ladder rungs 2/4 hold throughout (reuse, no new library).

**Storage**: N/A — no save-schema, migration, or version bump (spec Scope Boundary; FR-011).

**Testing**: CI-only per owner policy. Local gates: `npm run typecheck`, `npm run lint`, `npm run build`. Appended checks in `tests/unit/ui/SteamMvpScreen.test.tsx` (DOM: buttons, grants, gate, display-only canvas, `data-forest-flint` counter) and one painter determinism check in `tests/unit/ui/forestScene.test.ts` (stubKit pattern). Playwright/manual playtest via `/web-game-playtest` per quickstart.

**Target Platform**: desktop Chromium + phone widths 1440/959/470/365 (136/137 acceptance viewports); text-only verification per owner rule.

**Project Type**: web game (Vite + React SPA), fixed 1280×720-scaled viewport.

**Performance Goals**: unchanged — one extra resting paint call per frame (three small shards) inside the existing rAF draw; no new offscreen canvases, no new per-frame allocations beyond the existing pattern.

**Constraints**: zero code comments anywhere (owner rule — overrides the `ponytail:` marker habit, 137 precedent); npm only, never pnpm; no new dependencies; `designs/` is read-only reference (research D8 — do NOT regenerate the preview despite the spec's regeneration convention); tests are CI-only; do not touch the owner's dev server.

**Scale/Scope**: three source files edited (`ForestScene.tsx`, `forestRiverbankArt.ts`, `SteamMvpScreen.tsx`), one CSS block deleted (`styles.css` `.riverbank-action` rules), two test files appended. No new source files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Spec-Driven Development | PASS — spec 142 final on branch (e598428); this plan follows specify → plan → tasks → implement. |
| II. Data-Driven Content | PASS — no content-table change; the four gather sources (`forest-clay`/`forest-gravel`/`forest-dirt`/`spring-water`) already exist as declarative data from 141 and are reused verbatim. Button labels are UI copy, not game content. |
| III. Decimal Everywhere | PASS — all quantities flow through the existing Decimal inventory and gain-diff; no native-number gameplay math introduced. |
| IV. Deterministic Engine | PASS — `src/engine/` untouched; the flint response is draw-time math off the UI scene clock (same posture as 138/141 animations); no `Math.random()`/`Date.now()` added under engine. |
| V. Save Compatibility | PASS — no state-shape change, no migration, no version bump; gathered resources persist through the existing save flow untouched. |
| VI. Incremental Slice | PASS — both stories are P1 and independently testable (US2 flint ships without US1 buttons and vice versa); they land together per the owner's single fidelity report. |
| VII. Player-Respecting Design | PASS — actions become visible and labeled (the reported discoverability gap); the locked state explains itself with the existing blocker text; reduced motion degrades to a still pose with the grant intact; no combat, no countdowns. |
| VIII. Project Knowledge Capture | RETIRED (constitution v3.0.0) — result recorded in the Feature Ledger at implement time. |
| IX. Model-Tiered Delegation | N/A — single dispatched worker for this plan step; implement step routes per the coordinator. |
| X. Ponytail Minimalism | PASS — ponytail active. Ladder: reuse `renderVeinRow` + existing CSS (rung 2/4), reuse the riverbank timing constants and timestamp mechanism (rung 2), reuse terrain/gravel art vocabulary for the flint shards (rung 2). Deleted: hotspot block, `.riverbank-action` CSS, dead `RIVERBANK.label` field. No new files, no new dependencies, no abstraction. The zero-comments owner rule replaces `ponytail:` markers for this diff. `/ponytail-debt` runs post-implementation as mandated. |
| XI. Composable Extraction | PASS — resolver and stages untouched; gathering reuses the existing steam/vein commands; no combat anywhere (smoke combat-word gate stays green — new labels contain no forbidden words). |
| XII. Frontend-Design Skill Gate | PASS — `/frontend-design` was invoked at this plan step (before any visual planning) and its binding decisions are recorded in research D1–D6 and contracts/ui-contract.md: resting-shard cluster on the footpath, 0.6 s pop with staggered hop + dust clods, primary-row button grid, shared locked-reason/announcement vocabulary. Implement step writes no design decisions of its own beyond these. `/web-game-playtest` is named for verification; `/pixelfx`-class gate is satisfied by reusing existing primitives with no new FX system. |
| XIII. Power Allocation | N/A — no power/allocation semantics touched; the Power tab is untouched. |

No violations — Complexity Tracking not needed. Post-design re-check: the Phase 1 artifacts (data-model, contracts, quickstart) introduce no new principle surface; gate stands.

## Project Structure

### Documentation (this feature)

```text
specs/142-riverbank-fidelity/
├── plan.md              # This file
├── research.md          # Phase 0 output (D1–D9)
├── data-model.md        # Phase 1 output (UI shapes and constants only)
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── ui-contract.md   # Phase 1 output (binding labels, announcements, DOM surface)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/ui/
├── components/
│   ├── ForestScene.tsx           # EDIT: delete hotspot block + waterLocked/onGather props;
│   │                             #   + pulse(key) handle method; + flint draw in the anim loop
│   └── forestRiverbankArt.ts     # EDIT: drop dead RIVERBANK.label; + FLINT_SPOT,
│                                 #   SceneAnimKey, paintFlint(paint, elapsed|null)
├── screens/SteamMvpScreen.tsx    # EDIT: + riverbankVeinRows (4 rows), onRiverbankPress handler,
│                                 #   flint pulse call in onVeinGather; ForestScene props updated
├── styles.css                    # EDIT: delete .riverbank-action rules only (3 blocks)
├── engine/ · content/ · state/   # UNTOUCHED — FR-011
tests/unit/ui/
├── SteamMvpScreen.test.tsx       # EDIT: append forest-scene DOM checks
└── forestScene.test.ts           # EDIT: append flint painter stubKit check
designs/                          # UNTOUCHED — read-only owner reference (research D8)
```

**Structure Decision**: single-project web app; no new source files, no new directories.

## The Change (precise map, grounded in live source)

### A. `forestRiverbankArt.ts` — flint art beside the riverbank responses

- Remove the `label` field from the four `RIVERBANK` entries (dead after FR-002; research D9). `x`/`y`, `RiverbankAction`, `RIVERBANK_ACTIONS`, `RIVERBANK_DURATION` (0.6), `RIVERBANK_STILL` (0.35) unchanged.
- Add `export type SceneAnimKey = RiverbankAction | "flint";` and `export const FLINT_SPOT = { x: 90, y: 163 }` (research D1 — on the footpath band `|y − (168 + 9·sin(x/24))| < 9`, ~129 px from the river centerline).
- Add `paintFlint(paint: PaintKit, elapsed: number | null): void`:
  - Resting pose (`elapsed === null`): three small shards (~4–6 px) in a loose cluster on the path — body `#303e47` (gravel-stone tone), highlight `#a7ac83` (terrain-rock tone), one `#17242788` shadow oval; same poly/box vocabulary as the terrain scatter (forestSceneArt.ts:557–575).
  - Active pose: staggered sine hop (~7 px peak, the middle shard first) plus 2–3 `paint.box` dust clods scattering from the spot and fading across the 0.6 s window — the crumb pattern of `paintRiverbankImpact`, not a new particle system (research D2).

### B. `ForestScene.tsx` — display-only canvas + one trigger method

- Delete the `RIVERBANK_ACTIONS.map(...)` hotspot `<button>` block (FR-002) and the `waterLocked` / `onGather` props.
- Extend `ForestSceneHandle`: `pulse(key: SceneAnimKey): void` — stamps `riverbankRef.current[key]` for the four riverbank actions (existing mechanism) or `flintRef` for flint, and for flint bumps a `data-forest-flint` counter attribute on the canvas (test hook; `data-forest-falling`/`data-forest-falls` precedent, research D6).
- In `drawRef.current`: after `paintDirtPatch`, draw the flint cluster with the same active/still pose logic as the riverbank loop (`age < RIVERBANK_DURATION`, reduced → `RIVERBANK_STILL`). Draw order: flint is ground-level art beside the patches, under the tree layer — the spot is clear of the hero trunk (132, 171).
- Untouched: canvas element (`aria-hidden`, 500×500 — 137), offsets (36/116 — 137), terrain/water/tiling (137/140), fall simulation and readouts (138), audio, reduced-motion listener.

### C. `SteamMvpScreen.tsx` — visible buttons + wiring

- Port the existing `onGather` closure (lines 1002–1012) into `onRiverbankPress(resource: RiverbankAction): void`, byte-identical semantics: resolve via `allTabAction`, snapshot inventory, `onActionClick(action)` (blocker branch announces "Alloy bronze to unlock this." and returns without dispatch — FR-006), gain diff, announcement `Dug 1 clay.` / `Collected 1 gravel.` / `Collected 5 water.` (current wording incl. gravel's "Collected" verb — FR-004), then `forestSceneRef.current?.pulse(resource)` on gain > 0.
- Add `riverbankVeinRows: VeinRow[]` (four rows, `primary: true`, ids `forest-water`/`forest-clay`/`forest-gravel`/`forest-dirt`, verbs and details per contracts/ui-contract.md). The water row's `reason` = `describeBlocker(riverWater.blocker)` when pre-bronze, else `""` — `renderVeinRow` then supplies `aria-disabled`, the locked button look (styles.css:1087), the visible reason line, and `aria-describedby` for free (research D4).
- Render `{...forestVeinRows, ...riverbankVeinRows}` in `#forest-actions` (order: wood, flint, water, clay, gravel, dirt).
- `onVeinGather`: add `if (sourceId === "forest-flint") forestSceneRef.current?.pulse("flint");` beside the existing `fell()` line — unconditional like wood (the flint row has no reason/complete state; FR-007 gather behavior unchanged).
- `<ForestScene ref={...} />` — props dropped; nothing else in the screen changes. Panel paragraphs (incl. `#forest-water-requirement`), the forest-route block, the Power tab `powerRowList`, and `renderRow`/`onActionClick` itself are untouched (FR-006/FR-010).

### D. `styles.css` — deletion only

Delete the three `.riverbank-action` rules (overlay positioning, `aria-disabled` cursor, focus outline — lines ~1153–1165). `.forest-scene` (canvas sizing wrapper) stays; no geometry, grid, or surface rule changes (136). No new CSS: the rows reuse `.forest-gather`/`.button` styling as-is.

### E. Tests (CI-run; appended, never rewritten)

- `SteamMvpScreen.test.tsx` — inside the existing "Steam MVP shell — forest scene" describe: (a) six labeled buttons visible in `#forest-actions` with the owner's exact label strings; (b) `#forest-clay`/`#forest-gravel`/`#forest-dirt` press → +1 stock, announcement wording, one grant per press; (c) pre-bronze `#forest-water` → `aria-disabled="true"`, press announces "Alloy bronze to unlock this.", water stays 0; after the existing bronze walkthrough seed → one press grants exactly 5 Water; (d) `.forest-scene` contains zero interactive elements and the existing "ignores clicks on the display-only scene canvas" test still passes; (e) `data-forest-flint` increments once per "Gather flint" press with the announcement unchanged.
- `forestScene.test.ts` — one stubKit check: `paintFlint` deterministic across two runs, error-free at rest and mid-animation.

## Owner rules encoded for the implement step

1. **Zero code comments** anywhere in the diff (no `ponytail:` markers either — they are comments).
2. **Tests are CI-only** — no local `npm test`; targeted `typecheck`/`lint`/`build` gates are the local standard.
3. **npm only, never pnpm**; no new dependencies.
4. **`designs/` is read-only** — do not regenerate the preview even though a shared art module changed (research D8 supersedes the spec's regeneration convention).
5. **Sweep old-mechanic tests** — research D7 verified none encode the hotspots; the display-only and combat-word gates must keep passing, and the sweep re-runs at implement time (grep for `riverbank-action`, hotspot labels, hotspot ids) so no stale mechanics survive.
6. `/ponytail-debt` runs after implementation (nothing to harvest is the expected outcome given rule 1).

## Complexity Tracking

No Constitution Check violations — table not required.