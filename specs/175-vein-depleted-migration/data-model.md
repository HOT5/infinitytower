# Phase 1 Data Model: Vein Depleted Migration

Shapes below mirror the existing engine types (`src/engine/model.ts`,
`src/engine/save/schema.ts`); the feature adds a **migration transform**, not new types.

## Entities

### VeinCell (`src/engine/model.ts`)

| Field | Type | Rule |
|-------|------|------|
| `mixId` | `string` | must be a known mix id |
| `layerIndex` | `number` | active depth, integer in `[0, VEIN_LAYER_COUNT-1]` = `[0,3]` |
| `remainders` | `[Decimal, Decimal, Decimal, Decimal]` | per-layer blocks left; non-negative |
| `discoveredProgress` | `number` | integer in `[0, identificationThreshold]` (=10) |
| `identified` | `boolean` | `discoveredProgress >= identificationThreshold` |

### VeinState (`src/engine/model.ts`)

| Field | Type | Notes |
|-------|------|-------|
| `version` | `number` | save-schema version marker |
| `rng` | `RngState` | seeded PRNG stream (determinism, Principle IV) |
| `cells` | `VeinCell[]` | length = `gridCells` (=120) |
| `stock` | `Record<string, Decimal>` | resource balances |
| `pickaxesOwned` | `number[]` | owned pickaxe tiers |
| `characterCell` | `number` | player's grid cell |

### VeinSaveEnvelope (`src/engine/save/schema.ts`)

`{ version: number, savedAt: number, state: SerializedVeinState }`. Written by
`toVeinEnvelope` with `version = VEIN_SAVE_VERSION`; read by `loadVeinGame`.

### Block budget (`src/content/veins.ts`)

`layerBlockBudget(mix) = 5 * (ceil(mix.size / 8) + mix.density)` — the **current**
per-layer block count. This is the refill target; it is content-derived (Principle II),
converted to `Decimal` via `d(...)` (Principle III).

### VeinTransition / BlockReason (`src/engine/model.ts`)

`VeinTransition = { state: VeinState, blockReason: BlockReason | null }`. `BlockReason`
is a closed union including `"tool-gap"` (drawn ore level > equipped pickaxe),
`"exhausted"`, `"invalid-command"`, etc. The UI fix reads `blockReason` instead of
assuming success.

## Migration transform (the feature's data logic)

`loadVeinGame` dispatches on the envelope's `version`:

| Stored version | Path | Output version | Cell remainders |
|----------------|------|----------------|-----------------|
| 1 | regenerate field (`generateVeinField`) — old field discarded, already healthy | current (3) | fresh budget (unchanged behavior) |
| 2 | **refill** (new `migrateVeinV2ToV3`) | 3 | refilled per rule below |
| 3 | `deserializeVein` (no migration) | 3 | stored remainders kept as-is |

### v2→v3 refill rule (per cell)

Let `budget = d(layerBlockBudget(mix of cell.mixId))` and `L = cell.layerIndex`:

```
remainders[i] = i >= L ? budget : remainders[i]   // passed-through layers keep stored value (normally 0)
```

- Layers `>= L` (active + deeper) → current `budget` (repairs pre-x5 under-fill; makes
  descent healthy).
- Layers `< L` (passed-through) → preserved (normally 0; unreachable anyway). No data loss.

### Preserved verbatim by the migration (FR-002)

`layerIndex`, `identified`, `discoveredProgress`, `rng`, `stock`, `pickaxesOwned`,
`characterCell`, and the cell count/order. Only `remainders` on reachable layers change.

## State transitions

- **Save version lifecycle:** `v1 → v3` (regenerate), `v2 → v3` (refill), `v3 → v3`
  (direct). Refill happens **exactly once** (v2→v3); a v3 load never refills (FR-003).
- **Vein cell depth (unchanged engine behavior):** active layer depletes → `layerIndex`
  advances; final-layer depletion → `respawnVein` → fresh cell at current budget. A
  tool-gap strike is blocked **before** any remainder moves, so it never triggers
  depletion/respawn (FR-005).
- **Graceful degradation (FR-010):** unknown version, malformed shape, or corrupt JSON →
  `freshVeinState` + one `console.warn`; `loadVeinGame` never throws to the UI.

## Validation boundaries (unchanged)

`deserializeVeinCell` remains the single per-cell validator (mixId, layerIndex range,
4 non-negative Decimal remainders, progress range, identified boolean). The migration
reuses it for v2 validation, then applies the refill on top — the shared validator is
**not** modified, so the v3 direct-load path keeps identical validation.