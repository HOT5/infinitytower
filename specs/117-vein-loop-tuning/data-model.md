# Data Model: Vein Loop Tuning (117)

Phase 1 output of `/speckit-plan`. Binding inputs: `contracts/save-migration.md`, research.md
R2/R3/R4. Only the deltas from 115 are listed; unchanged shapes (`VeinState` top level,
`VeinCommand`, `SerializedVeinState` field set, coal/steam envelopes) stay exactly as shipped.

## Content entity changes (`src/content/veins.ts`)

### VeinMixDef — gains `size`

| Field | Type | Notes |
|---|---|---|
| `size` | number, positive integer | GTNH **Size** column, verbatim per mix: Coal 32 · LigniteCoal 32 · Magnetite 32 · Gold 32 · Iron 24 · Cassiterite 24 · Copper 24 · Salts 24 · Redstone 24 · Soapstone 16 · Diamond 16 · Apatite 16 · Lapis 16 · Manganese 16 · OilSand 16 · CopperTin 24 · MineralSand 24 · GarnetTin 24 · KaoliniteZeolite 16 · Mica 16 · Dolomite 24 (vault `GT Vein Tables.md`, research R2.3) |
| `id`, `displayName`, `weight`, `density`, `roles` | unchanged | verbatim GTNH overworld values (FR-005) |

### Fill formula — `layerBlockBudget(mix)` (new exported helper)

`layerBlockBudget(mix) = Math.ceil(mix.size / 8) + mix.density` — per-layer block budget, uniform
across the 4 layers, Decimal at the cell boundary. Totals (×4): 44 (LigniteCoal) · 36 (Coal) ·
28 (Cassiterite, OilSand, Dolomite) · 24 ×9 (Magnetite, Gold, Iron, Copper, CopperTin,
MineralSand, GarnetTin, KaoliniteZeolite, Lapis) · 20 (Salts, Redstone) · 16 (Apatite, Manganese,
Soapstone, Mica) · 12 (Diamond) — monotone in size and density, every total ≥ 12.

### VeinTuning — loses `blocksPerLayerBase`

| Field | Value | Notes |
|---|---|---|
| `identificationThreshold` | 10 | unchanged (FR-007) |
| `gridCells` | 120 | unchanged |
| `gridCols` | 15 | unchanged |
| `guaranteedPerMix` | 2 | unchanged — now the respawn floor only; no longer an initial-field guarantee |
| ~~`blocksPerLayerBase`~~ | removed | superseded by `layerBlockBudget` (plan D4) |

### Validator rule changes (`validateVeinContent`)

- New: `size` positive integer per mix.
- Replaced (old rule 7): `layerBlockBudget(mix) ≥ 3` — equivalently total ≥ 12 = threshold + 2
  (FR-006); the R2.4 proof needs integer budgets ≥ 3 (the loss edge requires 2.5).
- Replaced (old rule 6): `floor(gridCells / mixes.length) ≥ guaranteedPerMix` — the lattice's min
  share (120/21 → 5) must cover the respawn floor.
- Unchanged: 21 mixes / 60 materials / 3 pickaxes sizes, weight/density > 0, role ids ∈ materials,
  levels 0–4, "unmineable at every tier" rejection (Redstone passes via cinnabar), smelt/pickaxe
  rules.

## Lattice formula (initial-field placement)

Cell index `i` (0–119, row-major, `index = row × 15 + col`) is owned by
`content.mixes[i % 21]` — arithmetic progression, common difference 21, phase m. Shares: mixes at
content index 0–14 own 6 cells, 15–20 own 5 (120 = 21×5 + 15). Properties (research R3): no
edge-adjacent same-mix pairs (step 21 = +1 row / +6 cols); placement consumes **no randomness** —
every fresh profile yields the identical layout; the lattice governs only the initial field
(respawn re-randomizes over heavy play — documented drift, spec edge case).

## Engine surface changes (`src/engine/vein.ts`)

| Function | Change |
|---|---|
| `generateVeinField(content): VeinCell[]` | rng-free residue lattice; was `(rng, content) → RollResult<VeinCell[]>` |
| `freshCell(mixId, content)` | per-layer budget via `layerBlockBudget` (was `blocksPerLayerBase + density`) |
| `nextUnknownCell(cells, equipped, content, skipIndex)` | walkable iff `cellMinable` (unchanged any-role layer check, tier ≥ 1 floor) **and** primary-role level ≤ equipped; skips `identified` and `skipIndex` (the occupied cell) |
| `applyVeinCommand` discover | `null` → `"exhausted"` no movement; else `characterCell = target`; silent no-op branch deleted |
| everything else | unchanged — `cellMinable`, `respawnVein`, `weightedPick`, `drawLayerMaterial`, `breakBlock` (incl. the descend branch keeping `identified`), smelt/craft/gather |

Walkable reach (research R4.2): tier 1 → 14 mixes / 80 cells; tier 2 → 19 mixes; tier 3 → 20
mixes; Redstone (primary level 4) never — its 6 lattice cells stay inert. Stall parking:
Manganese/Soapstone park at 8/10 at tier 1 (progress persists; the scan skips stalled cells;
tier 2 completes them).

## Save envelope v2 (`src/engine/save/`)

`SerializedVeinState` field set unchanged; `VEIN_SAVE_VERSION` = **2**. Migration
`migrateVeinV1ToV2(raw, content): VeinState` (pure, `migrate.ts`):

| Slice | Disposition |
|---|---|
| `stock`, `pickaxesOwned` | carry 1:1 |
| `rng` | carry as-is (regeneration consumed nothing) |
| `cells` | regenerate — lattice + new budgets; old progress/identified discarded |
| `characterCell` | reset to 0 |
| legacy coal/steam carry-over | does **not** re-fire (fresh-creation behavior only) |

Loader (`storage.ts` `loadVeinGame`): version 1 → migration; version 2 → `deserializeVein`;
anything else / malformed → fresh state with exactly one console warning, never throws.

## Invariants (validator + tests enforce)

1. Exactly 120 cells; each owned exactly once by the lattice; shares 6/5; no same-mix
   edge-adjacency (fresh field).
2. Two fresh profiles with different seeds → identical layouts (placement is rng-free).
3. Every vein totals ≥ 12 blocks; per-layer budget ≥ 3 → the 10th success always precedes
   depletion at every walkable tier (full-field simulation, SC-004).
4. Every walkable cell identifies within ≤ 25 Mine-block clicks (SC-001, simulation across seeds).
5. Min-2 respawn floor + weighted lottery + 120 cap unchanged after simulated depletion.
6. v1→v2: earned stock/pickaxes/rng survive; field regenerated; `characterCell` 0; round-trip
   lossless; malformed never throws.