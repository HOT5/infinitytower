# Research: Mine Screen Overhaul & Hit-Based Mining (020)

## Decision log

---

### R1 — Where does in-progress block state live?

**Decision**: In `SiteState` as an optional field `blockProgress?: { oreId: string; hitsLanded: number }`.

**Rationale**: `SiteState` already owns `remaining` (per-channel vein totals) and `regenCount`. Block progress is per-site mutable state — it belongs alongside those fields, not on the action or the context. `undefined` is a valid starting state: "no block picked yet, next swing picks one."

**Alternatives considered**:
- Top-level on `MineState`: too wide; different sites shouldn't share one block cursor.
- On `ExtractionContext` only (transient): would not persist across sessions — violates FR-005.

---

### R2 — How is `blockHitsRequired` derived?

**Decision**: Derive from content via `ore.densityTier × tuning.hitsPerDensityTier` (new `MiningTuning` field, default `3`). No new per-ore authored field needed.

**Rationale**: With `hitsPerDensityTier = 3`:
- Copper (densityTier 1, Rusty hitsPerSwing 1): 3 hits to break ✓ (SC-001 targets 2–4)
- Iron Ore (densityTier 3, Rusty): 9 hits ✓ (SC-001 targets 6–10)
- Iron Ore (Iron pickaxe, hitsPerSwing 2): 5 swings ✓ (SC-002 ≥30% fewer swings vs Rusty)

Ponytail: existing `densityTier` already captures the ordering. A global tuning knob is one authored constant vs 15 per-ore fields — simpler, fully content-tunable by changing one number.

**Alternatives considered**:
- Explicit `blockHitsRequired` per `OreType`: more flexible but overkill; all 15 ore types would need values, and the ordering is already expressed by `densityTier`.

---

### R3 — Which stage handles hit accumulation?

**Decision**: New `hitExtract` stage in `src/engine/mining/stages/hitExtract.ts`, registered as the sole stage for `swing` (replacing `extract` in `actionStages`).

**Rationale**: Principle XI mandates new behavior = new stage. The old `extract` stage is kept (used in existing tests) but removed from the `actionStages` registry. The `hitExtract` stage is a complete replacement: it manages block selection, hit accumulation, and conditional yield in one pure function.

**Alternatives considered**:
- Two stages (`pickBlock` + `hitBlock`): more granular but the two steps are coupled (picking a block and hitting it are not independently useful). One stage is simpler.
- Modify `extract` in-place: conflicts with Principle XI (new behavior = new stage, not a fork of an existing stage).

---

### R4 — How does `hitsPerSwing` map to pickaxe tiers?

**Decision**: New `hitsPerSwing: number` field on `PickaxeTier`. Authored values: Rusty=1, Iron=2, Steel=3.

**Rationale**: Direct content-level control, fits the existing `PickaxeTier` shape, satisfies FR-002. SC-002 ("≥30% fewer swings per block on upgrade") holds: Iron (2 hits/swing) vs Rusty (1 hit/swing) = 50% reduction.

---

### R5 — Does the yield model change?

**Decision**: No. `yieldMin`/`yieldMax` on `PickaxeTier` continue to govern ore dropped per block break. The only semantic change is that the yield rolls on break, not on every swing.

**Rationale**: This preserves the existing yield distribution shape; only the temporal frequency changes. Content tuning of yield values (to account for fewer drops per session) is a separate balance pass, not part of this spec. The spec explicitly assumptions this.

---

### R6 — Save version bump?

**Decision**: Bump to v9. Add `migrateV8toV9` that sets `blockProgress: null` on every site in `mine.sites`.

**Rationale**: Adding `blockProgress` to `SiteState` is an additive change (old saves load as "no block in progress," which is valid). A version bump is still correct hygiene per Constitution V and prevents any deserializer ambiguity. The migration is trivial (no data loss, no assumptions about prior state).

---

### R7 — Frontend-design gate timing

**Decision**: The frontend-design skill gate (Principle XII) runs at the start of P2 implementation, before any React or CSS is written. The plan designates P2 tasks as gated; implementation tasks for P2 are marked "GATE: run `/frontend-design` first."

**Rationale**: Constitution XII is non-negotiable. P1 (engine + content) can ship and be tested independently without touching any UI component. P2 UI tasks are deliberately sequenced after the gate.

---

### R8 — Does `ensureRegen` need to run before `hitExtract`?

**Decision**: Yes. `ensureRegen` handles vein regeneration when `Σremaining = 0`. It is currently NOT registered in `actionStages` (only `extract` is). For `hitExtract` to receive a non-empty `remaining`, `ensureRegen` must be registered before it.

**Rationale**: The extract stage already has a defensive `if (total.lte(0)) return ctx` guard, which handles the missing `ensureRegen` registration. `hitExtract` must have the same guard (or rely on `ensureRegen` being first). The plan registers `[ensureRegen, hitExtract]` — this also closes the long-standing gap where `ensureRegen` was designed but never wired.

Checking the codebase: `ensureRegen` exists in `src/engine/mining/stages/ensureRegen.ts` (implied by extract.ts comment). Confirmed by resolver.ts comment: "actionStages = { swing: [ensureRegen, extract] }  // US2 adds one entry."

---

### R9 — `blockProgress.hitsLanded` — `number` or `Decimal`?

**Decision**: Native `number`. Hit counters are bounded integers (authored content). Constitution III exempts counters with a safe-int ceiling (same justification as `regenCount`).

**Rationale**: Maximum `hitsLanded` = `hitsPerDensityTier × maxDensityTier = 3 × 8 = 24`. Well below `Number.MAX_SAFE_INTEGER`. No gameplay math is performed on this counter.
