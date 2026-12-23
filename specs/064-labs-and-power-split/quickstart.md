# Quickstart: Labs and the Power Split — verification guide

**Feature**: 064 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References [contracts/power-split.md](./contracts/power-split.md)
(§§1–6), [contracts/lab-engine.md](./contracts/lab-engine.md) (§§1–8) and [data-model.md](./data-model.md)
(§§1–4) instead of duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-006).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise. The implement
  step cuts the row branch `HOT5/064-labs-and-power-split` per the row shape (SC-009); the plan
  artifacts stay on `coal-era`.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario / requirement | Where it is proven |
|---|---|
| SC-001 + US1 — first lab costs exactly 50; at a covering share a fueled generator + one lab produce science at exactly 1/s, displayed; at `p = 0` the lab cannot run ("no power allocated to labs") | `tests/unit/mining/labs.test.ts` — buy + settlement + reason cases (lab-engine §8) |
| SC-002 + US2 — ONE slider splits power between drills and labs; every boundary crossing changes running counts, coal/s, science/s and the stopped reasons; 100% → all drills diverted; starved → split irrelevant; slider restores on reload, missing field → 0% + warn | `labs.test.ts` boundary table (power-split §6: 0 / 25 / 26 / 50 / 100, starved, mid-run move) + `tests/unit/ui/PowerPanel.test.tsx` additive slider cases + save cases |
| SC-003 — prices exactly 50 / 57.5 / 66.125; disabled below price; exact deduct | `labs.test.ts` price/purchase cases (lab-engine §5/§8) |
| SC-004 — at the default 0% every shipped 063 outcome is unchanged | `drills.test.ts` + `PowerPanel.test.tsx` green UNMODIFIED with the ONE named adaptation (fresh-state key list at `drills.test.ts:343` — power-split §5); `powerUsedPerSec` default-identity lock (power-split §6) |
| SC-005 — lab count, science, slider percent survive save/reload; missing/malformed fields → seeded defaults + warn, never throws | `labs.test.ts` save cases (lab-engine §7) |
| SC-006 — determinism; CI gates green | seeded-replay case in `labs.test.ts`; CI run on the implement commit |
| SC-007 — science never enters an inventory channel; no sell/spend/transfer path reaches it | `labs.test.ts` isolation case — every sell surface leaves science untouched (lab-engine §8) |
| SC-008 — zero diff under the do-not-touch list; combat-regex smoke gate passes with the new copy | `git diff` sweep at implement (FR-012 list) + standing smoke test |
| SC-009 — ships via the row shape (`HOT5/064-labs-and-power-split` + PR into `coal-era`); ledger updated; gates cleared | implement-step checklist (§4) |
| FR-003/owner Q1 — split invariants: sides sum to ≤ supply, per-side floor rule, unused remainder shown | power-split §1 invariants + §6 sum/remainder cases |
| FR-005 — stopped states derived, distinct, queryable, never persisted; auto-restart by construction | derivation-by-construction (no enabled flag may exist — lab-engine §2) + the recovery-continuity case below |
| FR-013 — buying ANY of the three machines preserves the other counts, science and the slider | `labs.test.ts` three-way preservation trio (lab-engine §8) |
| FR-012 — labs never touch veins/shafts/robots/RNG; do-not-touch list zero diff | `labs.test.ts` legacy-isolation probe (site remaining, `ownedMiners`, `rng.counter` unchanged across a settle) + diff sweep |
| **Recovery-loop continuity (dispatch requirement)** — the 063 recovery-by-tapping scenario holds WITH labs owned at the default split | `labs.test.ts` sibling of the 063 recovery test (power-split §5): starved + labs + `p = 0` → tap → coal → fuel → power → drills auto-restart and dig; labs stay "no-allocation", science ZERO |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty):

1. Mine screen strip shows 20 coal, 1 generator, 0 drills, 0 labs; the slider sits at 0%
   (default) with its split visible; Made/s reads 2 (fueled), Used/s 0, Unused/s 2 (FR-006b —
   the honest remainder appears immediately).
2. Buy the first drill at 10 coal, then a 2nd once the stock allows: coal climbs net +2/s at
   supply 2 (063 behavior — unchanged at the default, SC-004).
3. Bank 50 coal (taps + drill output) and buy the first lab: stock deducts exactly 50, lab
   count 1, next price 57.5 (SC-003). At the 0% default the lab CANNOT run — the panel honestly
   states no power is allocated to labs; science stays 0 (US1 scenario 2).
4. Move the slider to 50%: with 2 fueled generators (supply 4) the lab's allocation becomes 2 —
   the lab starts, Science/s ticks up 1/s, and one drill visibly stops with the NEW "power
   diverted to labs" reason while Dug/s drops 6 → 3 (US1 scenario 3 — the done-when's first
   half meeting the second: "you move the slider").
5. Slide to 25%: labPower 1 < the 2-power draw → the lab stops ("allocation short of draw")
   and a drill resumes — every crossing flips a whole machine and both rates (US2 — the
   done-when's "for a reason at least a few times": move it toward drills while coal is the
   bottleneck, toward labs while science is).
6. Slide to 100%: ALL drills stop with the diverted reason; labs take the whole supply
   (running labs = floor(supply ÷ 2)); Unused/s shows the fractional remainder honestly
   (e.g. supply 3 → used 2, unused 1) (US2 scenario 2 / US3 scenario 3).
7. Starve the generators (buy past the stock): everything stops with the STARVED reason at
   ANY slider position; moving the slider changes nothing until fuel returns; tap to recover
   and watch the machines resume on their own (US2 scenario 4 — auto-restart by construction).
8. Reload: coal, all three machine counts, science AND the slider position survive; console
   shows no errors (SC-005 / US2 scenario 5).
9. Buy-label uniqueness + combat gate: the lab button's accessible name ("Buy a lab for …")
   does not collide with the generator/drill labels or the smoke test's `/Buy a generator/i`;
   the new copy (Lab / Science / diverted / slider labels) passes the combat-regex gate —
   `npm run build` + CI smoke test cover the gate.

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-015) — slider placement/labeling, lab
      row + stopped-reason copy, science readout, unused/s cell, lab buy control (research R8).
- [ ] Ponytail engaged while coding; the `ponytail:` scalar `labCount` ceiling marker
      (research R2) resolved via `/ponytail-debt` before "done".
- [ ] The ONE named 063-suite adaptation applied (`drills.test.ts:343` key list — power-split §5);
      no other edit to either 063 suite.
- [ ] Split-invariant + boundary tests green in CI (power-split §6); three-way preservation trio
      green (FR-013); recovery-continuity case green.
- [ ] Science-isolation case green (SC-007); do-not-touch diff sweep clean (FR-012/SC-008).
- [ ] Feature Ledger row 064 updated (`.specify/memory/roadmap.md` — 🧭 Planned → delivered,
      per branch convention) at implement time.
- [ ] Row shape: commits on `HOT5/064-labs-and-power-split`, PR into `coal-era`, auto-merge on
      green (SC-009); CI green on the implement commit.