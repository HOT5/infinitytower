# Phase 1 Data Model: Forest Resource Row Cleanup

No persisted-state changes. Two in-memory shapes and one content value are touched.

## VeinRow (UI-local interface, `src/ui/screens/SteamMvpScreen.tsx:181`)

| Field | Before | After |
|---|---|---|
| `inputsText: string` | required; `"By hand"` / `"by hand"` on hand-gathering rows | **optional**; field deleted from all 7 hand-gathering rows; still present on smelting rows (`"1 Copper"` etc.) |
| `outputsText: string` | `"5 Water"` (water), `"+1 Stone"` (stone) | `"1 Water"`, `"1 Stone"`; all other rows unchanged |
| `reason?: string` | water row: `describeBlocker(riverWater.blocker)` | water row: constant `"Requires a bucket."` when blocked, `""` when not |

All other fields (`id`, `noun`, `verb`, `detail`, `complete`, `completeLabel`, `primary`, `onClick`, `spriteId`) unchanged.

Row instances affected:

| Row id | inputsText | outputsText | reason |
|---|---|---|---|
| `vein-gather-wood` | deleted | `1 Wood` (unchanged) | — |
| `vein-gather-flint` | deleted | `1 Flint` (unchanged) | — |
| `forest-dirt` | deleted | `1 Dirt` (unchanged) | — |
| `forest-clay` | deleted | `1 Clay` (unchanged) | — |
| `forest-gravel` | deleted | `1 Gravel` (unchanged) | — |
| `forest-water` | deleted | `5 Water` → `1 Water` | blocker → `"Requires a bucket."` |
| `mine-stone` | deleted | `+1 Stone` → `1 Stone` | — |
| `smelt-*` (all) | kept | kept | kept |

## Water source (`src/content/steam.ts:163`, `sources[]` entry `spring-water`)

| Field | Before | After |
|---|---|---|
| `gain` | `{ water: d(5) }` | `{ water: d(1) }` |
| `requirement` | `{ kind: "fact", id: "q-bronze" }` | unchanged |
| `tab` | `"Power"` | unchanged |

Derived (no code change): selector `inputsText` `+N per action` (reads `gain`), success feedback amount (computes inventory delta), compact-row measure.

## Displayed strings (see `contracts/ui-row-strings.md`)

- Status line: `"Ready"` removed; `"Complete"` and block-reason text kept.
- Measure line: `"<amount> <Resource>"` for hand rows; `"input → output"` only for genuine input→output rows.

## Test fixture data (`tests/unit/steam/fixtures.ts`)

| Item | Before | After |
|---|---|---|
| `steamWalkthrough` spring-water gathers (line 43) | `gathers("spring-water", 75000, 7)` → 35 water | 35 gathers at 100 ms spacing (75 000…78 400, all before the 82 000 ms machine steps) → same 35-water supply |

Seeded-inventory water amounts in tests (`water: d(5)` setups) are starting stock, not yields — unchanged.