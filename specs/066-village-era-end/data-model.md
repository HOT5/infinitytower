# Data Model: Village & Era End (MVP Step 5 — coal era)

**Feature**: 066 · **Branch**: `coal-era` · **Date**: 2026-12-23
Phase 1 output of `/speckit-plan`. Anchors verified against `coal-era` @ `1a6de73`.
Contracts: [contracts/village-content.md](./contracts/village-content.md),
[contracts/village-engine.md](./contracts/village-engine.md). Decisions: [research.md](./research.md) R1–R9.

## §1. Content entities (`src/content/mining.ts`)

### §1.1 `VillageMilestoneDef` + `content.villageMilestones` (research R2)

One new field on `MiningContent` (after `coalResearch`, `mining.ts:489`):

```ts
villageMilestones: VillageMilestoneDef[];
```

```ts
export interface VillageMilestoneDef {
  totalPowerThreshold: Decimal;
  houses: number;
}
```

Ordered ascending = display order. No `id` field — nothing cross-references milestones (no
prereqs, no save flags); the array index is the display key.

| Field | Type | Rule |
|---|---|---|
| `totalPowerThreshold` | `Decimal` | `> 0` and strictly ascending across entries (validator); the capacity the milestones compare against (Scope decision 1); lighting AT equality (`≥`, research R3) |
| `houses` | `number` | bounded native integer ≥ 1 (validator; the R9 identity/count precedent, FR-009) — NOT a quantity; cumulative across reached milestones |

Authored entries (owner's numbers adopted unchanged, Scope decision 8 default — one house per
milestone, three total, fully lit at 100; the `/frontend-design` gate may enlarge the groups —
a content/visual decision, never an engine change):

```ts
villageMilestones: [
  { totalPowerThreshold: d(25), houses: 1 },
  { totalPowerThreshold: d(50), houses: 1 },
  { totalPowerThreshold: d(100), houses: 1 },
],
```

### §1.2 `EraEndPreviewDef` + `content.eraEndPreview` (research R2/R4)

```ts
eraEndPreview: EraEndPreviewDef;
```

```ts
export interface EraEndPreviewDef {
  eraName: string;
  teaserLine: string;
  previewLines: string[];
}
```

A SINGLE object, not an array — the spec's "exactly one era-end preview entry" (FR-008) is
enforced at the type level; the validator checks the fields (research R8).

| Field | Type | Rule | Consumer |
|---|---|---|---|
| `eraName` | `string` | non-empty (validator); the next era's display name — "Industry" | the era-end presentation heading (FR-004) |
| `teaserLine` | `string` | non-empty (validator); ONE line of what the goal opens | the goal presentation's teaser, visible from the first frame (FR-003; Constitution XIII's "a preview of the next … shown from the start") |
| `previewLines` | `string[]` | ≥ 1 entry, no empty line (validator); the preview body | the era-end presentation body (FR-004 — "a clear preview of the next one") |

Authored entry (roadmap v2 wording re-phrased to name Steelworks — NEVER "blast furnace",
owner naming decision 2026-12-23; combat-gate clean, research R9):

```ts
eraEndPreview: {
  eraName: "Industry",
  teaserLine: "Opens the Industry era — better equipment, deeper shafts, new resources.",
  previewLines: [
    "Steelworks lets you make better equipment, which lets you dig deeper and discover new resources.",
  ],
},
```

Copy rules: no token from the smoke regex `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22` —
note it bans `skill`, `floor`, `zone`, `tower` as well as HP/attack/defence/enemy); no
"next era" phrasing inside `.coal-research` (the 065 boundary assertions at
`CoalResearchPanel.test.tsx:125-126` stay meaningful — the new copy renders outside the
panel anyway, research R5); the teaser and the preview body are independently authored — the
gate re-words them without coupling.

### §1.3 Validator additions (`validateMiningContent`, after the coalResearch block, `mining.ts:1768`)

Problems pushed (existing message style): `villageMilestones` empty; `totalPowerThreshold`
≤ 0; a threshold not strictly greater than the previous entry; `houses` not an integer ≥ 1;
`eraEndPreview.eraName` / `teaserLine` empty; `previewLines` empty or containing an empty
line. NO count branch for the preview (the single-object field enforces "exactly one" —
research R2/R8). The legacy `researchNodes` block and the coalResearch block take ZERO diff.
Load-time behaviour unchanged: throw in dev, `console.error` otherwise (`mining.ts:1800-1804`).

## §2. State entities — ZERO new fields (research R6)

### §2.1 The power slice is untouched

`PowerState` (`src/engine/model.ts:153-162`) keeps its six fields exactly as 065 shipped it
(`generatorCount`, `drillCount?`, `labCount?`, `science?`, `labSharePercent?`,
`researchedIds?`). `src/engine/state.ts` (seed), `src/engine/save/schema.ts` (`parsePower`,
serialize map, `CURRENT_SAVE_VERSION` = 20) and `src/state/store.ts` (action union, tick
chain) take ZERO diff. No schema bump, no migration, no new store actions, no new parse or
serialize branches (FR-006).

### §2.2 Persisted inputs the derivations read (all existing)

| Persisted value | Anchor | Read by |
|---|---|---|
| `mine.power.generatorCount` | `model.ts:156`; graceful default `content.tuning.starterGenerators` = 1 (`mining.ts:525`); purchase-only increment (`buyGenerator` `power.ts:141-158`; no sell-generator action exists, `store.ts:76-105`) | `totalPowerCapacity` (R1) — the capacity base |
| `mine.power.researchedIds` | `model.ts:161`; graceful default `[]` (`powerSlice` `power.ts:286`) | `rateOverrideValue` (Better engine → the 3/s capacity read); `coalResearchViews` → the eraGoal item's status = the achieved/era-end flag |
| `mine.power.science` | `model.ts:159`; graceful default `ZERO` | the goal presentation's progress read (`formatPair(science, cost)`) |
| `mine.power.labSharePercent` | `model.ts:160` | NOT read by any 066 derivation — the village is slider-independent by construction (Scope decision 1; FR-007) |

### §2.3 Derived, never persisted (the whole row)

| Derived value | Source | Consumer |
|---|---|---|
| total power (capacity) | `totalPowerCapacity` = `generatorCount × (rateOverrideValue("generatorPower") ?? gen.powerPerSec)` — module-private, `power.ts` (R1/R7) | `villageView`; `powerMadePerSec` delegates to it (R7) |
| milestone views | `villageView.milestones` — per entry `{ threshold, houses, lit }`, `lit = !totalPower.lt(threshold)` (R3) | the skyline (lit vs unlit house groups) |
| lit-house count | `villageView.litHouses` — cumulative sum over reached milestones | the skyline + fully-lit state |
| next threshold | `villageView.nextThreshold` — first unlit milestone's threshold, null when fully lit | the progress line (`formatPair(totalPower, nextThreshold)`) |
| era-goal item + status | `coalResearchViews(...).find(v => v.item.effect.kind === "eraGoal")` — found by effect kind, no hardcoded id (R4) | the goal presentation; `status === "researched"` = achieved |
| era-end state | the eraGoal item's status (065's flag) — one-way, reload-safe | the era-end presentation (Industry preview) |

Nothing in this table is stored. The era end is DERIVED from 065's persisted flag → it
survives save/export/import round-trips by construction (065's marker machinery carries it,
proven by `CoalResearchPanel.test.tsx:104-139`). A save missing any input loads the shipped
graceful defaults with per-field warnings exactly as 062–065 behave — no new parse branch
exists to corrupt (SC-003).

## §3. State transitions

### §3.1 Houses lit — monotone, never darkening

```
unlit ──(totalPowerCapacity ≥ threshold, purchased generators or a rate override)──▶ lit
   └── no path back: capacity is monotone (purchase-only counts, improving rates only)
```

- Lighting is AT equality (`!lt` — the affordability precedent); Decimal comparison, no
  float drift (FR-009).
- Multiple milestones crossed in one step (a rate override 2→3, or any capacity jump) light
  every crossed group at once — the derivation recomputes from state; there is no transition
  state and no persisted lit flag to update.
- Starvation (coal runs out → `powerMadePerSec` reads 0) does NOT darken: the derivation
  reads the capacity, never the flow (Scope decision 1; US1 scenario 5).
- Slider movement (`setLabSharePercent` 0↔100) cannot change a house: generation is
  allocation-independent (064's split math takes zero diff).
- Reload: the lit state re-derives identically from the persisted `generatorCount` +
  `researchedIds` (US1 scenario 6).

### §3.2 Goal presentation — from frame one, flips once

```
frame one ──▶ goal line: Steelworks + 40 000 science + science progress + Industry teaser
                    │
                    └──(buyCoalResearch("steelworks") — 065's existing one-time purchase, FR-012)
                                  ▼
              goal line: achieved + era-end presentation (Industry name + preview lines)
```

- The goal presentation is NEVER gated on research state (FR-003): at science 0, nothing
  researched, it shows the name, the cost, the zero progress and the teaser.
- The flip is 065's purchase — no new buy path, cost or gate (FR-012); a second purchase is
  rejected by 065's one-time rule and changes nothing (US2 scenario 5).
- The achieved state is derived from the flag → persistent and reload-safe; the 065 in-panel
  marker ("Coal era complete") stays as shipped beside it.

### §3.3 Era end — a presentation state, nothing halts

- No reset, no lockout, no production stop: production (taps, generators, drills, labs),
  purchases, research and navigation all continue unchanged (FR-005; US2 scenario 3).
- No countdown, timer or buried state appears (Constitution XIII/VII).
- The Industry era does not exist on this branch (deferred row, gated on 068's tester
  feedback) — the preview promises it, it does not build it (no mechanics creep).

## §4. Relationship map

```
content.villageMilestones (3 entries, R2)
   └─ villageView (§2.3) ── reads ── totalPowerCapacity = generatorCount × effective rate
                                        │            (rateOverrideValue("generatorPower") ?? base 2 — 065 seam)
                                        └─ skyline + progress line UI
content.eraEndPreview (R2) ──▶ teaser (goal line, frame one) + name/lines (era end)
coalResearch eraGoal item (065) ──▶ coalResearchViews status ──▶ goal line achieved + era-end presentation
powerMadePerSec (065 flow) ──▶ delegates to totalPowerCapacity (R7 — behavior-identical; starved gate stays first)
science (064, power slice Decimal) ──▶ goal progress read (formatPair) — zero spend change (FR-012)
064 split / 063 floor rule / prices / reasons / slider ──▶ ZERO diff (FR-007; the village reads state, never the allocation)
legacy research machinery (research.ts, ResearchScreen.tsx, parseResearch, researchNodes) ──▶ ZERO diff
do-not-touch list (autoMiner.ts, resolver/stages, shafts/veins/backpacks, migrate.ts) ──▶ ZERO diff (FR-007)
CoalResearchPanel / PowerPanel components ──▶ ZERO diff (the new surface is a sibling; 065 scope boundary stays meaningful)
```