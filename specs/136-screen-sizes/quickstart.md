# Quickstart Validation: Screen Sizes — Uniform Scene Surface

Text-only validation per FR-008/SC-001–SC-005 (owner rule: no screenshots).

## Prerequisites

- Branch `HOT5/136-screen-sizes` with the CSS edit applied.
- `npm install` done (Playwright 1.61.1 is an existing devDependency; no new deps).
- Temp Vite dev server on a **free port** (e.g. `npx vite --port 5199 --strictPort`) — never the owner's 5173; kill it after.
- Fresh profile (cleared localStorage / fresh context) so no save state interferes.

## Validation Scenarios

Run a headless Playwright script (Node) against the temp server:

1. **Equal square surfaces (SC-001, SC-003)** — for each viewport `1440×900`, `959`, `470`, `365`:
   - Click through the six tabs (forest, mine, workshop, power, tower, inventory).
   - Measure `document.querySelector('.steam-screen .scene-surface').getBoundingClientRect()`.
   - Assert: all six widths equal within 1px, all six heights equal within 1px, and width == height (square).
   - Assert non-Mine widths match the investigation baseline (440.3 / 911 / 446 / 341 within 1px).
2. **Mine containment (SC-002)** — Mine tab at each viewport:
   - Canvas attributes still `width=400 height=250` (art untouched).
   - Computed style `object-fit` is `contain`.
   - Rendered content aspect = 1.6 within 1%: element box is square (S×S); contained 400:250 bitmap renders at S wide × S/1.6 high, fully inside the element (no crop by definition of `contain`).
3. **Deviation eliminated (SC-005)** — Mine surface height == Forest surface height at every viewport (was 62.5% of width; now 100%).
4. **No overflow at 365** — `document.documentElement.scrollWidth <= window.innerWidth` on every tab.
5. **Console clean** — zero console errors during the whole run.
6. **Diff gate (SC-004)** — `git show --stat` on the implement commit: only `src/ui/styles.css` (plus spec docs / test updates if any). Zero changes under `src/engine/`, `src/content/`, palette JSON, canvas-art modules, save schema.
7. **Gates** — `npm run typecheck` and `npm run lint` green locally; unit tests CI-only per owner policy.

## Expected Outcome

Every tab renders an identical square scene surface at every breakpoint; the Mine field letterboxes inside it with `#202529` bands; nothing else changes; zero console errors.

## References

- Measured baseline table and code locations: investigation report `report-136.md` (chat-scratch of the specifying session).
- The exact CSS diff and interacting-rule analysis: [plan.md](./plan.md) § "The CSS Change".
- Fallback if `height: 100%` fails to resolve: [research.md](./research.md) Decision 5.