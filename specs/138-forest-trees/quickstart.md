# Quickstart: Verifying Forest Trees (138)

Validation run guide for the implement step. Text-only — no screenshots (owner rule).

## Prerequisites

- `npm install` (npm only, never pnpm) on branch `HOT5/138-forest-trees`.
- A steam-era profile reaching the Forest tab (the Forest scene renders on `SteamMvpScreen`, tab `forest`).

## Static gates

```bash
npm run typecheck
npm run lint
npm run test            # CI-counted per owner policy; local run for immediate feedback
```

Expected: all green; diff contains zero code comments (FR-009).

## Unit checks (`tests/unit/ui/forestScene.test.ts`)

- Roster: `[HERO, ...BACKDROP_TREES]` length ≥ 24; entries with `x ∈ [68, 318]` count ≥ 8.
- `fallDir`: pure and stable (same shape ⇒ same vector); residues over the band roster cover all 3 entries of `FALL_DIRS`.
- Standing invariance: for a `ready` shape, the drawn vector equals the shape's own `ux/uy` (direction applies only in `fall`/`bounce`/`down`).
- Existing fall-cycle test still passes unchanged (FR-004 regression).

## In-app text-only pass (Playwright)

1. `npm run dev`, open the app on a steam profile, switch to the **Forest** tab.
2. Establish the in-page text readout (implement-step decision; precedent: 137's canvas digest): expose roster total, band count, and the last N recorded fall directions (direction = `fallDir` of the struck tree, readable without pixels).
3. **SC-002**: read out roster total ≥ 24 and band count ≥ 8 at scene start.
4. **SC-001**: run ≥ 6 consecutive scripted wood harvests (`gather-forest-wood` action / forest strike); recorded directions include ≥ 2 distinct vectors. Strike a tree, wait for regrow (~2s rest + 1.1s grow), strike again → same direction recorded.
5. **SC-004**: wood count increases per harvest; struck tree returns to standing.
6. **SC-003**: at viewports 1440, 959, 470, 365 — scene panel bounding box is square, `#forest-scene` keeps `width=500 height=500` attributes, passive border seam unchanged (compare against the 137 contract readouts).
7. Reduced motion: emulate `prefers-reduced-motion: reduce` → harvest produces no fall animation (unchanged behavior).
8. Visual sanity (crown collisions, edge clipping): delegate to a subagent that returns a text-only verdict.

## Regression spot-checks

- Mine and Workshop tabs render unchanged (no shared code paths touched beyond Forest files).
- `tests/smoke/steam-mvp.test.tsx` Forest-tab navigation and combat-word gate pass.

## Done when

All static gates green, unit additions pass, readouts meet SC-001–SC-004 at all four breakpoints, subagent visual verdict clean, `/ponytail-debt` cleared, Feature Ledger row updated.