# Contract: Village & Era-End Content (`src/content/mining.ts` — `villageMilestones` + `eraEndPreview`)

**Feature**: 066 · **Branch**: `coal-era` · **Binding for the implement step.**
Decisions: [research.md](../research.md) R2/R8; entities: [data-model.md](../data-model.md) §1.
Anchors verified against `coal-era` @ `1a6de73`.

## §1. Type contract

```ts
export interface VillageMilestoneDef {
  totalPowerThreshold: Decimal;
  houses: number;
}

export interface EraEndPreviewDef {
  eraName: string;
  teaserLine: string;
  previewLines: string[];
}
```

`MiningContent` gains (after `coalResearch`, `mining.ts:489`):

```ts
  villageMilestones: VillageMilestoneDef[];
  eraEndPreview: EraEndPreviewDef;
```

Both types are exported from `mining.ts` like every other def; the `src/content/index.ts`
barrel re-exports `MiningContent` already, so no barrel change is needed unless the UI
imports a def type directly (structural typing makes that unnecessary for the panel).

`eraEndPreview` is a SINGLE object, not an array: the spec's "exactly one era-end preview
entry" (FR-008) is enforced at the type level — the field cannot hold two previews — so no
count-validation branch exists (research R2). Milestone entries carry NO `id`: nothing
cross-references them; the array index is the display key.

## §2. Authored entries (owner's numbers adopted unchanged — Scope decisions 1/8)

```ts
  villageMilestones: [
    { totalPowerThreshold: d(25), houses: 1 },
    { totalPowerThreshold: d(50), houses: 1 },
    { totalPowerThreshold: d(100), houses: 1 },
  ],
  eraEndPreview: {
    eraName: "Industry",
    teaserLine: "Opens the Industry era — better equipment, deeper shafts, new resources.",
    previewLines: [
      "Steelworks lets you make better equipment, which lets you dig deeper and discover new resources.",
    ],
  },
```

Array order = ascending threshold = display order. One house per milestone (three total,
fully lit at 100) is the minimal authored default; the `/frontend-design` gate may enlarge
the groups — a content/visual decision, never an engine change (Scope decision 8).

Copy rules (binding):

- NEVER "blast furnace" anywhere on this branch (owner decision 2026-12-23) — the preview
  names **Steelworks**; the Furnace screen keeps its name.
- No token from the smoke regex `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22` — bans
  `HP`, `attack`, `defen[cs]e`, `enemy`, `enemies`, `skill`, `dao`, `spirit stones?`,
  `tower`, `floor`, `zone` as whole words): the audited strings above match none; the gate's
  re-wordings must not grow one.
- No "next era" phrasing inside `.coal-research` markup — the 065 negative scope assertions
  (`CoalResearchPanel.test.tsx:125-126`) stay meaningful; the new copy renders OUTSIDE the
  panel regardless (research R5).
- The teaser and the preview body are independently authored — the gate re-words each
  without coupling the other surface.
- UI chrome copy (headings like "Village", progress labels, the fully-lit line) follows the
  existing panels' inline-literal idiom (`CoalResearchPanel.tsx`, `PowerPanel.tsx`) — only
  the spec-fixed data (thresholds, houses, era name, teaser, preview lines) is content;
  chrome copy still passes the combat gate.

## §3. Validator contract (`validateMiningContent` — additive block after the coalResearch block, `mining.ts:1768`)

Each violation pushes one problem string (existing message style; indexed by array position):

1. `villageMilestones` contains ≥ 1 entry.
2. Every `totalPowerThreshold` is `> 0` (`lte(0)` rejects).
3. Every threshold after the first is strictly greater than the previous one (`gt` — Decimal
   comparison, "strictly ascending").
4. Every `houses` is a `Number.isInteger` ≥ 1 (the bounded-native precedent — the same
   check style as `tuning.starterGenerators`, `mining.ts:1779-1781`).
5. `eraEndPreview.eraName` is non-empty; `eraEndPreview.teaserLine` is non-empty.
6. `eraEndPreview.previewLines` contains ≥ 1 line and no empty line.

NO branch for a preview count (the single-object field enforces "exactly one" — §1). The
legacy `researchNodes` block (`mining.ts:1536-1612`) and the coalResearch block
(`:1736-1768`) take ZERO diff. Load-time behaviour unchanged: throw in dev,
`console.error` otherwise (`mining.ts:1800-1804`); the engine's defensive reads return the
same-reference no-op on invalid content per the repo convention.

## §4. Additive test cases (`tests/unit/content/mining-content.test.ts`)

One case per §3 branch (mutated-content clones, the existing suite's idiom): empty
`villageMilestones`; `totalPowerThreshold` ≤ 0; a non-ascending pair (equal and reversed);
`houses` = 0; non-integer `houses`; empty `eraName`; empty `teaserLine`; empty
`previewLines`; an empty line inside `previewLines`. The authored content itself stays
valid (the suite's existing whole-content green case covers it). NO edit to any existing
case — additive only.