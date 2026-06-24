# Phase 0 — Research: Ore Tier Unlocks & Mine Restock Economy

**Feature**: `016-ore-tier-unlocks` · **Date**: 2026-06-24 · **Spec**: [spec.md](./spec.md)

## Decision 1: Keep ore and pickaxe progression fully content-authored

**Decision**: Represent all 15 ores and 7 pickaxe tiers in `src/content/mining.ts`, adding hardness/density threshold metadata directly on authored ore and pickaxe definitions.

**Rationale**: This preserves Principle II (data-driven growth) and keeps balancing changes data-only.

**Alternatives considered**:
- Hardcode threshold tables in resolver/store (rejected: violates data-driven architecture).
- Split progression into a second content file now (rejected: unnecessary file spread for current scope).

## Decision 2: Enforce mineability via dual-threshold eligibility before extraction

**Decision**: Mining attempts first evaluate whether the equipped pickaxe meets both hardness and density thresholds for each ore candidate; only eligible ores enter extraction.

**Rationale**: Directly implements FR-002/003/004/005 and ensures deterministic allow/deny behavior.

**Alternatives considered**:
- Check threshold only after RNG pick (rejected: can select an ore then fail late, causing unclear UX).
- Single combined “power” score (rejected: spec requires independent hardness + density gates).

## Decision 3: Add explicit mine refresh transaction instead of implicit auto-regen economy

**Decision**: Introduce an explicit `refreshMine` state transition with mine-tier policy:
- Mine 1: free, unlimited
- Mine 2+: percent-based cost (25–30% of mine stocked value), blocked if unaffordable

**Rationale**: Matches FR-008/009/010/011 and makes spending decisions intentional.

**Alternatives considered**:
- Keep auto-regen and charge per swing tax (rejected: does not match refresh-as-repurchase requirement).
- Flat refresh fees per mine (rejected: breaks value-linked pricing rule).

## Decision 4: Keep refresh cost deterministic from authored stock/value

**Decision**: Compute refresh cost from the authored mine stock/value model and configured refresh-rate percent so identical state yields identical price.

**Rationale**: Satisfies FR-014 determinism and avoids hidden runtime drift.

**Alternatives considered**:
- Randomized refresh discounts (rejected: violates deterministic outcome requirement).
- Time-based surge pricing (rejected: out of scope and adds opaque economy behavior).

## Decision 5: Preserve progression and refresh state through save migration v7→v8

**Decision**: Add save fields for owned pickaxes, refreshed mine stock state, and affordability-relevant mine data; migrate existing saves preserving credits, inventory, equipped pickaxe, and current progression.

**Rationale**: Required by FR-015 and Constitution V (player progress is sacred).

**Alternatives considered**:
- Reset saves on version bump (rejected: unacceptable data loss).
- Infer all new fields at load-time without persisting (rejected: brittle and ambiguous for progression history).

## Decision 6: Surface requirements and affordability in current Mine/Equipment UI seams

**Decision**: Reuse existing `MineScreen`, `VeinPanel`, and `ToolPanel` surfaces to show ore requirements, blocked mining messages, and refresh affordance/blocked reason.

**Rationale**: Smallest diff, keeps player decisions informed pre-action (FR-013).

**Alternatives considered**:
- Add separate progression dashboard screen (rejected: unnecessary navigation overhead).
- Hide thresholds until failed action (rejected: violates visibility requirement).
