# Research: Village & Era End (MVP Step 5 — coal era)

**Feature**: 066 · **Branch**: `coal-era` · **Date**: 2026-12-23
Phase 0 output of `/speckit-plan`. No spec Open Questions existed (NO QUESTIONS RULE — the
spec's four flagged choices were adopted by the coordinator 2026-12-23 and are treated as
binding; each was verified against the shipped code below and none proved wrong). Every
decision grounds the design in code anchors verified against `coal-era` @ `1a6de73` (the
spec commit; the code is identical to `45a48a2`, the 065 merge). Format per 062–065
precedent: Decision / Rationale / Alternatives considered.

## R1. The derivations extend `src/engine/power.ts` — the power system stays one module

**Decision**: `totalPowerCapacity` (module-private), `villageView` + its view types
(exported) all live in `src/engine/power.ts`, beside the helpers they compose. `powerMadePerSec`
delegates to the shared capacity read (R7). No new engine module.

**Rationale**: (a) the derivation's inputs ride the POWER slice and 065's private seams —
`generatorCount` (`power.ts:28-30`) and `rateOverrideValue("generatorPower", …)`
(`power.ts:395-407`) are module-PRIVATE; any other file would need them exported (widening
the surface for one consumer) or would duplicate the override scan; (b) 065 research R1
recorded this exact seam — "labs, drills and generators all extended `power.ts`, and this row
adds one more consumer family to it" — the village is the next consumer family on the same
slice; (c) the spec's FR-007 reads "pure derived helpers beside the power engine" — helpers
beside the settle/buy/derive functions they serve, the 062–065 home.

**Alternatives considered**: a new `src/engine/village.ts` — rejected: it cannot read the
effective rate without exporting `rateOverrideValue`/`generatorCount` (the 065 contract
explicitly kept `powerSlice` private for this reason) or re-deriving the override scan (a
second copy of the same loop that can drift). A UI-side derivation (component computes
capacity inline) — rejected: the standing rule since 062 is that the UI computes no gameplay
— every number comes from engine helpers (`PowerPanel.tsx` header; `CoalResearchPanel` reads
`coalResearchViews`) — and a component-local derivation is not engine-testable (FR-010's
seeded boundary runs would have to go through the DOM).

## R2. Content: `villageMilestones` array + a single `eraEndPreview` entry

**Decision**: two new authored fields on `MiningContent` (`src/content/mining.ts`):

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

`villageMilestones: VillageMilestoneDef[]` — ordered ascending = display order (25/50/100,
one house each per Scope decision 8; the gate may author larger groups — a content/visual
decision, never an engine change). `eraEndPreview: EraEndPreviewDef` — a SINGLE object, not
an array: the spec's "exactly one era-end preview entry" validation (FR-008) is enforced at
the TYPE level (the field cannot hold two previews), so the validator checks the entry's
fields instead of a count (R8). `teaserLine` is the from-frame-one one-liner (FR-003);
`previewLines` is the era-end preview body (FR-004) — two distinct copy requirements at two
distinct moments, each authored.

**Rationale**: Principle II — thresholds, houses, the era name and the preview copy are data;
re-tuning a threshold or re-wording the preview is a data edit, never an engine edit. The
milestone entries carry no `id`: nothing cross-references them (no prereqs, no save flags),
so an id space + kebab validator would be machinery for a constraint that does not exist
(Ponytail rung 1); the array index is the display key. `houses` is a bounded native integer
(the R9 identity/count precedent, FR-009) — not a quantity.

**Alternatives considered**: `eraEndPreviews: EraEndPreviewDef[]` + a count-===-1 validator
branch (the 065 eraGoal-item pattern) — rejected: one next era exists on this branch ("add
one era at a time", owner roadmap) and the single field makes the count structurally true;
an array + runtime check adds a branch and a test case to enforce what the type already
enforces. A UI-composed teaser (`Opens the ${eraName} era`) — rejected: FR-003 requires a
teaser OF WHAT IT OPENS (better equipment, deeper shafts, new resources), which is authored
copy, not a template; composing it in the UI would put player-facing wording outside the
content file the gate edits. Sharing one copy field between teaser and preview (teaser =
previewLines[0]) — rejected: couples the two surfaces' wording; the goal line's teaser and
the era-end body read differently in context and the gate re-words them independently.

## R3. Milestone derivation: capacity vs thresholds, `≥` at equality, cumulative and monotone

**Decision**: the capacity read and the lighting rule:

```ts
function totalPowerCapacity(state: MiningState, content: MiningContent): Decimal {
  const gen = theGenerator(content);
  if (!gen) return ZERO;
  return d(generatorCount(state, content)).mul(
    rateOverrideValue("generatorPower", state, content) ?? gen.powerPerSec,
  );
}
```

A milestone is lit when `!totalPower.lt(milestone.totalPowerThreshold)` — Decimal `≥`,
lighting AT equality (the purchase-affordability precedent, `buyGenerator` `power.ts:147`).
`litHouses` accumulates across reached milestones; `nextThreshold` is the first unlit
milestone's threshold (null when fully lit). The derivation reads STATE ONLY — it never calls
`powerMadePerSec` (the flow), so starvation cannot darken the village and the 064 slider
cannot move a house (Scope decision 1's whole point; monotonicity holds because
`generatorCount` is purchase-only — no sell-generator action exists in the store union
`store.ts:76-105` — and the rate override only improves, `buyCoalResearch` appends).

**Boundary reachability (recorded for the test contract)**: capacity is `count × {2, 3}` at
integer counts, so capacity 25 is unreachable at the authored rates — equality at 25 is
proven by a mutated-content case (threshold cloned to a reachable capacity) plus the
reachable pairs (24 dark / 26 lit at base; 24 dark / 27 lit with Better engine); thresholds
50 (25 × 2) and 100 (50 × 2) ARE reachable at equality at the base rate, and 99 (33 × 3) is
reachable below 100 with the override. The `!lt` comparison is threshold-generic, so the
reachable-equality cases prove the `≥` semantics for the odd-25 boundary too.

**Alternatives considered**: reading `powerMadePerSec` (the flow) — rejected by the spec's
binding Scope decision 1 (flicker on starvation; would need a persisted ratchet, against
FR-006). A persisted lit-house counter — rejected: FR-006 forbids new state, and monotone
capacity makes the ratchet redundant. Comparing with `gt` (strict) — rejected: the spec's
Edge Cases bind lighting AT equality (the repo-wide affordability precedent).

## R4. Goal presentation + era end: no new engine helper — the UI composes 065's pure reads

**Decision**: the era-level goal presentation and the era-end state add ZERO engine code.
The UI derives them from existing pure reads: the era-goal item via
`coalResearchViews(state, content).find((view) => view.item.effect.kind === "eraGoal")`
(the item is found by its effect kind — no hardcoded id, Principle II), its
`status === "researched"` as the achieved flip, the science balance
(`state.mine.power?.science ?? ZERO`), the cost from the item's `scienceCost`, and the
preview copy from `content.eraEndPreview`.

**Rationale**: 065 research R7 already rejected a dedicated `eraGoalState()` helper — the
era state is derivable from the views array, and one function serves both the list and the
marker. The 066 presentation is the same composition CoalResearchPanel already performs
(`item.effect.kind === "eraGoal"`, `science.lt(item.scienceCost)`, `CoalResearchPanel.tsx:24-25`)
plus content reads the panel does not yet carry. The village derivation (R1/R3) is real
computation (capacity × thresholds, cumulative lighting) and earns an engine helper; the
goal/era-end derivation is a find + a status check + a content read and does not.

**Alternatives considered**: an exported `eraGoalView(state, content)` engine helper —
rejected: a third copy of the same find (the views helper, the panel and the presentation
would each re-derive it); add it only if a future consumer needs the era state without the
list (065 R7's upgrade path, still not reached). Folding the goal state into `VillageView`
— rejected: couples the village surface to the research surface's data; the two information
blocks stay independently composable (and the gate may split the component — R5).

## R5. UI: one new sibling component on the Mine screen's bottom zone; pixels are the gate's call

**Decision**: one new component — `src/ui/components/VillagePanel.tsx` (working name; the
gate decides the final name, composition and pixels) — mounted in the Mine screen's bottom
zone (`MineScreen.tsx:179-218`, beside `CoalResearchPanel` :188 and `PowerPanel` :189; the
gate decides the slot order). It renders as its OWN `<section>` OUTSIDE the `.power-strip`
and `.coal-research` markup. The spec fixes the INFORMATION CONTENT (FR-002/003/004):

- **Skyline**: the house groups per milestone — lit vs unlit (from `villageView.milestones`;
  total houses = Σ `houses`, lit = `litHouses`; the fully-lit state at the final milestone).
- **Progress line**: the current total power against the next milestone
  (`villageView.totalPower` / `villageView.nextThreshold` — the `formatPair` helper already
  exists, `format.ts:74-76`; fully-lit chrome copy when `nextThreshold` is null).
- **Goal line**: Steelworks (the eraGoal item's `displayName`), its `scienceCost`, the
  current science progress (`formatPair(science, cost)`), and the one-line teaser
  (`content.eraEndPreview.teaserLine`) — visible from the first frame at science 0, never
  gated on research state (FR-003).
- **Era-end presentation** (when achieved): the goal line flips to achieved AND the Industry
  preview shows — `content.eraEndPreview.eraName` + `previewLines` (FR-004). The 065 marker
  ("Coal era complete", inside the research panel) stays as shipped; the new presentation is
  the era-level surface beside it, not a replacement.
- **Optional celebration** (gate garnish only, Scope decision 4): transient component-local
  state via the level-up-toast ref pattern (`MineScreen.tsx:116-122`) — never persisted,
  never dispatched, never required; the persistent derived presentation is the requirement.

**Rationale**: Scope decision 6 places the village surface on the Mine screen's power-loop
zone as its own component; the row's namesake (the village) and the goal/era-end lines share
one surface per the spec's information-content list. Rendering outside `.coal-research`
keeps 065's negative scope assertions (`CoalResearchPanel.test.tsx:125-126` — no
`/village/i`, no `/next era/i` INSIDE the panel) meaningful without re-pointing; rendering
outside `.power-strip` keeps the strip's row indices intact for `PowerPanel.test.tsx` (the
065 gate decision 1 reasoning — the strip's dense rows stay untouched — applies verbatim).
No new store actions, no new dispatches, no new controls in the required design (the
celebration dismiss, if the gate adds it, is the only possible new button — unique
accessible name per the 063/064/065 label lesson).

**Alternatives considered**: extending `PowerPanel`'s strip rows — viable (the gate may
choose it) but re-points `PowerPanel.test.tsx`'s row-index queries and mixes the village's
skyline copy into the dense stat strip; the plan names a separate component because the
surface carries prose copy (teaser, preview lines) the strip's stat cells do not. Extending
`CoalResearchPanel` — rejected outright: the spec's Scope decision 6 requires the era-end
presentation OUTSIDE the panel's scope (the 065 boundary test stays meaningful). Two sibling
components (village + era presentation) — the gate's composition freedom; the plan names one
component because the spec lists one surface's information content, and splitting is a
styling decision the gate makes with the same data.

## R6. Zero new persisted state — confirmed against the code; zero diff to model/state/schema/store

**Decision**: FR-006 holds by construction. `PowerState` (`model.ts:153-162`) is untouched;
`src/engine/state.ts` (seed), `src/engine/save/schema.ts` (`parsePower` :494+, serialize map),
`CURRENT_SAVE_VERSION` (stays 20, `schema.ts:42`) and `src/state/store.ts` (action union
:76-105, tick chain) take ZERO diff. Every derivation reads existing persisted values
(`generatorCount`, `researchedIds`, `science`) or authored content. The village and era-end
states survive reload purely through those values (SC-003); a save missing them loads the
shipped graceful defaults (`powerSlice` normalizer `power.ts:278-288`, `parsePower`
per-field warnings) exactly as 062–065 behave — no new parse branch exists to corrupt.

**Rationale**: the spec's Flag 2 goes beyond "rides existing slices" — nothing new rides,
because nothing new needs to exist (Ponytail rung 1). The only assumption is Scope decision 1's
monotonicity (purchase-only counts, improving rates) — recorded; a future row adding a
generation sell path or a rate downgrade must revisit R3.

**Alternatives considered**: a persisted lit-house counter or `eraAchieved` flag — rejected
by FR-006 and redundant with the derivations (two sources of truth can disagree; 065 R7's
same rejection for `eraAchieved`). Caching derived views in state — rejected: 065's
standing rule (nothing derived is persisted).

## R7. `powerMadePerSec` delegates to the shared capacity read — behavior-identical

**Decision**: the existing `powerMadePerSec` (`power.ts:110-116`) keeps its shape but returns
`totalPowerCapacity(state, content)` instead of repeating the expression:

```ts
export function powerMadePerSec(state: MiningState, content: MiningContent): Decimal {
  if (!theGenerator(content) || isGeneratorStarved(state, content)) return ZERO;
  return totalPowerCapacity(state, content);
}
```

**Rationale**: the capacity formula (`count × override ?? base`) would otherwise live in two
functions that must agree forever — the root-cause move is ONE formula, two consumers (the
flow wraps it with the starvation gate; the village reads it bare). Behavior is identical:
the starvation check stays BEFORE the capacity read (065's precedence, US1 scenario 5), the
invalid-content guard is unchanged, and the default-`[]` identity reproduces the shipped
values byte-for-byte. The 065 contract's amended-read EXPRESSION moves into the shared
helper; the contract's BEHAVIOR (starved wins, `??` fallback = base rates) is untouched.

**Alternatives considered**: leaving `powerMadePerSec` untouched and duplicating the
expression inside `totalPowerCapacity` — rejected: two copies of a load-bearing rate read
drift silently when a future row amends one (the 065 contract named exactly three amended
reads; a fourth hidden copy would violate its spirit). A public `totalPowerCapacity` export —
rejected: the UI consumes it through `villageView` (the view carries `totalPower`); no second
consumer exists (Ponytail rung 1 — add the export when one does).

## R8. Validator: additive block after the coalResearch block

**Decision**: new checks in `validateMiningContent` (`mining.ts`), placed after the
coalResearch block (:1736-1768) and before the tuning knobs (:1770), in the existing message
style: `villageMilestones` ≥ 1 entry; every `totalPowerThreshold` > 0 and strictly ascending
(`gt` against the previous entry); every `houses` a `Number.isInteger` ≥ 1; `eraEndPreview`
fields — `eraName` non-empty, `teaserLine` non-empty, `previewLines` ≥ 1 with no empty line.
The "exactly one preview entry" rule needs no branch — the single-object field enforces it
(R2). The legacy `researchNodes` block and the coalResearch block take ZERO diff.

**Rationale**: FR-008's validation list, minimally extended by the repo's universal
"> 0 / integer ≥ 1" convention (every existing content field validates positivity —
`mining.ts:1747-1763`, :1779-1794) so a degenerate negative threshold (which would light the
village from frame zero) cannot load. Load-time behaviour is unchanged: throw in dev,
`console.error` otherwise (`mining.ts:1800-1804`); invalid content fails the validator and
the engine's defensive reads return the same-reference no-op per the repo convention
(`theGenerator` guard pattern).

**Alternatives considered**: validating copy against the combat regex in the content
validator — rejected: the standing smoke gate (`tests/smoke/app.test.tsx:22`) already checks
the RENDERED text; a second copy-enforcement layer in the validator is machinery for a
constraint the gate owns (and the gate's copy audit at implement covers the authored strings).

## R9. Test strategy: one new engine suite, one new UI suite, additive validator cases; the stale audit's verdicts verified

**Decision** (CI-only per owner policy — the suite never runs locally):

- NEW `tests/unit/mining/village.test.ts` — the engine contract (contracts/
  village-engine.md §6): capacity boundaries at both rates (12×2=24 dark / 13×2=26 lit /
  25×2=50 AT-equality lit / 50×2=100 fully lit; with Better engine 8×3=24 dark / 9×3=27
  lit / 33×3=99 two groups / 34×3=102 fully lit); equality at the odd 25 boundary via a
  mutated-content threshold clone; multi-crossing (rate jump 2→3 re-derives a crossed group
  immediately, no transition state); monotonicity (starved state leaves `litHouses` intact;
  `setLabSharePercent` 0↔100 leaves the view identical); `powerMadePerSec` delegation
  identity (default `[]` → byte-identical shipped values; starved → ZERO); determinism
  (`state.rng` byte-identical across derivation calls).
- NEW `tests/unit/ui/VillagePanel.test.tsx` (name follows the component — the gate may
  rename both) — the 065 fixture shape (fake timers, `store.dispatch({ type: "reset" })`,
  `adminGrant` seeding): fresh render shows zero houses lit + progress toward 25 + the goal
  presentation at science 0 (Steelworks named, 40K cost, zero progress, teaser) OUTSIDE
  `.coal-research` and `.power-strip`; a seeded purchase run lights the groups; the era-end
  flip appears on the Steelworks purchase, survives export/reset/import, and carries no
  combat-forbidden word; label uniqueness (no new button collisions; the celebration dismiss
  if the gate adds one).
- ADDITIVE `tests/unit/content/mining-content.test.ts` — one case per R8 branch (empty
  milestones; non-positive threshold; non-ascending pair; zero/non-integer houses; empty
  eraName/teaserLine/previewLines; empty preview line). The authored content stays valid
  (the suite's existing whole-content green case covers it).
- STALE AUDIT verdicts (verified against the shipped files, not assumed):
  `CoalResearchPanel.test.tsx` — green UNMODIFIED: the panel component takes zero diff; its
  negative assertions at :125-126 hold because the new copy renders outside `.coal-research`
  AND contains neither "village" nor "next era" phrasing (teaser: "Opens the Industry era
  — …"); its fresh-render assertions at :45-64 and the era-marker round-trip at :104-139 are
  untouched. `coal-research.test.ts` — green UNMODIFIED (zero diff to the helpers it imports;
  the R7 delegation is behavior-identical, so its rate-propagation and default-identity cases
  still pass). `PowerPanel.test.tsx` — green UNMODIFIED under the preferred shape (a sibling
  `<section>` adds no `.power-strip__row` elements; the strip row indices stay 0/1/2);
  re-points ONLY if the gate folds the surface into the strip markup (last resort, named).
  `mining-content.test.ts` — additive only. `save.storage.test.ts`,
  `save-migration-v20.test.ts` — ZERO diff by construction (no new fields); must NOT be
  re-pointed. `power.test.ts`, `drills.test.ts`, `labs.test.ts`, `fuel-bound-sell.test.ts` —
  zero diff expected (allocation math untouched, FR-007; the 065 key-list adaptations at
  `drills.test.ts:343` / `labs.test.ts:521-527` stay as shipped — 066 adds no seed fields).
  `tests/smoke/app.test.tsx` — the combat-regex gate applies additively to the new copy
  (audited: "Village", "houses", "Industry", "better equipment", "deeper shafts", "new
  resources" — none matches `COMBAT_FORBIDDEN`, `app.test.tsx:22`); no accessible-name
  collision (the required design adds no buttons).

**Rationale**: mirrors 064/065's R9 shape (one new engine suite per system + one UI suite +
additive validator cases + a named stale audit) and the checklist's audit expectation. The
boundary set is stated as reachable capacities because the authored rates make some literal
capacities unreachable (R3) — the test contract proves `≥` semantics through reachable
equality plus the clone case rather than fabricating impossible states.

**Alternatives considered**: extending `coal-research.test.ts` with village cases — rejected:
the village is its own contract surface; a new suite keeps each row's tests row-identified
(the repo's one-suite-per-system convention, 065 R9). Testing the odd-25 equality by seeding
a fractional `generatorCount` (12.5 × 2) — rejected: a non-integer counter is not a state the
game can produce (purchase-only +1); the mutated-content clone tests the real comparison
semantics.