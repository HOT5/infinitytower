# Quickstart: Vein Block Budgets x5 (156)

Validation guide for the implement step, per the 117-vein-loop-tuning precedent. Tests run in CI
only (owner policy) — local gates are typecheck and lint; the implement step must get the
expectations right the first time (no local test retries). See `data-model.md` for the scaled
budget table and `research.md` for the sweep inventory.

## Prerequisites

- `npm install` (npm only — never pnpm).
- Branch `HOT5/164-vein-block-budgets`; spec dir stays `specs/156-vein-block-budgets/`.
- `/frontend-design` gate **N/A** (data/content-only change — FR-006, Constitution XII).
- No code comments anywhere (owner rule, FR-007).
- Zero `src/engine/` and `src/ui/` edits — `git status` must show only `src/content/veins.ts`
  and the test files below.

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

## Scenario 1 — Budget table (US1 scenario 1/3, SC-001, FR-001/FR-004)

`content.test.ts`: every mix's per-layer budget equals `5 * (ceil(size/8) + density)`;
`CONTRACT_TOTALS` runs 60 (Diamond) → 220 (Lignite Coal) in GTNH order; named constants are
LigniteCoal 55 and Diamond 15; the `>= 12` safety-margin assertion still holds (minimum total
60); totals remain monotone in size and density; the validator rejects the mutated
per-layer budget < 3 case (density `-1` mutation per research.md D3).

## Scenario 2 — Pacing unchanged (US1 scenario 2, SC-005, FR-006)

`engine.test.ts`: per-strike yield (1 ore), identification threshold (10), layer exhaustion /
descend / respawn, and mix selection behave exactly as before — only starting block counts are
larger. The budget-derived fixture (`mkCell`) and respawn assertions adapt automatically; the one
hardcoded expectation at line 489 becomes `"45"` (Coal layer 1 is untouched within 10 strikes at
budget 45 — derivation in plan.md §Test sweep).

## Scenario 3 — Save compatibility (US2 scenarios 1-3, SC-002, FR-002/FR-003)

`vein-save.test.ts` (assertions derive from `layerBlockBudget` — confirm, don't rewrite):
a v2 save with old remainders loads at version 2 with zero warnings and every stored value
intact (no retroactive refill); v1 migration regenerates the field with the scaled budgets;
malformed garbage still starts fresh with exactly one console warning; two fresh profiles keep
identical lattice layouts with the new budgets.

## Scenario 4 — Playable session (SC-003, optional)

`npm run dev`, fresh profile → craft the Flint pickaxe → Mine tab → discover a Diamond cell:
exhausting it yields 60 blocks versus 12 before; a Lignite Coal cell yields 220. Depletion
pacing per strike is unchanged. Use the `web-game-playtest` skill for in-game verification
(real inputs, console errors). UI rendering shows no logic delta — block counts are data.