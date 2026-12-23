# Implementation Plan: Coal and Power (MVP Step 1 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task) | **Date**: 2026-12-23 |
**Spec**: [spec.md](./spec.md) (final revision `a34127f` — Q1–Q4 resolved, FR-015 binding)

## Summary

Row 062 turns the tap-to-mine button into the coal era's income source and adds the first
power system: each tap adds a flat 1 coal (`applyTap`, resolver bypassed — legacy mine
machinery inert for tap output, scope decision 1); a declarative generator burns 1 coal/s and
makes 2 power/s, settled purely off the existing rAF `tick` through a new `src/engine/power.ts`
(furnace precedent); the Mine screen gains a status surface (coal stock, coal/s in vs out,
power made/used, visible starvation with the fix communicated) and a coal-priced generator buy
control (`15 × 1.15^extra`, first purchase exactly 15); a new OPTIONAL `mine.power` slice
(bounded native count, no schema bump, no migration) carries the generator count; and the
owner's binding fuel-safety rule (FR-015) is enforced by one authored `fuelBound` flag on the
coal `OreType` read at the five shared sell functions — with robot-path RETENTION (not
emptying), the narrowed `sellAll` post-invariant, and market-UI exclusion of coal. All owner
numbers are adopted unchanged as declarative knobs (scope decision 5). Design decisions R1–R9
are recorded in [research.md](./research.md); the two binding contracts are
[contracts/generator-engine.md](./contracts/generator-engine.md) and
[contracts/fuel-bound-sell.md](./contracts/fuel-bound-sell.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts`
wrapper only (Decimal `.pow()` for the price curve, research R4); no new npm packages
(Ponytail rung 4)

**Storage**: localStorage save, `SAVE_KEY = "infinity-tower/coal-era-save"`, `CURRENT_SAVE_VERSION`
stays **20** — new OPTIONAL `mine.power` slice with graceful parse default; NO migration, NO
version bump (FR-009; fresh-key sandbox decision, migration deferred to merge time)

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. New suites
`tests/unit/mining/power.test.ts` + `tests/unit/mining/fuel-bound-sell.test.ts`; MarketScreen /
economy / autoMiner / content-validator / swing-path legacy suites audited per research R9.
Local gates: `typecheck`, `lint`, `build`; optional dev-server observation ([quickstart.md](./quickstart.md) §3)

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged

**Project Type**: web app (idle mining game) — touches all four layers downward: `content/`
(GeneratorDef, tuning knobs, fuelBound flag) → `engine/` (new `power.ts`; guards in `economy.ts`
/ `autoMiner.ts`; `state.ts` seeding; `save/schema.ts` slice) → `state/` (tick fan-out, swing
flattening, `buyGenerator` action) → `ui/` (PowerPanel, MineScreen, MarketScreen)

**Performance Goals**: 60 fps unchanged — settlement is O(1) per tick (scalar generator
count); the sell guards add a flag check per channel per sell call (negligible); the
coal-only-backpack auto-sell no-op is a few Decimal comparisons per robot per frame (research
R7 §4)

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (elapsed is an input);
no hard-coded ore id in engine logic (flag + content refs only); no combat vocabulary (standing
smoke regex gate); coal never negative, never clamped on tap, never sold by any sell path;
`loadGame` never throws; no new dependencies; no combat/HP/attack concepts anywhere

**Scale/Scope**: ~10 files — 1 new engine module, 1 new UI component, edits in content, model,
state seeding, schema, store, economy, autoMiner, MineScreen, MarketScreen; 2 new test files +
~8 audited existing suites. No save-data migration, no content-removal (49 ore entries pinned,
unchanged — coal gains a flag)

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.0.0, Principles I–XII, VIII retired). `main` is ahead (v3.1.0 adds Principle XIII — power
allocation, era progression, always-visible goals); this row implements XIII's direction, and
the docs merge is a separate concern (spec Background records the divergence).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (revision `a34127f`, all questions resolved); this plan + contracts + tasks follow the mandated flow on `coal-era` |
| II | Data-Driven Content | ✓ generator parameters are one `GeneratorDef` entry + three tuning knobs (research R3); rebalance = data edit; FR-015 is one authored `fuelBound` flag read generically at the sell helpers — zero hard-coded ids in engine logic (contracts/fuel-bound-sell §1) |
| III | Decimal Everywhere | ✓ coal, prices, power, rates, demand are Decimal via the wrapper, incl. the price-curve pow (research R4 — deliberate divergence from the native-Math.pow legacy helpers, spec Edge Cases binding); native `number` only for the bounded generator count and time anchors (R9 precedent) |
| IV | Deterministic Engine | ✓ settlement/tap/price/purchase are pure; elapsed is an input riding `lastTick`; no wall-clock or `Math.random()` under `engine/`; the flat tap consumes NO RNG at all (`rng` byte-identical); seeded tests assert exact outcomes (contract generator-engine §8) |
| V | Save Compatibility | ✓ OPTIONAL slice + graceful `parsePower` default + console.warn, never throws (FR-008); no version bump / no migration is the owner's binding sandbox decision on a fresh `SAVE_KEY` (FR-009); explicit serialize mapping (024 lesson); `loadGame` never throws; migration decision deferred to merge time, not silently skipped |
| VI | Incremental Shippable Slices | ✓ US1 alone is the MVP (done-when: see starvation and fix it); US2 makes it observable; US3 adds the spend sink; each independently testable (spec Constitution row VI) |
| VII | Player-Respecting Design | ✓ FR-007 starvation visible with the fix communicated — no silent zeros; honest numbers (displayed rates = computed rates; power-used shows an honest 0); FR-015 protects the player's fuel stock — one-click "Sell all" can never drain generator fuel (owner requirement) |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = Opus tier (this chat); implementation routes per the matrix at the tasks step (Sonnet-tier code/tests, CI carries mechanical checks) |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: reuse the coal channel, Mine screen, rAF tick, `lastTick` anchor, furnace settlement pattern, optional-slice precedent, prestige parse pattern (R5/R6); one new engine module + one new UI component, no new deps, no new abstractions (retention filter is a 3-line loop, not a helper factory); deferred-by-spec items (cumulative power, offline settlement, storage caps, legacy removal) are row-scoped, not shortcuts; `ponytail:` comments (scalar count ceiling) resolved via `/ponytail-debt` at implement |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — the flat tap bypasses it (research R2; extraction mechanics stay data+stages for whatever still uses them); generator settlement is a new pure module beside furnace (contract §2), not a resolver stage; no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-014 — the gate runs BEFORE any UI edit at implement time; this plan names the components and data (research R8: PowerPanel, MineScreen status/buy/starvation surface, MarketScreen coal exclusion) but deliberately does not pre-decide pixels; engine/content-only parts are exempt |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 062 updated at implement;
ponytail engaged + `/ponytail-debt` run; `/frontend-design` gate cleared before UI work.

## Project Structure

### Documentation (this feature)

```text
specs/062-coal-and-power/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, revision a34127f)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — content entities, state slice, transitions (§1–§4)
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass)
├── contracts/
│   ├── generator-engine.md    # Phase 1 — power.ts contract §§1–8 (binding)
│   └── fuel-bound-sell.md     # Phase 1 — FR-015 sell-safety contract §§1–7 (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step — both passes green)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── content/mining.ts            # + GeneratorDef + content.generators (1 entry);
│                                #   + tuning: tapYield / starterCoalGrant / starterGenerators;
│                                #   + OreType.fuelBound?: boolean (coal entry :433 → true);
│                                #   + validator blocks (generators, tuning knobs)
├── engine/
│   ├── power.ts                 # NEW — settleGenerators / applyTap / generatorPrice /
│   │                            #   buyGenerator / isGeneratorStarved / rate helpers (contract §1–§5)
│   ├── model.ts                 # + PowerState interface; MineState.power?: PowerState (OPTIONAL)
│   ├── state.ts                 # createInitialMiningState: coal grant (20) + power slice seed
│   ├── economy.ts               # sellAll: skip + RETAIN fuel-bound (narrowed post-invariant);
│   │                            #   sellOre: fuel-bound same-reference reject; doc-comment update
│   ├── autoMiner.ts             # minerBackpackValue: skip fuel-bound; sellMinerOre: RETAIN
│   │                            #   fuel-bound carried entries; maybeAutoSell: no phantom emptying
│   └── save/schema.ts           # + SerializedMineState.power?; + parsePower (warn, never throws);
│                                #   + explicit serialize mapping. NO version bump, NO migrate.ts change
├── state/store.ts               # + buyGenerator action/case; tick: elapsed capture + settleGenerators
│                                #   fan-out line; reduceSwing → applyTap one-liner (legacy inert)
└── ui/
    ├── components/PowerPanel.tsx  # NEW — status surface + buy control + starvation (gate-decided look)
    ├── screens/MineScreen.tsx     # renders PowerPanel; SwingButton stays; legacy-panel disposition
    │                              #   + stale hint copy = frontend-design gate decision
    └── screens/MarketScreen.tsx   # payout preview skips fuel-bound; sellable rows exclude coal

tests/
├── unit/mining/power.test.ts          # NEW — settlement/tap/price/purchase/save/determinism (SC-001…006)
├── unit/mining/fuel-bound-sell.test.ts # NEW — SC-008 (a)–(c)
└── (audited, research R9) unit/mining/{economy,economy.multi-channel,autoMiner,backpack,
    durability-timing,xp-accrual,xp-no-drift}.test.ts, unit/ui/{MineLevelFeedback,MarketScreen}.test.tsx,
    unit/content/mining-content.test.ts
```

**Structure Decision**: single-project web app (existing layout); the four-layer dependency
flow is respected — content entries first, the pure engine module next, store wiring after,
UI last. One new engine module (`power.ts`) and one new UI component (`PowerPanel.tsx`);
everything else is an edit at an existing seam.

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `/frontend-design` gate FIRST (FR-014 — before any UI edit; it decides
   PowerPanel placement/look, legacy-panel disposition on the Mine screen, stale hint copy,
   market coal-row presentation) → content (GeneratorDef + tuning + fuelBound + validators) →
   `engine/power.ts` + model/state seeding + schema slice → store wiring (tick/swing/buyGenerator)
   → sell-guard edits (economy + autoMiner retention) → UI → tests → gates. Engine/content-only
   tasks may precede the gate result; UI tasks may not.
2. **Binding contracts**: [contracts/generator-engine.md](./contracts/generator-engine.md) and
   [contracts/fuel-bound-sell.md](./contracts/fuel-bound-sell.md) are the implement step's
   spec — formulas, reject paths, retention rules and the narrowed invariants are decided here;
   do not re-litigate without an owner decision.
3. **Test migration is part of the row** (research R9): the flat tap makes five legacy
   swing-path suites fail by design — rework them to flat semantics + inertness assertions;
   narrow the sellAll all-zero invariant assertions; update coal-carrying robot-sell cases to
   expect retention. Resolver tests (direct `resolve()` calls) and the smoke test are untouched
   beyond rendering the new UI clean.
4. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/build
   (+ optional dev-server observation, quickstart §3). CI carries SC-001…SC-008.
5. **Branch mechanics**: commits land directly on `coal-era` and push (no PR — sandbox row,
   SC-007); commit-message convention `implement(062): …` per branch history. The Feature
   Ledger row 062 is updated at implement time (the branch's ledger predates rows 061–068 —
   add per branch convention). `/ponytail-debt` runs before "done" (the scalar `generatorCount`
   ceiling comment, research R6, is the expected `ponytail:` marker).
6. **Do not touch**: `migrate.ts`, `CURRENT_SAVE_VERSION`, resolver/stages, resolver tests'
   call path, bar sell paths, crafting paths, market buying, robot fill math — all verified
   unaffected (contracts/fuel-bound-sell §5; research R5/R7).