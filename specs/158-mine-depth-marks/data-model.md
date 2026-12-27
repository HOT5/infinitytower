# Data Model: Mine Vein Depth Marks

No persisted state changes. Everything below is derived view data (pure functions of
existing state + content) plus one piece of component-local view state.

## Existing entities (unchanged, consumed as-is)

### VeinCell (`src/engine/model.ts`)

| Field | Type | Used by the row for |
|-------|------|---------------------|
| `mixId` | string | vein identity, sprite, name; layer-role lookup |
| `layerIndex` | number (0–3) | the active layer; default shown layer |
| `remainders` | `[Decimal, Decimal, Decimal, Decimal]` | blocks remaining per layer (future layers hold their full budget) |
| `identified` | boolean | row exists only when true (existing filter) |

### VeinContent (`src/content/veins.ts`, unchanged)

- `mixes[].roles` + `VEIN_LAYER_ROLE_KEYS` → per-layer ore pool via the existing
  `layerDrawEntries(content, mixId, layerIndex)` (deduped in role order for display).
- `materials[].level` → per-layer required pickaxe level.
- `pickaxes[].tier/level` → equipped tier comes from `equippedLevel(veinState)`.

## New derived values (per row, per shown layer L)

| Value | Derivation | Notes |
|-------|------------|-------|
| `required` | `layerRequiredLevel(content, mixId, L)` = `max(1, min(material levels of layerDrawEntries))` | new pure engine helper |
| `locked` | `equippedTier < required` | lock indicator on mark L; requirement note |
| `depleted` | `remainders[L] == 0` (Decimal compare vs ZERO) | muted mark; "Layer depleted." note |
| `blocksLeft` | `remainders[L].toString()` | contents line; "Depleted" when zero |
| `ores` | deduped material ids of layer L, in role order | name + `spriteCell("material", id)` icon |
| `note` | first applicable of: depleted → "Layer depleted." · locked → "Requires a level-{required} pickaxe." · `L != layerIndex` → "Finish layer {layerIndex + 1} first." · else none | exactly one note or none under Mine |
| `mineable` | `L == layerIndex && !locked && !depleted` | Mine button enabled state |

## View state

### Selected layer (component-local, `VeinDepthRow`)

- `preview: number | null`, default `null` → shown layer = `preview ?? cell.layerIndex`.
- Transition: on `cell.layerIndex` change — if `preview === previousActive`, set
  `preview = newActive` (FR-011 auto-follow); else keep `preview`.
- Mark click: `preview = L` for any L in 0–3 (any layer is previewable, FR-001/US1-2).
- Not persisted; resets on reload; no save-version impact.

### Row identity/order (screen-level, existing)

- Discovery order preserved: newly discovered row unshifted to the top (existing logic).
- Keyed by cell index; row set = identified cells only (existing filter).

## State transitions of a vein cell (engine, unchanged — listed for reference)

1. Active layer L depletes (`remainders[L]` hits 0) on a successful break →
   `layerIndex ← L+1` if `L < 3`, else the cell respawns fresh at layer 0
   (existing `respawnVein` rules).
2. A blocked draw (material level > equipped tier, or tier 0) changes nothing
   (existing `tool-gap`).
3. The UI row follows (1) automatically per the preview transition above.