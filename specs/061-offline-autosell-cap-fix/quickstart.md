# Quickstart: Validating the Offline Auto-Sell Cap Fix (061)

Validation guide for the 061 fix. Engine-only change — contract semantics in
[contracts/offline-cap-guard.md](./contracts/offline-cap-guard.md), quantities
in [data-model.md](./data-model.md), decisions in [research.md](./research.md).
Implementation details belong to tasks.md / the implement step.

## Prerequisites

- `npm install` (Node project as-is — no new dependencies).
- Repo policy: **tests run in CI only** — workers never run the test suite
  locally. Local gates are `npm run typecheck` and `npm run lint` only.
- For the manual playtest: the dev server (`npm run dev`), a save with the
  056 **Auto-Sell** prestige upgrade owned and a crawler robot assigned to a
  shaft (buy/assign in-game, or seed via an existing save).

## Automated validation (CI, on the PR)

CI runs typecheck, lint, and the full Vitest suite on the PR commit. The
061-relevant additions land in `tests/unit/autoMiner.test.ts` (new describe
block — research R8):

| Test | Proves | Spec hook |
|---|---|---|
| (a) reload, 20 h absence + first tick + frames | total == 8 h reference; clock consumed full gap; first tick same-reference no-op; 72 h plateaus identically | SC-001, SC-004, US1 |
| (b) save import via first tick | stale-clock state: first `tickMiner` caps, consumes full gap | SC-007, US1 s5 |
| (c) hidden-tab / sleep resume | 9 h first tick: total == 8 h reference, clock consumes 9 h | SC-007, US1 s6 |
| (d) normal 16 ms frames | clock exact; on/off inventories identical; no premature sale; fill + manual-sell cycle | FR-005, SC-007 |
| within-cap 4 h | total == 8 h reference ÷ 2 (Auto-Sell on); saturation/partial-fill unchanged (off) | FR-003, SC-002, US2 |
| interaction guards | full-at-start, unassigned, multi-miner, clock regression | US3 (existing blocks stay green) |

Expected CI outcome: full suite green (existing autoMiner blocks included —
their assertions sit on paths the fix leaves bit-identical; research R8).

## Manual playtest (dev server, after CI is green)

1. **Reload plateau (the done-when)**: with Auto-Sell owned and a robot
   assigned, note credits; rewind the save's miner clock ~20 h into the past
   (devtools → localStorage save → set `mine.ownedMiners[0].lastSwingMs` back
   ~72,000,000 ms; the save is the only clock source), reload.
   **Expect**: credits jump ONCE to the 8-hour-window value (sold through the
   normal pricing path, backpack empty after), and no per-frame backlog drain
   continues afterward. Re-running the reload with a much longer rewind
   (e.g. 72 h) yields the SAME payout — the plateau.
2. **Hidden-tab / sleep resume**: with Auto-Sell owned, rewind the clock as
   above but instead of reloading, let the page sit hidden (or resume the
   machine after the gap) and watch the first frame.
   **Expect**: the same capped credit; the backpack does not cycle frame by
   frame beyond the window.
3. **Normal play unchanged**: play normally for a few minutes with Auto-Sell
   on and off.
   **Expect**: smooth continuous fill; auto-sell fires only at capacity;
   numbers match the pre-fix build for short sessions.
4. **Save import**: export a save with a stale miner clock (import right after
   a long rewind), import it.
   **Expect**: the first tick after import applies the same cap; no uncapped
   drain.

## Expected outcomes (summary)

- Any absence > 8 h with Auto-Sell on pays exactly the 8-hour window —
  20 h and 72 h absences pay identically.
- Absences ≤ 8 h pay what they paid before (totals unchanged; crediting
  moment may move to load time).
- Frame-by-frame online play is bit-identical to the pre-fix build.
- Auto-Sell-off semantics (single fill, excess cut, blocked-idle) unchanged.
- Existing saves load with zero warnings; no migration step runs.