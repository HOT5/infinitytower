---
description: "Things that have bitten before and will bite again — pitfalls, edge cases, and testing traps"
tags:
  - brain
---

# Gotchas

Things that have bitten before and will bite again.

- **React batches state updates** — in a Playwright/headless `evaluate`, calling `btn.click()` then reading the DOM in the *same* synchronous tick shows the **pre-update** value (and zero floats). Read in a *separate* call after React flushes.
- **Missing self-hosted font under Vite dev = console decode warning, not a break** — Vite's SPA fallback serves `index.html` for a missing `/fonts/*.woff2`, so the browser logs "Failed to decode… invalid sfntVersion" (the bytes are `<!DO…`). Harmless; it disappears once the real binary is dropped in (or 404s cleanly in a production build). It actually *proves* the graceful font fallback (FR-007).
- **Don't let UI text collide with smoke-test anchors** — the `+N` click float could clash with `getByText('1')`; `getByText` is exact-match so `+1` ≠ `1`, but keep transient/aria-hidden text distinct from counter values when adding UI.
- **Same-file edits are sequential, component files are the parallel win** — many tasks touch `src/ui/styles.css` (must be ordered); the real `[P]` parallelism is across separate `*.tsx` component files.
- **Tick-grid preservation: `lastTickMs += ticks × interval`, NOT `nowMs`** ([[013-ore-veins-market]]): a market/idle settlement that sets `lastTickMs = nowMs` looks correct but drifts the cadence on every load. The remainder `(nowMs - lastTickMs) % interval` is the player's bank for the next tick; throwing it away makes the 30-min cadence wander.
- **Clock regression is a real failure mode** ([[013-ore-veins-market]]): user changes system clock, DST jumps backward, an export-import lands on a machine with a slow clock. `settleMarket` checks `nowMs < lastTickMs` and returns same-reference state (FR-016) — never roll back the price grid. Generalize to any "elapsed time" handler: clamp negative elapsed to 0.
- **`Math.random()` / `Date.now()` grep gates strip comments first** ([[013-ore-veins-market]]): doc-comments that *name* the anti-pattern fail a naive regex. Test pre-strips `/* */` and `//` lines before scanning.
