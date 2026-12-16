# Phase 0 Research: Backpack Capacity

**Spec**: `specs/023-backpack-capacity/spec.md` · **Date**: 2026-12-16

Purpose: settle the technical unknowns *before* the plan, and record what was rejected and why. No code was written for this research.

---

## R1 — Where can the cap be enforced without forking the resolver?

**Question.** Constitution XI says new mechanics are "data + at most one small pure effect handler", and the resolver fold is never edited. Where does a capacity rule live?

**Finding.** The resolver signature is `resolve(action, site, content, rng)` (`src/engine/mining/resolver.ts:99`). It receives the **site** and **content** but *not* the player inventory. Capacity is a property of inventory, so the resolver cannot see it today.

Three candidate placements:

| Placement | Verdict |
|---|---|
| **(a) New pure stage(s) in `actionStages.swing`** | ✅ Chosen. Requires widening `ExtractionContext` to carry backpack info — the same kind of additive widen v6 did for keyed yields (`resolver.ts:108-110`). The fold itself is untouched. |
| (b) Clamp in the store reducer after `resolve()` | ❌ Rejected. The vein is *already decremented* by `hitExtract` by then; clamping post-hoc in the store loses ore from the world with no compensating refund. |
| (c) Special-case inside `hitExtract` | ❌ Rejected. Explicitly forbidden by Principle XI — that is "a special-cased core swing". |

**Decision.** Widen `ExtractionContext` additively and register pure stage handler(s). The resolver's `resolve()` body and its fold loop stay byte-identical.

**Consequence.** The stage signature is `(ctx, content) => ctx`, so backpack data must ride on `ctx`, not on a new parameter.

---

## R2 — Total volume vs. slot count

**Question.** The owner said "N slots **or** total ore volume".

**Finding.**

- **Total volume** — `used = Σ_c inventory[c]`. One `Decimal` field. Composes with the existing keyed-channel map and with Constitution III. Matches "the limit accumulates".
- **Slot count** — each distinct ore *type* occupies a slot. Caps variety, not volume. Needs slot allocation, an eviction rule for "which ore gets dropped when full", and a fundamentally different UI. It also contradicts the owner's framing that the limit "accumulates" and that selling frees space.

**Decision.** Total volume. Recorded as the recommendation in `spec.md`; the owner may override. Critically, **the persisted field is a single `Decimal` under either model**, so swapping the interpretation later does not require a v13 migration — only an engine/UI change. That makes this a cheap decision to reverse.

---

## R3 — One stage or two?

**Question.** Can a single stage implement both "stop when full" and "clamp partial fills"?

**Finding.** A stage runs in order and cannot inspect a yield that has not been rolled yet. Two distinct moments are involved:

1. **Pre-gate** — must run *before* `ensureRegen` and `hitExtract`, so a full backpack touches nothing: no RNG draw, no block started, no vein regen wasted.
2. **Post-clamp** — must run *after* `hitExtract`, where the rolled yield exists, to clamp to headroom and refund the excess to the vein.

A single post-stage alone is insufficient: when the backpack is full, `hitExtract` would still draw RNG, possibly start a new block, and decrement the vein before the clamp could refund it. Refunding is possible but leaves `blockProgress` mutated by a swing that should have been a pure no-op.

**Decision.** Two small stages. Pipeline becomes:

```
swing: [backpackGate, ensureRegen, hitExtract, backpackClamp]
```

`backpackGate` is a single comparison; `backpackClamp` is a headroom subtraction plus a refund. Both are far smaller than the stages they sit beside. This is within the spirit of Principle XI (data + pure handlers) even though it is two handlers rather than one — noted explicitly in the plan's Constitution Check.

---

## R4 — ⚠️ The auto-miner leak (highest-risk finding)

**Question.** Does putting the clamp in the resolver actually cover auto miners?

**Finding — partially, and not without work.** `tickMiner` (`src/engine/autoMiner.ts`) calls `resolve()` per swing, so a resolver-level gate covers the *base* yield. But two paths bypass it:

1. **Yield-bonus multiplier is applied outside the resolver.** In `tickMiner`:
   ```ts
   const add = (result.yields[ore.id] ?? ZERO).mul(yieldMul);
   inventory[ore.id] = (inventory[ore.id] ?? ZERO).add(add);
   ```
   `yieldMul` comes from the `yield-bonus` upgrade (`effectiveYieldMultiplier`). A clamp inside the resolver bounds the *pre-multiplier* yield; the multiplier then scales it back up, potentially past capacity. **FR-017 exists because of this.**

2. **Offline catch-up never calls `resolve()`.** `offlineCatchUpMiner` uses an O(1) average-yield formula with an 8-hour cap. It deposits directly into inventory. **FR-018 exists because of this.**

**Decision.** The plan must explicitly handle both:
- Apply the multiplier *before* clamping, or re-clamp after — recommended: move the multiplier into the context so the clamp sees the final number (single source of truth, no double-clamp bug).
- Add a headroom bound to the offline formula.

**This is the most likely place the feature silently leaks**, and the reason SC-005/SC-006 are separate success criteria rather than folded into SC-001.

> **RESOLUTION (owner decision 2026-12-16 + implementation):** the resolver-stage approach in R3/R4 is abandoned — the clamp is deposit-side (`depositUpToCapacity`). `tickMiner` applies `yieldMul` to the `adds` record before depositing (multiplier-before-clamp by construction, no context move), and `offlineCatchUpMiner` routes through the same helper. Both leaks are closed at the single chokepoint every deposit path shares.

---

## R5 — Where does capacity live in state?

**Question.** New top-level `backpack` slice, or a field on `MineState`?

**Finding.** `MineState` already mixes player-global concerns (`credits`, `inventory`, `equippedPickaxeId`) with per-mine concerns (`sites`, `activeShaftId`). `MarketState` is top-level only because Tier 2+ may sell multiple mines into one market. A backpack is player-global and has no multi-mine pressure today.

**Decision (ponytail).** A single `MineState.backpackCapacity: Decimal`. No new slice, no nested object, no new serialization interface. Rung 5 of the ladder: the smallest thing that works with the existing shape. Upgrade path if the backpack grows (slots, per-shaft bags, upgrade inventory): promote to a `BackpackState` object in a later migration — the field is additive either way.

---

## R6 — Migration shape

**Question.** What does v11 → v12 look like, given the existing walker?

**Finding.** `src/engine/save/migrate.ts` has an ordered `MIGRATIONS: Record<number, step>` keyed by the version it upgrades *from*, walked by `migrate()` until `version === CURRENT_SAVE_VERSION`. v1–v4 chain-collapse to `discardAndSeed` (fresh v5 starter mine), then v5→…→v11 run in order. The v9→v10 step is the precedent for "add an optional field, near no-op".

**Decision.** `migrateV11toV12` sets `mine.backpackCapacity` to the authored starter default when absent; registers as `11: migrateV11toV12`; `CURRENT_SAVE_VERSION` 11 → 12. Forward-only, lossless. Because v1–v4 collapse *before* reaching v11, the chain naturally arrives at v12 without a parallel path.

**Edge.** A legacy save whose inventory already exceeds the starter capacity loads **over** capacity rather than truncated — truncation would destroy progress (Constitution V). FR-025 and the UI must state this.

---

## R7 — Content-load validation

**Question.** How do we prevent an unwinnable state where the pickaxe's minimum yield already exceeds capacity?

**Finding.** `src/content/mining.ts` already validates content at load (geometric pickaxe cost ratio in [2,3], per the ledger). A new assertion fits the same pattern.

**Decision.** Assert that the top pickaxe tier's `yieldMax` ≤ maximum achievable capacity. If a single swing can never fit, the player who fills the bag can never mine again — a dead end. FR-011.

---

## R8 — Testing policy

**Finding.** Owner policy: tests run in **CI only**, not locally. The repo has 262 green tests across 29 files.

**Decision.** `tasks.md` includes test tasks (they are part of the feature's correctness story — SC-009 in particular needs a hammering test), but no task instructs a local run. Verification is via CI. This is stated in the plan's gates so it is not re-litigated during implementation.