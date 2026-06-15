---
date: "2026-06-15"
description: "Spec-driven development log for the Whiteboard UI Theme (Excalidraw-style) reskin — tracks the Spec Kit specify, plan, tasks and implement lifecycle and links back to the source spec."
project: "Whiteboard UI Theme"
status: active
tags:
  - work-note
  - sdd
  - ui
---

# Whiteboard UI Theme (Excalidraw-Style)

Spec-driven development log for the `002-whiteboard-ui-theme` feature. The source specification lives under `specs/002-whiteboard-ui-theme/`. A **presentation-only** reskin that gives the game a hand-drawn Excalidraw-style whiteboard look. See [[Index]] for the work map of content.

<!-- SPECKIT:SDD START -->
## SDD Lifecycle

- **Planned** — 2026-06-15 · `specs/002-whiteboard-ui-theme/plan.md`
- **Tasked** — 2026-06-15 · `specs/002-whiteboard-ui-theme/tasks.md` (32 tasks, US1→US3 + Setup/Foundational/Polish)
- **Implemented** — 2026-06-15 · all 32 tasks complete; 49/49 tests green, typecheck + lint clean
<!-- SPECKIT:SDD END -->

## Notes

- **Design direction**: 1A light paper canvas · 2A sketched poster layout · 3B simple sketched tower icon button.
- **Scope guarantee**: changes confined to `src/ui/**` + `public/fonts/**` only — no engine/economy/content/state/save edits (Constitution II–V); save `version` unchanged (verified by `git diff --stat`).
- **Technique**: CSS custom-property design tokens + a single inline SVG `#roughen` filter (`feTurbulence` + `feDisplacementMap`) applied via `filter: var(--sketch-filter)` + a self-hosted hand-drawn `@font-face` with `font-display: swap` and a system handwriting fallback stack.
- **rough.js was rejected** — the pure CSS/SVG approach achieves the look with zero new runtime JS dependency (offline/lean, Constitution VII).
- **Accessibility**: AA-passing ink-on-paper palette; affordability/disabled shown by **outline + opacity, not color alone**; `:focus-visible` dashed outline; all ARIA labels + `aria-live="polite"` Essence region preserved.
- **Reduced motion**: `prefers-reduced-motion` guard suppresses the hover/press wobble and the `+N` Essence float while keeping the static sketch look.
- **Micro-interaction**: clicking the Tower emits a transient hand-drawn `+N` float (value from the existing `clickValue` selector, display-only via `formatDecimal` — no state/economy change), removed on `animationend`.
- **Font asset pending**: real `public/fonts/excalifont.woff2` binary not committed; app currently runs on the system handwriting fallback, which *validates* the graceful-degradation requirement (FR-007). Drop the OFL/MIT Excalifont woff2 into `public/fonts/` to swap in the exact typeface (see `public/fonts/README.md`).
- **Validation**: desktop + 360px Playwright screenshots confirm the look; live click drove Essence `0 → 3` with the green `+1` float visible; no horizontal scroll / clipped numbers at 360px.

## Related

- [[Index]]
- [[001-core-clicker-mvp]]
