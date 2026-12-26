# Phase 1 Data Model: Mine Discoverability

**No new persisted state. No schema change. No content entry.** This feature reads
existing engine state and derives three UI values. Recorded per the spec's Key Entities.

## Entities (existing, read-only for this feature)

### VeinCell (`src/engine/model.ts:127-133`)

| Field | Type | Role in 119 |
|-------|------|-------------|
| `mixId` | string | catalog tone source for identified-cell art (unchanged) |
| `layerIndex` | number | unchanged (117 mechanics frozen) |
| `remainders` | [Decimal×4] | unchanged — vein remainders stay Decimal (Principle III) |
| `discoveredProgress` | number (0–10, bounded integer) | **readout source**: X in "Identifying: X/10 blocks"; persisted in vein-save v2 (schema.ts:331, 395-397) |
| `identified` | boolean | **art gate**: `oreCellArt` draws only when true (FR-001); **readout gate**: hidden when true (FR-005); counter source |

Validation rules unchanged: engine clamps `discoveredProgress` at
`tuning.identificationThreshold` and flips `identified` at the threshold (vein.ts:165-176);
respawn resets both to 0/false (vein.ts:24-34, 189-191); save load validates the integer
range 0–10.

### VeinState (`src/engine/model.ts:135-142`)

| Field | Role in 119 |
|-------|-------------|
| `cells` (120) | field the backdrop/readout/counter read |
| `characterCell` (0–119, load-validated schema.ts:426) | **target cell** for the readout — "the readout tracks this cell only" |
| `pickaxesOwned` (number[]) | **gate predicate**: non-empty ⟺ `equippedLevel > 0` (vein.ts:94-96) ⟺ prospect unlocked (FR-008) |
| `rng`, `stock`, `version` | untouched; the denial path consumes no rng and keeps the state reference |

### VeinContent tuning (`src/content/veins.ts:173-178`)

`identificationThreshold: 10` — the readout's denominator, read from content, never
hardcoded (FR-003, spec Assumptions). `gridCells: 120` — the counter's max, as today.
**No content edit.**

## State transitions (engine — one guard added)

`applyVeinCommand` case `"discover"` (vein.ts:209-213), ordered:

1. **NEW**: `equippedLevel(state) <= 0` → return `{ state, blockReason: "tool-gap" }`
   (same reference; no rng; nothing persisted — store identity check store.ts:275).
2. existing: `nextUnknownCell(...)` null → `{ state, blockReason: "exhausted" }`
   (reserved for a field with no walkable unknown cell — FR-009).
3. existing: target found → `{ state: { ...state, characterCell: target }, blockReason: null }`.

No other command changes. `mineBlock`/`mineVein`/`gather`/`smelt`/`craftPickaxe` untouched
(115/117 semantics frozen, FR-011).

## UI-derived values (SteamMvpScreen — render-time, no state)

| Value | Derivation | Feeds |
|-------|------------|-------|
| `targetCell` | `veinState.cells[veinState.characterCell]` | readout X |
| readout visible | `equippedTier > 0 && !targetCell.identified` | FR-003/FR-005 (hidden bare-handed; hidden when identified; stalled cells keep persisted progress) |
| readout text | `` `Identifying: ${targetCell.discoveredProgress}/${veinContent.tuning.identificationThreshold} blocks` `` | FR-003/FR-004 |
| prospect locked | `equippedTier <= 0` | FR-008 aria-disabled + reason (precedence: lock before exhausted) |

## Save impact (FR-010)

None. v2 already persists `discoveredProgress`; mid-identification saves load unchanged
and the readout shows saved progress immediately. Denial persists nothing (state identity).
No version bump, no migration.