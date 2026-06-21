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
- **`ponytail:` comments are deferred work, not permanent docs** — Constitution v1.6.0 gate 7 (`/ponytail-debt`): every `ponytail:` introduced by a feature MUST be triaged APPLY / PROMOTE-TO-TODO / NO-OP before that feature is "done"; the NO-OP outcome promotes the comment to a plain `//` comment preserving rationale, so the grep-based gate check stays clean while keeping reader value. Retroactively cleared for [[010-skill-token-allocation]] by [[011-constitution-v16-gates]].
- **`/frontend-design` runs ONCE per UI surface, not per component** — Constitution v1.6.0 gate 8 invocation strategy: a single skill session over the cohesive surface (e.g. SkillsPanel + the two player-status surfaces that share its data) keeps layout/typography/hierarchy decisions coherent; output captured verbatim in `specs/<feat>/design-notes.md` with each decision tagged applied / no change / deferred. Per-component invocations triple cost without signal.
- **Principle XI seam absorbed v6 with zero resolver edits** — feature [[013-ore-veins-market]] widened the entire game from single-channel ore to multi-channel veins, periodic markets, and auto-regen by adding two new stages (`ensureRegen`, no edits to `extract`'s fold) and one one-line registry entry (`actionStages.swing = [ensureRegen, extract]`). The resolver fold function `resolve(...)` is byte-identical to v5. Proof the architecture predicts future specs — a spec needing a `resolve` edit is a signal the seam is wrong.
