# Contract: Coal-Era Research Content (`src/content/mining.ts` — the `coalResearch` array)

**Feature**: 065 · **Branch**: `coal-era` · **Binding for the implement step.**
Decisions: [research.md](../research.md) R2/R5; entities: [data-model.md](../data-model.md) §1.
Anchors verified against `coal-era` @ `12a5c8a`.

## §1. Type contract

```ts
export type CoalResearchRateTarget = "generatorPower" | "drillDig";

export type CoalResearchEffect =
  | { kind: "rateOverride"; target: CoalResearchRateTarget; value: Decimal }
  | { kind: "eraGoal" };

export interface CoalResearchItemDef {
  id: string;
  displayName: string;
  description: string;
  scienceCost: Decimal;
  prereqIds: string[];
  effect: CoalResearchEffect;
}
```

`MiningContent` gains `coalResearch: CoalResearchItemDef[];` (after `labs`, `mining.ts:473`).
The type is exported from `mining.ts` like every other def; the `src/content/index.ts` barrel
re-exports `MiningContent` already, so no barrel change is needed unless the UI imports the
item type directly (structural typing makes that unnecessary for the panel).

## §2. Authored entries (the owner's table — adopted unchanged, Scope decision 8)

Array order = display order. Ids are the coal-era id space; they never appear in
`content.researchNodes` and vice versa (FR-007 id-space separation).

| id | displayName | description (preview copy) | scienceCost | prereqIds | effect |
|---|---|---|---|---|---|
| `better-engine` | Better engine | Each generator makes 3 power. | `d(200)` | `[]` | `{ kind: "rateOverride", target: "generatorPower", value: d(3) }` |
| `better-drill-bit` | Better drill bit | Each drill digs 5 coal per second. | `d(2000)` | `[]` | `{ kind: "rateOverride", target: "drillDig", value: d(5) }` |
| `steelworks` | Steelworks | Ends the coal era. | `d(40000)` | `["better-engine", "better-drill-bit"]` | `{ kind: "eraGoal" }` |

Copy rules: never "blast furnace" anywhere on this branch (owner decision 2026-12-23 — the
roadmap's "Blast furnace" table row is renamed Steelworks; the Furnace screen keeps its
name); no token from the smoke regex `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22` —
note it bans `skill` as well as HP/attack/defence/enemy/tower/floor/zone/dao/spirit stones);
the era-goal copy must not promise row 066's presentation (no village, no next-era wording).

## §3. Validator contract (`validateMiningContent` — additive block after the labs block, `mining.ts:1673-1692`)

Each violation pushes one problem string (existing message style); load-time validation
behaves as shipped (`mining.ts:1723-1729` — throw in dev, console.error otherwise):

1. `coalResearch` contains ≥ 1 entry.
2. Every `id` matches `/^[a-z][a-z0-9-]*$/` and is unique within the array.
3. Every `scienceCost` is `> 0`; every `rateOverride.value` is `> 0`.
4. Every `rateOverride.target` ∈ `{"generatorPower", "drillDig"}`.
5. Every `prereqIds` entry resolves to a declared `coalResearch` id; no item lists itself.
6. Exactly ONE item carries `effect.kind === "eraGoal"`.

NOT validated (deliberate, research R5): prereq cycles (three authored linear-ladder items
cannot cycle; FR-008's list does not ask), `displayName`/`description` non-emptiness beyond
the authored review, cost ordering between items (the ladder is authored, not enforced).

The legacy `researchNodes` block (`mining.ts:1536-1612`) takes ZERO diff.

## §4. Additive test cases (`tests/unit/content/mining-content.test.ts`)

One case per §3 branch (mutated-content clones, the existing suite's idiom): duplicate id;
non-kebab id; `scienceCost` ≤ 0; `rateOverride.value` ≤ 0; unknown target; unresolvable
prereq; self-prereq; zero era-goal items; two era-goal items; empty array. The authored
content itself stays valid (the suite's existing whole-content green case covers it).