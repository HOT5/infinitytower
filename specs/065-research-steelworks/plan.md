# Implementation Plan: Research Trio with the Steelworks Era Goal (MVP Step 4 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task; the implement step follows the
row shape: feature branch `HOT5/065-research-steelworks` + PR into `coal-era`) | **Date**: 2026-12-23 |
**Spec**: [spec.md](./spec.md) (commit `12a5c8a` — Q1–Q3 resolved)

**Owner resolutions (binding, 2026-12-23)** — recorded per the dispatch ("where an Open
Question matches an owner answer, the owner answer WINS"): **Q1** (trio placement/mechanism) —
CONFIRMED: the trio rides NEW coal-era declarative research content with completion flags as
a new OPTIONAL power-slice field `mine.power.researchedIds` (string ids, default `[]`,
unknown ids dropped with a warning, explicit serialize mapping, NO schema bump — stays v20,
no migration); the legacy 030 research slice/screen/validators take zero diff. **Q2**
(Steelworks' observable effect) — CONFIRMED: marker-only this row; the era goal visibly flips
to achieved; no production change (the village/next-era presentation is row 066); the
done-when's production clause is carried literally by the two rate items. **Q3** (gating) —
CONFIRMED: Steelworks is gated behind Better engine + Better drill bit (prereq ids as data,
requirement visible on screen). The other spec-recorded decisions stand as written: flat
one-time science costs (200 / 2 000 / 40 000), Decimal-exact deduction affordable at
equality, live ABSOLUTE rate overrides (generator power 2→3, drill dig 3→5; burn and draw
unchanged) composed over untouched base content, allocation math (064 split, 063 floor rule)
zero diff, no balance tuning.

## Summary

Row 065 is the first time science leaves the ledger and becomes production. Three authored
research items — Better engine (200 science, generator power 2→3), Better drill bit (2 000,
drill dig 3→5), Steelworks (40 000, the era goal gated behind the other two) — ride a NEW
declarative `coalResearch` content array with load-time validation; completion flags ride the
optional power slice as `researchedIds` (graceful `[]` default, per-field parse, explicit
serialize map, no schema bump). The engine diff is surgical: three effective-rate reads
(`powerMadePerSec`, `settleDrills`, `drillDigPerSec`) flip base rates when the matching flag
is set — the 064 split, the 063 floor rule, prices, reasons and the tick chain take zero diff,
and a supply jump auto-restarts stopped machines by derivation. One flat-cost purchase
function mirrors the `buyResearchNode` reject order on the science channel; one views helper
drives the research list, the prereq copy and the era-goal marker. The UI adds a coal-era
research surface beside the power strip on MineScreen (pre-purchase previews for all three
items, gated requirement text, researched states, the achieved marker; pixels are the
`/frontend-design` gate's call). Design decisions R1–R9 are recorded in
[research.md](./research.md); the binding contracts are
[contracts/research-content.md](./contracts/research-content.md) and
[contracts/research-engine.md](./contracts/research-engine.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only (`.lt()` affordability, `.sub()` exact deduction — both already used in
`power.ts`, verified); no new npm packages (Ponytail rung 4)

**Storage**: localStorage save, `CURRENT_SAVE_VERSION` stays **20** — `researchedIds` joins
the existing OPTIONAL `mine.power` slice with graceful per-field parse defaults + per-entry
dropping (the `parseResearch` precedent), explicit serialize mapping (the 024 Decimal-leak
lesson); NO migration, NO version bump (FR-006; owner sandbox decision, migration deferred
to merge time)

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. New suite
`tests/unit/mining/coal-research.test.ts` (exact deductions, four reject paths, rate
propagation, save round-trip, isolation, determinism, default identity) + ADDITIVE cases in
`tests/unit/content/mining-content.test.ts` (validator branches) and the UI suite (preview /
gate / marker / label uniqueness — file per the gate's placement decision). EXACTLY TWO named
fixture-shape adaptations in the shipped suites: the fresh-state key-list assertions at
`drills.test.ts:343` and `labs.test.ts:521-527` gain `"researchedIds"` (research R6 — the
seed grows to six fields; every behavioral assertion passes unmodified at the default `[]`).
The legacy research suites are NOT re-pointed. Local gates: `typecheck`, `lint`, `build`;
optional dev-server observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged

**Project Type**: web app (idle mining game) — touches all four layers downward: `content/`
(`CoalResearchItemDef` + `content.coalResearch` trio + validator block) → `engine/`
(`power.ts` effective-rate reads + `buyCoalResearch` + `coalResearchViews`; `model.ts` slice
field; `state.ts` seed; `save/schema.ts` parse/serialize) → `state/` (one action + case) →
`ui/` (research surface + styles)

**Performance Goals**: 60 fps unchanged — the rate reads add an O(3) scan per derivation
(three authored items; research R3); the UI adds read-only helper reads to the Mine screen

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (FR-010); no
hard-coded ore ids or item ids in engine logic (content refs only — the effect targets are
declared data); no combat vocabulary (standing smoke regex gate — note it also bans `skill`);
science stays spendable ONLY on research purchases, never in an inventory channel (FR-011);
`loadGame` never throws; nothing derived is persisted (FR-002); the do-not-touch list
(`autoMiner.ts`, resolver/stages, shafts/veins/backpacks, `migrate.ts`) AND the legacy
research machinery (`research.ts`, `ResearchScreen.tsx`, `parseResearch`,
`content.researchNodes`) take zero diff (FR-007); no code comments in new code or artifact
code examples (FR-014 — all examples in this feature's artifacts carry none)

**Scale/Scope**: ~8 files — `mining.ts` (type + trio + validator), `power.ts` (two internal
helpers + three amended reads + buy + views), `model.ts`, `state.ts`, `schema.ts`,
`store.ts`, one new UI component (+ `styles.css`); 1 new test file + 2 test files with
additive cases + 2 named one-line adaptations in shipped suites. No save-data migration, no
content removal, no autoMiner edit, no legacy research diff

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.1.0 — Principles I–XIII, VIII retired).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (commit `12a5c8a`, all owner questions confirmed 2026-12-23); this plan + contracts + tasks follow the mandated flow on the row's branch shape |
| II | Data-Driven Content | ✓ the trio is three data entries in `content.coalResearch` (research R2); the engine interprets the effect kinds generically (rate-target set + era goal); adding/rebalancing an item is a data edit, never an engine edit; no item id appears in engine logic |
| III | Decimal Everywhere | ✓ science costs, the balance and the deduction are Decimal via the wrapper (`lt`/`sub`); override rate values are Decimal; the flags are bounded identity strings (the documented bounded-native precedent), not unbounded quantities (FR-009) |
| IV | Deterministic Engine | ✓ purchase + views are pure; elapsed rides the existing tick; no wall-clock or `Math.random()` under `engine/`; research consumes NO RNG (`state.rng` byte-identical — asserted); seeded tests reproduce exact science/rate outcomes (research-engine §8) |
| V | Save Compatibility | ✓ optional slice field + per-field parse defaults + per-entry dropping with warnings, never throws (FR-006/SC-004); explicit serialize mapping — no spread (024 lesson); no version bump / no migration is the owner's binding sandbox decision; migration deferred to merge time; the legacy research parse path takes zero diff |
| VI | Incremental Shippable Slices | ✓ US1 alone is the MVP core (science becomes production — Better engine); US2 adds the second rate item; US3 adds the era goal; each independently testable (spec Constitution row VI) |
| VII | Player-Respecting Design | ✓ FR-003/FR-004/FR-005 — every effect is shown BEFORE purchase with its current-rate context; every purchase's production change is visible; the Steelworks gate is stated on screen, never silent; researched flags persist and are never silently reset |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = orchestrator tier (this chat); implementation routes per the matrix at the tasks step |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: extend `power.ts`/MineScreen — the seams 062 R1/064 R1 recorded for these rows; reuse the `powerSlice` normalizer, the reject-path convention, the prereq shape, the views-helper pattern and the parse/serialize idiom; flat costs mean no curve machinery; nothing derived is stored; no cycle-check machinery for a three-item linear ladder (R5); era-end presentation, research branches, tuning and offline rules are row-scoped deferrals, not shortcuts |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — research never touches the extraction pipeline (the legacy `researchBonus` stage is not involved); effects enter as rate reads inside three existing derivations (FR-007); the do-not-touch list takes zero diff; no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-013 — the gate runs BEFORE any UI edit at implement time; this plan names the components and data (research R8: research list, previews, buy controls, prereq copy, era marker) but deliberately does not pre-decide pixels; engine/content-only parts are exempt |
| XIII | Power Allocation, Era Progression, Always-Visible Goals | ✓ the era's goal (Steelworks) is listed from game start with its gate stated — never buried, no countdown; research IS the era's progression lever; the 064 allocation decisions keep working untouched and their trade-offs stay visible while research changes the rates behind them |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 065 updated at
implement; ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before
UI work; the default-`[]` regression contract (SC-003) proven by the audited suites.

## Project Structure

### Documentation (this feature)

```text
specs/065-research-steelworks/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, commit 12a5c8a — owner answers recorded in this plan)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — content entities, state slice, transitions, relationship map (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass)
├── contracts/
│   ├── research-content.md   # Phase 1 — content shape, authored trio, validator, additive tests (binding)
│   └── research-engine.md    # Phase 1 — effective-rate reads, purchase, views, save slice, test contract (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + CoalResearchRateTarget / CoalResearchEffect / CoalResearchItemDef;
│                                #   + content.coalResearch (3 entries: better-engine, better-drill-bit,
│                                #   steelworks — owner's table order); + validator block after the labs block
├── engine/
│   ├── power.ts                 # + researchedCoalIds / rateOverrideValue (internal); three amended rate
│   │                            #   reads (powerMadePerSec :113, settleDrills :179, drillDigPerSec :230);
│   │                            #   + powerSlice normalizer field; + buyCoalResearch; + CoalResearchView /
│   │                            #   coalResearchViews. Split, floor rule, reasons, prices, tick inputs: ZERO diff
│   ├── model.ts                 # PowerState += researchedIds?: string[] (bounded identity strings)
│   ├── state.ts                 # fresh seed: power slice gains researchedIds: []
│   └── save/schema.ts           # SerializedMineState.power += researchedIds?: string[]; parsePower per-field
│                                #   branch (missing/malformed → [] + warn; unknown/non-string entries dropped);
│                                #   explicit serialize map field. NO version bump, NO migrate.ts change
├── state/store.ts               # + buyCoalResearch action/case (itemId passes through; engine rejects unknowns)
└── ui/
    ├── components/CoalResearchPanel.tsx  # NEW (working name — the gate decides sibling panel vs strip
    │                                     #   extension): the three-item list with previews, prereq copy,
    │                                     #   researched states, era marker, buy controls
    ├── screens/MineScreen.tsx            # mounts the research surface beside PowerPanel (:187)
    └── styles.css                        # research surface treatments (gate's call)

tests/
├── unit/mining/coal-research.test.ts     # NEW — research-engine §8 cases 1–8 (deductions, rejects,
│                                         #   propagation, starved, views, save round-trip, isolation, default identity)
├── unit/content/mining-content.test.ts   # ADDITIVE — validator branches (research-content §4)
├── unit/ui/<per gate placement>          # ADDITIVE — preview / disabled-below-cost / prereq text /
│                                         #   researched + marker flip / label uniqueness
├── unit/mining/drills.test.ts            # ONE named adaptation: :343 key list gains "researchedIds" (R6)
├── unit/mining/labs.test.ts              # ONE named adaptation: :521-527 key list gains "researchedIds" (R6)
└── (audited, expected green UNMODIFIED) power.test.ts, fuel-bound-sell.test.ts, autoMiner.test.ts,
    economy suites, research.test.ts, ResearchScreen.test.tsx, research-gating.test.tsx (NOT re-pointed),
    save.storage.test.ts, migration suites, smoke app.test.tsx (combat gate + labels + :214 read)
```

**Structure Decision**: single-project web app (existing layout); the four-layer dependency flow
is respected — content entries first, the pure engine extension next, store wiring after, UI last.
NO new engine module and NO new store surface beyond edits at existing seams (research R1):
research extends `power.ts` (the flags ride its slice, its derivations carry the rates, its
private normalizer guards the write paths), and the UI adds ONE component beside the strip the
Mine screen already owns — the legacy `ResearchScreen`/nav pill stay untouched (owner answer 1).

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-013 — before any UI edit; it decides
   the research list's placement — sibling panel vs strip extension — preview composition,
   prereq copy, researched states, the era-marker treatment and the buy-control labeling) →
   content (`CoalResearchItemDef` + trio + validator block) → `power.ts` (helpers, three
   amended reads, normalizer field, buy, views) + model/state/schema slice → store wiring
   (one action + case) → UI → tests → gates. Engine/content-only tasks may precede the gate
   result; UI tasks may not.
2. **Binding contracts**: [contracts/research-content.md](./contracts/research-content.md)
   and [contracts/research-engine.md](./contracts/research-engine.md) are the implement
   step's spec — the content shape, validator branches, the three amended rate reads,
   purchase semantics, views, save-slice rules and the test list are decided there; do not
   re-litigate without an owner decision. The 062/063/064 contracts stay binding for their
   surfaces, AMENDED only where research-engine.md §2 says so.
3. **The regression contract (named, per the dispatch's stale-test audit)**: at the default
   `[]` flags every shipped 062/063/064 outcome is unchanged — the drills, labs, power and
   PowerPanel suites pass UNMODIFIED with EXACTLY TWO exceptions: the fresh-state key-list
   assertions at `drills.test.ts:343` and `labs.test.ts:521-527` (the fresh seed now writes
   six fields; each expected list gains `"researchedIds"`). That is a fixture-shape
   consequence of FR-006's "seeded on every runtime path" — the same class 064 named for
   `drills.test.ts:343` — not a behavior change. The LEGACY research suites
   (`research.test.ts`, `ResearchScreen.test.tsx`, `research-gating.test.tsx`) must NOT be
   re-pointed: their subject files take zero diff.
4. **The rate-read seam is the whole engine effect diff (FR-007)**: only `powerMadePerSec`,
   `settleDrills` and `drillDigPerSec` read overrides; burn, draw, the split, the floor rule,
   purchase order, the reason taxonomies and the slider semantics take zero diff. Do not add
   research awareness to `settleLabs`, `drillsRunning`, `powerUsedPerSec` or the store's tick
   chain — they consume the derived rates as shipped.
5. **Nothing derived is stored (FR-002)**: effective rates, view statuses and the era-goal
   state are derived at read time; the ONLY persisted research state is `researchedIds`. Do
   not add an `eraAchieved` field or cached rates.
6. **Science isolation (FR-011)**: `buyCoalResearch` reads and writes `power.science` and
   nothing else — no inventory, credits or coal contact; the isolation is asserted (SC-007).
   Coal stays fuel-bound (062 guards untouched).
7. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/build
   (+ optional dev-server observation, quickstart §3). CI carries SC-001…SC-009.
8. **Branch mechanics**: this step's artifacts commit directly to `coal-era` and push (no PR —
   sandbox row); the implement step cuts `HOT5/065-research-steelworks` + PR into `coal-era`,
   auto-merge on green (SC-009). Commit-message conventions per branch history (`plan(065): …`
   for this step). Feature Ledger row 065 updated at implement time; `/ponytail-debt` runs
   before "done" (no `ponytail:` marker is expected to be introduced this row).
9. **Do not touch (FR-007, absolute)**: `autoMiner.ts` (all exports), resolver/stages,
   shaft/vein/backpack/durability logic, market math, `migrate.ts`, `CURRENT_SAVE_VERSION`,
   062's fuel-bound sell guards, AND the legacy research machinery (`src/engine/research.ts`,
   `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`, its validator block) —
   zero diff across the board (owner answer 1; SC-006).