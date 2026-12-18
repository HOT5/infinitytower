# Quickstart — validation guide (M-013 Research tree)

**Feature**: `030-research-tree` | Proves the feature end-to-end. Binding
algorithms live in [contracts/research-engine.md](./contracts/research-engine.md)
and [contracts/save-migration-v18.md](./contracts/save-migration-v18.md);
the data shapes in [data-model.md](./data-model.md). This guide is a
run/validation document — implementation details belong in `tasks.md`.

## Prerequisites

- Node + npm (repo is npm-only — never pnpm).
- `npm install` in the repo root (first time / after dependency changes).
- Branch `030-research-tree` checked out (stacked on `029-smelting` head
  `26e8762`; never rebase onto main).

## Local gates (owner policy: tests are CI-ONLY — never run Vitest locally)

```sh
npm run typecheck   # must pass
npm run lint        # must pass
```

`npm test` runs in GitHub Actions after push; the implement chat tracks CI
and reports pass/fail (no local test execution, per owner policy).

## Automated coverage (CI)

| Area | Test file | Proves |
|---|---|---|
| Convert + buy reducers, helpers, bonus determinism | `tests/unit/mining/research.test.ts` | contracts §1–§4 scenarios (same-ref rejects, ×1.25/×1.5 scaling, 0 RNG draws, byte-identical replay) |
| Migration v17→v18 | `tests/unit/mining/save-migration-v18.test.ts` | contracts (migration) §4 scenarios (seeding, byte-equality, corrupt grace, round-trip, idempotence) |
| Content validator §5 | `tests/unit/content/mining-content.test.ts` | data-model §1.4 invariants (refs resolve, acyclic, costs > 0) + authored content passes clean |
| Craft/furnace gates | `economy.tool-craft.test.ts`, `furnace.test.ts` (extended) | contracts §5 (locked rejects; unlocked economics unchanged; FR-009 regression) |
| UI | `tests/unit/ui/ResearchScreen.test.tsx`, `research-gating.test.tsx`, smoke | contracts §6 (nav, badges, affordances, hidden-then-shown gating, wallet chip) |

## Manual play-through (optional — owner's dev server; workers never touch it)

Run `npm run dev`, then walk the scenarios. Each maps to a spec acceptance
scenario:

1. **Conversion (US1)**: with ≥ 10,000 credits, press Convert → credits drop
   by 10,000, research points rise by 25; the wallet chip shows the balance
   next to credits. With < 10,000 credits the button is visibly disabled and
   nothing is consumed (sc.1–2). Away/idle: points never increase on their
   own (sc.3).
2. **Buy + effect (US2)**: buy `efficient-mining` (25 RP) → points drop by
   25, badge shows researched, mining yields ×1.25 (compare average ore per
   break before/after). Try buying `deep-drilling` before its prereq is
   researched → rejected, nothing consumed (sc.2); try an unaffordable node →
   rejected (sc.3); re-buy a researched node → rejected (sc.4).
3. **Unlocks (US3)**: research `gold-smelting` → "Smelt Gold" appears in the
   furnace list and queues under existing rules; research
   `neutronium-forging` → the Neutronium Pickaxe appears craftable with the
   Quantum equipped (prereq tier + gold/redstone materials). Existing tiers
   and recipes are unchanged (sc.3).
4. **Tree navigation (US4)**: with a mixed set, each node shows its state —
   researched (no buy action), available (cost + effect), locked (names the
   missing prerequisites) — at a glance (SC-005).
5. **Save round-trip (SC-002/SC-006)**: with researched nodes + a balance,
   reload the page (or import an older save) → balance and researched ids
   survive; a pre-030 save loads with research seeded empty, no crash.
6. **Content gate (FR-012)**: temporarily point a node's prereq at a missing
   id (or create a cycle) in `mining.ts` → the dev server fails loudly at
   module load; revert. (Do not commit the corruption.)

## Expected outcomes summary

- Typecheck + lint green locally; CI green (tests) after push.
- All six manual scenarios behave as above; rejected actions consume nothing
  and say why; unlocked content appears as if it had always been there.