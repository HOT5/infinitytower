# Data Model — Equipment UI Polish (019)

## Existing (unchanged)

### `PickaxeTier` — `src/content/mining.ts:104`
Fields used by this feature: `id`, `displayName`, `tier`, `prereqTierId`, `upgradeCost?`, `yieldMin`, `yieldMax`, `maxHardnessTier`, `maxDensityTier`.

### `MiningState.mine` (relevant slice)
`credits: Decimal`, `equippedPickaxeId: string`.

No schema change. No migration. Save version stays at **v6**.

## New (additive, content-only)

### `HARDNESS_LABELS: Record<number, string>`
Maps a hardness tier integer (1–8) to a human-readable adjective. Authored in `src/content/mining.ts`. Out-of-range lookups fall back to the bare code `H{n}` at the call site (no throw — defensive one-liner).

### `DENSITY_LABELS: Record<number, string>`
Same shape, same module, density-flavoured vocabulary.

### Derived (not stored)

- **Yield delta** = `(next.yieldMin - equipped.yieldMin, next.yieldMax - equipped.yieldMax)` computed at render time on the next-up row only.
- **Threshold delta** = `{ h: next.maxHardnessTier !== equipped.maxHardnessTier ? [eq.h, next.h] : null, d: same for d }`.
- **Cost progress ratio** = `min(1, credits / next.upgradeCost)` computed via `Decimal.div(...).toNumber()` clamped — UI-only conversion is permitted (Principle III governs gameplay math; a CSS variable is presentation).

## Invariants

- `HARDNESS_LABELS[i]` and `DENSITY_LABELS[i]` are non-empty strings for every `i ∈ [1, 8]`.
- Every shipped pickaxe's `maxHardnessTier` and `maxDensityTier` are in `[1, 8]` (validated already at load by existing content validator — extend the validator's range check only if it currently bounds differently).
- No new field on `PickaxeTier`. No new field on `MiningState`. No new persisted data.
