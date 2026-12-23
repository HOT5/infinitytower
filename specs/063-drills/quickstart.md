# Quickstart: Drills — verification guide

**Feature**: 063 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References [contracts/drill-engine.md](./contracts/drill-engine.md)
(§§1–7) and [data-model.md](./data-model.md) (§§1–4) instead of duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-006).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise. The implement
  step cuts the row branch `HOT5/063-drills` per the row shape (SC-007); the plan artifacts
  stay on `coal-era`.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario / owner requirement | Where it is proven |
|---|---|
| SC-001 fresh game → buy drill (exactly 10) → 10 s idle settle grows stock net +2/s (US1) | `tests/unit/mining/drills.test.ts` — buy + settlement cases (contract §7) |
| SC-002 3 drills + 1 generator → 2 run (6 coal/s, 2 used/s), third stopped with the SUPPLY reason; starved → all stopped with the STARVED reason; resume unaided | `drills.test.ts` allocation/reason cases + `tests/unit/ui/PowerPanel.test.tsx` (reason visible on screen — FR-005a) |
| SC-003 prices exactly 10 / 11.5 / 13.225; disabled below price; exact deduct | `drills.test.ts` price/purchase cases (contract §4) |
| SC-004 +1 power/s demand and +3 coal/s dig per running drill; +1 burn and +2 supply per generator; split tracks supply | `drills.test.ts` (US3 scenarios 1–2) |
| SC-005 save round-trip; missing/malformed `drillCount` → seeded 0 + warn, never throws | `drills.test.ts` save cases (contract §6); `loadGame` boundary untouched |
| SC-006 determinism; CI gates green | seeded-replay case in `drills.test.ts`; CI run on the implement commit |
| SC-007 ships via the row shape (`HOT5/063-drills` + PR into `coal-era`); ledger updated; gates cleared | implement-step checklist (§4) |
| SC-008 drill-dug coal never sold by any sell surface (FR-011) | `drills.test.ts` sell-guard regression case (contract §7) |
| **Owner addition 2 — stopped drills AUTO-RESTART when power returns (no manual re-enable)** | derivation-by-construction (contract §2 — no persisted flag may exist) + the recovery-loop test below |
| **Owner addition 4 — the recovery test: no coal + stopped drills → TAP → coal → generator fuel → power → drills auto-restart → dig again** | `drills.test.ts` — the REQUIRED recovery scenario, step by step (contract §7): starved (coal 0, 0 running, reason "starved") → tap ×5 → settle 1 s → burn 1 → supply 2 → `drillsRunning` back to 2 with no per-drill action → 6 dug → coal 10 |
| FR-002/owner answer 3 — drills never touch veins/shafts/robots/RNG | `drills.test.ts` legacy-isolation probe (site remaining, `ownedMiners`, `rng.counter` unchanged across a settle) |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty):

1. Mine screen strip shows 20 coal, 1 generator, 0 drills; Used/s now reads the REAL helper
   (0) — the "no consumers yet" placeholder is gone (FR-005b).
2. Buy the first drill at 10 coal: stock 20 → 10 exactly, drill count 1, next price 11.5;
   below 10 coal the drill control is disabled.
3. Do nothing: coal climbs at net +2/s (3 dug − 1 burned per second) — the mine
   demonstrably keeps mining without taps (SC-001, done-when half 1).
4. Buy drill #2 at 11.5 (wait ~1 s for the stock to reach it): the purchase leaves ~0.5
   coal, the generator starves on the next tick, and BOTH drills visibly stop with the
   STARVED reason — Made/s drops to 0, nothing is dug. This is the natural "no coal +
   stopped drills" state (the purchase is the sink that empties the stock; with drills
   running, net income never starves them on its own).
5. Tap the Mine button: coal returns, the generator fuels, Made/s recovers, and both drills
   RESUME ON THEIR OWN — no re-enable button exists anywhere (owner additions 2/4 — the
   recovery loop, observed live).
6. Let the stock build (taps or ~5 s idle at net +5/s), buy drill #3 at 13.225: with 1
   generator (supply 2) only 2 drills dig (6 coal/s, Used/s 2); the third visibly shows as
   stopped with the stated reason "power supply exhausted" — NOT the starved copy (SC-002,
   done-when half 2; FR-005a).
7. Buy a 2nd generator (15 coal): supply 4 → all 3 drills run (9 coal/s, Used/s 3) on the
   next tick (US3 scenario 2).
8. Market (Ores tab): coal still has no sell row / payout-preview entry (062 exclusion
   unchanged); drill-dug coal is spent on purchases and burned as fuel, never sold (FR-011).
9. Reload: coal, generator count AND drill count survive (SC-005); console shows no errors.
10. Combat-regex smoke gate: the new copy (drill/stopped/power-supply strings) contains no
    combat vocabulary — `npm run build` + CI smoke test cover the gate.

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-014) — drill readouts, stopped-drill
      state + reason copy, Used/s real cell, drill buy control placement (research R8).
- [ ] Ponytail engaged while coding; `ponytail:` comments (e.g. the scalar `drillCount`
      ceiling, research R6) resolved via `/ponytail-debt` before "done".
- [ ] Recovery-loop test written and green in CI (owner addition 4 — the row's signature
      proof, contract §7).
- [ ] Preservation-rule tests green (buyGenerator keeps drillCount; buyDrill keeps
      generatorCount — research R6 trap).
- [ ] SC-008 drill-output sell-guard regression green (FR-011).
- [ ] Feature Ledger row 063 updated (`.specify/memory/roadmap.md` — 🧭 Planned → delivered,
      per branch convention) at implement time.
- [ ] Row shape: commits on `HOT5/063-drills`, PR into `coal-era`, auto-merge on green
      (SC-007); CI green on the implement commit.