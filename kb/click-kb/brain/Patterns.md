---
description: "Recurring patterns and conventions discovered across work — architecture, naming, tooling, and implementation patterns"
tags:
  - brain
---

# Patterns

Recurring patterns discovered across work.

- **Whiteboard/sketch theming** ([[002-whiteboard-ui-theme]]): drive the whole look from `:root` CSS custom properties (`--paper`, `--ink`, `--accent-*`, `--sketch-*`, `--motion-*`); reuse a small set of utility classes (`.sketch-frame`, `.sketch-card`, `.sketch-btn`, `.sketch-ghost`) across every surface; render one hidden inline SVG filter once and reference it everywhere.
- **State by more than color**: show affordable-vs-disabled and locked-vs-unlocked with **outline + opacity (and a `✓` mark), not color alone** — keeps WCAG AA + color-blind safety.
- **Display-only micro-interactions**: the `+N` click float reads the existing `clickValue` selector and renders via `formatDecimal` — never compute economy in the UI; the UI renders state + dispatches intents.
- **Reduced-motion guard**: gate every transition/animation behind `@media (prefers-reduced-motion: reduce)` (suppress wobble + float, keep the static sketch look).
- **Bounded stochastic gameplay** ([[005-dynamic-enemy-system]]): author min/max ranges as content, roll with explicit seeded RNG in the engine, persist resolved outcomes that must not reroll, and keep previews read-only from content/state selectors.
