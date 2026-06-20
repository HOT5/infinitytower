# Implementation Plan: Fixed 1280×720 Viewport

**Branch**: `008-fixed-viewport-size` | **Date**: 2026-06-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-fixed-viewport-size/spec.md`

## Summary

A **presentation-only** change that renders the whole app on a single fixed **1280×720 (16:9)
stage** instead of the current fluid `max-width: 1024px` shell. One stage, authored once, so the
internal layout never reflows with the browser window. Fit rule (clarified): on windows ≥
1280×720 the stage stays **pixel-exact 1:1**, centered, with app-background margin (no upscaling);
on smaller windows it **scales down uniformly** (16:9) to stay fully visible — no scrollbars, no
clipping, no stretch. Implementation = a fixed `.stage` wrapper + `transform: scale()`, a ~6-line
resize effect that sets a `--stage-scale` CSS variable from a pure `fitScale()` helper, and
**removal** of the viewport-keyed `@media (max-width: 640px)` restack rules (they fire on the
window, not the stage, and would reflow the internal layout on small screens — violating the whole
point). No engine, content, state, or save changes.

## Technical Context

**Language/Version**: TypeScript (strict), React + Vite (existing).
**Primary Dependencies**: none added. Native CSS `transform: scale()` + one `window` resize
listener. No layout/scaling library.
**Numbers**: `fitScale(winW, winH)` works in plain `number` px — pure **UI layout** math, not a
gameplay quantity, so `Decimal` does not apply (Constitution III covers gameplay values only).
**Storage**: localStorage JSON save — **unchanged**; no new fields, no version bump, no migration.
**Testing**: Vitest. Unit-test the pure `fitScale` helper (`tests/unit/viewport.test.ts`); extend
`tests/smoke/app.test.tsx` to assert the `.stage` wrapper renders (jsdom has no layout engine, so
pixel scaling itself is covered by the unit test, not the smoke test).
**Target Platform**: web (landscape desktop / tablet shell), existing.
**Project Type**: single web app (existing 4-layer `content → engine → state → ui`).
**Performance Goals**: 60 fps; the resize listener does one `min()` calc per resize event and sets
a CSS variable — no per-frame work, no layout thrash inside the scaled stage.
**Constraints**: presentation-only; preserve 16:9 (never stretch); no upscaling past 1:1; full
content always visible; no internal reflow on resize; accessibility baseline (operable when scaled,
meaning not by size alone).
**Scale/Scope**: ~3 files (`App.tsx`, `styles.css`, `index.html`) + 1 tiny helper + 2 tests; no
engine/state/content/save files touched.

## Constitution Check

*GATE: must pass before and after design.*

- **I. Spec-Driven**: spec approved (checklist 16/16 ✅), 2 clarifications resolved (large-window
  pixel-exact; small-window scale-to-fit) before any code. ✅
- **II. Data-Driven Content**: no content added or changed; nothing data-driven involved. ✅ (N/A)
- **III. Decimal Everywhere**: no gameplay numbers touched. `fitScale` is pixel-layout math (UI
  only), explicitly outside the Decimal mandate. ✅
- **IV. Deterministic Pure Engine**: **no engine changes.** `fitScale(w, h)` is a pure function;
  reading `window.innerWidth/Height` happens in the UI layer (a React effect), never in `engine/`.
  No RNG, no clock reads in the engine. ✅
- **V. Save Compatibility**: no persisted state, no schema/version change, no migration. ✅
- **VI. Incremental Slices**: P1 fixed 1280×720 stage ships alone (a usable increment); P2
  scale-to-fit and P3 resize-stability layer on independently. ✅
- **VII. Player-Respecting**: consistent, predictable layout; honest presentation; no dark
  patterns. ✅
- **VIII. Obsidian Vault**: `kb/click-kb` work note + decisions updated on completion (post-impl
  gate); `after_plan` `obsidian-mind.log-plan` hook available now. ⏳
- **IX. Model-Tiered Delegation**: small contained UI change orchestrated directly; implementation
  Sonnet-tier, verification (typecheck/lint/test) Haiku-tier. ✅
- **X. Ponytail (NON-NEGOTIABLE)**: skill active (`full`). Laziest working path: native CSS
  `transform: scale()` (no library), the smallest JS that the platform forces (CSS `calc()` cannot
  divide a length by a length, so the fit ratio must be computed in JS — a ~6-line effect + one
  pure helper), **delete** the now-harmful media queries rather than add code, fewest files,
  smallest diff. One runnable check per non-trivial bit (`fitScale` unit + stage smoke).
  `ponytail:` comments on (a) why the scale is computed in JS, (b) keeping the existing
  portrait rotate-hint as-is. ✅

No violations → Complexity Tracking empty.

### Phase-1 artifacts (research/data-model/contracts/quickstart): intentionally skipped

`ponytail:` Presentation-only feature with **zero** `NEEDS CLARIFICATION` remaining (both
resolved in the spec's Clarifications), **no new entities or persisted data** (so no
`data-model.md`), and **no new external interface** (so no `contracts/`; the UI contract is the
spec's acceptance scenarios). Validation lives in the existing Vitest harness rather than a
separate `quickstart.md`. This mirrors features 006 and 007's lean plans. Upgrade path: add these
files only if the feature later grows new state or a public surface.

## Project Structure

```text
src/lib/viewport.ts             # NEW: fitScale(winW, winH) → number (pure; ≤1, preserves 16:9)

src/ui/
├── App.tsx                     # wrap shell in .viewport-backdrop > .stage; resize effect sets --stage-scale
└── styles.css                  # .viewport-backdrop (fixed, centered, bg) + .stage (1280×720, scale var);
                                #   .app-shell fills the stage; DELETE max-width:640px restack rules

index.html                      # html/body: full-height, no scroll, centered stage backdrop

tests/
├── unit/viewport.test.ts       # NEW: fitScale edge cases (exact, larger→1, smaller→<1, non-16:9)
└── smoke/app.test.tsx          # + assert the .stage wrapper renders around the app
```

**Structure Decision**: extend the existing `ui/` layer plus one tiny `lib/` helper; no
engine/state/content/save changes. New work = 1 pure helper + 1 unit test; everything else is
edits to 3 existing files (`App.tsx`, `styles.css`, `index.html`) and one smoke-test addition.

### Approach notes (the non-obvious bits)

- **The stage (US1, CSS)**: a full-window `.viewport-backdrop` (`position: fixed; inset: 0; display: grid;
  place-items: center; overflow: hidden;` + paper background) centers a `.stage`
  (`width: 1280px; height: 720px; transform: scale(var(--stage-scale, 1)); transform-origin:
  center;`). `.app-shell` drops `max-width: 1024px` / outer margins and fills the stage
  (`width: 100%; height: 100%; margin: 0;`). Because the stage is always 1280px wide internally,
  no element inside ever reflows from window size — only the outer `scale()` changes (FR-006).
- **Fit scaling (US2/US3, JS)**: `fitScale(w, h) = Math.min(1, w / 1280, h / 720)` — never
  upscales (`min(1, …)` ⇒ pixel-exact on large windows, FR-003), uniform on both axes (no stretch,
  FR-002/SC-004), limiting-dimension on non-16:9 windows (letterbox/pillarbox via the centered
  grid + background, FR-004). A `useLayoutEffect` runs the fit before first paint and adds a `resize`
  listener, computes the scale, and sets
  `root.style.setProperty("--stage-scale", String(fitScale(innerWidth, innerHeight)))`; cleanup
  removes the listener. `ponytail:` computed in JS only because CSS `calc()` cannot divide a length
  by a length to yield the unitless scale factor — the platform forces this handful of lines.
- **Removing dead/harmful rules (FR-008)**: the existing `@media (max-width: 640px)` blocks
  (`.shell-body`, `.home-screen`, `.stats-screen`, `.nav-rail__list`) key off the **viewport**
  width, not the stage. With a scaled stage they would still match on a small browser window and
  restack the internal layout — directly violating FR-006. They are **deleted**. The
  `@media (orientation: portrait)` rotate-hint is kept as-is (`ponytail:` leaving working code
  alone; the scaled stage already shows the full landscape layout, so the hint is harmless — remove
  later only if it tests poorly).
- **Resize during play (US3)**: only the CSS variable changes on resize; React state, the store,
  and the in-progress fight are untouched, so gameplay continues uninterrupted (FR-009/SC-006).

## Phases

1. **Stage scaffold (P1/US1)**: add `.viewport-backdrop`/`.stage` to `styles.css`, wrap the shell in
   `App.tsx`, repoint `.app-shell` to fill the stage, adjust `index.html` (full-height, no scroll).
2. **Fit scaling (P2/US2)**: add `src/lib/viewport.ts` `fitScale` + unit test; wire the resize
   effect in `App.tsx` to set `--stage-scale`; delete the `max-width: 640px` restack media queries.
3. **Resize stability + verification (P3/US3)**: confirm no internal reflow on resize, extend the
   smoke test for the `.stage` wrapper, run typecheck/lint/test.

## Complexity Tracking

No constitutional violations — section intentionally empty.
