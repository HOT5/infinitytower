# Research: Research Trio with the Steelworks Era Goal (MVP Step 4 — coal era)

**Feature**: 065 · **Branch**: `coal-era` · **Date**: 2026-12-23
Phase 0 output of `/speckit-plan`. Every decision below resolves an unknown named in the
spec's Open Questions (all three owner-confirmed 2026-12-23) or grounds the design in code
anchors verified against `coal-era` @ `12a5c8a`. Format per 062/063/064 precedent:
Decision / Rationale / Alternatives considered.

## R1. The research engine extends `src/engine/power.ts` — the power system stays one module

**Decision**: the effective-rate helpers, `buyCoalResearch` and `coalResearchViews` all live
in `src/engine/power.ts`, beside the settle/buy/derive functions they serve.

**Rationale**: (a) the completion flags ride the POWER slice (`mine.power.researchedIds`), so
every read path goes through the slice's read idiom; (b) the slice normalizer `powerSlice`
(`power.ts:271-280`) is module-PRIVATE — a buy path in another file would have to export it
or hand-rebuild the six-field spread (the 024 Decimal-leak trap); (c) the rate overrides
rewrite derivations INSIDE `power.ts` (`powerMadePerSec` `power.ts:110-114`, `settleDrills`
`power.ts:179`, `drillDigPerSec` `power.ts:227-231`) — the seam and its consumers are one
file; (d) 064 research R1 recorded this exact seam: labs, drills and generators all extended
`power.ts`, and this row adds one more consumer family to it.

**Alternatives considered**: a new `src/engine/coal-research.ts` module — rejected: it would
need `powerSlice` exported (widening the module's surface for one consumer) or duplicated
slice reconstruction; research is not a second system here, it is rate inputs + one spend
sink on the existing power slice. Extending the legacy `src/engine/research.ts` — rejected:
owner answer 1 (zero diff to the legacy research machinery; different currency, effect
semantics and id space).

## R2. Content: a new `coalResearch: CoalResearchItemDef[]` array — its own id space, its own validator block

**Decision**: one new authored content array on `MiningContent` (`src/content/mining.ts`),
named `coalResearch`, holding three entries in display order (engine → bit → Steelworks):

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

Authored entries (owner's table, adopted unchanged — Scope decision 8):

```ts
coalResearch: [
  {
    id: "better-engine",
    displayName: "Better engine",
    description: "Each generator makes 3 power.",
    scienceCost: d(200),
    prereqIds: [],
    effect: { kind: "rateOverride", target: "generatorPower", value: d(3) },
  },
  {
    id: "better-drill-bit",
    displayName: "Better drill bit",
    description: "Each drill digs 5 coal per second.",
    scienceCost: d(2000),
    prereqIds: [],
    effect: { kind: "rateOverride", target: "drillDig", value: d(5) },
  },
  {
    id: "steelworks",
    displayName: "Steelworks",
    description: "Ends the coal era.",
    scienceCost: d(40000),
    prereqIds: ["better-engine", "better-drill-bit"],
    effect: { kind: "eraGoal" },
  },
],
```

**Rationale**: owner answer 1 (CONFIRMED) — the trio rides NEW coal-era declarative research
content; the legacy 030 `researchNodes` / `ResearchScreen` / `parseResearch` / `research.ts`
take zero diff. The separate array name (`coalResearch`, not `researchNodes2`) makes the
id-space separation structural: coal-era ids are authored, validated and filtered here and
can never leak into the legacy tree's screens or validators. The effect union is the generic
interpretation seam FR-008 demands: the engine reads `rateOverride` targets generically
(two named targets, validated against the declared set) and `eraGoal` as a marker — adding a
fourth item (or a rebalance of any number) is a data edit, never an engine edit. `description`
doubles as the pre-purchase preview copy (FR-003); the derived current-rate context
("currently 2") is composed by the UI from content reads, not authored twice.

**Alternatives considered**: reusing `ResearchNodeDef` with a currency discriminator — rejected:
entangles two economies in one validated array and one id space (spec Scope decision 1a/d);
the legacy validator's uniqueness/prereq rules would have to branch on item identity. A keyed
`Record<id, def>` — rejected: display order is the owner's table order (an array carries it);
a map would add a sort convention for three entries.

## R3. Effective-rate reads: three derivation points flip base rates; allocation math takes zero diff

**Decision**: research enters the settles as ABSOLUTE rate reads at the points where base
rates are consumed — nowhere else. Two internal helpers in `power.ts` (no new comments —
owner rule):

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

The three consumption points (verified anchors, `power.ts` @ `12a5c8a`):

| Point | Base read today | After 065 |
|---|---|---|
| `powerMadePerSec` (`:113`) | `.mul(gen.powerPerSec)` | `.mul(rateOverrideValue("generatorPower", …) ?? gen.powerPerSec)` |
| `settleDrills` (`:179`) | `.mul(drill.digPerSec)` | `.mul(rateOverrideValue("drillDig", …) ?? drill.digPerSec)` |
| `drillDigPerSec` (`:230`) | `.mul(drill.digPerSec)` | `.mul(rateOverrideValue("drillDig", …) ?? drill.digPerSec)` |

**Rationale**: this is the whole engine diff for effects (owner answer 4 — effects are live
ABSOLUTE overrides read at derivation). Everything downstream composes for free:

- `powerMadePerSec` feeds `labPower`/`drillPower` (`:282-290`) — the 064 split's SUPPLY grows
  when the engine override is researched, so `settleLabs`, `labsRunning`, the floor rule and
  `powerUnusedPerSec` all re-derive honestly with ZERO diff (FR-007).
- `settleDrills` capacity still divides the UNCHANGED 1-power draw (`:176`) — the floor
  rationing math is untouched; only the dug quantity per running drill changes.
- `drillDigPerSec` is the panel's Dug/s readout — it flips with the same read (FR-004's
  coal/s visibility needs no UI change).
- Starvation precedence is preserved by construction: `powerMadePerSec` returns ZERO when
  starved (`:112`) BEFORE any rate read — research never resurrects supply from nothing
  (US1 scenario 5).
- Auto-restart stays derivation: a supply jump re-derives running counts at the same slider
  position next settle; no persisted enable flag (063/064 invariant holds).
- Burn (`settleGenerators` `:55`) and draw (`powerUsedPerSec` `:218-219`) keep reading base
  content — the owner's table does not touch them (owner answer 4).

The inline scan over `content.coalResearch` is O(3) per derivation — invisible; a map is
upgrade-path noise for a three-item ladder (Ponytail rung 1).

**Alternatives considered**: storing effective rates on state — rejected: FR-002 forbids
stored derivations (flags, rates and panel can never disagree only if nothing derived is
persisted). A multiplier/addition effect kind — rejected: the owner's table states absolute
outcomes (spec Assumptions); multipliers would fabricate arithmetic the table does not state.
Editing base content values on purchase — rejected: FR-002 binds base content (2 / 3) as
untouched so an unbought game is byte-identical to shipped behavior (SC-003).

## R4. Purchase semantics: one flat Decimal cost, exact deduction, four ordered reject paths

**Decision**: `buyCoalResearch(state, content, itemId)` in `power.ts`, mirroring
`buyResearchNode`'s reject order (`src/engine/research.ts:52-82`) with the science channel:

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

**Rationale**: owner answer 4 — flat one-time science costs (200 / 2 000 / 40 000), Decimal-
exact deduction, affordable AT equality (`lt` reject — the `buyGenerator` `:145` precedent).
Reject order: unknown id → already researched → prereq unmet → unaffordable; every reject
returns the SAME state reference with nothing consumed (repo-wide convention). The success
path reconstructs the slice through `powerSlice` (R6) so all six fields survive the write —
the buy path is preservation-safe by construction, and `researchedIds` grows by append
(the `buyResearchNode` `:78` precedent). No owned-count, no curve: a one-time item has no
count to exponentiate (spec Scope decision 4).

**Alternatives considered**: a generic `spendScience` primitive — rejected: one sink, no
second caller (Ponytail rung 1). Validating the itemId at the store boundary — rejected:
`buyResearchNode` passes its nodeId straight through and the engine rejects unknown ids; the
engine boundary is the trust boundary here (064's slider clamp existed because a percent has
a range to clamp into; an id either resolves or does not).

## R5. Prereq gating: data + membership check; requirement copy visible; no cycle machinery

**Decision**: Steelworks' gate is its `prereqIds` (R2 data) checked by the membership test in
R4. The screen shows the requirement while gated: for a `locked` item, the UI lists the
missing prereqs by `displayName` (from `coalResearchViews`, R7). No cycle detection is added.

**Rationale**: owner answer 3 (CONFIRMED) — prereq ids as data, requirement visible on
screen, the two rate items ungated (the cost ladder self-orders them: 200 ≪ 2 000). The
validator checks prereq ids resolve within `coalResearch` and no item lists itself
(`mining.ts:1548-1553` precedent) but does NOT run a cycle check: three authored items in a
declared linear ladder cannot cycle, and FR-008's validation list (unique ids, positive costs,
valid effect targets, exactly one era-goal item) does not ask for one — the legacy graph walk
(`mining.ts:1596-1612`) exists for a growing tree, not this one (Ponytail rung 1; upgrade
path: if a future row authors branches/cycles, port the 030 walk then).

**Alternatives considered**: cost-based implicit ordering (Steelworks merely expensive) —
rejected: owner answer 3 confirms the explicit gate; ungated Steelworks allows the degenerate
era-skip the spec calls out (Scope decision 5). A hardcoded "two items researched" check —
rejected: that is engine logic owning authored content (Principle II violation).

## R6. State: `researchedIds?: string[]` on the power slice; seeded on every runtime path; TWO named fixture-shape adaptations

**Decision**: `PowerState` (`src/engine/model.ts:153-161`) gains `researchedIds?: string[]`
(optional, like `drillCount`/`science`). Following FR-006 and the 062/063/064 invariant —
seeded on EVERY runtime path:

- `src/engine/state.ts:98-104` fresh seed gains `researchedIds: []`.
- `parsePower` (`src/engine/save/schema.ts:493-568`) gains a per-field branch mirroring
  `parseResearch` (`:436-454`): non-array / missing → `[]` + `console.warn`; non-string
  entries dropped + warn; ids not in `miningContent.coalResearch` dropped + warn
  (the `:444-446` precedent — a bad field must not wipe the save); duplicates collapse.
  `parsePower` already closes over `miningContent` (like `parseResearch`), so no signature
  change. The `seeded()` malformed-slice fallback (`:494-505`) gains `researchedIds: []` too.
- Serialize (`schema.ts:714-723`) adds the field to the EXPLICIT map:
  `researchedIds: [...(state.mine.power.researchedIds ?? [])]` (the 024 lesson — a spread
  would leak; this slice has no Decimal fields, so a plain array copy is the whole rule).
- The `powerSlice` normalizer (`power.ts:271-280`) gains
  `researchedIds: slice?.researchedIds ?? []`.

NO schema-version bump (stays v20), NO migration (owner sandbox decision; deferred to merge
time). The flags are bounded identity strings — the R9 bounded-native precedent applies, not
the Decimal rule (FR-009).

**Named fixture-shape consequence (the stale-test audit's honest edge)**: two suites assert
the fresh seed's power-slice key list exactly — `tests/unit/mining/drills.test.ts:343` and
`tests/unit/mining/labs.test.ts:521-527` (`Object.keys(…mine.power…).sort()` equals the five
064-era keys). Seeding `researchedIds` per FR-006 makes both lists six keys: each assertion
gains ONE named one-line adaptation (append `"researchedIds"` to the expected sorted list) —
the same class 064 named for `drills.test.ts:343` when it seeded three new fields (064 plan
§Implementation Notes 3). Every BEHAVIORAL assertion in `drills.test.ts`, `labs.test.ts`,
`power.test.ts` and `PowerPanel.test.tsx` passes UNMODIFIED at the default `[]` flags: the
default reproduces base rates exactly (R3's `??` fallbacks), no allocation/reason/price
outcome moves, and no other suite reads the slice's key shape (verified: the only
`mine.power` readers are those three suites + the smoke test's single `generatorCount` read
at `tests/smoke/app.test.tsx:214`).

**Alternatives considered**: NOT seeding `researchedIds` in the fresh state (reads fall back
to `?? []`, key lists stay five, suites pass literally untouched) — rejected: FR-006 binds
"seeded on every runtime path" (the 062/063/064 invariant exists so live state never carries
`undefined` into a slice field), and omitting the seed would make the fresh shape and the
serialize shape asymmetric (serialize always writes the field). The named adaptation is
fixture shape, not behavior — 064 set the precedent for exactly this.

## R7. Era-goal + preview state: one derived views helper; nothing new persisted

**Decision**: `coalResearchViews(state, content)` in `power.ts` mirrors the 030 `NodeView`
shape (`src/engine/research.ts:136-169`) minus the level fields:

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

The ERA-GOAL state is DERIVED from this helper: the single `eraGoal` item's view — `locked`
(gate visible), `available` (buyable), `researched` = ACHIEVED (the marker flip). Nothing
era-specific is persisted beyond the flags (FR-002/key entities: era-goal state derived,
never stored); no separate "era achieved" field exists.

**Rationale**: the UI computes no gameplay (PowerPanel's standing rule — every number comes
from engine helpers); the views helper gives the screen researched/locked/available + the
missing prereq names in one pure read, authored order = display order. The preview's
current-rate context needs no helper: for an UNresearched rate-override item the current rate
IS the base content value (`content.generators[0].powerPerSec` = 2,
`content.drills[0].digPerSec` = 3 — direct content reads, the idiom PowerPanel already uses
at `:42-44`); after purchase the row shows the researched state instead of "currently".

**Alternatives considered**: a dedicated `eraGoalState()` helper — rejected: derivable from
the views array (find the `eraGoal` item); one function serves both the list and the marker
(Ponytail rung 1; add it if a later screen needs the era state without the list). Storing an
`eraAchieved: boolean` — rejected: redundant with the flag; two sources of truth can
disagree.

## R8. UI: the research list is a new coal-era surface beside the power strip; pixels are the gate's call

**Decision**: the trio renders as a new component — `src/ui/components/CoalResearchPanel.tsx`
(working name) mounted on MineScreen beside `PowerPanel` (`src/ui/screens/MineScreen.tsx:187`)
— OR inside the strip, at the `/frontend-design` gate's discretion (FR-013; the gate runs
before ANY UI edit at implement). The plan fixes the INFORMATION CONTENT, not the pixels:

- All three items visible from game start, authored order (Constitution XIII — the goal is
  never buried; US3: Steelworks "sits at the end of the research list" from the start).
- Per item: `displayName`, authored `description` (the preview copy), the derived
  current-rate context for rate items ("… — currently 2" / "currently 3" per the target's
  base content value while unresearched), the science cost, and the buy control — disabled
  below cost (affordable AT equality), aria-label pattern `Research <displayName> for
  <cost> science` (verified non-colliding with `Buy a generator/drill/lab …` and the smoke
  test's `/Buy a generator/i`).
- Gated Steelworks: the requirement text states the missing prereqs by display name
  (`coalResearchViews`' `missingPrereqIds`) — visible, never a silent disable (FR-005).
- Researched items show the researched state; Steelworks researched flips the era-goal
  marker to achieved with copy that does NOT promise row 066's presentation (no village, no
  next-era preview wording — FR-014/Scope boundary).
- The science balance the costs read against is already displayed (PowerPanel's Science
  cell, `PowerPanel.tsx:157-160`); the panel may echo it — the gate decides.
- Post-purchase visibility (FR-004) needs NO new readouts: Made/s, Dug/s and the allocation
  cells already read the effective helpers (R3) and flip on their own.
- Combat-gate hygiene: the new copy ("Better engine", "Better drill bit", "Steelworks",
  "researched", "Ends the coal era", "Coal era complete") contains no token from the smoke
  regex `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22`) — note it bans `skill` too; the
  copy must not grow one.

**Rationale**: owner answer 1 places the trio on the power loop's surface, and the legacy
`ResearchScreen` (nav pill "research", `App.tsx:25/347`) takes zero diff — so the trio
cannot ride that screen. MineScreen already owns the power strip; a sibling component keeps
the legacy screen's id space and the new surface's styling independent (the gate's call).

**Alternatives considered**: extending PowerPanel's strip rows — viable (the gate may choose
it); the plan names a separate component because the strip is already five rows dense and the
research list has per-item preview copy the strip's stat cells do not carry. Adding the trio
to `ResearchScreen` behind a branch — rejected: zero-diff binding (owner answer 1).

## R9. Test strategy: one new engine suite, additive validator/UI/save cases, the two named key-list adaptations

**Decision** (CI-only per owner policy — the suite never runs locally):

- NEW `tests/unit/mining/coal-research.test.ts` — the engine contract (contracts/
  research-engine.md §6): exact deduction at equality for all three costs; the four reject
  paths (unknown id, already-researched, gated Steelworks even with 40 000+, unaffordable)
  each same-reference + science untouched; effective-rate propagation (powerMadePerSec
  2×N → 3×N; settleDrills digs at 5; drillDigPerSec reads 5 × running) with allocation,
  running counts, prices and reasons UNCHANGED by the bit purchase; the engine purchase's
  supply jump restarting a stopped drill at the 0% default (auto-restart by construction);
  starved interaction (Made/s stays 0); save round-trip (flags survive serialize →
  deserialize; missing field → `[]` + warn; unknown id dropped; non-string entries dropped;
  non-array → `[]`); science isolation (no inventory channel, no sell path reaches it);
  determinism (`state.rng` byte-identical across purchases); views helper statuses.
- ADDITIVE `tests/unit/content/mining-content.test.ts` — validator branches for the new
  array: duplicate id, non-kebab id, non-positive cost, unresolvable prereq, self-prereq,
  invalid rate target, zero/two era-goal items.
- ADDITIVE UI cases — `tests/unit/ui/CoalResearchPanel.test.tsx` (or inside
  `PowerPanel.test.tsx` if the gate folds the list into the strip): preview text present
  before purchase, disabled below cost, prereq text while gated, researched state +
  era-marker flip after purchase, label uniqueness against the existing buy labels.
- The TWO named one-line adaptations: `drills.test.ts:343` and `labs.test.ts:521-527` key
  lists gain `"researchedIds"` (R6 — fixture shape, not behavior).
- Audited, expected green UNMODIFIED: `power.test.ts`, `fuel-bound-sell.test.ts`,
  `autoMiner.test.ts`, the economy suites, `research.test.ts`, `ResearchScreen.test.tsx`,
  `research-gating.test.tsx` (the legacy suites are NOT re-pointed — zero diff to their
  subject files), `save.storage.test.ts`, the migration suites, the smoke test (combat gate
  + five nav entries + `generatorCount` read).

**Rationale**: mirrors 064's R9 shape (one new engine suite + additive cases + the named
adaptation) and the checklist's stale-test audit expectation. The default-`[]` regression
contract (SC-003) is proven by the audited suites passing unmodified minus the two key lists.

**Alternatives considered**: extending `labs.test.ts`/`drills.test.ts` with research cases —
rejected: research is its own contract surface; a fourth suite keeps each row's tests
row-identified (the repo's one-suite-per-system convention).