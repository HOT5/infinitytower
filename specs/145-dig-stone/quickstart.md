# Quickstart Validation: Mine — Always-Available Dig Stone

Validation guide only — the implementation lives in tasks.md/implement. Owner rules baked in: **tests run in CI only** (never locally); **npm only** (never pnpm); **DOM-only verification** (no screenshots, no image reads, ever); `designs/` is read-only.

## Prerequisites

- Branch `HOT5/145-dig-stone` with the implement diff applied (one source file + one test file, per [contracts/ui-contract.md](./contracts/ui-contract.md)).
- `npm install` already done (if it fails in a fresh setup, just run `npm install` again and continue — never switch to pnpm).

## Local gates (allowed locally, in order)

```bash
npm run typecheck   # tsc --noEmit — must be green
npm run lint        # ESLint — must be green
npm run build       # vite build — must be green
```

Do **not** run `npm run test` locally. The Vitest suite (new unit tests in `tests/unit/ui/SteamMvpScreen.test.tsx`) executes in GitHub Actions; the counting authority is CI.

## DOM verification (web-game-playtest, structural only)

Run the `/web-game-playtest` skill against the dev build with **headless Playwright DOM/state checks only** — no vision, no screenshots:

1. Start the dev server on a **non-5173 temp port**; kill it when done.
2. Fresh profile → click the **Mine** tab. Assert: `#mine-stone` exists inside `#mine-actions`, has no `aria-disabled`, `#mine-stone-reason` is empty, accessible name "Dig stone".
3. Click `#mine-stone` twice. Assert: `store` steam inventory `stone` reads `2`; `#feedback` contains "Dug 1 stone."; `q-stone` goal settled (quest book shows it Completed); no other resource changed.
4. Snapshot `canvas.vein-field` attributes before/after a press — identical; zero interactive elements inside the scene surface; zero console errors.
5. Neighbor sweep: Forest `#forest-actions` still lists exactly the six labels with unchanged announcement wording; Inventory `#gather-mine-stone` still present; Mine vein flow (`#discover-vein` bare-hand reason, `#mine-block`, `#vein-counter`) unchanged.
6. Narrow viewport (365px) on the Mine tab: no horizontal overflow; `#mine-stone` touch target ≥44px.

## Save check

- Load a pre-feature steam save (v22) → game boots with all progress intact and the existing stone balance; dig presses add onto it and persist through reload via the existing autosave (no migration exists or should be added).

## Done criteria

All local gates green; the DOM checks above pass text-only; the CI suite (existing + new tests) is green on the branch. See [contracts/ui-contract.md](./contracts/ui-contract.md) for the binding row/scene contracts and [data-model.md](./data-model.md) for the reused source/quest data.