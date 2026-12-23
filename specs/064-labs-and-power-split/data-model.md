# Data Model: Labs and the Power Split (MVP Step 3 — coal era)

**Feature**: 064 · **Branch**: `coal-era` · **Date**: 2026-12-23 · **Spec**: [spec.md](./spec.md)
(commit `b6b8602`) · Contracts: [power-split.md](./contracts/power-split.md),
[lab-engine.md](./contracts/lab-engine.md)

Code examples carry NO comments (FR-016); the implement step adds the mandatory `ponytail:`
scalar-ceiling marker above `LabDef` (research R2) — the sanctioned exception.

## §1. Content entities (src/content/mining.ts)

### §1.1 `LabDef` + `content.labs`

```ts
export interface LabDef {
  id: string;
  displayName: string;
  priceOreId: string;
  powerDrawPerSec: Decimal;
  sciencePerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}
```

`MiningContent` gains `labs: LabDef[]` (≥ 1 entry, validated; the engine reads entry 0 as THE lab).

| Field | Authored value | Validation |
|---|---|---|
| `id` | `"coal-lab"` | lowercase kebab, unique |
| `displayName` | `"Lab"` | — |
| `priceOreId` | `"coal"` | ∈ `oreTypes[*].id` |
| `powerDrawPerSec` | `d(2)` | Decimal > 0 |
| `sciencePerSec` | `d(1)` | Decimal > 0 |
| `basePrice` | `d(50)` | Decimal > 0 |
| `priceGrowth` | `1.15` | number > 1 |

A lab has NO `fuelOreId` and NO `digsOreId` — it burns no fuel and digs nothing (contrast
`GeneratorDef`/`DrillDef`); its only channel reference is the price channel. No second lab type
this row (owner "improve later" — a second data entry + the keyed-slice upgrade path of research
R6).

### §1.2 Tuning knobs

`MiningTuning` gains two knobs, authored in `miningContent.tuning`:

| Knob | Authored | Validation | Consumers |
|---|---|---|---|
| `starterLabs` | `0` | integer ≥ 0 | fresh seed, parse default, price-curve exponent base (`k = count − starterLabs`) |
| `defaultLabSharePercent` | `0` | integer ∈ [0, 100] | fresh seed, parse default, split read idiom |

`defaultLabSharePercent` deviates from the `starter*` prefix on purpose: the slider is a standing
setting, not an owned count (research R2).

### §1.3 Price curve (derived, never stored)

`labPrice(content, count) = lab.basePrice.mul(d(lab.priceGrowth).pow(k))` with
`k = max(0, count − tuning.starterLabs)` — the 062/063 curve pattern; starter 0 ⇒ first purchase
costs EXACTLY 50, second 57.5, third 66.125 (Decimal pow through the wrapper; no native `Math.pow`).

## §2. State entities (src/engine/model.ts, src/engine/state.ts, src/engine/save/schema.ts)

### §2.1 The power slice — three new fields

```ts
export interface PowerState {
  generatorCount: number;
  drillCount?: number;
  labCount?: number;
  science?: Decimal;
  labSharePercent?: number;
}
```

OPTIONAL on `MineState` as before (absent slice = graceful defaults; every runtime path seeds or
materializes it). The slice's "no Decimal fields" doc invariant (model.ts:144-152) is AMENDED per
FR-007/owner Q3: `science` is its first Decimal field; the doc block is edited minimally.

| Field | Type | Read idiom (graceful default) | Seeded by | Serialized as |
|---|---|---|---|---|
| `labCount` | bounded native counter | `?? content.tuning.starterLabs` (0) | fresh seed; `parsePower` | number |
| `science` | `Decimal` — the production channel, unbounded | `?? ZERO` | fresh seed; `parsePower` | string (explicit mapping — 024 lesson; a spread leaks Decimals into JSON) |
| `labSharePercent` | bounded native integer 0–100 | `?? content.tuning.defaultLabSharePercent` (0) | fresh seed; `parsePower` (clamped) | number |

Invariants:

- `labCount ≥ 0`, purchase-only increment; `labSharePercent` is clamped to [0, 100] at the store
  trust boundary (`setLabSharePercent`) and re-clamped at parse.
- `science` NEVER DECREASES this row (nothing spends it — research is row 065); it never enters
  any `inventory`/`market.prices`/vein key (FR-007/SC-007).
- No time anchor, no power stock, no cumulative power total — power stays a FLOW (062
  data-model §2.5); the split operates on per-second rates only.

### §2.2 The `powerSlice` read helper (engine-internal)

One function reconstructs the full slice with all five graceful defaults (research R6); every write
path — the three buys, `setLabSharePercent`, `settleLabs` — rebuilds through it and overrides the
one field it owns. This makes FR-013's three-way preservation structural.

### §2.3 Serialized shape (src/engine/save/schema.ts)

`SerializedMineState.power` (schema.ts:115-120) grows to
`{ generatorCount: number; drillCount?: number; labCount?: number; science?: string; labSharePercent?: number }`.
`parsePower` extends per-field (each default warns, never throws): `labCount` → the `drillCount`
pattern (malformed → `starterLabs` + warn); `science` → the `parseMiningXp` pattern (absent/
malformed → `ZERO` + warn); `labSharePercent` → finite ≥ 0 → `Math.min(100, Math.trunc(...))`,
else default + warn. `CURRENT_SAVE_VERSION` stays **20**; NO migration, NO `migrate.ts` change
(FR-008 — owner sandbox decision, fresh `SAVE_KEY`; migration deferred to merge time).

## §3. State transitions

| Transition | Trigger | Effect |
|---|---|---|
| `buyLab` | store action; coal ≥ `labPrice(content, labCount)` | deduct price EXACTLY from `inventory[coal]`; `labCount += 1`; ALL other slice fields preserved (§2.2); reject (same reference, nothing spent) when unaffordable — affordable AT equality (strict `lt`, Decimal) |
| `buyGenerator` / `buyDrill` (amended) | existing actions | unchanged semantics EXCEPT the slice reconstruction now goes through `powerSlice` — preserves the other counts + `science` + `labSharePercent` (FR-013) |
| `setLabSharePercent { percent }` | store action (the slider) | clamp: non-finite → 0; else `Math.trunc` then [0, 100]; reconstruct slice via `powerSlice` with the new percent; NO settle coupling — the next `tick` reflects it |
| `tick` (amended chain) | rAF fan-out | `settleGenerators` → `settleDrills` → `settleLabs`, SAME `elapsedMs`, all reading the same derived post-burn supply (research R5) |
| `settleLabs` | the chain | `running = min(labCount, floor(labPower ÷ powerDrawPerSec))`; `science += running × sciencePerSec × elapsed/1000`; writes ONLY `power.science`; no-op (same reference) on `elapsed ≤ 0` / `labCount = 0` / `running = 0` / invalid content |
| save/reload | `serialize`/`deserialize` | all five fields round-trip; absent/malformed fields degrade per §2.3 with warns; `loadGame` never throws |

**Derived, never persisted** (recomputed every settle/display): `drillPower`, `labPower`,
`drillsRunning`, `drillsStopped`, `drillStopReason` (taxonomy amended: `"starved" | "supply" |
"diverted" | null`), `labsRunning`, `labsStopped`, `labStopReason` (`"starved" | "no-allocation" |
"short" | null`), `powerUsedPerSec` (amended: drills + labs), `powerUnusedPerSec` (new),
`labSciencePerSec`, `drillDigPerSec`. No enabled/stopped flag may be added for either machine class
— auto-restart is derivation (FR-005).

## §4. Relationship map

```text
content.labs[0] (LabDef)          content.tuning.starterLabs / .defaultLabSharePercent
        │                                     │
        ▼                                     ▼
power.ts ── powerSlice(state, content) ──► mine.power slice
   │            (five graceful defaults)      { generatorCount, drillCount,
   │                                          labCount, science, labSharePercent }
   ├── settleGenerators ──► supply = powerMadePerSec (ZERO when starved)
   │        │
   │        ├── labPower = supply × p/100 ──► settleLabs ──► power.science (ONLY write)
   │        └── drillPower = supply − labPower ──► settleDrills ──► inventory[coal]
   │
   ├── buy paths (×3) + setLabSharePercent ──► reconstruct slice via powerSlice
   └── derived helpers ──► PowerPanel (read-only display; UI computes no gameplay)

save: serialize (explicit mapping, science → string) ⇄ parsePower (per-field defaults + warns)
NOT touched: autoMiner.ts · resolver/stages · shafts/veins/backpacks · migrate.ts · market math
```

The loop the row closes: generators make supply → the slider splits it → drills turn their share
into coal (fuel for the generators) → labs turn their share into science → science waits for row
065's research trio. Science leaves no inventory channel; nothing spends it this row.