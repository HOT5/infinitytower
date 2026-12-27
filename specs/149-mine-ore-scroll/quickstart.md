# Quickstart Validation: Mine — Ore List Scroll

Validation guide only — the implementation lives in tasks.md/implement. Owner rules baked in: **tests run in CI only** (never locally); **npm only** (never pnpm); **DOM-only verification** (no screenshots, no image reads, ever); `designs/` is read-only.

## Prerequisites

- Branch `HOT5/149-mine-ore-scroll` with the implement diff applied (`src/ui/styles.css` + the two swept test files, per [contracts/ui-contract.md](./contracts/ui-contract.md)).
- `npm install` already done (if it fails in a fresh setup, just run `npm install` again and continue — never switch to pnpm).

## Local gates (allowed locally, in order)

```bash
npm run typecheck   # tsc --noEmit — must be green
npm run lint        # ESLint — must be green
npm run build       # vite build — must be green
```

Do **not** run `npm run test` locally. The Vitest suite (additive assertions in `tests/unit/ui/SteamMvpScreen.test.tsx` and `tests/smoke/steam-mvp.test.tsx`) executes in GitHub Actions; the counting authority is CI.

## Seeding multi-row states (for both test and DOM verification)

Rows appear per **identified** vein cell. Two precedents:

1. **Gameplay loop** (smoke `steam-mvp.test.tsx:79-93`): craft a pickaxe, then repeat discover-vein / mine-block until `identifiedCount()` reaches the target (3, 4, 10).
2. **Direct state seeding**: set `identified: true` on N cells via `store.getVein()` (tasks-step choice; the loop keeps it end-to-end honest, direct seeding is faster for the 10/120-row states).

## DOM measurement protocol (web-game-playtest, structural only — FR-010)

Run `/web-game-playtest` against the dev build with **headless DOM checks only** — no vision, no screenshots:

1. Start the dev server on a **non-5173 temp port**; kill it when done.
2. **Lock the bound constants first** (research D2): at 320px and 1440px, measure one rendered `.compact-row` height with a seeded 4-row Mine tab; write `<bound> = 3 × rowHeight(320) + slack` and `<bound-wide> = 3 × rowHeight(1440) + slack` (slack ≤2px) into `styles.css` before measuring outcomes.
3. **Boundary sweep** at each reference viewport (320/390/1440; spot-check 959/470/365): seed 0, 3, 4, 10 identified veins and measure on `#vein-list`:
   - 0 and 3 rows: `scrollHeight <= clientHeight` (no scrollbar), and the rendered layout matches the pre-change render (no reserved space, no chrome).
   - 4 rows: `scrollHeight > clientHeight`; the fourth row is reachable (scroll to bottom → row button hit-tests).
   - 10 rows: `offsetHeight` within bound + tolerance while `scrollHeight` grows; `section#mine` height stops scaling with rows.
4. **Reachability** (US2): at 10 rows, `#mine-controls` and `#mine-actions` sit outside the region in normal flow and their buttons click; Tab reaches every row button in order; focusing an out-of-bound row button scrolls it into view (`#vein-list.scrollTop > 0`) — if a target browser fails this, the research D3 fallback (`tabindex="0"`) is decided from this measurement.
5. **Responsive/a11y integrity**: no horizontal overflow (`document.scrollWidth <= window.innerWidth`) at 320/390/1440 with 10 rows; row buttons keep ≥44px height; zero console errors.
6. **Reduced motion**: CSS declares no `scroll-behavior: smooth` / animation on `#vein-list`; scrolling is native instant.

## Save check

- Load a pre-feature steam save (v22) with identified veins → rows rebuild from restored state and the bound applies from the first render; save round-trip identical (no migration, no version bump).

## Done criteria

All local gates green; the DOM measurements above pass text-only at every reference width; the CI suite (existing swept assertions + new additive ones) is green on the branch; `designs/` zero diff; zero code comments in the diff. See [contracts/ui-contract.md](./contracts/ui-contract.md) for the binding contracts and [data-model.md](./data-model.md) for the metric inputs behind the bound constants.