# Contract: Coal-Era Research Engine (`src/engine/power.ts` — effective rates, purchase, views)

**Feature**: 065 · **Branch**: `coal-era` · **Binding for the implement step.**
Decisions: [research.md](../research.md) R1/R3/R4/R6/R7/R9; state: [data-model.md](../data-model.md) §2.
Anchors verified against `coal-era` @ `12a5c8a`. The 062/063/064 contracts stay binding for
their surfaces; this contract amends `powerMadePerSec` / `settleDrills` / `drillDigPerSec`
rate reads ONLY where §2 says so.

## §1. Module placement (research R1)

Everything research-side lives in `src/engine/power.ts`: the flags reader, the rate-override
reader, the three derivation amendments, `buyCoalResearch`, `coalResearchViews` +
`CoalResearchView`. No new engine module, no export of the private `powerSlice` normalizer,
no edit to `src/engine/research.ts` (legacy, zero diff). Pure and clock-free throughout
(Constitution IV): no `Math.random()`, no `Date.now()`, no I/O; `state.rng` is never touched.

## §2. Effective-rate derivation (research R3; FR-002/FR-007)

Two internal helpers (module-private; the UI never calls them):

```ts
function researchedCoalIds(state: MiningState): string[] {
  return state.mine.power?.researchedIds ?? [];
}

function rateOverrideValue(
  target: CoalResearchRateTarget,
  state: MiningState,
  content: MiningContent,
): Decimal | null {
  const ids = researchedCoalIds(state);
  for (const item of content.coalResearch) {
    if (item.effect.kind !== "rateOverride") continue;
    if (item.effect.target !== target) continue;
    if (ids.includes(item.id)) return item.effect.value;
  }
  return null;
}
```

The ONLY amended reads in the file (three one-line changes):

| Function (anchor) | Base read | Amended read |
|---|---|---|
| `powerMadePerSec` (`power.ts:113`) | `.mul(gen.powerPerSec)` | `.mul(rateOverrideValue("generatorPower", state, content) ?? gen.powerPerSec)` |
| `settleDrills` (`power.ts:179`) | `.mul(drill.digPerSec)` | `.mul(rateOverrideValue("drillDig", state, content) ?? drill.digPerSec)` |
| `drillDigPerSec` (`power.ts:230`) | `.mul(drill.digPerSec)` | `.mul(rateOverrideValue("drillDig", state, content) ?? drill.digPerSec)` |

Unamended and load-bearing (the do-not-diff list for this row):

- `settleGenerators` (`:46-67`) — burn stays base (1 coal/s).
- `drill.powerDrawPerSec` everywhere — capacity math (`:176`, `:196`) and `powerUsedPerSec`
  (`:218`) divide/multiply the UNCHANGED draw.
- `settleLabs` / `labsRunning` / `labStopReason` / `labSciencePerSec` (`:292-340`) — zero
  diff; they consume `labPower` → `powerMadePerSec`, which now carries the effective rate.
- `labPower` / `drillPower` split, the per-side floor rule, purchase order, reason
  taxonomies, `powerUnusedPerSec` — zero diff (FR-007; SC-003).
- Starvation precedence: `powerMadePerSec`'s starved check (`:112`) stays BEFORE the rate
  read — starved wins over any override (US1 scenario 5).
- `generatorBurnPerSec`, price curves, `buyGenerator`/`buyDrill`/`buyLab`,
  `setLabSharePercent` — zero diff.

Default-`[]` identity: with `researchedIds` empty (or absent), every `??` fallback returns
the base value — the shipped behavior is reproduced EXACTLY (SC-003).

## §3. `buyCoalResearch(state, content, itemId): MiningState` (research R4; FR-001/FR-005)

```ts
export function buyCoalResearch(
  state: MiningState,
  content: MiningContent,
  itemId: string,
): MiningState {
  const item = content.coalResearch.find((r) => r.id === itemId);
  if (!item) return state;
  const slice = powerSlice(state, content);
  if (slice.researchedIds.includes(itemId)) return state;
  if (item.prereqIds.some((prereq) => !slice.researchedIds.includes(prereq))) return state;
  if (slice.science.lt(item.scienceCost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      power: {
        ...slice,
        science: slice.science.sub(item.scienceCost),
        researchedIds: [...slice.researchedIds, itemId],
      },
    },
  };
}
```

Binding semantics:

- Reject order: 1) unknown id → 2) already researched → 3) any prereq unresearched →
  4) `science.lt(cost)`. Every reject returns the SAME state reference, nothing consumed
  (repo-wide convention; `buyResearchNode` `research.ts:52-82` precedent).
- Affordable AT equality (`lt`, not `lte`) — the `buyGenerator` `:145` precedent; Decimal
  comparison, no float drift (Constitution III; Edge Cases).
- Success deducts EXACTLY `scienceCost` and appends the id; the slice reconstructs through
  `powerSlice` so all six fields survive (preservation-safe by construction).
- Science is the ONLY channel read or written (FR-011): no inventory, credits or coal
  contact; science never goes negative.
- No RNG consumption — `state.rng` byte-identical across any purchase sequence.

## §4. `powerSlice` normalizer + `CoalResearchView` (research R6/R7)

The private `powerSlice` (`power.ts:271-280`) gains one field:
`researchedIds: slice?.researchedIds ?? []`. Its return type stays `Required<PowerState>`
(the interface's new optional field makes this automatic).

```ts
export interface CoalResearchView {
  item: CoalResearchItemDef;
  status: "researched" | "available" | "locked";
  missingPrereqIds: string[];
}

export function coalResearchViews(state: MiningState, content: MiningContent): CoalResearchView[] {
  const ids = researchedCoalIds(state);
  return content.coalResearch.map((item): CoalResearchView => {
    if (ids.includes(item.id)) {
      return { item, status: "researched", missingPrereqIds: [] };
    }
    const missingPrereqIds = item.prereqIds.filter((id) => !ids.includes(id));
    return { item, status: missingPrereqIds.length > 0 ? "locked" : "available", missingPrereqIds };
  });
}
```

Authored order = display order; the ERA-GOAL state is the `eraGoal` item's view
(`researched` = achieved). The UI composes the preview's current-rate context from content
reads (`content.generators[0].powerPerSec`, `content.drills[0].digPerSec`) — no engine
helper exposes base rates; the UI already reads content directly (`PowerPanel.tsx:42-44`).

## §5. Store wiring (`src/state/store.ts`)

- Action union (`:87-90` area) gains `| { type: "buyCoalResearch"; itemId: string }`.
- Reducer case gains `case "buyCoalResearch": return buyCoalResearch(state, content, action.itemId);`
  (beside the `buyGenerator`/`buyDrill`/`buyLab` cases, `:522-530`).
- The itemId crosses the trust boundary as a raw string — the engine's unknown-id reject IS
  the boundary check (`buyResearchNode` precedent, `:568-569`); no store-side clamp.
- The tick chain (`:499-501`) is UNTOUCHED: research settles nothing; effects ride the
  existing generators → drills → labs fan-out through §2's derivation reads.

## §6. Fresh seed (`src/engine/state.ts:98-104`)

The seeded `power` slice gains `researchedIds: []`. Every runtime path seeds it (FR-006):
fresh state, `parsePower`, and the serialize map (§7) — the 062/063/064 invariant.

## §7. Save-slice contract (`src/engine/save/schema.ts`; FR-006/SC-004)

- `SerializedMineState.power` (`:120-126`) gains `researchedIds?: string[]`.
- `parsePower` (`:493-568`) — per-field branch after `labSharePercent`, mirroring
  `parseResearch` (`:436-454`): non-array/missing → `[]` + warn; non-string entries dropped
  + warn; ids not in `miningContent.coalResearch` dropped + warn
  (`save: mine.power.researchedIds unknown item "<id>"; dropped` style); duplicates collapse.
  The `seeded()` fallback (`:494-505`) gains `researchedIds: []`. Never throws.
- Serialize (`:714-723`) — the explicit map gains
  `researchedIds: [...(state.mine.power.researchedIds ?? [])]` (the 024 lesson: no spread).
- NO `CURRENT_SAVE_VERSION` bump (stays 20), NO `migrate.ts` change (owner sandbox
  decision; migration deferred to merge time).

## §8. Determinism & test contract (`tests/unit/mining/coal-research.test.ts` — NEW; CI-only)

Seeded engine runs only (no browser); elapsed supplied by the caller; content is
`miningContent`. Required cases (spec US1/US2/US3 + Edge Cases):

1. Exact deduction at equality: 200 / 2 000 / 40 000 science on the nose each deduct
   exactly and leave 0; below cost → reject, untouched.
2. Reject paths: unknown id; re-purchase of a researched item; Steelworks with a prereq
   missing even at 40 000+ science; each returns the same reference with science unchanged.
3. Rate propagation: Better engine → `powerMadePerSec` = 3 × count (2 fueled generators:
   4 → 6); settle window restarts a supply-stopped drill at the 0% slider default
   (auto-restart by construction); coal/s reflects base dig × running until the bit is
   bought. Better drill bit → `drillDigPerSec` = 5 × running while `drillsRunning`, the
   allocation and the stopped counts are UNCHANGED by the purchase itself.
4. Starved interaction: starved + researched → `powerMadePerSec` stays 0; the starved
   reason persists until fuel returns.
5. Views: statuses + `missingPrereqIds` for all three items across the ladder states;
   the era-goal item reads `researched` only after purchase.
6. Save round-trip: flags survive serialize → deserialize; missing field → `[]` + warn;
   unknown id dropped + warn; non-string entries dropped; non-array → `[]` + warn;
   `loadGame` never throws.
7. Isolation: no inventory/credits/coal channel moves on any purchase (science-only sink);
   `state.rng` byte-identical across the full ladder; sites/veins/robots untouched.
8. Default identity (SC-003 lock): with flags `[]`, `powerMadePerSec`, `settleDrills`
   output and `drillDigPerSec` equal the base-rate values byte-for-byte.

Additive suites: `tests/unit/content/mining-content.test.ts` (research-content §4);
UI cases (research R8/R9 — the gate's placement decides the file); the TWO named key-list
adaptations `drills.test.ts:343` + `labs.test.ts:521-527` (research R6 — append
`"researchedIds"` to the expected sorted lists; nothing else in either suite is edited).