# Contract: The 8-Hour Cap Guard (067 Saving & Offline)

**Binding** — the implement step's spec for the cap constant and its end-to-end binding. Backing
research: [R1](../research.md) (constant home), [R2](../research.md) (cap-inside-helper),
[R3](../research.md) (load consumption), [R4](../research.md) (live guard). Spec: FR-004, US3,
SD3, SC-004. The 061 robot fix is the model; this contract extends its semantics to the producers
WITHOUT touching `autoMiner.ts`.

---

## §1 — The constant

| Property | Value |
|----------|-------|
| Name | `PRODUCER_OFFLINE_CAP_MS` |
| Value | `8 * 3600 * 1000` (8 hours, in ms) — value-identical to the legacy `OFFLINE_CAP_MS` |
| Home | `src/engine/power.ts` (exported) — non-legacy, NOT on the do-not-touch list, the power engine module (R1) |
| Persisted? | NO — a compile-time module constant, read at settle time; never serialized |
| Mirrors | `OFFLINE_CAP_MS` (`autoMiner.ts:23`) — a SEPARATE definition; `autoMiner.ts` is never imported for it and never edited |
| Code comment | NONE (FR-012 — the owner rule: self-documenting code). The "mirrors the legacy value" fact lives in this contract + research R1 + the Feature Ledger decision log, never in a code comment |

```ts
export const PRODUCER_OFFLINE_CAP_MS = 8 * 3600 * 1000;
```

**Why mirrored, not shared (SD3 / Flag 3)**: the do-not-touch list is ABSOLUTE — `autoMiner.ts`
holds `OFFLINE_CAP_MS` and must take ZERO diff (FR-007). The new settlement therefore cannot
export/import the legacy constant. A single new definition on the new side is the minimum the list
forces; the list wins over DRY here.

**Upgrade path (recorded, NOT done on this branch)**: when the coal-era-to-main reconciliation
allows touching `autoMiner.ts`, hoist the constant to a shared module (e.g. a small
`src/engine/offline.ts` or a tuning export) and have BOTH the robot fill core (`advanceRobotMiner`)
and `settleProducers` import it, deleting the mirror. Recorded in research R1 + the Feature Ledger
decision log for merge time.

## §2 — Single application point (the 061 lesson)

The cap is applied INSIDE `settleProducers` (`power.ts` — R2), and BOTH producer paths route through
that helper:

```text
settleProducers(state, content, elapsedMs)
  windowMs = min(elapsedMs, PRODUCER_OFFLINE_CAP_MS)   ← the ONE cap application for producers
  settleGenerators(state, content, windowMs)
  settleDrills(...)  → settleLabs(...)
```

- **Load path** (`storage.ts` — R3): `settleProducers(furnaceDone, content, awayMs)` where
  `awayMs = nowMs − lastTick`. The helper caps. Then `lastTick = nowMs` (consume the clock).
- **Live path** (`store.ts:475-504` — R4): `settleProducers(furnaceSettled, content, elapsedMs)`
  where `elapsedMs = nowMs − lastTick`. The helper caps. `lastTick = nowMs` (`:479`, EXISTING —
  full consumption, unchanged).

Neither call site duplicates the cap or the fan-out order — the helper owns both (R2; the 061
"the 8-h cap lives in exactly ONE place" shape — `autoMiner.ts:307-313`).

## §3 — Cap-production, consume-full-clock (the 061 semantics)

The 061 robot fix (`autoMiner.ts:217-248`) establishes the binding semantics this row mirrors for
the producers:

| Aspect | 061 robot (reference — untouched) | 067 producer (this row) |
|--------|-----------------------------------|-------------------------|
| Production window | `windowMs = min(elapsedMs, OFFLINE_CAP_MS)` (`:219`) | `windowMs = min(elapsedMs, PRODUCER_OFFLINE_CAP_MS)` (inside `settleProducers`) |
| Clock consumption | `lastSwingMs + elapsedMs` — the FULL real elapsed (`:235/247`) | `lastTick = nowMs` — the FULL elapsed (`store.ts:479` live; `storage.ts` load pass R3) |
| Single definition | the fill core, delegated by `tickMiner` + `offlineCatchUpMiner` (`:315`) | `settleProducers`, called by the load pass + the live fan-out |

**The double-pay lesson (061 R5 — `autoMiner.ts:307-313`)**: "The entry-level cap line was DELETED:
keeping it double-pays (the core would consume only the pre-capped window and leak the real
remainder to the first online tick, which credits another full window)." For producers, the
analogue: if the load pass settled the away window but did NOT consume `lastTick`, the first live
tick would compute `elapsed ≈ the away window` and credit it AGAIN. The fix (R3 §2): the load pass
consumes `lastTick` (advances to `nowMs`), so the first live tick's elapsed is ≈ 1 frame. Production
is capped; the clock is consumed in full; no path double-pays.

## §4 — End-to-end binding (FR-004 / US3 / SC-004)

Every producer path is capped, so "adds no more than 8 hours" is true on ALL of them:

1. **Reload case** (close → reopen after > 8 h): `loadGame` settles `min(away, 8 h)` and consumes
   `lastTick`; the first live tick adds nothing (SC-004 — no double credit).
2. **Hidden-tab / sleeping-device case** (no reload — rAF stalls, one giant `tick` on resume): the
   live fan-out credits `min(elapsed, 8 h)` and `lastTick` advances by the FULL elapsed (US3
   scenario 1).
3. **Import case**: `importSave` keeps its shipped shape (no producer pass — SD2); the FIRST settle
   after an import is a live tick, capped by §2's live guard. No import-specific settlement code.
4. **Window exactly 8 h**: `min(elapsed, cap)` credits the full window — the cap bites STRICTLY
   ABOVE 8 h (the 061 guard's semantics; spec Edge Cases).
5. **Zero/negative elapsed**: the settle functions' `elapsedMs <= 0` same-reference no-ops cover it
   (the load pass is inert on a fresh-boot load; `lastTick` in the future → negative elapsed → inert,
   nothing corrupts — spec Edge Cases).

## §5 — Legacy isolation (FR-007 / SC-007)

The robot/market/furnace offline behavior is byte-UNCHANGED for the same inputs:
- `autoMiner.ts` takes ZERO diff — `OFFLINE_CAP_MS` (`:23`), the fill core (`:219`), `tickMiner`,
  `offlineCatchUpMiner` (`:315`) are untouched. The robot cap stays where 061 put it.
- The storage SC-008 market test (`save.storage.test.ts:59`) passes UNMODIFIED; the FR-014.a test
  (`:48`) passes UNMODIFIED.
- The market grid + furnace + robot load settlements produce byte-identical results to the pre-row
  code for the same inputs (the row ADDS a producer pass; it does not alter the existing ones).

## §6 — Test contract (cap + no-double-credit → SC-004)

In `save.storage.test.ts` (extended — §6 of [offline-settlement.md](./offline-settlement.md) cases
4, 5, 6):
1. **10-h load credits exactly 8 h**: a save 10 h old, `loadGame` → producer output equals exactly
   8 h of burn/dig/science (the cap), and `lastTick === nowMs` (consumed).
2. **First tick after load adds zero**: after that `loadGame`, a `tick` with a near-zero elapsed
   changes NO producer value (no double credit — the clock was consumed at load).
3. **Hidden-tab gap credits the cap**: one `tick` with a 10-h elapsed credits exactly 8 h to the
   producers and `lastTick` advanced by the FULL elapsed.
4. **Legacy byte-identity**: the robot fill + market catch-up over the same 10-h load are
   byte-identical to pre-row behavior (the SC-008 test unmodified).