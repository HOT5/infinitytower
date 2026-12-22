# Phase 0 Research: Pickaxe Durability Drains on Mined-Out Blocks (059)

All NEEDS CLARIFICATION resolved. Owner decisions (binding): **timing only — no
number retune** (`durabilityMax` and the per-tier wear values stay exactly as
authored, `d(1)` × 7 tiers); **no new UI surface** (FR-012). Tests are
authored TDD-first and run **CI-only** (owner policy — never Vitest locally).

## R1. Where the drain moves — a block-broken signal seam, gated in the store

**Decision**: `hitExtract` emits a `blockBroken` outcome flag when it clears
`blockProgress` (the break branch, hitExtract.ts:57–74); the resolver surfaces
it on `ResolveResult`; the store's `reduceSwing` calls the **existing**
`applyWear` only when the flag is set. `applyWear` itself is unchanged apart
from the field rename (R2) — same clamp, same same-reference no-ops, same
absent-key-reads-full semantics.

**Rationale**:
- The break event is already computed inside `hitExtract` — the flag is one
  boolean set on a branch that exists today. Zero new randomness, zero new
  state, zero new draws (FR-010).
- Gating in the store mirrors the 036 mining-XP precedent exactly
  (`reduceSwing` reads `result.yields`; player-only **by construction** —
  robots never route through `reduceSwing`, so FR-006/FR-010 robot exemption
  needs no new gating code).
- The resolver **fold stays byte-identical**; the change is the sanctioned
  additive-widen seam (v6 precedent: widen `ctx.yields`, "the fold function
  itself is byte-identical"). No stage-order change, no resolver fork
  (Principle XI).

**Alternatives considered**:
- *Store-side detection* (`nextSite.blockProgress === null` ⇒ broke): breaks
  acceptance scenario 3 (block picked AND broken in one swing — `blockProgress`
  is null before and after) and the depleted guard (null blockProgress with no
  break). Rejected — not robust.
- *`Σ yields > 0` detector*: misses the clamped-zero-yield break (vein
  remainder 0 on the picked channel → yields 0 but the block WAS mined out —
  spec edge case requires the drain). Rejected.
- *Wear inside the `hitExtract` stage*: stages fold over `ExtractionContext`
  (site/pickaxe/yields/rng) and never see `MiningState`; durability lives in
  `state.mine`. Threading state through ctx would invert the layer flow
  (`state/` is the only mutation surface) and would expose wear to any future
  non-store `resolve` caller. Rejected — architectural violation.
- *A new pipeline stage* (`wearOnBreak`): same problem — stages cannot reach
  `state.mine.pickaxeDurability`, and durability is not ctx input. Rejected.

## R2. The wear field — rename `wearPerSwing` → `wearPerBlock` (values untouched)

**Decision**: mechanical rename of the `PickaxeTier` field to `wearPerBlock`;
every authored value stays `d(1)` (owner: no retune). Validator message and
docs follow the new name.

**Rationale**:
- FR-008 explicitly delegates the rename to the plan step. The old name would
  actively lie: a field called `wearPerSwing` decremented only on block
  completion is a 3am trap — the next reader "fixes" the timing back (ponytail:
  boring over clever; deletion of misleading semantics).
- The rename is small and mechanical: 6 files (`content/mining.ts` type +
  7 entries + validator, `engine/mining/toolWear.ts`, `engine/model.ts`
  comment, `tests/unit/mining/toolWear.test.ts`,
  `tests/unit/content/mining-content.test.ts`, `tests/unit/ui/ToolPanel.test.tsx`
  fixture). Verified: no other `wearPerSwing` references exist in `src/` or
  `tests/`; `EquipmentScreen.test.tsx` builds fixtures from real
  `miningContent`, not literals.
- **Zero save impact**: saves persist durability VALUES (the map), never the
  wear amount — it is authored content, re-read from `mining.ts` at load.
  FR-009 (no migration) is unaffected by the rename.
- A rename-only change keeps the spec's "timing only" boundary: the *amount*
  is untouched; only the *name* stops being wrong.

**Alternatives considered**: keep `wearPerSwing` (minimal diff). Rejected —
the diff saved is ~20 mechanical edits; the cost is a permanently misleading
name in the single source of truth for content. Balance retune (tools now last
~`densityTier × 3`× longer per block) is **deliberately out of scope** — owner
decision, future spec if wanted.

## R3. Per-block wear flows from existing authored data — no new content plumbing

**Decision**: nothing new. `applyWear` already reads the equipped tier's wear
field from `content` (toolWear.ts:25); the change is *when* it is called, not
*where the number comes from*. Each tier's `wearPerBlock: d(1)` entry is the
one-data-entry-per-tool the Constitution II requires.

**Rationale**: FR-008 mandates the amount stay authored content data. It
already is. Adding a new channel, stage input, or tuning knob would be
speculative machinery (ponytail rung 1: does this need to exist? No).

## R4. Save compatibility — no version bump, no migration (FR-009 confirmed)

**Decision**: `schema.ts`, `migrate.ts`, `storage.ts` untouched;
`CURRENT_SAVE_VERSION` stays v6.

**Rationale**: the persisted shapes are unchanged — `pickaxeDurability`
(Record<string, Decimal>, absent = full, values in [0, max]) and
`blockProgress` (`{ oreId, hitsLanded } | null`) both serialize exactly as
today; only the *frequency* of decrements changes, which is not persisted.
Reload-mid-block (US2 scenario 2) cannot double-drain or skip a drain: the
drain is tied to the break event computed inside a single `resolve` call, and
a persisted partial block resumes with its `hitsLanded` intact. Existing
migration tests (v16–v19 touch `pickaxeDurability` seeding) need no changes.

## R5. Determinism — no new PRNG draws, no clock reads (FR-010 confirmed)

**Decision**: `blockBroken` is derived purely from existing control flow in
`hitExtract` (the break branch already runs deterministically). No new RNG
draws — the documented per-call draw table (hitExtract.ts:17–22) is unchanged;
`rng.counter` advances identically. No `Date.now()`/`Math.random()` anywhere.
The stage purity grep gates keep passing untouched.

## R6. Robot exemption is structural — zero new gating code (FR-006 confirmed)

**Decision**: auto-miners advance time-based fill (`autoMiner.ts`) and never
call `reduceSwing` or `resolve` (verified: the only `resolve` call site in
`src/` is `store.ts:303`; the only `applyWear` call site is `store.ts:334`).
Gating wear on `result.blockBroken` inside `reduceSwing` keeps robots exempt
by construction — no flag check needed in the robot path because there is no
robot path through this code. Regression test only (SC-005).

## R7. Test strategy — TDD, CI-only, one new file + four updates

**Decision** (files in `tests/unit/mining/` unless noted):
- **NEW `durability-timing.test.ts`** — the acceptance suite, following the
  036 `xp-accrual.test.ts` pattern (store-level `reduceAction` on a pinned
  coal-only tier-1 fixture, exact Decimal assertions): US1 scenarios 1–6
  (partial swings = 0 wear; break swing = exactly one wear; single-swing
  break = wear; N blocks = N wears; depleted = none; backpack-blocked =
  none), US2 (abandoned progress free; save round-trip; tool swap follows the
  equipped tool at break), US3 regression (worn band unchanged, 0-durability
  mining continues, repair unchanged, robot cycles = zero wear), SC-001
  arithmetic (N blocks → exactly N × wearPerBlock).
- **UPDATE `hitExtract.test.ts`** — break-branch assertions gain
  `ctx.blockBroken === true`; non-break/depleted/partial branches assert the
  flag is unset. Pure stage-level, no store.
- **UPDATE `toolWear.test.ts`** — rename references; helper-level semantics
  unchanged (clamp, same-ref at 0, absent-key-full, purity).
- **UPDATE `tests/unit/content/mining-content.test.ts`** — rename; validator
  negative case keeps firing on the new field name.
- **UPDATE `tests/unit/ui/ToolPanel.test.tsx`** — fixture rename (typecheck
  only; no behavior change).
- `resolver.test.ts` needs NO edits: assertions destructure fields; the new
  `ResolveResult.blockBroken` field is additive (verified no whole-object
  `toEqual` on a resolve result).

CI runs typecheck/lint/test on the PR (owner policy: never locally).

## R8. UI — no surface change; Principle XII gate skipped (FR-012)

**Decision**: no React/CSS/layout file is touched. The existing durability
readout (`ToolBits`, `ToolPanel`, `VeinPanel`, `EquipmentScreen`) renders live
`pickaxeDurability` and now visibly moves on block completion instead of per
strike — a data-timing change only. Constitution XII explicitly does not apply
to changes confined to engine/content/state with no UI surface change. Any
future break-feedback (e.g. pulse on drop) is out of scope and would pass the
`/frontend-design` gate as its own change.

## R9. Non-ore blocks — no drain rule needed (spec edge case, plan-step decision)

**Decision**: none. `blockProgress.oreId` is always drawn from
`eligibleOreIds` (ore channels) and the break branch already guards
`content.oreTypes.find` — a non-ore block cannot exist in authored content.
The drain stays tied to the block-break event; IF a non-ore block kind is ever
authored, whether it drains is a future spec decision (YAGNI — do not build
the branch now).

## R10. FR-003 (at most one drop per swing) — structural, no counter needed

`hitExtract` completes at most one block per call (the break branch clears
`blockProgress` and returns), so a boolean flag can never over-drain. No
counters, no loops, no dedupe machinery (ponytail rung 1).