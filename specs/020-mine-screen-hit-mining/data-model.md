# Data Model: Mine Screen Overhaul & Hit-Based Mining (020)

## 1. New entity: BlockProgress

Represents the in-progress ore block currently being chipped away within a site.

```
BlockProgress {
  oreId:       string   // which ore channel this block belongs to
  hitsLanded:  number   // accumulated hits so far (native number; see research R9)
}
```

**Lifecycle**:
- `undefined` → no block in progress; next swing picks one.
- Non-null → player is working this block; hitsLanded advances each swing.
- On break (`hitsLanded + hitsPerSwing >= blockHitsRequired`): yields ore, resets to `undefined`.

---

## 2. Modified entity: SiteState

Gains one optional field. All existing fields (`remaining`, `regenCount`) are unchanged.

```
SiteState {
  remaining:     Record<oreId, Decimal>    // UNCHANGED
  regenCount:    number                    // UNCHANGED
  blockProgress: BlockProgress | null      // NEW — null = no block in progress
}
```

**Save compatibility**: v8 sites without `blockProgress` deserialize as `null` (no block in progress). Migration v8→v9 explicitly sets `blockProgress: null` on all sites.

---

## 3. Modified content: PickaxeTier

Gains one field:

```
PickaxeTier {
  id, displayName, tier,
  maxHardnessTier, maxDensityTier,
  yieldMin, yieldMax,                // UNCHANGED — yield per block break
  upgradeCost?, prereqTierId?,
  hitsPerSwing: number               // NEW — hits delivered per player click
}
```

**Authored values** (to satisfy SC-001, SC-002):

| Tier    | hitsPerSwing |
|---------|-------------|
| Rusty   | 1           |
| Iron    | 2           |
| Steel   | 3           |

---

## 4. Modified content: MiningTuning

Gains one field:

```
MiningTuning {
  starterPickaxeId, starterMineId,   // UNCHANGED
  hitsPerDensityTier: number         // NEW — multiplier: blockHitsRequired = densityTier × this
}
```

**Authored value**: `3` (satisfies SC-001 band; see research R2).

**Derived formula**: `blockHitsRequired(ore) = ore.densityTier × content.tuning.hitsPerDensityTier`

No new field on `OreType` — density tier is sufficient.

---

## 5. Save schema v9

New serialized shape for `SiteState`:

```
SerializedSiteState {
  remaining:     Record<oreId, string>     // UNCHANGED
  regenCount:    number                    // UNCHANGED
  blockProgress: {                         // NEW
    oreId:       string
    hitsLanded:  number
  } | null
}
```

**Migration v8→v9**: For each site in `mine.sites`, add `blockProgress: null`. All other fields pass through unchanged. No data loss.

---

## 6. New engine stage: hitExtract

Pure function `hitExtract: EffectStage` in `src/engine/mining/stages/hitExtract.ts`.

**Pipeline position**: Replaces `extract` in `actionStages.swing`. Registered after `ensureRegen`.

```
actionStages.swing = [ensureRegen, hitExtract]
```

**Logic** (pure, no Math.random / Date.now):

1. Compute `Σeligible = Σ(site.remaining[id] for id in eligibleOreIds)`. If `≤ 0`: return ctx unchanged (defensive no-op; ensureRegen normally prevents this).
2. If `site.blockProgress === null`:
   - Pick channel weighted by `remaining[c] / Σremaining[c']` via one PRNG draw (same algorithm as existing `pickChannel` in `extract.ts` — reuse the export).
   - Set `blockProgress = { oreId: picked, hitsLanded: 0 }`.
3. Compute `blockHitsRequired = ore.densityTier × content.tuning.hitsPerDensityTier`.
4. Add `pickaxe.hitsPerSwing` to `blockProgress.hitsLanded`.
5. If `hitsLanded >= blockHitsRequired`:
   - Roll yield in `[pickaxe.yieldMin, pickaxe.yieldMax]` via one PRNG draw.
   - Clamp to `min(roll, remaining[oreId])`.
   - Decrement `remaining[oreId]`.
   - Set `yields[oreId] += yielded`.
   - Set `blockProgress = null`.
6. Return updated ctx.

**RNG draw accounting**:
- New block picked this swing: 1 draw (channel pick) + optional 1 draw (yield if immediately breaks) = 1–2 draws.
- Continuing an existing block, no break: 0 draws.
- Continuing an existing block, breaks: 1 draw (yield roll).

The `pickChannel` function in `extract.ts` is reused by import — no duplication.

---

## 7. UI model changes (P2 — post design gate)

The mine screen needs to surface:

- `site.blockProgress` → progress indicator (e.g., `hitsLanded / blockHitsRequired`)
- `state.mine.equippedPickaxeId` → active pickaxe label (already in state)

No new state selectors are strictly required; the above fields are accessible through existing `store.getState()`. A selector `selectBlockProgress(state): { oreId, hitsLanded, hitsRequired } | null` may be introduced for convenience, to be decided during P2 implementation (after design gate).

---

## 8. Validation additions (content load-time)

`validateMiningContent` gains two new checks:
- Every `PickaxeTier` has `hitsPerSwing >= 1`.
- `tuning.hitsPerDensityTier >= 1`.
