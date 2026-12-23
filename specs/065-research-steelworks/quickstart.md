# Quickstart: Research Trio with the Steelworks Era Goal — verification guide

**Feature**: 065 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References
[contracts/research-content.md](./contracts/research-content.md) (§§1–4),
[contracts/research-engine.md](./contracts/research-engine.md) (§§1–8) and
[data-model.md](./data-model.md) (§§1–4) instead of duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-005).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise. The implement
  step cuts the row branch `HOT5/065-research-steelworks` per the row shape (SC-009); the
  plan artifacts stay on `coal-era`.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario / requirement | Where it is proven |
|---|---|
| SC-001 + US1 — Better engine: preview before buying; at exactly 200 science the deduction is exact, power made/s becomes 3 × count, a supply-stopped drill restarts at the 0% default, a re-purchase consumes nothing, starved stays 0 | `tests/unit/mining/coal-research.test.ts` cases 1–4 (research-engine §8) + UI preview cases (§3 step 3) |
| SC-001 + US2 — Better drill bit: at exactly 2 000 the deduction is exact; coal/s becomes 5 × running with the same drills running and the same allocation; re-purchase rejected | `coal-research.test.ts` case 3 (research-engine §8) + UI cases |
| SC-002 — cost exactness at all three prices; disabled below cost; gated Steelworks deducts nothing | `coal-research.test.ts` cases 1–2 (research-engine §8) |
| SC-003 — at the default `[]` every shipped 062/063/064 outcome is unchanged | `drills.test.ts` + `labs.test.ts` + `power.test.ts` + `PowerPanel.test.tsx` green UNMODIFIED except the TWO named key-list adaptations (`drills.test.ts:343`, `labs.test.ts:521-527` — research R6); the default-identity case (research-engine §8.8) |
| SC-004 — flags survive save/reload; missing/malformed field → `[]` + warn (unknown ids dropped); `loadGame` never throws; schema stays v20 | `coal-research.test.ts` case 6 (research-engine §7/§8) |
| SC-005 — determinism + CI gates green | `coal-research.test.ts` case 7 (rng byte-identical); CI run on the implement commit |
| SC-006 — zero diff under the do-not-touch list AND the legacy research files; combat-regex gate passes with the new copy | `git diff` sweep at implement (FR-007 list) + standing smoke test; copy audit (research-content §2) |
| SC-007 — science spendable only on research; no sell/transfer path reaches it; never in an inventory channel | `coal-research.test.ts` case 7 (isolation) |
| SC-008 — Steelworks unbuyable until both rate items are researched; requirement stated on screen; after the gate opens it costs exactly 40 000 | `coal-research.test.ts` case 2 (gate reject at 40 000+) + UI gated-requirement case (§3 step 5) |
| SC-009 — ships via the row shape (`HOT5/065-research-steelworks` + PR into `coal-era`); ledger updated; gates cleared | implement-step checklist (§4) |
| FR-003 — every item shows effect + current-rate context BEFORE buying; readable regardless of affordability | UI cases — preview text present with the buy control disabled |
| FR-004 — post-purchase visibility: Made/s 3-per-generator, Dug/s 5-per-drill, era marker flip | engine propagation (research-engine §8.3) + UI marker case; the strip readouts need no new code (§2 derivation reads) |
| FR-005 — the gate is visible, never silent | `coalResearchViews` `missingPrereqIds` (research-engine §4) + UI requirement-copy case |
| FR-006/FR-010 — seeded on every runtime path; pure + deterministic purchases | seed/parse/serialize contracts (research-engine §6/§7) + case 7 |
| FR-008 — adding/rebalancing an item is a data edit | research-content §1/§3 (the validator + generic effect seam); the authored trio proves it |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty):

1. Mine screen: the research surface lists all THREE items from game start — Better engine
   (200 science), Better drill bit (2 000), Steelworks (40 000) — each with its effect
   description and current-rate context ("currently 2" / "currently 3" per the base rates);
   Steelworks shows its requirement (Better engine + Better drill bit) while gated
   (FR-003/FR-005 — the goal is visible, never buried).
2. Science is 0 (no labs running yet at the 0% default): all three buy controls are
   disabled, yet every preview stays fully readable (US1 scenario 4).
3. Bank 200 science (labs + slider toward science, 064 machinery): buy Better engine —
   science deducts exactly 200; the row flips to researched; Made/s climbs 2 × N → 3 × N;
   at the same slider position any supply-stopped drill restarts on its own (US1 — the
   done-when's first item, end to end).
4. Bank 2 000 and buy Better drill bit: coal/s reads 5 per running drill (9 → 15 at three
   running drills) with the same drills running and the same allocation (US2).
5. Steelworks: still gated-looking until both items are researched — with them researched
   the requirement clears and the row becomes buyable; buy at 40 000 — the era-goal marker
   flips to achieved with copy that promises nothing about the village / next era (US3 —
   row 066 owns that presentation).
6. Reload: all three researched flags survive; rates stay upgraded (Made/s 3, Dug/s 5);
   console shows no errors (SC-004).
7. Copy + labels: the buy controls' accessible names ("Research Better engine for 200
   science" pattern) do not collide with the existing Buy generator/drill/lab labels or the
   smoke test's `/Buy a generator/i`; the new copy passes the combat-regex gate (no
   `skill`/`tower`/`floor`/… tokens — research-content §2); `npm run build` + CI smoke
   test cover the gate.

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-013) — research list placement
      (sibling panel vs strip extension), preview composition, prereq copy, researched
      states, era-marker treatment, buy-control labeling (research R8).
- [ ] Ponytail engaged while coding; `/ponytail-debt` run before "done" (no `ponytail:`
      markers are expected to be INTRODUCED this row — the effect seam and the views helper
      are complete as specified; any marker added must be resolved).
- [ ] The TWO named key-list adaptations applied (`drills.test.ts:343`,
      `labs.test.ts:521-527` — research R6); no other edit to any 062/063/064 suite.
- [ ] Legacy research suites NOT re-pointed: `research.test.ts`, `ResearchScreen.test.tsx`,
      `research-gating.test.tsx` untouched and green (owner answer 1).
- [ ] Effective-rate propagation + reject-path + save cases green in CI (research-engine
      §8); default-identity lock green (SC-003).
- [ ] Science-isolation case green (SC-007); do-not-touch + legacy-research diff sweep clean
      (FR-007/SC-006).
- [ ] Feature Ledger row 065 updated (`.specify/memory/roadmap.md` — 🧭 Planned → delivered,
      per branch convention) at implement time.
- [ ] Row shape: commits on `HOT5/065-research-steelworks`, PR into `coal-era`, auto-merge
      on green (SC-009); CI green on the implement commit.