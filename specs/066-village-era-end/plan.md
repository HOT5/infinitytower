# Implementation Plan: Village & Era End (MVP Step 5 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task; the implement step follows the
row shape: feature branch `HOT5/066-village-era-end` + PR into `coal-era`, auto-merge on green) |
**Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md) (commit `1a6de73` — NO QUESTIONS RULE:
no owner questions were asked)

**Binding adopted decisions (coordinator, 2026-12-23)** — the spec's four flagged minimal
choices were ADOPTED by default and are binding unless the code proves them wrong; each was
verified against the shipped code during this plan step and NONE proved wrong:

1. **"Total power" = the BUILT capacity** (generators owned × the effective rate with the
   Better engine override, read through 065's existing `rateOverrideValue` seam —
   `power.ts:395-407`), NOT the Made/s flow. Capacity is monotone (`generatorCount` is
   purchase-only — no sell-generator action exists, `store.ts:76-105`; the rate override only
   improves — `buyCoalResearch` appends), so houses light once and never darken, with no
   persisted lit-house flag (decision 2). The 064 slider is irrelevant by construction.
2. **ZERO new persisted state** — houses lit, the goal presentation and the era end are pure
   derivations of existing slices (`generatorCount`, `coalResearch` content, `researchedIds`,
   `science`); no `PowerState` field, no schema bump (stays v20), no migration, no
   parse/serialize diff, no new store action (verified: every derivation reads existing state
   or authored content — research R1/R6).
3. **"Ends the era" = a persistent, reload-safe era-end PRESENTATION** derived from 065's
   Steelworks flag; everything stays playable — no reset, no lockout, no production stop.
   The Industry preview is authored from the roadmap wording, naming Steelworks, never
   "blast furnace" (owner naming decision).
4. **Defaults** — one house per milestone (three total, fully lit at 100; group sizes are
   authored content the gate may enlarge); the village lives on the Mine screen's power-loop
   zone (`MineScreen.tsx:179-218`) with exact placement/visuals reserved to the
   `/frontend-design` gate; "building Steelworks" = 065's existing one-time 40 000-science
   purchase (`buyCoalResearch`, `power.ts:409-431`).

## Summary

Row 066 is the MVP's presentation capstone: it turns the shipped power loop into visible
growth (the village) and a visible finish (the era end), with ZERO new persisted state. Two
new declarative content entries ride `MiningContent` — `villageMilestones` (thresholds
25/50/100, one house each) and `eraEndPreview` (the Industry name + the teaser line + the
preview body, authored from the owner's roadmap wording, naming Steelworks). The engine diff
is surgical: one module-private capacity read (`totalPowerCapacity` = generatorCount × the
effective generator rate — 065's override seam), one exported pure view (`villageView`:
per-milestone lit flags at equality, cumulative lit-house count, next threshold), and a
behavior-identical delegation of `powerMadePerSec` to the shared capacity expression — the
064 split, the 063 floor rule, prices, reasons, the tick chain and every 065 helper take zero
diff. The goal presentation and the era end add ZERO engine code: the UI composes 065's
existing `coalResearchViews` (the eraGoal item found by effect kind — no hardcoded id) + the
science balance + `content.eraEndPreview`. One new UI component (`VillagePanel`, working
name) mounts in the Mine screen's bottom zone as a sibling `<section>` OUTSIDE the
`.power-strip` and `.coal-research` markup — the skyline, the progress line, the goal line
(from the first frame) and the era-end Industry preview; pixels and composition are the
`/frontend-design` gate's call. Design decisions R1–R9 are recorded in
[research.md](./research.md); the binding contracts are
[contracts/village-content.md](./contracts/village-content.md) and
[contracts/village-engine.md](./contracts/village-engine.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only (`.lt()` lighting comparison, `.gt()` ascending validation — both already used in
`power.ts`/`mining.ts`, verified); `formatInt`/`formatPair` from `src/lib/format.ts` (the
progress reads — `formatPair` already exists, `format.ts:74-76`); no new npm packages
(Ponytail rung 4)

**Storage**: NO storage change — ZERO new persisted state (FR-006): `PowerState`
(`model.ts:153-162`) untouched, `CURRENT_SAVE_VERSION` stays **20**, `parsePower`/serialize
map/`migrate.ts` zero diff, no new store actions. The village, the goal state and the era end
are pure derivations of existing persisted values (`generatorCount`, `researchedIds`,
`science`) + authored content; reload-safe by construction through 065's flag machinery

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. NEW
`tests/unit/mining/village.test.ts` (boundary capacities at both rates, equality lighting,
the odd-25 clone case, multi-crossing, monotonicity, delegation identity, determinism) + NEW
`tests/unit/ui/VillagePanel.test.tsx` (fresh render at science 0, seeded purchase lighting,
era-end flip + reload survival + production continues, copy/label audit) + ADDITIVE cases in
`tests/unit/content/mining-content.test.ts` (validator branches). Stale audit verdicts are
recorded per suite in contracts/village-engine.md §6.3 — expected green UNMODIFIED for
`CoalResearchPanel.test.tsx`, `coal-research.test.ts`, `PowerPanel.test.tsx`, the save
suites and the 062–064 engine suites (the ONLY sanctioned re-point: `PowerPanel.test.tsx` if
the gate folds the surface into the strip markup — last resort, named). Local gates:
`typecheck`, `lint`, `build`; optional dev-server observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged

**Project Type**: web app (idle mining game) — touches three of the four layers downward:
`content/` (`VillageMilestoneDef` + `EraEndPreviewDef` + the two authored entries + validator
block) → `engine/` (`power.ts`: the private capacity read, `villageView`, the
`powerMadePerSec` delegation) → `ui/` (the new panel component + mount + styles). `state/`
takes ZERO diff (no new actions — the era trigger is 065's existing purchase)

**Performance Goals**: 60 fps unchanged — the derivation adds an O(3) milestone scan per
render (three authored entries; the same order as 065's views scan); the UI adds read-only
helper reads to the Mine screen's bottom zone

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (FR-010); no
hardcoded coal-research item ids in engine logic (the eraGoal item is found by effect kind —
Principle II); no combat vocabulary (the standing smoke regex gate bans `skill`, `floor`,
`zone`, `tower` as well as HP/attack/defence/enemy); nothing derived is persisted (FR-006);
the do-not-touch list (`autoMiner.ts`, resolver/stages, shafts/veins/backpacks, `migrate.ts`)
AND the legacy research machinery (`research.ts`, `ResearchScreen.tsx`, `parseResearch`,
`content.researchNodes`) take zero diff (FR-007); `CoalResearchPanel.tsx` and `PowerPanel.tsx`
take zero diff (the 065 scope boundary and the strip row indices stay intact); NO code
comments in new code or artifact code examples (FR-014 — every example in this feature's
artifacts carries none)

**Scale/Scope**: ~8 files — `mining.ts` (two types + two authored entries + validator block),
`power.ts` (one private helper + one view helper + types + the delegation), one NEW UI
component, `MineScreen.tsx` (the mount), `styles.css`; 2 new test files + 1 test file with
additive cases. ZERO diff: `model.ts`, `state.ts`, `schema.ts`, `store.ts`, the 065
components, the coalResearch content/validator, the save suites' subjects

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.1.0 — Principles I–XIII, VIII retired).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (commit `1a6de73`; the four flagged choices adopted by the coordinator 2026-12-23 and verified against the code in this plan); this plan + contracts + tasks follow the mandated flow on the row's branch shape |
| II | Data-Driven Content | ✓ the milestones and the era-end preview are data entries in `content.villageMilestones` / `content.eraEndPreview` (research R2); the engine interprets the milestones generically (compare capacity, count lit houses — village-engine §2); re-tuning a threshold or re-wording the preview is a data edit, never an engine edit; no coal-research item id appears in engine logic (the eraGoal item is found by effect kind) |
| III | Decimal Everywhere | ✓ total power, the thresholds and the science progress are `Decimal` via the wrapper (`lt`/`gt` comparisons, no float drift); house counts and milestone indices are bounded native integers (the R9 identity/count precedent), not unbounded quantities (FR-009) |
| IV | Deterministic Engine | ✓ the derivations are pure — `villageView` reads state and content only; no wall-clock or `Math.random()` under `engine/`; `state.rng` is never touched (byte-identical, asserted); seeded tests reproduce the exact lighting boundaries and the era-end trigger (village-engine §6.1) |
| V | Save Compatibility | ✓ ZERO new persisted state — no field changes, no version bump (stays v20), no migration, no new parse/serialize branches; the derived states ride existing persisted values with their shipped graceful defaults (`powerSlice` normalizer, `parsePower` warnings); `loadGame` never throws; the save-migration suites are not re-pointed (FR-006/SC-003) |
| VI | Incremental Shippable Slices | ✓ US1 (the village), US2 (the era end) and US3 (the goal from start) are independently testable surfaces; each ships the row's value alone (the done-when's clauses map 1:1; spec Constitution row VI) |
| VII | Player-Respecting Design | ✓ FR-005 — the era end halts nothing: no reset, no lockout, no countdown, no buried state; the village lighting is honest progress feedback; the player's flags are never silently reset (the era end derives from the persisted flag — reload-safe) |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = orchestrator tier (this chat); implementation routes per the matrix at the tasks step |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: ZERO new state (rung 1 — the state does not need to exist); reuse the 065 override seam, the views helper, the `formatPair` helper, the toast-ref pattern and the panels' read idiom; no new engine module (R1 — the private seams live in `power.ts`); no new store actions; the single-object preview entry makes "exactly one" a type fact (R2); village bonuses, Industry content and tuning are row-scoped deferrals, not shortcuts |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — the village/era reads are pure helpers beside the power engine (FR-007); the village is not a power consumer; allocation math, prices, stop reasons and the tick chain take zero diff; the do-not-touch list takes zero diff; no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-013 — the gate runs BEFORE any UI edit at implement time; this plan names the component, its information content and its scoping (research R5; village-engine §5) but deliberately does not pre-decide pixels, composition or the optional celebration; engine/content-only parts are exempt |
| XIII | Power Allocation, Era Progression, Always-Visible Goals | ✓ the row IS this principle's presentation clause: the current era's goal (Steelworks — name, cost, progress) AND a preview of the next (the Industry teaser from frame one; the full preview at the era end) are shown from the start (FR-003/FR-004); the era ends through research (FR-012 — 065's purchase); power stays allocated, not accumulated — the thresholds read the BUILT capacity, the 064 slider's allocation instrument is untouched, and the village consumes no power |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 066 updated at
implement; ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before
any UI edit; the zero-state-diff contract (SC-003) proven by the audited suites + the
delegation identity case.

## Project Structure

### Documentation (this feature)

```text
specs/066-village-era-end/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, commit 1a6de73 — flagged choices adopted, recorded above)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — content entities, the zero-new-state derivation tables, transitions, relationship map (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass + implement checklist)
├── contracts/
│   ├── village-content.md   # Phase 1 — content shapes, authored entries, copy rules, validator, additive tests (binding)
│   └── village-engine.md    # Phase 1 — capacity read, village view, delegation, zero store surface, UI component contract, test contract + stale audit (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + VillageMilestoneDef / EraEndPreviewDef types; + MiningContent fields
│                                #   villageMilestones (3 entries: 25/50/100, one house each) and
│                                #   eraEndPreview (Industry — teaser + preview body); + validator block
│                                #   after the coalResearch block (:1768). coalResearch content/validator: ZERO diff
├── engine/
│   └── power.ts                 # + totalPowerCapacity (module-private); + VillageMilestoneView / VillageView /
│                                #   villageView (exported, end of file); powerMadePerSec delegates to the
│                                #   capacity read (behavior-identical — research R7). Split, floor rule, reasons,
│                                #   prices, buys, buyCoalResearch, coalResearchViews, powerSlice: ZERO diff
├── ui/
│   ├── components/VillagePanel.tsx  # NEW (working name — the gate decides name/composition/pixels): skyline,
│   │                                 #   progress line, goal line (frame one), era-end Industry preview;
│   │                                 #   own <section> OUTSIDE .power-strip / .coal-research markup
│   ├── screens/MineScreen.tsx       # mounts the panel in the bottom zone (:179-218; slot order = the gate's call)
│   └── styles.css                    # village surface treatments (the gate's call; no cross-surface selector coupling)

tests/
├── unit/mining/village.test.ts       # NEW — village-engine §6.1 cases 1–6 (boundaries both rates, equality,
│                                     #   odd-25 clone, multi-crossing, monotonicity, delegation identity, determinism)
├── unit/ui/VillagePanel.test.tsx     # NEW — §6.2 cases 1–5 (fresh render at science 0, purchase lighting,
│                                     #   era-end flip + reload + production continues, starved/slider, copy/labels)
├── unit/content/mining-content.test.ts  # ADDITIVE — validator branches (village-content §4)
└── (audited, expected green UNMODIFIED — verdicts in village-engine §6.3: CoalResearchPanel.test.tsx,
     coal-research.test.ts, PowerPanel.test.tsx, save.storage.test.ts, save-migration-v20.test.ts,
     power.test.ts, drills.test.ts, labs.test.ts, fuel-bound-sell.test.ts, smoke app.test.tsx)
```

**Structure Decision**: single-project web app (existing layout); the dependency flow is
respected — content entries first, the pure engine extension next, UI last. `state/` is NOT
touched (zero new actions — research R6). NO new engine module and NO new store surface
(research R1/R6): the derivations extend `power.ts` (their inputs ride its slice and its
private seams), and the UI adds ONE component beside the surfaces the Mine screen already
owns — the legacy `ResearchScreen`/nav pill stay untouched (the 065 owner answer 1 continues).

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-013 — before any UI edit; it decides
   the VillagePanel's final name/composition, its slot in the Mine screen's bottom zone, the
   skyline visuals, the goal-line layout, the era-end presentation treatment and the optional
   celebration — toast-ref pattern `MineScreen.tsx:116-122`, transient only) → content
   (types + two authored entries + validator block) → `power.ts` (capacity helper, village
   view, delegation) → UI (component + mount + styles) → tests → gates. Engine/content-only
   tasks may precede the gate result; UI tasks may not.
2. **Binding contracts**: [contracts/village-content.md](./contracts/village-content.md)
   and [contracts/village-engine.md](./contracts/village-engine.md) are the implement
   step's spec — the type shapes, authored entries, copy rules, validator branches, the
   capacity read, the village view, the delegation, the zero-store surface, the UI
   information content and the test lists are decided there; do not re-litigate without an
   owner decision. The 062–065 contracts stay binding for their surfaces, AMENDED only where
   village-engine §3 says so (the `powerMadePerSec` expression — behavior identical).
3. **The zero-state contract (FR-006)**: `model.ts`, `state.ts`, `schema.ts`, `store.ts` take
   ZERO diff — no field, no seed, no parse branch, no serialize change, no action, no version
   bump. The save-migration suites must NOT be re-pointed. If implementation feels the need
   for a new persisted field or action, the derivation design is wrong — stop and record it
   (the spec's Flag 2 is binding).
4. **The stale audit is pre-verdicted**: village-engine §6.3 records each named suite's
   expected verdict WITH its why (verified against the shipped files, not assumed). The
   preferred shape keeps `CoalResearchPanel.test.tsx` (:125-126 negative scope assertions
   hold — the new copy renders outside `.coal-research` and carries no "village"/"next era"
   phrasing) and `PowerPanel.test.tsx` (a sibling section adds no strip rows) green
   UNMODIFIED. The ONLY sanctioned re-point is `PowerPanel.test.tsx` if the gate folds the
   surface into the strip markup — a last resort the spec's audit names; `CoalResearchPanel`'s
   recent gating-order fix (commit `14a3b79`) must not be disturbed.
5. **The capacity read is the whole derivation diff (FR-007)**: only `totalPowerCapacity`
   (new, private), `villageView` (new, exported) and the `powerMadePerSec` delegation touch
   `power.ts`. Burn, draw, the split, the floor rule, purchase order, reason taxonomies,
   slider semantics, prices, `buyCoalResearch` and `coalResearchViews` take zero diff — the
   village is NOT a power consumer and reads state, never the allocation.
6. **No hardcoded ids**: the eraGoal item is found by `effect.kind === "eraGoal"` (the
   Principle II seam 065's views helper already exposes); no `"steelworks"` string appears in
   engine logic or in new UI derivation code (the UI reads the found item's fields).
7. **Copy discipline (FR-014 + owner naming)**: never "blast furnace" in any new copy
   (Steelworks everywhere; the Furnace screen keeps its name); no token from the smoke regex
   `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22` — it bans `skill`, `floor`, `zone`,
   `tower` too); the teaser/preview wording lives in `content.eraEndPreview` (the gate
   re-words it as a data edit); UI chrome copy follows the panels' inline-literal idiom and
   passes the same gate. No code comments anywhere in this row's code or examples.
8. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/
   build (+ optional dev-server observation, quickstart §3). CI carries SC-001…SC-007.
9. **Branch mechanics**: this step's artifacts commit directly to `coal-era` and push (no PR —
   sandbox row); the implement step cuts `HOT5/066-village-era-end` + PR into `coal-era`,
   auto-merge on green (SC-007). Commit-message conventions per branch history (`plan(066): …`
   for this step). Feature Ledger row 066 updated at implement time; `/ponytail-debt` runs
   before "done" (no `ponytail:` marker is expected to be introduced this row).
10. **Do not touch (FR-007, absolute)**: `autoMiner.ts` (all exports), resolver/stages,
    shaft/vein/backpack/durability logic, market math, `migrate.ts`, `CURRENT_SAVE_VERSION`,
    062's fuel-bound sell guards, the legacy research machinery (`research.ts`,
    `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`, its validator block), AND
    the shipped 065 surfaces (`CoalResearchPanel.tsx`, its suite, the coalResearch content +
    validator, `buyCoalResearch`, `coalResearchViews`) — zero diff across the board.