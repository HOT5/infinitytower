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
