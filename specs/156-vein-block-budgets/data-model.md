# Data Model: Vein Block Budgets x5 (156)

Phase 1 for [plan.md](./plan.md). No entities change shape; only the budget formula scales.

## Formula change (the only source delta)

`src/content/veins.ts` `layerBlockBudget(mix)` (line 181-183):

```text
before: Math.ceil(mix.size / 8) + mix.density
after:  5 * (Math.ceil(mix.size / 8) + mix.density)
```

Sole production reader: `freshCell` (`src/engine/vein.ts:26`) wraps it in `d()` — Decimal
conversion stays at the engine boundary (Constitution III); the helper itself keeps returning
`number` exactly as today.

## Scaled budget table (per-layer old → new; per-cell total = 4 x per-layer)

| Mix | size | density | per-layer old → new | total old → new |
|-----|------|---------|--------------------|-----------------|
| LigniteCoal | 32 | 7 | 11 → 55 | 44 → 220 |
| Coal | 32 | 5 | 9 → 45 | 36 → 180 |
| Cassiterite | 24 | 4 | 7 → 35 | 28 → 140 |
| OilSand | 16 | 5 | 7 → 35 | 28 → 140 |
| Dolomite | 24 | 4 | 7 → 35 | 28 → 140 |
| Magnetite | 32 | 2 | 6 → 30 | 24 → 120 |
| Gold | 32 | 2 | 6 → 30 | 24 → 120 |
| Iron | 24 | 3 | 6 → 30 | 24 → 120 |
| Copper | 24 | 3 | 6 → 30 | 24 → 120 |
| CopperTin | 24 | 3 | 6 → 30 | 24 → 120 |
| MineralSand | 24 | 3 | 6 → 30 | 24 → 120 |
| GarnetTin | 24 | 3 | 6 → 30 | 24 → 120 |
| KaoliniteZeolite | 16 | 4 | 6 → 30 | 24 → 120 |
| Lapis | 16 | 4 | 6 → 30 | 24 → 120 |
| Salts | 24 | 2 | 5 → 25 | 20 → 100 |
| Redstone | 24 | 2 | 5 → 25 | 20 → 100 |
| Apatite | 16 | 2 | 4 → 20 | 16 → 80 |
| Manganese | 16 | 2 | 4 → 20 | 16 → 80 |
| Soapstone | 16 | 2 | 4 → 20 | 16 → 80 |
| Mica | 16 | 2 | 4 → 20 | 16 → 80 |
| Diamond | 16 | 1 | 3 → 15 | 12 → 60 |

Range: totals 60 (Diamond) → 220 (Lignite Coal); the 12-44 range is fully gone (SC-001).
Ordering is unchanged — uniform scaling preserves the GTNH-order monotonicity.

## Entities — unchanged

- `VeinMixDef` (21 mixes): `size`, `density`, `weight`, roles — untouched (FR-006).
- `VeinCell`: `remainders` (4 Decimal per-layer counts), `layerIndex`, `discoveredProgress`,
  `identified` — shape untouched; only freshly generated values are larger.
- `VeinSaveEnvelope` version 2: shape and `VEIN_SAVE_VERSION` untouched; no migration
  (research.md D2). Stored remainders (<= 11 per layer) remain valid under budgets >= 15 —
  `deserializeVeinCell` bounds remainders only at `>= 0`.

## Validator invariants (FR-004 — rules unchanged)

- Per-layer budget >= 3: minimum legitimate value is now 15 — holds with wide margin.
- Identification invariant (total >= 12 = threshold 10 + 2): minimum total is now 60 — holds.
- The `< 3` rule becomes unreachable from valid authoring data (research.md D3): kept as a
  defensive guard; its mutation test is updated, the rule is not.