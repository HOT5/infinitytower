# Phase 0 Research: Screen Sizes — Uniform Scene Surface

All NEEDS CLARIFICATION resolved — the spec carried none; this file records the technical decisions the plan is built on.

## Decision 1: Shared square box at the container seam (not per-element patches)

- **Decision**: `.steam-screen .scene-surface { aspect-ratio: 1 / 1; }` + canvas containment in the same block.
- **Rationale**: the spec's binding decision and FR-004 require one shared rule set at the existing seam introduced by 118 (`styles.css:1149`). The container box normalizes all six tabs from one place; the canvas keeps its frozen intrinsic bitmap.
- **Alternatives considered**:
  - Per-element `aspect-ratio` patch on `.vein-field` only — explicitly out of spec (fixes the symptom per element; leaves the shared seam unwritten).
  - JS measurement/resize of the canvas box — over-built; native CSS covers it (ponytail rung 4). Rejected.

## Decision 2: `object-fit: contain` on the canvas (replaced-element containment)

- **Decision**: canvas set to `width: 100%; height: 100%; object-fit: contain`.
- **Rationale**: `<canvas>` is a replaced element; `object-fit` scales the drawn bitmap inside the element box while preserving intrinsic aspect — the exact letterbox semantics FR-002/FR-003 demand. `image-rendering: pixelated` keeps scaling nearest-neighbor for the frozen pixel art.
- **Alternatives considered**:
  - `background-size: contain` on a div with the art as an image — the art is canvas-drawn, not an image; would require re-authoring the art pipeline. Rejected (violates FR-005).
  - Redrawing VeinField square — violates the 115/116 frozen-art freeze. Rejected.

## Decision 3: Letterbox bands use the canvas element's existing background

- **Decision**: bands appear inside the `.vein-field` element, painted by its existing `background: #202529` (styles.css:1232). No new color, no new element.
- **Rationale**: with `object-fit: contain` the bands lie inside the element box, and the element's own CSS background shows through. Forest (`#forest-scene`, line 1150) has the same background; OutpostMap needs none (square canvas → no bands).
- **Alternatives considered**: adding a background to `.scene-surface` itself — unnecessary; the surface div is never visible beyond the canvas. Rejected (extra rule for no visual effect).

## Decision 4: Breakpoint behavior comes free from grid stretch — no new media rules

- **Decision**: no per-breakpoint rules added.
- **Rationale**: at ≥960 `.scene-surface` is a grid item of `.side-ledger` (styles.css:1185–1188); at ≤959 `.summary`/`.side-ledger` are `display: contents` so the div is a grid item of single-column `main` (styles.css:1122–1128). Grid items stretch to column width in both regimes, and `aspect-ratio` derives height from that width — the investigation's measured column widths (440.3 / 911 / 446 / 341) are the box widths at every breakpoint. None of the 959/470/365/471/688 rules touch the surface or its canvas; `aspect-ratio` appears nowhere else in styles.css.
- **Alternatives considered**: fixed pixel heights per breakpoint — brittle and violates the shared-rule requirement. Rejected.

## Decision 5: `height: 100%` on the canvas resolves against the aspect-ratio-derived container height

- **Decision**: rely on definite-height resolution (grid item + `aspect-ratio` gives a definite used height); verify by measurement in the implement step.
- **Rationale**: percentage heights resolve against a definite container height; an `aspect-ratio` box on a stretched grid item is definite in Chromium (the only target for this app's verification).
- **Fallback if measurement disagrees**: move the box onto the canvas — `.steam-screen .scene-surface canvas { width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; }`. Same visual result (square element, contained bitmap), container height then follows content. Recorded here so the implement step does not re-research.

## Decision 6: Verification is Playwright DOM measurement, text-only

- **Decision**: headless Playwright (1.61.1, already a devDependency) on a temp Vite server on a free port (never the owner's 5173); fresh profile; measure `getBoundingClientRect()` per tab per breakpoint; compare against the investigation baseline table; no screenshots (owner rule; screenshots last resort).
- **Rationale**: the report's measurements were produced exactly this way, making the baseline directly comparable; SC-001/SC-003 are pure box comparisons.
- **Alternatives considered**: unit tests on styles.css — CSS layout is not jsdom-testable; vitest+jsdom does not compute layout. Rejected. Manual visual check — forbidden by the text-only rule as first resort.