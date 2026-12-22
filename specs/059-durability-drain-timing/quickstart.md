# Quickstart: Validating the Durability Drain Timing Change (059)

Validation guide — links to [contracts/durability-drain-timing.md](./contracts/durability-drain-timing.md)
(§1–§6 binding rules) and [data-model.md](./data-model.md) (entities/seams).
No implementation code here; that lives in `tasks.md` + the implement step.

## Prerequisites

- Repo on branch `HOT5/059-pickaxe-durability-drain-timing`, spec commit
  `2e83130` present.
- `npm install` (npm only — never pnpm).
- **Tests run in CI only** (owner policy): the PR pipeline runs
  typecheck/lint/test. Do not invoke Vitest locally.

## Automated validation (CI, on the PR)

```bash
npm run typecheck   # rename + new ResolveResult/ExtractionContext field compile clean
npm run lint        # ESLint green
npm run test        # full Vitest suite green (75 baseline + new timing tests)
```

Focused signal (what a reviewer should look for in the CI log):

| Suite | Proves |
|---|---|
| `tests/unit/mining/durability-timing.test.ts` (NEW) | US1 scenarios 1–6, US2 scenarios 1–3, US3 regression, SC-001 (N blocks → exactly N × wear), SC-003 (0-durability mining continues), SC-005 (robots = zero wear) |
| `tests/unit/mining/hitExtract.test.ts` | `blockBroken` set on break only; unset on partial/depleted/guard (contract §1) |
| `tests/unit/mining/toolWear.test.ts` | `applyWear` math unchanged after rename (clamp, same-ref at 0, absent-key-full, purity) |
| `tests/unit/content/mining-content.test.ts` | `wearPerBlock > 0` validator still fires |
| `tests/unit/mining/resolver.test.ts` + migration v16–v19 tests | UNCHANGED and green — additive result field breaks nothing; no migration shipped (FR-009) |

## Manual playtest (dev server, after CI is green)

```bash
npm run dev
```

Fixture notes: tier-1 site, coal block = density tier 2 → breaks at 6 landed
hits; iron pickaxe lands 2 hits/swing → a block breaks every 3rd swing;
wood lands 1 → every 6th swing. All tiers wear `d(1)` per mined-out block.

1. **Core timing (US1 s1–s4)** — equip iron, swing at a fresh coal block:
   durability readout does NOT move on swings 1–2; on swing 3 (block breaks,
   ore enters backpack) it drops by exactly 1. Repeat over 3 blocks: total
   drop = 3.
2. **Single-swing break (US1 s3)** — grant/equip a high-tier pickaxe (or
   pin a low-density block): every swing breaks its block and drops exactly 1
   per swing — never more.
3. **Abandoned progress is free (US2 s1)** — damage a block 1–2 swings,
   switch shaft and back (block progress resets): readout never moved; mining
   the block out later drops exactly 1.
4. **Zero durability keeps mining (US3 s1–s2, FR-004/FR-006)** — swing a
   tool down to 0 (or set it via the existing dev/admin grant path): blocks
   still break and yield at the worn-band rate; readout stays at 0; repair
   (flat material cost) restores max.
5. **Robots exempt (US3 s4, SC-005)** — own an auto-miner, let it run across
   a tick interval: NO owned tool's durability moves at all.
6. **Save round-trip (US2 s2, SC-004)** — mid-block, reload the page: partial
   progress and durability both intact; finishing the block drops exactly 1
   (no double-drain, no skip); zero console warnings on load.

## Expected outcomes

- SC-001…SC-005 of the spec hold; every acceptance scenario above maps to a
  CI assertion or a manual step.
- No save-version prompt, no migration console output, no new UI elements —
  the durability bar simply moves less often (on breaks instead of strikes).