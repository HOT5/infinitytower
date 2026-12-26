# Data Model: GTNH Vein Mining Rewrite (115)

Phase 1 output of `/speckit-plan`. Binding inputs: `contracts/content-tables.md`,
`contracts/save-migration.md`. Types live in `src/content/veins.ts` (content defs) and
`src/engine/model.ts` (state/command defs).

## Content entities (authored, `src/content/veins.ts`)

### VeinMixDef — 21 entries, contract §1

| Field | Type | Notes |
|---|---|---|
| `id` | GTNH enum id string | verbatim: `Coal`, `LigniteCoal`, … `Dolomite` |
| `displayName` | string | player-facing ("Copper", "Mineral Sand") |
| `weight` | number > 0 | GTNH lottery weight; total 1520 |
| `density` | number > 0 | drives `blocksPerLayer = 3 + density` |
| `size`, `yRange` | not authored | flavor only — no depth axis in the grid |
| `roles` | `{ primary, secondary, inBetween, sporadic }` | material ids, verbatim GTNH names lowercased |

### VeinMaterialDef — 60 entries, contract §2

| Field | Type | Notes |
|---|---|---|
| `id` | lowercase GTNH name | resource id, e.g. `chalcopyrite`, `basalticmineralsand` |
| `displayName` | string | GTNH localized name |
| `level` | 0–4 | GT 2.9.3 mining level; gate compares `level ≤ equippedLevel` |

Gathered ids outside the material table: `wood`, `flint`. Processed ids: `copperIngot`,
`ironIngot`.

### GatherSourceDef — Forest sources

`{ id: "forest-wood" | "forest-flint", gain: AmountMap, requirement }` — requirement always
empty (gate-free, FR-009); gains first-guess `d(1)` each.

### SmeltDef — contract §4a

`{ ingotId: "copperIngot" | "ironIngot", sources: oreId[] }` — source lists exactly per
contract; 1 ore → 1 ingot. Exemption list `["coal", "lignite"]` (contract §4b) is separate
content data — enforced as "never a smelt input", recorded for future tiers.

### PickaxeTierDef — contract §4c, exactly 3

`{ tier: 1|2|3, name, gtnhLevelName, level, prerequisiteTier: number | null, inputs: AmountMap }`
— levels 1/2/3; prereqs null/1/2; inputs flint×5+wood×2 / copperIngot×5+wood×2 /
ironIngot×8+wood×2 (first guess).

### Tuning

`{ identificationThreshold: 10, gridCells: 120, gridCols: 15, guaranteedPerMix: 2,
blocksPerLayerBase: 3 }` — bounded counters, native numbers.

## Runtime state (`VeinState`, `src/engine/model.ts`)

```ts
VeinState {
  version: number;              // VEIN_SAVE_VERSION (1)
  rng: RngState;                // seed + counter, seeded fresh per envelope
  cells: VeinCell[];            // exactly 120, row-major (index = row * 15 + col)
  stock: Record<string, Decimal>; // material ids + wood + flint + copperIngot + ironIngot
  pickaxesOwned: number[];      // ascending tier numbers, one-time crafts
  characterCell: number;        // 0–119, moved only by discover
}
```

No `lastTick`, no offline slice, no stored discovered list, no stored equipped tier —
all derived (plan D3).

### VeinCell

| Field | Type | Range / rules |
|---|---|---|
| `mixId` | string | one of the 21 mix ids |
| `layerIndex` | 0–3 | L1 surface → L4 deepest; descends when remainder hits 0 |
| `remainders` | `Decimal[4]` | per-layer block budget `3 + density`; FR-016 Decimal |
| `discoveredProgress` | 0–10 | successful blocks only; ≥ 10 → `identified` |
| `identified` | boolean | row exists in the discovered list iff true |

Layer composition is derived from `mixId` + `layerIndex` via the fixed contract §3 role map —
never stored.

## Commands (`VeinCommand`) and results

```ts
VeinCommand =
  | { kind: "gather"; sourceId: SourceId; }        // Forest wood/flint, gate-free
  | { kind: "discover"; }                          // walk to next unknown cell
  | { kind: "mineBlock"; }                         // mine the occupied cell
  | { kind: "mineVein"; cellIndex: number; }       // mine a discovered row's vein
  | { kind: "smelt"; oreId: string; }              // 1 ore → 1 ingot
  | { kind: "craftPickaxe"; tier: number; }        // one-time, prerequisite-gated
```

Result: `{ state: VeinState; blockReason: BlockReason | null }`. BlockReason gains
`"tool-gap"` (material above equipped level / no pickaxe) and `"exhausted"` (no unknown cell
to discover) on the existing union. Player-triggered only — no `nowMs` tick semantics beyond
the existing autosave clock.

## State transitions

- **Cell lifecycle**: `unknown` (progress 0–9) → `identified` (10th successful block, row
  appended) → depleted (all layers exhausted) → **respawn in the same cell** (min-2 floor →
  same mix; else lottery) back to `unknown` (progress 0). Rows follow `identified` (worker
  decision 2).
- **Pickaxe lifecycle**: unowned → owned (one-time craft; never re-craftable, no refund, no
  downgrade); equipped = `max(pickaxesOwned)`; bare hands (empty owned list) mine nothing.
- **Stock**: only player-triggered movements — gather adds, mining adds, smelt/craft consume.
  Carry-over adds once at envelope creation (sum across legacy envelopes). No selling.

## Save envelope (`SerializedVeinState`, `src/engine/save/schema.ts`)

`{ version: 1, savedAt, state: { rng, cells: [{ mixId, layerIndex, remainders: string[4],
discoveredProgress, identified }], stock: Record<string, string>, pickaxesOwned: number[],
characterCell } }` under `VEIN_SAVE_KEY = "infinity-tower/vein-save"`. Decimals serialize as
strings (existing `serializeDecimalMap` idiom). Legacy `SAVE_KEY` v21 / `STEAM_SAVE_KEY` v22
envelopes: untouched, independent (contract §2).

## Invariants (validator + tests enforce)

1. Exactly 120 cells always; every cell holds exactly one living vein instance.
2. ≥ 2 living instances of every mix at all times (persistent floor — initial guarantee +
   respawn rule).
3. Determinism: identical `rng` + content → identical field and identical yield sequence.
4. Identification budget: every fresh vein offers ≥ 10 minable blocks at its lowest reachable
   tier band (contract §7 rule 7).
5. Stock amounts are never negative; recipe inputs are checked before consumption.
6. `loadVeinGame` never throws; malformed saves start fresh with one console warning.