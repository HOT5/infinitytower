# Phase 1 Data Model: Gathering Screen "Hand" Tab — Friendly Animal Units

**Feature**: specs/238-hand-tab | **Date**: 2026-12-30

New persisted state is exactly one field (`SteamState.rng`); everything else is declarative
content rows, display-label rows, and icon strings. Provenance: drop table from the
owner-sanctioned note `Animals - MC 1.7.10 & GTNH.md` (2026-12-29); `~` values are
loot-table approximations, never exact guarantees (spec FR-002).

## Entities

### DropEntry (new content type, `src/content/steam.ts`)

```ts
export interface DropEntry {
  resource: ResourceId;
  min: Decimal;
  max: Decimal;
  chance: number;
}
```

- `min`/`max` are authored `Decimal`s (FR-006: whole-number quantities via the decimal
  wrapper; `rollDecimal` clamps to `[min, max]` and rounds, so no fractional amount is ever
  persisted).
- `chance` is an authored ratio in `(0, 1]` — a bounded tuning constant like `paidTicks`,
  not an unbounded gameplay quantity. `~`-marked note values are approximations.
- `SourceDef` gains two optional fields: `drops?: readonly DropEntry[]` (presence — not
  length — selects the probabilistic gather path; `drops: []` means "hittable, yields
  nothing") and `toughness?: number` (research-note HP, recorded data only, never rendered).

### Hand sources (six new `sources` rows, appended after `"spring-water"`)

All six: `tab: "Hand"`, `gain: {}`, `requirement: EMPTY` (ungated, FR-001/US1-4).

| id | toughness | drops (resource, min, max, chance) | note provenance |
|---|---|---|---|
| `hand-cow` | 10 | rawBeef 0–2 @0.5 · leather 0–2 @0.5 | "Raw beef 0-2 (~50% per roll), Leather 0-2 (~50%)" |
| `hand-pig` | 10 | rawPorkchop 1–3 @1 | "Raw porkchop 1-3" (cooked porkchop excluded — no fire mechanic, spec assumption) |
| `hand-sheep` | 8 | wool 1–1 @1 · rawMutton 1–2 @1 | "Wool 1 (100% with shears), Raw mutton 1-2 (~1)" — `~1` authored as 1 |
| `hand-chicken` | 4 | rawChicken 0–1 @0.75 · feathers 0–2 @0.75 · egg 1–1 @0.015625 | "Raw chicken ~0.75, Feathers 0-2 (~0.75), Egg independent 1/64 roll" — **flagged approximation**: the note gives no range for raw chicken; 0–1 follows the note's other "0-N (~p)" entries. Owner-rejectable data edit. |
| `hand-slime` | 4 | slimeball 0–2 @0.5 | big-size table only (spec assumption: one slime unit) |
| `hand-bat` | 6 | *(empty — `drops: []`)* | "no drops" |

Roll semantics per hit (engine R2): for each entry, one `nextRng` chance roll
(`value < chance` → drop), then `rollDecimal(rng, min, max)`; gains accumulate into one
`AmountMap` and land via the existing `addOutputs`. Entries roll in table order, so the
sequence is deterministic for a given rng state.

### New resources (seven, appended to `steamContent.resources` after `"wool"`)

| id | display name (`RESOURCE_NAMES`) | icon (`stockPixels` key) | source |
|---|---|---|---|
| `rawBeef` | "Raw beef" | `rawBeef` | hand-cow |
| `rawPorkchop` | "Raw porkchop" | `rawPorkchop` | hand-pig |
| `rawMutton` | "Raw mutton" | `rawMutton` | hand-sheep |
| `rawChicken` | "Raw chicken" | `rawChicken` | hand-chicken |
| `feathers` | "Feathers" | `feathers` | hand-chicken |
| `egg` | "Egg" | `egg` | hand-chicken |
| `slimeball` | "Slimeball" | `slimeball` | hand-slime |

Reused as-is: `leather`, `wool` (both already in `resources`, `RESOURCE_NAMES`, and
`stockPixels`). Ids follow the existing convention: camelCase compounds (`rawBeef` ←
`copperIngot` pattern), single lowercase words (`feathers`, `egg`, `slimeball`). No vein
atlas collision (verified). Registration propagates automatically: `createInitialSteamState`
seeds all seven at ZERO, `seedCatalogResources` seeds them on old saves, admin grant
"resources" scope covers them, `selectAdminCatalog` lists them, `InventoryGrid` renders +
name-filters them via `RESOURCE_NAMES`.

### `SteamState.rng` (new persisted field)

| Field | Value |
|---|---|
| type | `RngState { seed: string; counter: number }` (`src/engine/model.ts:12-15`) |
| fresh state | `createRng(\`steam-${nowMs}\`)` in `createInitialSteamState` (house pattern: `vein-${nowMs}`, `mine-${nowMs}`) |
| serialized | `SerializedSteamState.rng: SerializedRngState` via `serializeSteam` (`{ ...state.rng }`) |
| migration | v29 save has no `rng` → `deserializeSteamState` defaults to the base rng (`createInitialSteamState(0, …)` → seed `"steam-0"`); present-but-malformed → throw into the slot-protected recovery path (house strictness) |
| consumption | only the drop path of `applyGather` (ticks and every other command leave it untouched) |

Note: all migrated v29 profiles start from the same seed `"steam-0"`/counter 0 and diverge
as hits accumulate — acceptable for single-player local saves; documented in contracts.

### Save schema delta

| Point | Before | After |
|---|---|---|
| `STEAM_SAVE_VERSION` | 29 | **30** |
| accepted chain in `resumeSteamSave` | `STEAM_SAVE_VERSION \|\| 28 \|\| 27` | `STEAM_SAVE_VERSION \|\| 29 \|\| 28 \|\| 27` |
| `SerializedSteamState` | — | `+ rng: SerializedRngState` |
| `serializeSteam` | — | `+ rng: { ...state.rng }` |
| `deserializeSteamState` return | — | `+ rng` (parse-or-default per table above) |

Migration is lossless: every existing field is preserved; the only change is the added rng.
Coal v21 (`CURRENT_SAVE_VERSION`) and vein v4 are untouched.

### UI strings (`src/state/steam-selectors.ts`)

| Table | New rows |
|---|---|
| `SteamTabId` / `STEAM_TAB_LABELS` | `"hand"` / `hand: "Hand"` |
| `RESOURCE_NAMES` | the seven names above (insert next to the `cotton`/`leather`/`string`/`wool` block) |
| `SOURCE_LABELS` | `"hand-cow": "Hit the cow"`, `"hand-pig": "Hit the pig"`, `"hand-sheep": "Hit the sheep"`, `"hand-chicken": "Hit the chicken"`, `"hand-slime": "Hit the slime"`, `"hand-bat": "Hit the bat"` |

`sourceVerb`, `RECIPE_LABELS`, `STATION_ROW_NAMES` unchanged. Animal row nouns derive from
the source id (`"hand-cow"` → "Cow", `stationLabel()` precedent) — no new name table.

### Hand-panel copy (defaults; `/frontend-design` gate owns final wording)

| Surface | Copy |
|---|---|
| Rail plate | "Hand" (from `LOCATIONS`), icon = new `pixelMasks.hand` |
| Panel title | "Hand" (`h2.screen-title`) |
| Group heading | "Friendly animals" (`compact-group` h3, Forest pattern) |
| Row measure | drop ranges joined " · ", e.g. "0-2 raw beef · 0-2 leather"; bat row: "No drops" |
| Row button | text "Hit", `aria-label` = the `SOURCE_LABELS` value ("Hit the cow"), id `gather-hand-<animal>` |
| Announcement (gains) | `+2 raw beef · +1 leather` (gains joined " · ", resource names lowercase — matches "Collected 1 clay." register) |
| Announcement (nothing) | default per-row nothing-lines, e.g. cow "The cow wanders off."; bat "The bat flutters by — nothing dropped."; chicken "The chicken squawks — nothing dropped." Gate may polish; must never be empty and must pass the combat regex |
| Scene | six animal icons (`PixelIcon pixels={stockPixels[animalId]}`) in a centered strip inside `div.scene-surface` |

Combat-gate constraint on all rendered copy: no `HP|attack|defen[cs]e|enemy|skill|dao|
tower|floor|zone|spirit stones` (smoke regex). Toughness values are never rendered.

## Validation rules (added to `src/content/validate.ts`, source loop)

For each source with `drops !== undefined`:
- `source.gain` must be empty (a source cannot have both fixed gain and drops);
- every entry: `resource` ∈ `resources`; `min`/`max` finite and ≥ 0 with
  `min.lte(max)`; `chance` a finite number in `(0, 1]`;
- if `toughness` present: integer ≥ 1.

Existing generic checks (duplicate source ids, `checkAmountMap` on empty gain maps,
gather-event source validation, reachability) pass unchanged — hand sources have `EMPTY`
requirements and no goal references them yet.

## Test ledger (anchors verified against current code on this branch)

| File | Anchor | Change |
|---|---|---|
| `tests/unit/content/steam-content.test.ts` | 124-141 source-id list | append the six `hand-*` ids after `"spring-water"` |
| same | 221-223 validator-equality | stays green (new rows satisfy the new rules); add drops-shape assertions for `hand-cow`/`hand-bat` (new coverage) |
| `tests/unit/steam/persistence.test.ts` | 315 `expect(STEAM_SAVE_VERSION).toBe(29)` | → 30 |
| same | ~552 "loads a v29 save written before cobblestone existed" | envelope now serializes as v30 — rework into the true FR-012 test: explicit `version: 29`, `rng` field absent → loads, rng defaults, inventory/machines/facts/counters preserved |
| same | 154-165, 500-506 future-version tests | auto-adapt (`STEAM_SAVE_VERSION + 1` = 31 still rejected) |
| `tests/unit/ui/SteamMvpScreen.test.tsx` | 45-62 rail keyboard test | `End` from Forest now selects **Hand** (`tab-hand` focused); `ArrowRight` Forest→Mine unchanged; add Mine→Hand, wrap-around (End→Hand→ArrowRight→Forest, Home→Forest); add Hand-row coverage: six Hit buttons, hit → announcement + inventory gain, nothing-line on a zero-drop hit |
| same | 111-129 top-tab list ("five top tabs") | unchanged (top rail is untouched) |
| `tests/smoke/app.test.tsx` | 11-12 `VEIN_PANEL_IDS` | += `"hand"` (FR-010); panel textContent must stay combat-clean |
| `tests/unit/steam/resource-names.test.ts` | whole file | extend: every `steamContent.resources` id resolves to a display name (`steamResourceName(id) !== id`) — covers the seven new names |
| new `tests/unit/steam/hand-drops.test.ts` | — | FR-013 coverage: bounds (≥1000 hits per animal, every per-hit delta within the summed [min,max] ranges), determinism (same seed + same hit sequence from fresh state → identical inventory and rng), bat resolves to zero gains cleanly, egg chance bounded, fixed-gain sources unaffected, v30 serialize/deserialize round-trip preserves rng, export/import round-trip |
| sweep | grep all tests | full-`SteamState` literal-equality assertions (new `rng` field), any other rail/`End`/location assumptions; `admin-grant.test.ts`, `fixtures.ts`, `budget.test.ts`, `manual.test.ts`, `production.test.ts`, `quest-book.test.ts`, `legacy.test.ts`, `export-import-roundtrip.test.tsx` checked — they derive from content or spread state, no edits expected |

New-test determinism approach: `createInitialSteamState(0, steamContent)` twice (fixed
`nowMs` → identical seed), replay the same `applySteamCommand({ kind: "gather", sourceId:
"hand-…" })` sequence, compare inventories and `rng` with `toEqual`. Bounds: run hits and
assert each transition's `deltaFor`-style per-resource gain is ≤ the entry max (and ≥ 0),
and that gains never exceed the sum of ranges per hit.