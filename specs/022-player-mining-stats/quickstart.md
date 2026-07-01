# Quickstart: Player Base Stats & Upgrade Bonuses

Validation guide proving the feature end-to-end. Run from the repo root.

## Prerequisites

```powershell
npm install          # if not already
```

## Quality gates (all must be green)

```powershell
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint
npm run test         # Vitest — unit + smoke (incl. combat-regex gate)
```

New/updated tests that must pass:
- `tests/unit/mining/stats.test.ts` — combination rules, floors, stacking, best-of.
- `tests/unit/mining/stats.luck.test.ts` — luck bias within bounds (SC-004).
- `tests/unit/mining/save-migration-v12.test.ts` — v11 → v12 preserves progress.
- Updated `hitExtract.test.ts` / `resolver.test.ts` — stats-driven extraction.

## Story-by-story validation

### US1 — Mine from base with zero upgrades (P1, SC-001)
1. `npm run dev`, open the game, **Reset** to a fresh save.
2. Swing repeatedly with no upgrades bought.
3. Expect: blocks break and ore accumulates. In the stats readout every
   **effective** value equals its **base** value; total bonus is zero.

### US2 — Pickaxes add bonuses on top of base (P1, SC-002)
1. Earn credits, buy & equip the first pickaxe.
2. Expect: the affected stats' **effective** value = base + the pickaxe's modifier
   (visible in the base/bonus/effective readout). Equip a higher tier → effective
   reflects the new tier only (previous no longer contributes). Equipping back to
   starter returns effective toward base.

### US3 — Luck biases yield within bounds (P2, SC-004)
1. Raise luck via a luck stat upgrade (or the deterministic test).
2. Expect: average ore per break rises vs zero luck; no single break ever exceeds
   the authored `yieldMax`. Verified by `stats.luck.test.ts` over ≥ 1000 seeded
   breaks.

### US4 — Non-pickaxe upgrades also stack (P3, SC-003)
1. With a pickaxe equipped, buy a non-pickaxe stat upgrade that raises the same
   stat.
2. Expect: effective = base + **both** contributions. Refund/removing one leaves
   the other's contribution intact. A luck stat upgrade biases yields identically
   to a pickaxe-sourced luck.

## Save compatibility (SC-006 / FR-010)
1. Load an existing pre-v12 save (or the migration test fixture).
2. Expect: no error; credits, inventory, owned/equipped pickaxe, unlocked shafts,
   and miners are intact; `statUpgradeLevels` starts empty; effective stats are
   recomputed under the new model.

## Design gate (Principle XII)
Before implementing any of the three UI surfaces (base/bonus/effective readout,
pickaxe modifier deltas, stat-upgrade shop), invoke **`/frontend-design`**. UI
implementation MUST NOT start until the gate has run for this design decision.

## Determinism (SC-007)
Replaying a swing from the same `rng` seed and the same effective stats yields a
byte-identical outcome (`computePlayerStats` is pure; the only variance is the
seeded `rollDecimal`).
