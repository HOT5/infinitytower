# Data Model: Research Trio with the Steelworks Era Goal (MVP Step 4 — coal era)

**Feature**: 065 · **Branch**: `coal-era` · **Date**: 2026-12-23
Phase 1 output of `/speckit-plan`. Anchors verified against `coal-era` @ `12a5c8a`.
Contracts: [contracts/research-content.md](./contracts/research-content.md),
[contracts/research-engine.md](./contracts/research-engine.md). Decisions: [research.md](./research.md) R1–R9.

## §1. Content entities (`src/content/mining.ts`)

### §1.1 `CoalResearchItemDef` + `content.coalResearch` (research R2)

One new field on `MiningContent`:

```ts
coalResearch: CoalResearchItemDef[];
```

Ordered = display order (owner's table: engine → bit → Steelworks). All three items are
listed from game start — the era goal is always visible (Constitution XIII; US3).

| Field | Type | Rule |
|---|---|---|
| `id` | `string` | lowercase kebab (`/^[a-z][a-z0-9-]*$/`), unique within `coalResearch` (validator) |
| `displayName` | `string` | player-facing name; also the prereq copy source for the gate text |
| `description` | `string` | player-facing effect description; doubles as the pre-purchase preview copy (FR-003) |
| `scienceCost` | `Decimal` | `> 0` (validator); flat one-time cost — no curve field exists (Scope decision 4) |
| `prereqIds` | `string[]` | every id must resolve within `coalResearch`; no self-reference (validator); `[]` = ungated |
| `effect` | `CoalResearchEffect` | discriminated union (§1.2); exactly ONE `eraGoal` item across the array (validator) |

Authored entries: `better-engine` (200 science, generator power 2 → 3),
`better-drill-bit` (2 000 science, drill dig 3 → 5), `steelworks` (40 000 science, era
goal, prereqs `["better-engine", "better-drill-bit"]`). Owner's numbers adopted unchanged
(Scope decision 8); rebalance = data edit only (FR-008).

### §1.2 `CoalResearchEffect` — the generic interpretation seam

```ts
export type CoalResearchRateTarget = "generatorPower" | "drillDig";

export type CoalResearchEffect =
  | { kind: "rateOverride"; target: CoalResearchRateTarget; value: Decimal }
  | { kind: "eraGoal" };
```

- `rateOverride` — ABSOLUTE replacement of the target machine's base rate at derivation
  (research R3): `generatorPower` → `content.generators[0].powerPerSec` (2 → 3 when
  researched), `drillDig` → `content.drills[0].digPerSec` (3 → 5). Burn and draw have NO
  override target — the owner's table does not touch them (owner answer 4). `value > 0`
  (validator). Adding a target is an engine-seam edit ONLY if a future mechanic needs one;
  adding an item to an existing target is pure data.
- `eraGoal` — marker only this row: the era-goal state flips to achieved on purchase
  (owner answer 2; the era-end presentation is row 066). The engine interprets it as
  "no production effect" — the visible effect is the marker (research R7).

### §1.3 Validator additions (`validateMiningContent`, after the labs block `mining.ts:1673-1692`)

Problems pushed (message style per the existing blocks): `coalResearch` empty; duplicate
ids; non-kebab ids; `scienceCost.lte(0)`; `rateOverride.value.lte(0)`; target outside
`{"generatorPower", "drillDig"}`; prereq ids not declared in `coalResearch`; self-prereq;
era-goal item count ≠ 1. NO cycle check — three authored items in a declared linear ladder
cannot cycle and FR-008 does not ask for one (research R5; upgrade path: port the 030 graph
walk `mining.ts:1596-1612` if a future row authors branches).

The legacy `researchNodes` validator block (`mining.ts:1536-1612`) takes ZERO diff — the two
arrays validate independently, in separate id spaces (FR-007/SC-006).

## §2. State entities (`src/engine/model.ts`, `src/engine/state.ts`, `src/engine/save/schema.ts`)

### §2.1 The power slice — one new field (research R6)

```ts
export interface PowerState {
  generatorCount: number;
  drillCount?: number;
  labCount?: number;
  science?: Decimal;
  labSharePercent?: number;
  researchedIds?: string[];
}
```

- Bounded native identity strings — NOT Decimal (FR-009; the R9 bounded-native precedent,
  same class as `researchedNodeIds` `model.ts:134`).
- OPTIONAL on the type; graceful default `[]` at every read (`powerSlice` normalizer gains
  `researchedIds: slice?.researchedIds ?? []`; direct reads use
  `state.mine.power?.researchedIds ?? []`).
- Seeded on EVERY runtime path (FR-006): fresh state (`state.ts:98-104` seed gains
  `researchedIds: []`), `parsePower` per-field parse (§2.3), serialize map (§2.3).
- Invariants: ids ⊆ `content.coalResearch[*].id` at runtime (parse guarantees; the buy path
  only appends authored ids); no duplicates; one-way growth (an item is researched at most
  once — the buy reject path is the only guard); never decreased this row.
- NO schema-version bump (stays v20), NO migration (owner sandbox decision; deferred to
  merge time).

### §2.2 Derived, never persisted (research R3/R7)

| Derived value | Source | Consumers |
|---|---|---|
| effective generator power rate | `rateOverrideValue("generatorPower") ?? gen.powerPerSec` | `powerMadePerSec` → split, labs, drills, used/unused |
| effective drill dig rate | `rateOverrideValue("drillDig") ?? drill.digPerSec` | `settleDrills`, `drillDigPerSec` |
| item view status | `coalResearchViews` (locked / available / researched) | research list UI, prereq copy |
| era-goal state | the `eraGoal` item's view (`researched` = achieved) | era marker UI |

Nothing in this table is stored; flags are the only persisted research state. Allocation
(064 split, 063 floor rule), running counts, prices and stop reasons stay derived exactly as
shipped — they consume the effective rates without knowing research exists (FR-007).

### §2.3 Serialized shape (`src/engine/save/schema.ts`)

`SerializedMineState.power` (`:120-126`) gains:

```ts
researchedIds?: string[];
```

- `parsePower` (`:493-568`) — per-field branch mirroring `parseResearch` (`:436-454`):
  missing / non-array → `[]` + `console.warn`; non-string entries dropped + warn; ids not
  in `miningContent.coalResearch` dropped + warn; duplicates collapse. The malformed-slice
  `seeded()` fallback (`:494-505`) gains `researchedIds: []`. Never throws (Constitution V).
- Serialize (`:714-723`) — the explicit field-by-field map gains
  `researchedIds: [...(state.mine.power.researchedIds ?? [])]` (the 024 lesson: no spread).

## §3. State transitions

Per item, one-way (no un-research path exists this row):

```
locked ──(all prereqIds researched)──▶ available ──(buyCoalResearch, science ≥ cost)──▶ researched
   │                                       │
   └──────── buy rejected, same reference ─┴── buy rejected, same reference ──▶ (unchanged)
```

- `locked`: any `prereqIds` entry unresearched. Buy attempt → reject path 3, nothing
  consumed; the requirement is VISIBLE on screen while locked (FR-005).
- `available`: prereqs met (or none). Buy attempt below cost → reject path 4; at or above
  cost → success: `science` deducts EXACTLY `scienceCost` (Decimal `sub`; affordable at
  equality), the id appends to `researchedIds`.
- `researched`: buy attempts → reject path 2, nothing consumed; the effect reads live from
  the flag (rate items) or the era marker shows achieved (Steelworks).
- Reject paths 1 (unknown id) and 2/3/4 all return the SAME state reference (store
  convention; `buyResearchNode` precedent).
- The purchase interacts with settlement only through derivation: science gained in a
  settle window and science spent in a buy compose in the same state chain — the next settle
  adds to the post-purchase balance; science never goes negative (the affordability check
  gates the deduct; Edge Cases).

## §4. Relationship map

```
content.coalResearch (3 items, R2)
   ├─ researchedIds (power slice flag, §2.1) ── coalResearchViews (§2.2) ──▶ research list UI + era marker
   ├─ rateOverride items ──▶ rateOverrideValue (R3) ──▶ powerMadePerSec ──▶ labPower / drillPower (064 split, ZERO diff)
   │                                              │              └────────▶ settleLabs / powerUsed / powerUnused (ZERO diff)
   │                                              └─▶ settleDrills capacity (unchanged draw) · drillDigPerSec (Dug/s)
   └─ eraGoal item ──▶ view status "researched" ──▶ era-achieved marker (row 066 builds on the flag)

science (064, power slice Decimal) ──▶ buyCoalResearch deduct (FIRST spend sink; FR-011: still no sell/transfer path)
base content rates (2 / 3, mining.ts:1142/1154) ──▶ UNTOUCHED (overrides compose over them; SC-003)
legacy research machinery (research.ts, ResearchScreen.tsx, parseResearch, content.researchNodes) ──▶ ZERO diff (owner answer 1)
do-not-touch list (autoMiner.ts, resolver/stages, shafts/veins/backpacks, migrate.ts) ──▶ ZERO diff (FR-007)
```