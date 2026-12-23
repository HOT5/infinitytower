# Contract: The Power Split (`src/engine/power.ts` — supply-split amendment to 063)

**Feature**: 064 · **Date**: 2026-12-23 · Pure, deterministic, clock-free (Constitution III/IV):
every function takes its time inputs as parameters; no `Math.random()`, no `Date.now()`, no I/O.
Reject/no-op paths return the SAME state reference (store convention). Content refs are resolved
from `MiningContent` — no hard-coded ore ids in engine logic (Principle II). This contract AMENDS
the 063 drill contract (contracts/drill-engine.md §§2–3) exactly where stated below; every other
063 surface stays binding as written. The lab system's own contract is
[lab-engine.md](./lab-engine.md).

## §1. The split arithmetic (owner Q1 confirmed — supply split, floor rule per side)

Inputs, all derived per call (nothing is stored):

```
p      = state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent
supply = powerMadePerSec(state, content)
labPower   = supply.mul(d(p)).div(d(100))
drillPower = supply.sub(labPower)
```

- `p` is the bounded native integer 0–100 (clamped at the store trust boundary — §4); it enters
  Decimal math ONLY via `d(p)` (the 062 fill-rate precedent). No native arithmetic on gameplay
  quantities.
- **Invariant 1 (sum exactness)**: `drillPower + labPower = supply` — the drill side is the
  COMPLEMENT by subtraction, never an independent second division. Both sides ≥ 0 (`p ≤ 100`).
- **Invariant 2 (per-side floor rule — 063 unchanged)**: each side's `running =
  min(owned, floor(sideAllocation ÷ sideDraw))`; no machine ever runs at a reduced rate; each
  side's fractional remainder is unused. Used power ≤ supply always; the remainder is displayed as
  unused power/s (§3), never accumulated.
- **Invariant 3 (boundary exactness)**: `p = 0` → `labPower = ZERO`, `drillPower ≡ supply` → the
  drill-side outcomes are IDENTICAL to shipped 063 (§5). `p = 100` → `drillPower = ZERO`, labs take
  the whole supply.
- Power stays a FLOW (062 data-model §2.5): no allocation is stored; no power stock exists.
- **Rounding rule**: `div(d(100))` may round only beyond break_infinity mantissa precision (never
  at game magnitudes); even then the complement absorbs the drift — the pair still sums to supply,
  and each side's floor caps its claims within its allocation.

## §2. Amended drill-side helpers (`src/engine/power.ts`)

| Helper | 063 semantics | 064 amendment |
|---|---|---|
| `settleDrills(state, content, elapsedMs)` | step 2 reads `supply = powerMadePerSec(...)`; capacity over the FULL supply | step 2 reads `drillPower` (§1) instead of `supply`; steps 3–6 unchanged (`floor(drillPower ÷ powerDrawPerSec)`, same-reference no-ops, coal deposit untouched) |
| `drillsRunning(state, content)` | `min(owned, floor(supply ÷ draw))` | `min(owned, floor(drillPower ÷ draw))` — §1 |
| `drillsStopped(state, content)` | `max(0, owned − running)` | UNCHANGED |
| `drillStopReason(state, content)` | `"starved" \| "supply" \| null` | return type gains `"diverted"`: `null` when nothing stopped (incl. `owned = 0`); `"starved"` when `isGeneratorStarved` (PRECEDENCE — outranks every allocation reason); else `"diverted"` when `p > 0` (supply exists, the split gave the drill side to labs), `"supply"` when `p = 0` (the drills' allocation IS the full supply and is still short — 063 semantics at the default) |
| `powerUsedPerSec(state, content)` | `drillsRunning × drillDraw` | `drillsRunning × drillDraw + labsRunning × labDraw` (identical to 063 at `p = 0` with 0 labs owned) |
| `drillDigPerSec` | unchanged | UNCHANGED |
| `powerUnusedPerSec(state, content)` | (did not exist) | NEW: `powerMadePerSec − powerUsedPerSec` — ≥ 0 by Invariant 2; FR-006b's honest remainder |

All helpers degrade gracefully at `owned = 0` / absent slice / invalid content (0 / `null` / ZERO;
no throws — 063 contract §3). Reasons are DERIVED, never persisted; no enabled/stopped flag may be
added (auto-restart is derivation — FR-005). A slider move is fully derived: no hysteresis, the
next settle reflects the new split immediately.

## §3. Tick wiring (src/state/store.ts)

The `tick` fan-out (store.ts:462-489) chains one more append-only line —
`settleLabs(settleDrills(generatorsSettled, content, elapsedMs), content, elapsedMs)` — all three
passes with the SAME `elapsedMs`, reading the same derived post-burn supply (research R5: drills
and labs write disjoint keys and read only derived helpers, so their order is immaterial; drills
settle first only to keep the append-only history). `swing`/`applyTap`, the sell cases, the miner
fan-out and `settleFurnace` are untouched.

## §4. The slider's trust boundary (src/state/store.ts)

- Action union gains `| { type: "setLabSharePercent"; percent: number }`; the case clamps at the
  boundary — non-finite → 0; else `Math.trunc` then clamp to [0, 100] — and reconstructs the slice
  via the `powerSlice` read helper (lab-engine §4) with the clamped `labSharePercent`. The engine
  math (§1) reads the persisted integer as-is; no other allocation control exists (FR-004).

## §5. Regression expectation (the dispatch's named requirement)

At the default `p = 0` the shipped 063 behavior is reproduced EXACTLY (Invariant 3):

- `tests/unit/mining/drills.test.ts` — every behavioral assertion (rationing counts, `"supply"` /
  `"starved"` reasons, dug/burned amounts, prices, the recovery loop (d), save degradation) stays
  green UNMODIFIED. **ONE named adaptation**: the fresh-state key-list assertion at `drills.test.ts:343`
  (`Object.keys(dug.mine.power)` equals exactly `["drillCount", "generatorCount"]`) — the fresh
  seed now writes five fields (FR-007 "seeded on fresh start"; research R6); the expected list
  becomes the five sorted keys. This is fixture shape, not behavior; it is the ONLY edit to the
  063 suites.
- `tests/unit/ui/PowerPanel.test.tsx` — all existing cases stay green unmodified (the default keeps
  every readout value; new 064 cases are ADDITIVE, lab-engine §7).
- `tests/unit/mining/power.test.ts` and the sell-safety/economy suites — audited, green unmodified
  (optional fields compile; added parse warns match the tolerant `stringContaining` assertions).

**Recovery-loop continuity (with labs present at the default)**: the 063 recovery-by-tapping
scenario holds with labs owned and `p = 0` — starved + labs owned → tap → coal → fuel → power →
drills auto-restart and dig at full supply; labs stay stopped `"no-allocation"`, science stays
ZERO. Asserted as a labs.test.ts sibling of the 063 test (lab-engine §7), not by modifying it.

## §6. Test contract — split math (new `tests/unit/mining/labs.test.ts`)

- Boundary values at supply 4 (2 fueled generators): `p = 0` → drills floor(4/1), labs 0
  ("no-allocation"); `p = 25` → labPower 1 < draw 2 → labs 0 ("short"), drills 3 stopped
  "diverted"; `p = 26` → labPower 1.04 → labs still 0 (the floor bites — boundary ±1); `p = 50` →
  labPower 2 → lab runs, drills floor(2/1) = 2, one "diverted"; `p = 100` → drillPower 0 → ALL
  drills "diverted", labs take the supply.
- Starved fixture at any `p` → all machines stopped `"starved"`; the split changes nothing until
  fuel returns.
- Sum invariant: for every authored `p` tested, `drillPower + labPower` equals supply and used ≤
  supply; `powerUnusedPerSec` shows the remainder (supply 3 at 50% → used 1, unused 2 — US3
  scenario 3).
- Slider move mid-run: the next settle reflects the new counts/rates immediately (no hysteresis,
  no settle-order coupling).
- `powerUsedPerSec` at the default with 0 labs owned is identical to 063's value (regression lock).