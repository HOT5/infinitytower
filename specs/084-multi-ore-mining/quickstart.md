# Quickstart: Multi-ore Mining — verification guide

**Feature**: 084 · **Branch**: `HOT5/multi-ore-mining` · **Date**: 2026-12-25
Validation path for the implement step. References
[contracts/multi-fleet-engine.md](./contracts/multi-fleet-engine.md) (§§1–9) and
[contracts/production-overview-ui.md](./contracts/production-overview-ui.md) (§§1–5) instead of
duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row (FR-018).
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-007).

## §1. Prerequisites

- Worktree on `HOT5/multi-ore-mining` at or after the plan commit; clean tree otherwise.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario / criterion | Where it is proven |
|---|---|
| US1 #1 — buy an iron drill; stock grows beside coal; overview shows both (FR-002) | `tests/unit/mining/drills.test.ts` purchase + settle cases (contract multi-fleet-engine §9); UI: dev-server pass §3 |
| US1 #2 — all channels' stock + rate simultaneously; a stopped channel shows its reason (FR-007/FR-004) | `tests/unit/ui/PowerPanel.test.tsx` (contract production-overview-ui §1/§3) + `drills.test.ts` reason cases (§9) |
| US1 #3 — three fleets grow at authored rates with power + miners (FR-003) | `drills.test.ts` rationing cases (§2 allocation pass) |
| US1 #4 — every target visible/selectable from frame one; empty channels read 0 (decision 4) | dev-server pass §3 step 1 + `PowerPanel.test.tsx` |
| US1 #5 / SC-004 — coal zero: every fleet stops with a visible reason; resumes without manual restart | `power.test.ts` fuel-critical case + `drills.test.ts` recovery-loop case (contract §2 auto-restart rule) |
| US2 #1 — default tap byte-identical (coal +1) | `power.test.ts` `applyTap` cases (contract §5) |
| US2 #2 — switch target: chosen ore rises, coal unmoved, selection survives reload | `power.test.ts` + `save.storage.test.ts` round-trip (contract §7) |
| US2 #3 — tap always succeeds, no RNG, nothing negative | `power.test.ts` (`rng.counter` unchanged probe) |
| SC-001 — two stocks growing within 5 minutes | pacing arithmetic in research R9 (structural); dev-server pass §3 steps 2–4 observes it |
| SC-002 — one screen: stock + rate per channel + power + science | `PowerPanel.test.tsx` + dev-server pass §3 step 5 |
| SC-003 — stocks grow monotonically; NO selling/market/price display anywhere | `PowerPanel.test.tsx` prohibition assertions (contract production-overview-ui §5); grep gate: no sell/market/price code added this row |
| SC-005 — pre-feature v21 save loads with all progress, no console errors | `save.storage.test.ts` legacy-load cases (contract §7 — the `deserializeMine` seed-ZERO fix is the mechanism) |
| SC-006 — three simultaneous allocation decisions in play | OWNER PLAYTEST (not automated): tap target, fleet mix, power split, purchase timing |
| SC-007 — local gates green; CI suite green incl. new tests | `npm run typecheck && npm run lint && npm run build` locally; CI on the implement commit |
| FR-010 — fleets settle inside the unchanged 8 h cap | `save.storage.test.ts` existing cap describes stay green + fleet-offline case |
| FR-011 — validator rejects bad fleet/tap refs, non-positive rates/prices, growth ≤ 1, duplicate fleets | `tests/unit/content/mining-content.test.ts` corrupted-copy cases (contract §1) |
| FR-016 — combat-regex smoke gate green | CI smoke test (standing); new copy checked in dev-server pass §3 step 7 |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the key `infinity-tower/070-save` may carry an older save: this is
also the SC-005 check):
1. Load with a pre-084 save present: no console errors, coal-era progress intact (generators,
   drills, labs, science, houses, population); iron/copper/gold channels read 0 (SC-005).
2. Overview shows all four channels with stock + rate; empty channels read 0; every target is
   visible (US1 #4).
3. Buy a coal drill (exactly 10), staff a stoker + a miner, tap coal: coal net-grows ~+2/s;
   within ~10 s afford the iron drill (25) — two stocks growing in well under 5 minutes
   (SC-001 / US1 #1).
4. Buy the iron drill, staff a second miner: iron grows at 2/s beside coal (US1 #3).
5. One screen reads stock + rate per ore + power made/used + science — no navigation (SC-002).
6. Stop tapping until coal hits 0: every fleet shows its starved reason; resume tapping and
   all fleets restart with no per-fleet action (SC-004 / US1 #5).
7. Switch the tap target to copper: taps raise copper, coal unmoved; reload: the choice
   survives (US2 #2). Float-pops show COPPER gains.
8. Sweep the UI: no selling control, no market, no price/trend display anywhere (SC-003);
   new copy has no combat vocabulary (FR-016).

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-017) — overview placement/structure,
      fleet-card shape, tap selector, stop-reason copy (contract production-overview-ui).
- [ ] Ponytail engaged while coding; any `ponytail:` comments (e.g. the allocation-loop
      ceiling if one is marked) resolved via `/ponytail-debt` before "done".
- [ ] Legacy-save check performed once against a REAL pre-084 save (browser localStorage or
      an exported save string) — the unit fixture proves the shape; the real save proves the
      row (SC-005).
- [ ] Existing suites updated per contract §9 (drills, power, save.storage, mining-content,
      PowerPanel, fixtures, coal-research override-scope expectations) — no parallel new
      suites unless the tasks step decides otherwise (research R10).
- [ ] Feature Ledger updated (`.specify/memory/roadmap.md`) at implement time.
- [ ] Commit + push on `HOT5/multi-ore-mining`; NO PR at the implement step per dispatch
      convention; CI green on the commit (SC-007).