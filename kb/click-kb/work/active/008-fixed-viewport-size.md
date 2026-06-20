---
id: 008-fixed-viewport-size
status: implemented
spec: ../../../../specs/008-fixed-viewport-size/spec.md
plan: ../../../../specs/008-fixed-viewport-size/plan.md
updated: 2026-06-20
---

# 008 Fixed 1280×720 Viewport

## Shipped

- The whole app now renders on a single fixed **1280×720 (16:9) stage** instead of the fluid
  `max-width: 1024px` shell. The internal layout never reflows with the browser window.
- Fit rule (clarified): on windows ≥ 1280×720 the stage stays **pixel-exact 1:1**, centered, with
  app-background margin (no upscaling); on smaller windows it **scales down uniformly** (16:9), fully
  visible — no scrollbars, no clipping, no stretch.
- Implementation: a `.viewport-backdrop` (fixed, full-window, paper background, `overflow: hidden`)
  containing a `.stage` (`1280×720`, absolutely centered via `translate(-50%,-50%)` then
  `scale(var(--stage-scale))`). `.app-shell` fills the stage.
- A pure `fitScale(w,h) = Math.min(1, w/1280, h/720)` helper (`src/lib/viewport.ts`) drives the scale,
  set on `:root` by a mount-once `useLayoutEffect` resize listener in `App.tsx` (runs before first
  paint; only mutates the CSS variable, never game state, so live resize never interrupts a fight).
- Removed the three viewport-keyed `@media (max-width: 640px)` restack rules (`.home-screen`,
  `.stats-screen`, `.shell-body`/`.nav-rail__list`) — they keyed off the window, not the stage, and
  would have reflowed the internal layout on small windows.
- Presentation-only: no engine, content, state, or save changes.

## Validation

- `npm run typecheck` passed.
- `npm run lint` passed (with the existing `@typescript-eslint` TypeScript-version warning).
- `npm run test` passed: 143 tests (added `tests/unit/viewport.test.ts` (6) + a stage-wrapper smoke test).
- Browser-verified the geometry at 1920×1080 (scale 1, centered), 1280×720 (exact), 800×600 (scale
  0.625, fully visible), and 1000×1000 (non-16:9 letterbox, scale 0.781): always 16:9, centered, fully
  visible, no distortion, no document scroll.

## Notes / Gotchas

- **Centering an oversized box under transform**: grid `place-items: center` clipped the stage on
  windows smaller than 1280×720 (the unscaled box overflowed, and `transform-origin: center` did not
  recentre the scaled result). Fix: absolute `top/left: 50%` + `translate(-50%,-50%) scale(...)`.
- **CSS can't compute the fit scale**: `calc()` cannot divide a `<length>` by a `<length>`, so the
  unitless `scale()` factor must come from JS — a ~6-line effect, no library (`ponytail:`).
- **Stale-cache incident**: the editor's read/edit tools served pre-007 cached content mid-session,
  and editing on top of it clobbered committed feature-007 code in `App.tsx`/`styles.css`/
  `app.test.tsx`. Recovered with `git checkout HEAD -- <files>` and re-applied against fresh content
  verified via `git show`/`Get-Content`. Lesson: cross-check inherited files with git/terminal before
  editing when read_file disagrees with the running app.
- Native browser dialogs (`window.alert`/`confirm`/`prompt`) are exempt from the fixed stage (OS-level,
  outside the stage) — clarified in the spec during analysis.
