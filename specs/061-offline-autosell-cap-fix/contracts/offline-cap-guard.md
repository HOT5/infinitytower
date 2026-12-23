# Contract: Uniform Offline Cap Guard at the Shared Pass-Through (feature 061)

Binding engine contract for the 061 fix. Research decisions: research.md R1–R5,
R8–R9; entity model: data-model.md §1–§4, §8. Anchors verified against
`HOT5/061-offline-autosell-cap-fix` @ `b4426ba`.

## 1. Guard site — ONE place, ZERO per-caller cases (FR-002)

- The guard lives in `advanceRobotMiner` (`src/engine/autoMiner.ts:179-220`),
  the module-private shared fill core both `tickMiner` (`:254-264`) and
  `offlineCatchUpMiner` (`:273-284`) route through. It has no other callers.
- No entry mode is special-cased: reload, save import (first tick after
  `importSave` — `storage.ts:151-160` runs no miner catch-up), hidden-tab /
  sleeping-device resume, and normal frames all pass through the same rule.
- The sell step stays as it is (spec Fix Direction): `maybeAutoSell`
  (`:231-252`), `sellMinerOre` (`:320-339`), `minerBackpackValue`
  (`:293-307`) are **byte-identical** after the fix.

## 2. Per-pass-through rule (owner-directed semantics)

For a pass-through with real elapsed `E = nowMs − miner.lastSwingMs > 0` and
window `W = min(E, OFFLINE_CAP_MS)` (`OFFLINE_CAP_MS = 8 h`, value unchanged —
FR-012):

1. **Credit at most the capped window of production** — per channel, Decimal
   (`rate × W` terms):
   - Auto-Sell ON: closed-form cycling credit — total `rate × W` (in-window
     sells conceptually restore headroom). Deposited UNCLAMPED (transient;
     data-model §4); the unchanged `maybeAutoSell` sells the whole backpack at
     load-settled prices in the same synchronous call. Backpack ends empty
     (`rate × W > headroom`) or partially filled (`rate × W ≤ headroom`, no
     sale). O(1) — no per-cycle loop, no frame replay (FR-009).
   - Auto-Sell OFF: single fill — `creditedMs = min(W, ceil(fullMs))`, clamped
     deposit, excess cut (023 semantics). The `W` term also caps the slow-robot
     edge (fill time > 8 h).
2. **Consume the FULL real elapsed against the clock** — `lastSwingMs += E`
   on every path (producing and idle alike; the idle closure already did this).
   The cap bounds PRODUCTION, not clock consumption. Subsequent pass-throughs
   see only genuine elapsed.
3. Idle early-returns (unknown tier, unassigned, unworkable site/node/pickaxe,
   `totalRate ≤ 0`, `headroom ≤ 0`) are unchanged and already satisfy rule 2;
   with Auto-Sell ON, a full-at-start backpack is still sold by the unchanged
   `maybeAutoSell` (pre-existing behavior).
4. `nowMs ≤ lastSwingMs` → same-reference no-op on both entries (unchanged).

## 3. Entry convergence — the `:280` cap line is DELETED (research R5)

- `offlineCatchUpMiner`'s entry-level `Math.min(elapsed, OFFLINE_CAP_MS)`
  (`autoMiner.ts:280`) is removed: keeping it double-pays (core consumes only
  the pre-capped 8 h; the real remainder leaks to the first online tick, which
  credits another full window — 20 h absence → 16 h paid).
- After removal both entries are identical; `offlineCatchUpMiner` becomes a
  one-line delegation to `tickMiner` (stable public names — `storage.ts:56`
  and `store.ts:530` imports unchanged; one implementation; the 8 h cap lives
  in exactly ONE place). Doc comments updated on the core and both entries;
  `model.ts:84-88` `lastSwingMs` doc updated (comment-only — field shape and
  persistence untouched).

## 4. Behavioral invariants the contract pins

- **Plateau (FR-001/SC-004)**: any absence > 8 h credits total production
  == the `W = 8 h` reference total, with Auto-Sell on; the payout never grows
  with absence length.
- **Within-cap parity (FR-003/SC-002)**: absence ≤ 8 h credits `rate × R`
  (Auto-Sell on) / proportional partial fill (off) — totals equal the pre-fix
  build's within pre-fix trim tolerance (sub-millisecond `ceil` rounding at
  fill boundaries; research R3/R4). Crediting moment may shift to load time.
- **Normal frames bit-identical (FR-005)**: for frame elapsed `E ≤ fullMs`
  (~16 ms frames vs ~30 min fill time) the guard does not bind — production,
  credits, clock, and reference equality are identical to pre-fix.
- **Auto-Sell-off semantics unchanged (FR-004)**: single-fill saturation with
  excess cut; blocked full backpack idles the clock with no production; no
  sales.
- **No new persisted state, no migration (FR-006)**; saves load identically.
- **Determinism (FR-007)**: no new `Math.random()`/`Date.now()` under
  `src/engine/`; time is an input; the core stays pure (no vein, no RNG).
- **One rate formula, no fork (FR-010)**: `robotFillRates` untouched; the
  guard changes window length and clock consumption only.

## 5. Test obligations (SC-007 — CI-only, pure engine, seeded/fixed clock)

One test each for the three resume modes plus the normal-ticks check, in
`tests/unit/autoMiner.test.ts` (research R8):

- **(a) Reload**: `offlineCatchUpMiner` 20 h + first online tick + frames →
  total == 8 h reference; clock consumed the full gap; first tick adds zero
  (same references); 72 h run plateaus identically.
- **(b) Save import via first tick**: stale-clock state (models `importSave`,
  which runs no catch-up) → first `tickMiner` applies the same cap; clock
  consumes the full gap; repeat tick is a same-reference no-op.
- **(c) Hidden-tab / sleep resume**: first `tickMiner` sees 9 h → total ==
  8 h reference; clock consumes the full 9 h.
- **(d) Normal frame ticks unchanged**: 16 ms-frame sequences, Auto-Sell on
  and off → clock exact (`NOW + Σelapsed`), identical inventory between the
  two runs, no premature sale; plus a mid-sequence fill + manual-sell cycle.
- **Within-cap preservation**: 4 h absence → total == 8 h reference ÷ 2 (exact
  Decimal scaling); Auto-Sell-off saturation/partial-fill cases unchanged.
- **Interaction guards**: full-at-start, unassigned, multi-miner independent
  caps, clock regression/zero elapsed — existing blocks stay green unmodified.