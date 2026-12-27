# Contract: Vein Save Migration (v2 → v3)

Behavioral contract for the one-time refill migration. Pure transform — no UI, no clock,
no `Math.random` (Principles IV, V).

## Entry point

`loadVeinGame(nowMs, content)` dispatches on the parsed envelope's `version`:

| `version` | Behavior | Returns |
|-----------|----------|---------|
| `1` | regenerate field (existing path), emit current version | `VeinState` v3, fresh cells, carried stock/pickaxes/rng, `characterCell: 0` |
| `2` | **refill** reachable layers (new `migrateVeinV2ToV3`) | `VeinState` v3, refilled cells |
| `3` | `deserializeVein` (no migration) | `VeinState` v3, stored remainders kept |
| other / malformed / corrupt | `freshVeinState` + one `console.warn` | `VeinState` v3 fresh; **never throws** |

## `migrateVeinV2ToV3(raw, content) → VeinState`

**Preconditions:** `raw` is a v2 envelope object; `raw.state` is an object.

**Validation (reuse, do not reimplement):** each cell passes `deserializeVeinCell`
(mixId known, `layerIndex ∈ [0,3]`, 4 non-negative Decimal remainders,
`discoveredProgress ∈ [0, identificationThreshold]`, `identified` boolean). Stock,
pickaxes, rng parsed as today. A validation failure propagates to `loadVeinGame`'s catch
→ fresh + warn.

**Refill (per cell), `budget = d(layerBlockBudget(mix))`, `L = layerIndex`:**

```
remainders[i] = i >= L ? budget : remainders[i]
```

**Preserved verbatim:** `layerIndex`, `identified`, `discoveredProgress`, `rng`, `stock`,
`pickaxesOwned`, `characterCell`, cell order/count. **Changed:** `remainders[i]` for
`i >= L` only. **Output:** `version = VEIN_SAVE_VERSION` (3).

## Invariants (must hold after migration)

1. **Idempotent-once:** migrating a v3 envelope is a no-op (v3 → `deserializeVein`,
   remainders untouched). Refill never runs twice on the same data.
2. **No data loss:** every preserved field is byte-identical to the validated input.
3. **Reachable layers full:** after migration, for every cell, `remainders[L] == budget`
   and `remainders[i] == budget` for all `i > L` (active + deeper layers at current
   budget).
4. **Never throws:** any malformed/unknown input degrades to a fresh state with a single
   console warning (FR-010).
5. **Deterministic:** same input envelope + same content ⇒ same output state (no clock,
   no RNG draw beyond carrying the stored rng).

## Test surface (FR-011a)

- A v2 envelope with pre-x5-scale remainders loads to v3 with reachable layers refilled
  to `layerBlockBudget` and all preserved fields intact (no data loss).
- A v3 envelope loads with remainders unchanged (no refill on a current save).
- A v1 envelope still regenerates to a healthy v3 field.
- Malformed / unknown-version / corrupt inputs → fresh + one warn, no throw.