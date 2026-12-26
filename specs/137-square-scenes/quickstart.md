# Phase 1 Quickstart — Validation Guide: Square Scene Art Fill

Runnable validation for the implement step. Text-only per the owner no-screenshot rule — every check is a DOM measurement, an in-page pixel read, or a state readout. Never touch the owner's dev server (5173) or other worktrees.

## Prerequisites

```sh
npm install          # only if node_modules is missing; npm only, never pnpm
npm run typecheck    # must be green before verification
npm run lint         # 0 errors; the 2 pre-existing exhaustive-deps warnings in VeinField.tsx are known
```

Baseline capture (for the SC-003 pixel-match): on a throwaway checkout of **f4130de** (pre-change tip), run the same Vite server + Playwright script and record the Mine-region pixel digest described in V3. The baseline run happens once, before the feature edits.

Run the app on a temp server: `npx vite --port 5199 --strictPort` (WMI-detached, killed after; free-port rule from 136). Fresh profile: clear `localStorage` (`infinity-tower/*` keys) or use a fresh browser context.

## Validation scenarios

### V1 — Square surface holds across tabs (SC-001, FR-009, 136 contract)

At each viewport 1440×900 / 959 / 470 / 365: click through all six tabs; measure `.scene-surface` `getBoundingClientRect()`.

**Expected**: width === height within 1px at every tab/viewport; identical surface dimensions across all six tabs at each viewport; `document.documentElement.scrollWidth <= innerWidth` at 365.

### V2 — Scene canvases are square 500×500 (SC-002, FR-001/002)

Forest and Mine tabs at every viewport:

- `#forest-scene` and `canvas.vein-field`: attributes `width === height === 500`.
- Computed style `object-fit: contain`, canvas element box fills the square surface.
- No-band derivation: square bitmap under `contain` in a square box ⇒ rendered content rect === element rect; no band geometry can exist.

### V3 — Mine original region pixel-match (SC-003, FR-003/004)

In-page, on the Mine tab (wait ≥500ms after any state change so the 240ms walk animation settles; or force `prefers-reduced-motion`):

1. Read `canvas.vein-field` via `getImageData(50, 125, 400, 250)` — the original art region inside the new square canvas.
2. Compare byte-for-byte against the baseline digest captured on f4130de from `getImageData(0, 0, 400, 250)` (whole old canvas).
3. Repeat in **both identification states**: (a) fresh field — all plain rock; (b) after the first identification (click "Discover a new vein" once — deterministic lattice, seeded backdrop) — ore art present.

**Expected**: identical in both states. Also spot-check FR-004/FR-007: zero ore-host tone pixels (`#68777b`, `#56646c`) inside the grid region on the fresh field; host-tone pixels > 0 after the first identification; the extended margin (e.g. `getImageData(0, 0, 50, 500)` strip) contains only backdrop rock tones, no coin/host art.

### V4 — Tree collection works (SC-004, FR-005/006)

Forest tab: click the "Cut wood" DOM row; then read the wood stock readout.

**Expected**: wood count increases exactly as before; the scene canvas still animates (fall path runs — verify no console errors and that the canvas repaints, e.g. two `getImageData` snapshots differ across the fall); zero console errors. Reduced-motion context: gather still grants wood, no animation.

### V5 — 119 readout unchanged (FR-007)

Mine tab: the vein counter and "Identifying: X/10" line, the prospect button lock wording, and the `canvas.vein-field` `aria-label` (`Vein field, N of M cells prospected`) read identically to the pre-change DOM.

### V6 — Quality gates (SC-005)

```sh
npm run typecheck && npm run lint
```

Full suite is CI-only per owner policy; the appended `forestScene.test.ts` tiling-geometry describe must pass when CI runs.

## Expected outcomes summary

All six checks green ⇒ FR-001–FR-010 demonstrated: both scenes fill the square surface with no bands at 1440/959/470/365, the Mine original region is pixel-identical in both identification states, tree collection and the 119 readout behave exactly as before, and the CSS/engine/save diffs are empty (`git diff --stat` shows only the three component files + one test file + this feature's specs).