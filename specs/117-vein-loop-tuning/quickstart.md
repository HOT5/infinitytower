# Quickstart: Vein Loop Tuning (117)

Validation guide for the implement step. Tests run in CI only (owner policy) — local gates are
typecheck and lint; targeted throwaway engine sims are allowed and deleted before commit. See
`data-model.md` for shapes/formulas and `contracts/save-migration.md` for the binding migration.

## Prerequisites

- `npm install` (npm only — never pnpm).
- Branch `HOT5/117-vein-loop-tuning`; `/frontend-design` gate **N/A** (no UI edits — FR-009).
- No code comments anywhere (owner rule).

## Local gates

```bash
npm run typecheck
npm run lint
```

Both must be green.

## CI test commands (changed files)

```bash
npx vitest run tests/unit/vein/content.test.ts
npx vitest run tests/unit/vein/engine.test.ts
npx vitest run tests/unit/mining/vein-save.test.ts
npx vitest run tests/smoke/steam-mvp.test.tsx
npx vitest run tests/smoke/app.test.tsx   # combat-regex gate stays green
```

## Scenario 1 — Content table (US2 scenario 1/3, FR-004/FR-005)

`content.test.ts`: every mix authors its GTNH `size`; the per-layer budget of each mix equals
`ceil(size/8) + density` and totals run 12 (Diamond) → 44 (Lignite Coal) in GTNH order; weights,
densities and role materials still match the vault table verbatim; validator rejects a mutated
`size` (non-integer / non-positive), a per-layer budget < 3, and an infeasible lattice share.

## Scenario 2 — Lattice distribution (US3, SC-002)

Fresh field (any seeds): mix at content index m owns the cells ≡ m (mod 21); shares 6/6…6/5/5/5;
every one of the 120 indices owned exactly once; no two same-mix cells share a grid edge; two
fresh profiles with different seeds produce byte-identical layouts (placement consumes no rng).

## Scenario 3 — Discover loop economy (US1, SC-001/SC-006)

Targeted simulation across seeds at tiers 1/2/3: repeated discover → Mine-block cycles identify a
new vein row within ≤ 25 clicks per cycle; discover never no-ops silently (standing on a walkable
unknown cell → the next discover walks elsewhere; tier 0 → `exhausted`, no movement); tier 1 scan
never walks to a sporadic-only 1/8-grind cell; Manganese/Soapstone park at 8/10 at tier 1 with
progress persisting and the scan skipping the stalled cell, then complete at tier 2.

## Scenario 4 — Identification safety (US2 scenario 2, SC-004)

Full-field simulation at every walkable tier: the 10th successful block always precedes the
final block of the vein (no vein depletes before identification); the descend branch keeps the
identified flag; depletion after identification still respawns through the min-2 floor + weighted
lottery with the 120 cap.

## Scenario 5 — Save migration (FR-008, contract §5)

`vein-save.test.ts`, per the 5-item contract:

1. real-shaped **v1** envelope → v2: stock and pickaxes identical, rng carried, cells equal the
   lattice layout with the new budgets, `characterCell` 0, no throw, playable within one
   interaction;
2. **v2 round-trip**: re-save → reload lossless (cells, stock, pickaxes, rng, characterCell);
3. **malformed garbage** (non-JSON, version 3, missing slices, corrupt v1 cell) → fresh state,
   exactly one console warning, no UI error;
4. **fresh profiles**: two fresh states → identical lattice layouts with content budgets; min-2
   floor holds after simulated depletion;
5. **legacy untouched**: coal v21 / steam v22 envelopes beside a migrated vein save are not
   modified; the 115 legacy carry-over does not re-fire.

## Scenario 6 — Playable session (SC-006)

`npm run dev`, fresh profile → Workshop: craft the Flint pickaxe → Mine tab: Discover (miner
walks, always to a different cell) → Mine block ×~10–17 → the vein row appears; repeat — rows
accumulate past two without a dead Discover button. Use the `web-game-playtest` skill for the
in-game verification (real inputs, console errors). Power/Tower/Overview and the forest scene
render exactly as before; no visual file changed (`git status` must show zero `src/ui/` edits).