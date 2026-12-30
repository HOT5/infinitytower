# Quickstart validation: Cobblestone Item & GTNH Furnace Recipe

**Feature**: specs/229-cobblestone-furnace | **Date**: 2026-12-30

Validation guide for the tasks/implement steps. Owner rules encoded here: **tests run in CI
only** (never invoke the test runner locally), **no code comments** in shipped code, local
gates are typecheck + lint.

## Prerequisites

- Branch `HOT5/237-specify` with the implement diff applied (uncommitted until the
  after-implement hook commits).
- Node deps installed (`npm install` if needed).

## 1. Local gates

```bash
npm run typecheck
npm run lint
```

Both must be green. Do **not** run `npm test` / `npx vitest` locally.

## 2. CI

Push the branch; GitHub Actions runs the full suite. The updated tests (plan.md →
Implementation notes, step 6) are the verification authority for FR-010 coverage:
mine drop yields cobblestone · build-furnace pays exactly 3 flint + 6 cobblestone and
blocks on partial inputs · cobblestone smelts 1:1 into stone · a v29 save without
cobblestone loads cleanly (cobblestone reads 0).

## 3. Playable build (`/web-game-playtest` on `npm run dev`)

Scenario walk mapping the spec's acceptance scenarios (see contracts/content-schema.md §4
for the surface contract):

1. **Fresh profile, no pickaxe** → Mine tab: dig row gated, "Requires Flint pickaxe."
   (US1-2 unchanged).
2. **Craft Flint pickaxe, dig** → each dig grants 1 **Cobblestone**; Mine row reads
   "Cobblestone" / "+1 Cobblestone per dig"; feedback says "Dug 1 cobblestone."; Inventory
   lists Cobblestone with its stock icon; search "cobble" finds it (US1-1/3, edge #153).
3. **Furnace row** → with < 3 flint or < 6 cobblestone the Build row is blocked and names
   the shortfall ("Missing N Flint." / "Missing N Cobblestone."); at exactly 3 flint +
   6 cobblestone it builds and consumes both (US2-1/2/3). Stone alone no longer builds it.
4. **Furnace workbench** → hold cobblestone → "Load from inventory" shows a Cobblestone
   row, hint "…makes stone"; load + fire → 1 Stone per unit at normal heat/fuel cost;
   smelted stone crafts the mortar (US3-1/2). Without cobblestone held, no row (US3-3).
5. **Quest book** → Tutorial: "Get That Stone" reads "Gather cobblestone ×32 in the Mine"
   with cobblestone description/reward; "Fire, Fire, Grandpa!" description references the
   flint-and-cobblestone hearth; digging still completes the gather objective (US4-1/2).
6. **Admin cheat panel** → Resources category lists Cobblestone; granting works (US1-4).
7. **Console** clean throughout; combat-regex smoke gate vocabulary absent (no combat
   anywhere).

## 4. Save-survival check (US5 / SC-004)

With a dev-profile localStorage steam save (v29) created **before** the change (or any v29
save with stone and no cobblestone key): reload after the change → game resumes with zero
console errors, inventory/machines/facts/counters intact, Cobblestone reads 0, a built
furnace stays built. `STEAM_SAVE_VERSION` in `src/engine/save/schema.ts` must still read 29
and `migrate()` must be untouched (inspect the diff).

## References

- Data edits and exact rows: [data-model.md](./data-model.md)
- Contract deltas: [contracts/content-schema.md](./contracts/content-schema.md)
- Research decisions (seam, ordering strategy, icon): [research.md](./research.md)