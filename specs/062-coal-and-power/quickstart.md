# Quickstart: Coal and Power — verification guide

**Feature**: 062 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References [contracts/generator-engine.md](./contracts/generator-engine.md)
(§§1–8) and [contracts/fuel-bound-sell.md](./contracts/fuel-bound-sell.md) (§§1–7) instead of
duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-006).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario | Where it is proven |
|---|---|
| SC-001 drain-to-zero, starved, tap-resume (US1) | `tests/unit/mining/power.test.ts` — settlement + `applyTap` cases (contract generator-engine §8) |
| SC-002 rates displayed, starved = 0 made (US2) | UI: dev-server observation (§3) + MarketPanel-free PowerPanel render; engine side: `powerMadePerSec`/`isGeneratorStarved` unit cases |
| SC-003 price exactness 15 / 17.25 / 19.8375, disabled below price (US3) | `power.test.ts` price/purchase cases (contract §4) |
| SC-004 +1 coal/s per generator; 3 gens starve 20 coal ≤ 7 s | `power.test.ts` |
| SC-005 save round-trip; malformed slice → default + warn, never throws | `power.test.ts` save cases (contract §7); `loadGame` boundary untouched |
| SC-006 determinism; CI gates green | seeded-replay case in `power.test.ts`; CI run on the implement commit |
| SC-007 ships on `coal-era` as commits; ledger updated; gates cleared | implement-step checklist (§4) |
| SC-008 (a)–(c) fuel coal never sold (FR-015) | `tests/unit/mining/fuel-bound-sell.test.ts` (contract fuel-bound-sell §7) |
| SC-008 (d) payout preview excludes coal | `tests/unit/ui/MarketScreen.test.tsx` addition |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty):
1. Mine screen shows 20 coal, 1 generator; rates read 1 coal/s burn, 2 power/s made, 0/s used.
2. Do not tap: coal drains to 0 in ~20 s; starvation is visible on screen with the fix
   communicated ("tap to mine coal") — not a silent zero (FR-007).
3. Tap 5×: coal = 5; burn resumes; stock visibly flows down again.
4. Buy a generator at 15 coal: count 2, burn 2/s, next price shows 17.25; below-price shows
   the control disabled.
5. Market (Ores tab): no coal sell row / coal excluded from the payout preview; other ores
   still sell; "Sell everything" (Bars tab) unaffected.
6. Reload: coal + generator count survive (SC-005); console shows no errors.
7. Combat-regex smoke gate: the new copy (generator/power/starvation strings) contains no
   combat vocabulary — `npm run build` + CI smoke test cover the gate.

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-014) — status surface, buy control,
      starvation state, legacy-panel disposition, market coal presentation (research R8).
- [ ] Ponytail engaged while coding; `ponytail:` comments (e.g. the scalar `generatorCount`
      ceiling, research R6) resolved via `/ponytail-debt` before "done".
- [ ] Legacy swing-path tests reworked per the research R9 audit list (flat semantics +
      inertness assertions); sell-invariant tests narrowed per fuel-bound-sell §7.
- [ ] Feature Ledger row 062 updated (`.specify/memory/roadmap.md` — the branch's ledger
      predates rows 061–068; add the row per branch convention at implement time).
- [ ] Commit + push on `coal-era` (branch commit conventions; NO PR for this sandbox row —
      SC-007); CI green on the implement commit.