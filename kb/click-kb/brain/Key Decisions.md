---
description: "Architectural and workflow decisions worth recalling across sessions — each links to its source work note"
tags:
  - brain
---

# Key Decisions

Architectural or workflow decisions worth recalling. Link to the full [[Decision Record]] when one exists.

- **Reskins are presentation-only** — the whiteboard theme ([[002-whiteboard-ui-theme]]) changed *only* `src/ui/**` + `public/fonts/**`; no engine/economy/content/state/save edits and save `version` unchanged (Constitution II–V). Verify scope with `git diff --stat`.
- **Sketch look via CSS tokens + one SVG filter, not a JS lib** — rough.js was rejected; an inline SVG `#roughen` filter (`feTurbulence` + `feDisplacementMap`) applied through `filter: var(--sketch-filter)` plus CSS design tokens achieves the hand-drawn look with **zero new runtime dependency** (offline/lean, Constitution VII).
- **Self-host the hand-drawn font with graceful fallback** — `@font-face` + `font-display: swap` + a system handwriting fallback stack; the app stays fully usable on the fallback if the woff2 is absent (FR-007), so a missing font asset never blocks shipping.
- **Dynamic enemies persist concrete active runs** — feature [[005-dynamic-enemy-system]] stores generated roster stats/rewards in save v3 (`activeRun` + seeded `rng`) so reload/export/import cannot reroll enemies or pending rewards.
