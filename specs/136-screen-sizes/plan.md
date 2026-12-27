# Implementation Plan: Screen Sizes — Uniform Scene Surface

**Branch**: `HOT5/136-screen-sizes` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

All six Steam Age tabs must render the scene surface at identical, square dimensions at every breakpoint (1440/959/470/365). The Mine tab deviates because its frozen 400×250 VeinField canvas keeps its intrinsic 1.6:1 aspect under the shared `height: auto` rule, rendering 37.5% shorter than the five square-canvas tabs. The adopted fix (binding coordinator decision): one CSS rule block at the existing `.steam-screen .scene-surface` seam in `src/ui/styles.css` — give the surface a shared square box (`aspect-ratio: 1/1`) and contain each canvas inside it (`object-fit: contain`). Zero art, palette, engine, content, or save changes; the Mine field letterboxes inside the box instead of shrinking it.

## Technical Context

**Language/Version**: TypeScript 5.5, React 18.3, plain CSS (no framework), Vite 5.

**Primary Dependencies**: none added. Native CSS only: `aspect-ratio`, `object-fit` (ponytail ladder rungs 4–5). Playwright 1.61.1 already installed as a devDependency for verification.

**Storage**: N/A — purely presentational change; no save-schema or state change.

**Testing**: Playwright DOM measurement (text-only, no screenshots per owner rule); `npm run typecheck` + `npm run lint` locally; unit tests CI-only per owner policy.

**Target Platform**: desktop Chromium via Playwright at 1440×900; phone widths 959/470/365.

**Project Type**: web game (Vite + React SPA).

**Performance Goals**: none — static layout properties only.

**Constraints**: zero code comments (owner rule); no per-tab selectors (FR-004); no changes outside the scene-surface CSS block (SC-004); npm only.

**Scale/Scope**: one rule block in `src/ui/styles.css` (line 1149 seam); verification script.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Spec-Driven Development | PASS — spec 136 final on branch; this plan follows the SDD flow. |
| II. Data-Driven Content | N/A — no content change; `mine-ore-palettes.json` untouched (FR-005). |
| III. Decimal Everywhere | N/A — no gameplay quantities touched. |
| IV. Deterministic Engine | N/A — `src/engine/` untouched; canvas draws are unchanged. |
| V. Save Compatibility | PASS — no state shape change, no migration; every existing profile sees the fix. |
| VI. Incremental Slice | PASS — one independently shippable CSS change. |
| VII. Player-Respecting Design | PASS — uniform sizing; frozen Mine art preserved exactly (letterboxed, never cropped/stretched); no combat, no countdowns. |
| VIII. Project Knowledge Capture | RETIRED (constitution v3.0.0). |
| IX. Model-Tiered Delegation | N/A — single-worker step. |
| X. Ponytail Minimalism | PASS — native CSS features (`aspect-ratio`, `object-fit`), one rule block, no stylesheet refactor, no new dependency. Fallbacks (JS measurement, per-element patch) rejected as over-built or symptom-fixing. |
| XI. Composable Extraction | N/A — resolver untouched; no combat anywhere. |
| XII. Frontend-Design Skill Gate | PLAN RECORDS THE GATE — `/frontend-design` MUST be invoked before the CSS edit in the implement step (FR-008, blocking). This plan step touches no code. |
| XIII. Power Allocation | N/A — no gameplay semantics touched. |

No violations — Complexity Tracking not needed.

> **Superseded (151 audit note)**: "uniform sizing" above no longer holds for Forest — the Forest scene is CSS-cropped (`object-fit: cover` in a clamped-height `.forest-frame`), owner-approved; the other tabs keep the shared square treatment. Restyling the other screens like Forest is a separate design track (Orca Item 154), out of feature 151's scope.

## Project Structure

### Documentation (this feature)

```text
specs/136-screen-sizes/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (N/A note — presentational only)
├── quickstart.md        # Phase 1 validation guide
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/ui/
├── styles.css                       # THE ONLY EDITED FILE — one rule block at line 1149
├── screens/SteamMvpScreen.tsx       # read-only: scene-surface markup (line 1803), per-tab scene choice (996–1011)
└── components/
    ├── ForestScene.tsx              # read-only: canvas 250×250 (frozen)
    ├── VeinField.tsx                # read-only: canvas 400×250 (frozen)
    └── OutpostMap.tsx               # read-only: canvas 192×192 (frozen)
```

**Structure Decision**: single-project web app. The fix is one file; no new modules, no new directories.

## The CSS Change (precise map)

### The seam today — `src/ui/styles.css:1149`

```css
.steam-screen .scene-surface canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; }
```

`.scene-surface` itself has **no other rule** in the stylesheet (verified by grep: line 1149 is the only `.scene-surface` match), and `aspect-ratio` is used nowhere in the file. The canvas rule forces width to the column and lets `height: auto` follow each canvas's intrinsic aspect — the root of the deviation.

### The change — replace that one line with one shared block

```css
.steam-screen .scene-surface { aspect-ratio: 1 / 1; }
.steam-screen .scene-surface canvas { display: block; width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
```

That is the entire diff. No per-tab selectors, no breakpoint blocks, no `ponytail:` comments (nothing is a shortcut; the native properties ARE the design).

### Why each tab behaves correctly

- **Box geometry**: `.scene-surface` is a grid item — of `.side-ledger` (grid at ≥960, styles.css:1185–1188) or of `main`'s single-column grid at ≤959 (`.summary`/`.side-ledger` become `display: contents`, styles.css:1122–1128). Grid items stretch to the column width by default, so width stays exactly the measured column width (440.3 / 911 / 446 / 341); `aspect-ratio: 1/1` derives height = width → a square box at **every** breakpoint with one shared rule.
- **Forest (250×250)**: square bitmap in a square box with `object-fit: contain` → exact fill; the box dimensions equal the pre-fix rendering (column width, square). Visually unchanged.
- **Workshop/Power/Tower/Inventory (OutpostMap 192×192)**: same as Forest. The OutpostMap canvas has no background rule — irrelevant, because a square canvas produces no letterbox bands. No new colors anywhere.
- **Mine (VeinField 400×250)**: the canvas element fills the square box (`width/height: 100%`); `object-fit: contain` scales the bitmap to fit entirely — full width, height = width/1.6 — centered, never cropped, never distorted. The bands above/below sit inside the canvas element and are painted by its **existing** CSS background `#202529` (`.steam-screen .vein-field`, styles.css:1232). `image-rendering: pixelated` is retained for the frozen pixel art.
- **Border/box model**: global `box-sizing: border-box` (styles.css:68) keeps the existing 1px border on `#forest-scene` (line 1150) and `.vein-field` (line 1232) inside the element box — element box = container box.

### Interacting rules checked (none conflict)

- **118 breakpoints** (959/470/365 + the 688/471 rules at lines 1117–1285): none of them touch `.scene-surface`, its canvas, or any `aspect-ratio`; they cover action rows, routes, wallet, forest-gather, inventory rows. The square box derives from the column width at each breakpoint, so it holds at all of them automatically — no per-breakpoint rule is needed or added.
- **Per-tab overrides**: `#forest-scene` / `.vein-field` rules only set background/border/radius — compatible with `object-fit: contain` (bands inherit the background). No tab sets height or aspect on the canvas.
- **`height: 100%` resolution**: the container's height is definite (grid item + `aspect-ratio`), so the canvas percentage height resolves. Fallback if a browser disagreement appears in measurement: move the box onto the canvas itself — `.steam-screen .scene-surface canvas { width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; }` (identical visual result; recorded in research.md).
- **Sticky column overflow** (≥960): `.side-ledger` has `max-height` + `overflow: auto` (styles.css:1120/1186–1187) — the taller Mine surface simply scrolls; per spec, page-height variance is out of scope.
- **`.scene-caption`** (line 1148) sits above the surface, untouched.

## Implementation Order (for the tasks/implement steps)

1. `/frontend-design` gate (Constitution XII / FR-008) — **blocking, before any CSS edit**.
2. Edit the one rule block at `src/ui/styles.css:1149`.
3. Verify per quickstart.md: Playwright DOM measurements at all four breakpoints, text-only; `npm run typecheck`, `npm run lint`.
4. `/ponytail-debt` (nothing expected to mark), Feature Ledger update, commit + push on `HOT5/136-screen-sizes`.

## Verification Plan (text-only, per FR-008 / owner no-screenshot rule)

Playwright DOM measurement on a temp Vite dev server (free port, never 5173; fresh profile), full detail in [quickstart.md](./quickstart.md):

- **SC-001**: at each of 1440×900 / 959 / 470 / 365, click through all six tabs; `.scene-surface` `getBoundingClientRect()` width and height equal across tabs within 1px and width == height (square).
- **SC-002**: Mine tab — canvas attributes still 400×250 (art untouched); computed `object-fit: contain`; rendered content ratio = intrinsic 1.6 within 1% (derived from element box + object-fit geometry); no cropping (contained by definition of `contain`).
- **SC-003**: five non-Mine tabs' surface dimensions equal the investigation baseline (440.3 / 911 / 446 / 341 square); diff inspection shows zero changes under `src/engine/`, `src/content/`, palette JSON, canvas-art modules, save schema.
- **SC-005**: Mine surface height == Forest surface height at every viewport; zero console errors during the run; no horizontal/vertical overflow at 365 (`documentElement.scrollWidth <= innerWidth`).

## Complexity Tracking

No constitution violations — table not filled.