# Phase 1 Data Model: Offline Auto-Sell Cap Fix (061)

No persisted shape changes (FR-006 / research R6). This document models the
quantities the guard manipulates, their runtime invariants, and the one
transient (never-persisted) state the design introduces.

## §1. Miner clock (`OwnedMinerState.lastSwingMs` — persisted, shape UNCHANGED)

- Epoch-ms anchor (`number`, native — time anchor per model.ts R9 convention;
  persisted via `schema.ts:60/270/578`). No schema/migration change.
- **061 rule change (consumption only)**: every pass-through advances it by
  the FULL real elapsed `E = nowMs − lastSwingMs` — producing and idle paths
  alike. Pre-fix, the producing path advanced by `creditedMs` only
  (`autoMiner.ts:209/218`), which under-advanced the clock whenever the
  backpack filled before the window closed — the bug's engine half.
- Invariant: after any pass-through at `nowMs`, `lastSwingMs === nowMs` (when
  `nowMs > lastSwingMs` at entry). The clock never lags behind the call's
  timestamp, so no pass-through ever sees elapsed it did not consume.
- Doc comment at `model.ts:84-88` updated ("advanced by the full real elapsed
  per pass-through") — comment-only.

## §2. Fill rate (runtime derivation — UNCHANGED)

- `robotFillRates` (`autoMiner.ts:113-157`): per-channel ore/ms from the
  shaft node profile × pickaxe (024/025 derivation). Not touched by 061; the
  guard bounds *window length*, never the rate model (FR-010 — one rate
  formula, no fork).
- `totalRate` = Σ channels. Window production per channel: `rate × windowMs`
  (Decimal throughout — FR-008).

## §3. Credit window `W` (runtime-only — never persisted)

- `W = min(E, OFFLINE_CAP_MS)`, `OFFLINE_CAP_MS = 8 h` (`autoMiner.ts:23`,
  value unchanged — FR-012). Computed fresh per pass-through from the elapsed
  argument; no stored budget, no cross-call memory (research R2 — per-pass
  semantics; a cumulative rule would require persisted state, which FR-006
  forbids).
- Production bound: credited ore per channel ≤ `rate × W` (Auto-Sell off:
  additionally ≤ `rate × min(W, fullMs)` — single fill, excess cut; Auto-Sell
  on: exactly `rate × W` — closed-form cycling credit, research R4).

## §4. Backpack inventory / capacity / headroom (persisted shape UNCHANGED)

- `OwnedMinerState.inventory`: keyed per `OreType.id` (absent key = zero) —
  persisted shape untouched.
- Capacity: `effectiveBackpackCapacity` (tier base + upgrade levels, derived
  never stored). Headroom: `backpackHeadroom` — **clamps at ZERO, never
  negative** (`backpack.ts`), which is what lets the unchanged `maybeAutoSell`
  sell an over-capacity backpack (`headroom.gt(ZERO)` false → sell branch).
- **Transient over-capacity inventory (Auto-Sell on, `P > headroom`)**: exists
  only between the core's return and the caller's `maybeAutoSell` inside one
  synchronous call (both callers chain core → maybeAutoSell; `loadGame`'s loop
  and the store's tick fan-out consume each result immediately; single-threaded
  JS — no autosave/rAF/render interleaving). Never persisted, never rendered.
  Self-healing invariant: on the next pass-through, headroom clamps to ZERO →
  idle (no production), and the sell retries (research R9 — all-zero-price
  no-op edge).

## §5. Auto-Sell modifier (read-only — UNCHANGED)

- `automationModifiers` (`autoMiner.ts:32-46`): `autoSell` flag from the
  prestige slice (`ownedUpgradeIds` includes `"auto-sell"`, `:44`). The guard
  reads the same flag the core/callers already read; ownership is whatever the
  save says (no mid-absence purchases — spec Edge Cases).

## §6. Validation rules

- None new. No content-data changes (`src/content/mining.ts` untouched), no
  save-validation changes (`schema.ts` untouched), no new invariants at trust
  boundaries — the guard is an internal accounting rule over existing inputs.

## §7. Save model impact

- **NONE** (FR-006): no version bump, no migration, no new persisted fields.
  Existing saves load with all values intact and zero warnings (SC-005). The
  fix changes future crediting only; earned credits/inventory are never
  clawed back (Constitution V).

## §8. State transitions per pass-through

| Situation (entry: `E > 0`, after idle early-returns) | Production credited | Clock after |
|---|---|---|
| Auto-Sell off, `E ≤ fullMs` | `rate × E` (partial fill) | `+E` (identical to pre-fix) |
| Auto-Sell off, `fullMs < E` | one fill (`rate × fullMs`), excess cut; `W` also caps when `fullMs > 8 h` | `+E` (full — changed from `+fullMs`; production identical) |
| Auto-Sell on, `rate × W ≤ headroom` | `rate × W` kept in backpack, no sale | `+E` (identical to pre-fix when `E ≤ fullMs`) |
| Auto-Sell on, `rate × W > headroom` | `rate × W` total: transient over-capacity deposit → unchanged `maybeAutoSell` sells all → credits at settled prices; backpack ends empty | `+E` |
| Idle (unassigned / unworkable / full at start / rate 0) | none (full-at-start backpack still sold by `maybeAutoSell` — pre-existing) | `+E` (unchanged) |
| `nowMs ≤ lastSwingMs` | none | unchanged (same-reference no-op) |