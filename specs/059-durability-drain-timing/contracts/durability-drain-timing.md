# Contract: Durability drain timing — block-broken signal, store gating, wear-field rename (059)

**Binding** for the `hitExtract` break branch, the `ExtractionContext` /
`ResolveResult` widen, the `reduceSwing` wear gate, and the `PickaxeTier`
field rename. Supersedes the **call-timing** clauses of 028
`contracts/tool-economy.md` §3 only; §1 (craft), §2 (repair), §4 (worn-band
penalty seam), §5 (validator) and §6 (UI) remain binding as written (field
name in §3/§5 updates per §4 below). Constitution III (Decimal) + IV (pure,
deterministic, no clock/random) apply throughout.

## §1. The block-broken signal (engine, additive widen — no resolver fork)

- `ExtractionContext` (`src/engine/mining/extractable.ts`) gains an optional
  outcome field `blockBroken?: boolean` — unset means "no block completed this
  swing". Set by NOTHING except the `hitExtract` break branch
  (`hitsLanded >= threshold`, where `blockProgress` is cleared and the yield
  rolls), which returns it as `true`.
- `ResolveResult` (`src/engine/mining/resolver.ts`) gains a required
  `blockBroken: boolean`, resolved as `ctx.blockBroken ?? false` at the return.
- The fold, `actionStages` registry, stage order, `resolve` signature, and the
  RNG draw table are UNCHANGED (v6 additive-widen precedent). No new draws —
  `rng.counter` advances by exactly what the stages already drew (FR-010).
- At most one break per swing by construction (the break branch clears
  `blockProgress` and returns) → the boolean can never over-drain (FR-003).
  No counters, no dedupe.
- Depleted guard, unknown-oreId guard, and partial-advance branches leave the
  flag unset → `false` (FR-002, FR-005).
- Tool-swap fidelity: the flag records THAT a block broke, not which tool hit
  it — wear applies to the tool equipped at the store's gate call (US2 s3).

## §2. Store gating — `reduceSwing` (the only call site)

`src/state/store.ts` `reduceSwing` tail becomes:

```ts
return result.blockBroken ? applyWear(next, content) : next;
```

- Player-only BY CONSTRUCTION (036 precedent): robots never route through
  `reduceSwing`/`resolve` — no robot-path gating code exists or is added
  (FR-006; SC-005).
- Backpack-blocked swings return before `resolve` (existing 023 guard) →
  never reach the gate → no wear (FR-005).
- A backpack CUT on the breaking swing still drains (units were extracted —
  same rationale as 036 XP); a clamped-zero-yield break still drains (the
  block was mined out). Both follow from §1: the flag is set by the break
  branch regardless of yield magnitude.
- No other reducer, selector, or action kind changes.

## §3. Wear helper — `applyWear` (math UNCHANGED, trigger changed)

`src/engine/mining/toolWear.ts` keeps every 028 guarantee:

- Decrements the EQUIPPED tool's durability by its `wearPerBlock` (renamed
  field — §4), clamped at 0; never negative.
- Absent map key reads FULL (`?? durabilityMax`).
- Already-at-0 → SAME state reference (no-op re-render skip).
- Unknown equipped id → same reference (defense-in-depth).
- Pure: no clock, no RNG, no I/O.
- 0 durability never hard-blocks mining (FR-004/FR-006): the resolver's
  worn-band `effectiveHitsPerSwing` penalty (§4 of the 028 contract) applies
  exactly as today and is NOT touched by this feature.

## §4. Content rename — `wearPerSwing` → `wearPerBlock`

- `PickaxeTier.wearPerSwing: Decimal` → `PickaxeTier.wearPerBlock: Decimal`.
  **Values unchanged** (`d(1)` on every tier — owner decision: timing only,
  no retune; `durabilityMax` untouched).
- Validator check renamed identically (`wearPerBlock must be > 0`).
- Mechanical rename across: `content/mining.ts` (type, 7 entries, validator,
  comment), `engine/mining/toolWear.ts`, `engine/model.ts` (comment),
  `tests/unit/mining/toolWear.test.ts`,
  `tests/unit/content/mining-content.test.ts`,
  `tests/unit/ui/ToolPanel.test.tsx` (fixture). Verified complete — no other
  references exist in `src/` or `tests/`.
- **No save impact**: saves persist durability VALUES, never the wear amount;
  no schema bump, no migration (FR-009 — research R4).

## §5. Non-goals (binding boundaries)

- No numeric retune of `durabilityMax` or wear amounts (owner decision; a
  balance pass would be its own spec).
- No UI surface change (FR-012): the existing durability readout keeps
  rendering live values; break-feedback (e.g. a pulse) is out of scope and
  would need the `/frontend-design` gate as its own change.
- No migration, no schema version change (FR-009).
- No new stages, no resolver fork, no new content channels (FR-008 — the wear
  amount stays one authored data entry per tier).
- No non-ore drain rule (research R9 — non-ore blocks do not exist in
  authored content).

## §6. Requirement mapping

| FR | Where it lands |
|---|---|
| FR-001 (drop on mined-out block) | §1 break branch → §2 gate → §3 decrement |
| FR-002 (no drop without completion) | §1 flag unset on partial/depleted/guard branches |
| FR-003 (≤ one drop per swing) | §1 boolean + one-break-per-call construction |
| FR-004 (clamp 0, soft penalty, worn band) | §3 unchanged math; 028 §4 penalty untouched |
| FR-005 (blocked/depleted swings drain nothing) | §2 pre-resolve return; §1 depleted guard |
| FR-006 (robots exempt) | §2 structural — no robot path through the gate |
| FR-007 (repair unchanged) | `economy.ts` untouched; 028 §2 binding |
| FR-008 (authored data; rename = plan decision) | §4 rename; values as authored |
| FR-009 (no migration) | §4 no save impact; `save/` untouched |
| FR-010 (no new draws/clock) | §1 flag from existing control flow |
| FR-011 (Decimal everywhere) | §3/§4 — wear + durability map stay Decimal |
| FR-012 (no new UI surface) | §5 non-goal; `src/ui/` untouched |