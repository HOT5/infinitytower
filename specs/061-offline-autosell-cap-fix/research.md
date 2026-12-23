# Phase 0 Research: Offline Auto-Sell Cap Fix (061)

Resolves every question deferred by the spec ("Fix Direction — Deferred to the
plan step", spec.md) plus the design decisions the implement step needs. All
anchors verified against this branch (`HOT5/061-offline-autosell-cap-fix` @
`b4426ba`; code identical to `origin/main` b15790a in the touched files).

No NEEDS CLARIFICATION remains.

## R1. Guard placement and shape — inside `advanceRobotMiner`, the ONE pass-through

**Decision**: the uniform guard lives in `advanceRobotMiner`
(`src/engine/autoMiner.ts:179-220`) — the shared fill core both `tickMiner`
(`:254-264`, calls the core at `:262`) and `offlineCatchUpMiner`
(`:273-284`, calls it at `:282`) route through, exactly as the owner directed
("Apply the guard where both tickMiner and offlineCatchUpMiner pass through
it"). The core's own doc comment (`:159-163`) already calls it "the ONE path
both the live tick and the offline catch-up route through". It is module-private
with exactly those two callers — no third path exists, so a guard here is by
construction per-entry-mode neutral (reload, save import, hidden-tab resume,
normal frame).

**Shape** (per pass-through with real elapsed `E = nowMs − lastSwingMs`):

```ts
// after the unchanged idle early-returns (unknown tier / unassigned / no site /
// no node / no pickaxe / totalRate ≤ 0 / headroom ≤ 0 — idle() already consumes
// the FULL elapsed, so the idle path needs no change):

const windowMs = Math.min(elapsedMs, OFFLINE_CAP_MS); // 061 guard: production window

if (modifiers?.autoSell) {
  // Closed-form cycling credit (R4): in-window sells restore headroom, so the
  // WHOLE window's production is credited. Deposit is UNCLAMPED (transient);
  // the caller's unchanged maybeAutoSell sells the full backpack at settled
  // prices in the same synchronous call.
  adds[oreId] = rate.mul(d(windowMs));            // per channel, no ceil, no clamp
  // inventory = miner.inventory + adds (per-channel add, no capacity clamp)
} else {
  const fullMs = headroom.div(totalRate).toNumber();
  const creditedMs = fullMs >= windowMs ? windowMs : Math.ceil(fullMs);
  //   ^ window cap ALSO binds the slow-robot edge (fill time > 8 h): today's
  //     online tickMiner would credit min(E, fullMs) > 8 h worth there
  //     (spec Edge Cases "Fill time longer than the cap").
  adds[oreId] = rate.mul(d(creditedMs));
  // inventory = depositUpToCapacity(...) — excess cut (023 semantics, unchanged)
}

return { ...miner, inventory, lastSwingMs: miner.lastSwingMs + elapsedMs };
//      ^ FULL real elapsed consumed (061: the cap bounds production, not clock
//        consumption). Today the producing path advances by `creditedMs` only
//        (:209, :218) — that under-advancement IS the bug's engine half.
```

**Rationale**: one `Math.min` + one branch per pass-through; no new state, no
new parameters, no caller changes, no per-entry special cases (FR-002). The
`idle()` closure already advances by the full `elapsedMs`, so the "consume the
full real elapsed" rule needs no change on the idle path — only the producing
path's `lastSwingMs + creditedMs` becomes `lastSwingMs + elapsedMs`.

**Alternatives considered**: guard in each caller (two places, import/hidden-tab
modes leak — rejected by owner); guard only in the offline entry (the original
direction (a) — leaves `tickMiner` uncapped for hidden-tab/sleep resume and
save import, which the owner explicitly put in scope); per-call elapsed clamp
WITHOUT clock consumption (direction (b) — unconsumed elapsed reappears on the
next call, cannot bound the total; spec Fix Direction already rejects it).

## R2. Question 1 RESOLVED — per-pass-through, NOT cumulative

**Decision**: the 8 h cap applies **per pass-through** (each call sees its own
elapsed, credits ≤ its own `min(E, 8 h)` window, and consumes its own full
elapsed). This adopts the owner's directed wording verbatim — "credit at most
8h of production and consume the full real elapsed time" is a per-pass rule by
construction (it reads the elapsed since the last call) — and the spec
instruction was to *check* per-pass vs cumulative, which resolves to per-pass.

**Rationale**:

1. **A cumulative rule needs new persisted state.** Bounding the total across
   repeated gaps requires remembering how much cap budget was consumed (and a
   recharge rule — rolling window? per real hour?). That is a new persisted
   field → save-schema change + migration, violating FR-006 ("no new persisted
   state — behavior-only fix"), plus stateful bookkeeping in a pure core.
2. **Full clock consumption already self-limits.** Each pass-through consumes
   its FULL real elapsed, so credit ≤ `min(Eᵢ, 8 h)` ≤ `Eᵢ` per gap and the
   sum over pass-throughs ≤ Σ Eᵢ = total real time since the last tick. Total
   credit can never exceed what continuous online play would have paid (online
   play is uncapped by design — the cap governs *absences*).
3. **021's cap semantics were per-absence.** The original cap bound one
   `offlineCatchUpMiner` call; per-pass-through keeps that reading — each
   absence (a gap during which no tick ran) pays ≤ 8 h.

**Residual risk (documented, accepted)**: repeated sub-cap gaps can sum past
8 h — e.g. two 7 h hidden-tab absences pay `rate × 14 h` total. Each individual
absence still honors the ≤ 8 h ceiling, the total is proportional to real time
(14 h elapsed), and exploiting it requires actively hiding the tab per gap. A
cumulative cap would pay 8 h there but costs a migration + recharge semantics
the owner never specified. Flagged in worker_done as an accepted residual, not
a blocker.

## R3. Question 2 RESOLVED — normal frame-by-frame ticks are unchanged

**Decision/confirmation**: a uniform per-pass rule leaves realistic frame ticks
bit-identical. Frame elapsed (~16 ms rAF cadence; even multi-second stalls) is
far below both `OFFLINE_CAP_MS` (8 h) and the crawler's fill time
(`fullMs ≈ 30 min` for base capacity 50 — test fixture at
`tests/unit/autoMiner.test.ts:221`), so `windowMs = E` and the guard does not
bind:

- **Auto-Sell OFF**: `creditedMs = min(E, fullMs) = E` when `E ≤ fullMs` — the
  formula reduces exactly to today's `creditedMs = min(elapsed, fullMs)`, and
  clock consumption `+E` equals today's `+creditedMs`. Bit-identical.
- **Auto-Sell ON**: `P = rate × E ≤ headroom` when `E ≤ fullMs` → the unclamped
  deposit equals the clamped one, `maybeAutoSell` sees headroom > 0 and does
  not sell. Bit-identical (production, credits, clock, references).
- **Only gaps larger than the fill time change composition** (a single stall
  tick with `E > fullMs`: today credits `fullMs` and defers the rest to later
  frames; post-fix credits the whole `rate × E` in one pass). Sequence totals
  are identical either way (`rate × ΣE`), the shift is the FR-003-permitted
  "crediting-moment shift", and such gaps are not "normal frame-by-frame"
  ticks. The pre-fix cycling's only loss at a fill boundary is the sub-millisecond
  `Math.ceil(fullMs)` rounding trim (`:209`) — negligible against the fix's
  exact closed-form credit.

**Verification obligation**: dedicated test (d) (R8) asserts clock exactness,
proportional growth, and on/off identical production for a 16 ms-frame
sequence — the cap provably never binds there.

## R4. Question 3 RESOLVED — closed-form window credit through the UNCHANGED sell step

The tension: FR-003 parity needs total `rate × W` with Auto-Sell on (fill/sell
cycling inside the window), but the sell interleave lives outside the core in
`maybeAutoSell` (`:231-252`, which has the state + market prices the core
lacks), and FR-009 forbids a per-cycle simulation loop.

**Decision**: the core credits the window's production **closed-form** —
`P = rate × W` per channel — deposited **unclamped** (R1 shape), and the
caller's **byte-unchanged** `maybeAutoSell` sells the whole backpack in the
same synchronous call. The "cycling" is accounting, not simulation:

- Conceptually, each in-window fill is sold (headroom restored) before the next
  fill — so the window's total production is `rate × W` regardless of starting
  headroom. The one-shot sell step realizes exactly that total: the
  over-capacity backpack IS the window's production.
- `maybeAutoSell` needs **zero changes**: its gate is
  `backpackHeadroom(capacity, inventory).gt(ZERO)` — and `backpackHeadroom`
  (`src/engine/mining/backpack.ts`) **clamps negative headroom to ZERO**, so an
  over-capacity backpack falls through to the sell branch; `sellMinerOre`
  converts the whole backpack at current (load-settled) prices and empties it.
  Pricing path, credits math, and references semantics all unchanged.
- The transient over-capacity inventory **never persists and never renders**:
  it exists only between the core's return and the caller's `maybeAutoSell`
  within one synchronous call (both callers do core → maybeAutoSell back to
  back; `loadGame`'s per-miner loop and the store's tick fan-out consume each
  result immediately; autosave/rAF cannot interleave — single-threaded).
- FR-009 satisfied: O(1) Decimal arithmetic per pass-through — one `mul` per
  channel, no loop over fills, no frame replay.

**Boundary composition note (spec-internal tension, resolved here)**: the spec
edge case "Window ends mid-fill → the partial fill stays in the backpack
unsold" describes a literal interleaved simulation, which FR-009 forbids and
the unchanged sell step cannot express (a backpack holding a sub-capacity
partial fill has headroom > 0 → `maybeAutoSell` would not sell the completed
cycles' worth). The directed semantics ("total `rate × W`, backpack ending
**empty or partially filled**") is the binding statement and this design
matches it exactly: `P ≤ headroom` → partial fill kept, no sale; `P > headroom`
→ everything sold, backpack ends empty. Totals are identical under either
reading (`rate × W`); only the composition at the window edge differs (window
production lands as load-settled credits instead of backpack ore). Recorded as
the resolution; flagged in worker_done.

**Alternatives considered**: (i) bounded fill/sell loop in the core — rejected:
the core has no state/prices, and FR-009 forbids per-cycle simulation; (ii)
core computes the sold excess and callers credit it — rejected: new shared step
in both callers + a `maybeAutoSell`-adjacent pricing duplicate, violating
"the sell step stays as it is" (spec Fix Direction) and ponytail minimalism;
(iii) clamped deposit + single sale — rejected: pays at most one backpack,
violates FR-003 parity / SC-002 (a 4 h absence would pay 1 fill instead of
`rate × 4 h`).

## R5. The offline entry's existing cap line (`:280`) — REMOVED; entries converge

`offlineCatchUpMiner` today caps elapsed before calling the core:
`const elapsed = Math.min(nowMs - miner.lastSwingMs, OFFLINE_CAP_MS)` (`:280`).

**Decision**: delete that line — the entry passes the FULL gap to the core and
the core's guard is the single cap site. Keeping the entry-level cap is not
just redundant, it is **harmful** (double payment, verified numerically): with
the entry capped at 8 h, the core consumes only 8 h of clock, leaving the real
remainder `R − 8 h` unconsumed; the first online tick then sees that remainder
as ordinary elapsed and credits ANOTHER full 8 h window. A 20 h absence would
pay `8 h (offline) + 8 h (first tick) = 16 h` — worse than the uniform rule and
still above the cap.

After removal, `offlineCatchUpMiner`'s body is **identical** to `tickMiner`'s
(guard `nowMs <= lastSwingMs` → same references → modifiers → core(full
elapsed) → maybeAutoSell). Ponytail convergence: `offlineCatchUpMiner` becomes
a one-line delegation to `tickMiner` with an updated doc comment — both public
names stay (zero caller changes: `storage.ts:56` imports
`offlineCatchUpMiner`, `store.ts:530` imports `tickMiner`), one implementation,
the 8 h cap lives in exactly ONE place. Doc comments updated on both entries
and on the core; `model.ts:84-88` `lastSwingMs` doc updated ("advanced by the
FULL real elapsed per pass-through" replaces "credited work time OR idle
time") — comment-only, field shape untouched (still `number`, persisted, no
migration).

## R6. Save / migration impact — none (FR-006 confirmed)

No schema change, no migration, no new persisted state: `lastSwingMs` keeps
its persisted shape (`schema.ts:60`, `:270`, `:578`) and only its consumption
RULE changes; the transient over-capacity backpack never reaches
serialize/autosave (R4). Existing saves load identically with zero warnings.
The fix stops future over-credit; it never claws back credits already earned
(Constitution V — progress is sacred).

## R7. Determinism — untouched (FR-007 confirmed)

No `Math.random()` / `Date.now()` added under `src/engine/`; time remains an
input (`nowMs`); the core stays pure (no vein, no RNG draws — robots never
drew vein RNG, 024). Tests are seeded/fixed-timestamp and assert exact
outcomes.

## R8. Test strategy — extend `tests/unit/autoMiner.test.ts`, CI-only

**Placement decision**: extend the existing `tests/unit/autoMiner.test.ts`
(ladder rung 2 — the `offlineCatchUpMiner` and 056 auto-sell describe blocks,
the `baseState`/`crawlerMiner`/`stateWithRobot` helpers, and the structural-
assertion convention all live there; a sibling file would duplicate the
fixtures). One new describe block — `061 uniform cap guard (offline Auto-Sell
fix)` — plus one small local helper for an Auto-Sell-owned state (the inline
prestige shape at `:597` promoted) and a `totalValue` helper (credits delta +
`minerBackpackValue` of the robot backpack — reuses the exported pricing
preview). Tests run in CI only (repo policy); local gates are typecheck +
lint.

**Reference run for structural bounds**: `offlineCatchUpMiner` at exactly
`NOW + 8 h` with Auto-Sell on — the maximum legitimate payment (`rate × 8 h`,
window exactly at the cap). Avoids replicating the private rate derivation;
assertions stay structural per the file's convention ("never exact fractional
amounts") where rates are involved, exact where Decimal arithmetic permits.

Owner-required cases (SC-007) + spec test plan items:

- **(a) Reload after a long absence (done-when gate, SC-001)**: Auto-Sell
  owned, clock `NOW`; `offlineCatchUpMiner` at `NOW + 20 h`; then `tickMiner`
  at the load timestamp and several ~16 ms frames. Assert: total credited
  value == the 8 h reference (plateau at the cap); clock == `NOW + 20 h` (full
  consumption); backpack empty + credits gained (cycling sold through the
  existing pricing path); the first online tick returns the SAME references
  (`nowMs <= lastSwingMs` guard — zero beyond the catch-up); plateau: a 72 h
  run totals identically to 20 h (SC-004).
- **(b) Save import after a long absence — via the first tick (SC-007)**:
  models `importSave` purely (it runs no miner catch-up — `storage.ts:151-160`):
  Auto-Sell-owned state whose miner clock is stale, first `tickMiner` 20 h
  into it. Assert: total == 8 h reference; clock consumes the full gap; a
  repeat tick at the same timestamp is a same-reference no-op; following
  frames add only genuine elapsed. No localStorage/atob needed — engine-level.
- **(c) Hidden-tab / sleeping-device resume (SC-007)**: page stayed open (no
  load); Auto-Sell owned; first `tickMiner` sees 9 h. Assert: total == 8 h
  reference (window binds at 8 h); clock == `NOW + 9 h`; subsequent ticks add
  nothing beyond genuine elapsed.
- **(d) Normal frame-by-frame ticks unchanged (FR-005, R3)**: 200 × 16 ms
  ticks, Auto-Sell on AND off: clock == `NOW + 3200` exactly after the
  sequence; Auto-Sell-off inventory grows monotonically, sub-capacity; the
  on-run's inventory is IDENTICAL to the off-run (Auto-Sell does not touch the
  fill rate) and credits stay unchanged (no premature sale — `P ≤ headroom`
  per frame). Mid-sequence fill + sell cycle: Auto-Sell off, 2-min ticks to
  saturation (≈17 ticks, mirroring the `:214` fixture), manual `sellMinerOre`,
  gradual resumption, clock == `NOW + Σelapsed` exactly throughout; Auto-Sell
  on, the fill-crossing tick sells through `maybeAutoSell` (credits gained,
  backpack empty, clock consumed the full tick).
- **Within-cap preservation (FR-003 / SC-002 / US2)**: 4 h absence, Auto-Sell
  on — total == 8 h reference ÷ 2 (exact Decimal scaling, same prices);
  Auto-Sell off — single-fill saturation with excess cut, clock consumes the
  full absence, online ticks add nothing; sub-fill-time absence — proportional
  partial fill, no sale (US2 scenario 3).
- **Interaction guards (US3)**: full backpack at absence start (idle, no
  production, clock consumed — existing `:335` semantics); unassigned miner
  (idle); two miners at one timestamp (independent caps); clock regression /
  zero elapsed (same-reference no-op) — existing blocks at `:187`, `:280`,
  `:322`, `:335` stay green as-is (verified: their clock assertions all sit on
  idle paths or `E < fullMs` ticks, which R1/R3 leave bit-identical; the
  `:346` cap test asserts production only and still passes — both runs saturate
  identically).

## R9. Edge cases — decisions

- **All-zero prices + Auto-Sell on**: `sellMinerOre` no-ops by reference
  (`gain.lte(ZERO)` → state unchanged, `:328`), so the transient over-capacity
  backpack would PERSIST until the next successful sell. Pathological (price
  grids are settled non-zero in practice); self-healing — every subsequent
  pass-through sees headroom clamped to ZERO → idle (no runaway production) and
  retries the sell, which succeeds as soon as prices are non-zero. Documented,
  no extra code (ponytail: not worth a guard for an unreachable-in-practice
  market state).
- **Full backpack at absence start with Auto-Sell ON**: unchanged existing
  behavior — the core's `headroom ≤ 0` idle path consumes the full elapsed and
  `maybeAutoSell` sells the pre-existing backpack (same as today; US3 scenario
  2's blocked semantics are explicitly Auto-Sell-OFF).
- **Slow robot (fill time > 8 h)**: window cap binds the Auto-Sell-off branch
  too (R1 `creditedMs` uses `windowMs`) — production capped at `rate × 8 h`
  per pass-through (spec Edge Cases).
- **Absence exactly at 8 h**: `windowMs = E`, no remainder — identical to
  today's within-cap behavior.
- **`loadGame` multi-miner loop (`storage.ts:54-66`)**: unchanged — each
  miner's result is consumed immediately by the loop; the guard is per-miner
  and independent.

## R10. UI — no surface change; Principle XII gate skipped (FR-011)

Engine/state-only change: no component, CSS, layout, or interaction surface is
touched (`src/ui/**` untouched; `AutoMinerCard` keeps rendering settled state
only — the transient over-capacity backpack never renders). The gate's own
scope clause excludes `engine/`-confined changes.

## R11. Ponytail ladder audit (Principle X)

Rung 1 (does it need to exist): yes — the cap must bind somewhere; the bug is
live on `main`. Rung 2 (already in this codebase): the guard reuses
`OFFLINE_CAP_MS`, the existing core, the existing idle paths, the existing
unchanged sell step, and the existing test fixtures/helpers. Rung 4/5: no new
dependency; the diff is one `Math.min`, one branch, a `+elapsedMs` clock
change, a cap-line DELETION (deletion over addition), and a one-line
delegation. No new state, no new files under `src/`. `ponytail:` comments:
none expected — the guard is the feature, not a shortcut; if the implement
step marks any, `/ponytail-debt` resolves them post-implementation.