# Implementation Plan: Saving & Offline (MVP Step 6 — coal era)

**Branch**: `coal-era` (owner sandbox branch — artifacts commit directly to it; no per-feature
branch, no PR for the specify/plan steps, per the dispatch task; the implement step follows the
row shape: feature branch `HOT5/067-saving-offline` + PR into `coal-era`, auto-merge on green) |
**Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md) (commit `b2e26f0` — NO QUESTIONS RULE:
no owner questions were asked)

**Binding adopted decisions (coordinator, 2026-12-23)** — the spec's five flagged minimal choices
were ADOPTED by default and are binding unless the code proves them wrong; each was verified
against the shipped code during this plan step and NONE proved wrong:

1. **Offline settlement REUSES the live settle functions** (`settleGenerators → settleDrills →
   settleLabs`, the live fan-out's own functions, in the live order, same input shape) over the
   capped window — no separate offline formula, no second arithmetic. Verified: the three
   functions (`power.ts:46-67`, `:165-190`, `:297-315`) are pure, linear in `elapsedMs` for
   constant-rate windows, and threaded in fan-out order so the post-burn starvation read is the
   EXISTING behaviour. A bespoke closed-form calculator is a drift risk (ledger row 067).
2. **The load chain settles away time and consumes `lastTick`; the live fan-out carries the same
   8 h window guard; `importSave` keeps its shipped shape.** Verified: `loadGame`
   (`storage.ts:38-75`) settles market + per-miner catch-up + one furnace settle but NO producer
   pass, and does NOT consume `lastTick`; the live `tick` (`store.ts:475-504`) settles the
   producers on an UNCAPPED `elapsedMs` while advancing `lastTick` to `nowMs`. Both gaps are the
   row's target. The 061 robot precedent (`autoMiner.ts:219` cap, `:315` one-line delegation,
   `:235/247` full-clock consumption) is the model: cap production, consume the full clock, one
   definition.
3. **The 8-hour cap value is MIRRORED in one new non-legacy constant; `autoMiner.ts` is not
   touched.** Verified: `OFFLINE_CAP_MS = 8 * 3600 * 1000` lives at `autoMiner.ts:23` (the
   do-not-touch list is absolute); the new constant lives in `power.ts` (non-legacy, an active
   062–066 extension point). Hoisting the shared constant is recorded as the merge-time upgrade
   path (research R1).
4. **Fuel-exhaustion boundaries adopt the engine's own single-window semantics** rather than a
   boundary-exact piecewise model. Verified: `settleDrills → drillPower → powerMadePerSec →
   isGeneratorStarved` reads the POST-burn coal balance, and the fan-out threading
   (`generatorsSettled → drillsSettled → labsSettled`) makes drills/labs stop for the
   post-exhaustion remainder automatically (`drills.test.ts:132` locks it).
5. **ZERO new persisted state** (the 066 precedent taken further): the away window derives from
   the existing `lastTick`; the cap is a constant; starvation/stopped counts/split are already
   derived. Verified: `serialize` (`schema.ts:736-746`) maps every power field, `deserialize`
   restores `lastTick` (`:764`), `parsePower` (`:494-590`) degrades gracefully; schema stays v20,
   no migration.

## Summary

Row 067 closes the MVP's persistence loop on the power economy. Two gaps are closed with a
surgical, additive diff and ZERO new persisted state. **(1) Save completeness (audit):** every
amount and research field the branch ships is already mapped and individually proven (062–065
suites); the row ADDS the missing integrated proof — ONE close/reopen cycle exercising the whole
new slice set together (counts, slider, science, researchedIds, coal + every inventory channel,
credits, rng, lastTick) — and records the field → mapping → proof audit. **(2) Offline
settlement:** the engine gains ONE new pure helper, `settleProducers(state, content, elapsedMs)`
(`power.ts`), which applies the 8-hour cap internally (`windowMs = min(elapsedMs,
PRODUCER_OFFLINE_CAP_MS)`) and runs the EXISTING `settleGenerators → settleDrills → settleLabs`
in live fan-out order — the settlement pass, not a copy of it. The helper is wired at BOTH
producer paths: `loadGame` gains ONE capped producer pass after the existing furnace settle and
CONSUMES `lastTick` (advances it to the load moment) so the first live tick cannot re-credit the
away window; the live `tick` fan-out routes its producer chain through the same helper, so a
hidden-tab/sleeping-device gap credits at most 8 hours while the clock consumes the full elapsed.
The cap value mirrors the legacy `OFFLINE_CAP_MS` in one new non-legacy constant (`autoMiner.ts`
untouched). The 064 persisted slider split and the 065 effective-rate seam apply to offline time
automatically (they are persisted reads inside the settle functions). `importSave` keeps its
shipped shape — the live cap makes its first settle safe. Equivalence is byte-identity to
step-by-step replay for constant-rate windows (the SC-008 pattern extended to the producers);
exhaustion windows follow the engine's single-window semantics. Design decisions R1–R9 are
recorded in [research.md](./research.md); the binding contracts are
[contracts/offline-settlement.md](./contracts/offline-settlement.md),
[contracts/cap-guard.md](./contracts/cap-guard.md) and
[contracts/save-roundtrip.md](./contracts/save-roundtrip.md).

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — `break_infinity.js` via the `src/lib/decimal.ts` wrapper
only (`.mul()/.div()/.lt()/.gt()/.lte()` already used in `power.ts`; the settlement is pure
Decimal arithmetic on the shipped rates); no new npm packages (Ponytail rung 4)

**Storage**: NO storage-schema change — ZERO new persisted state (FR-006): `PowerState`
(`model.ts:153-162`) untouched, `CURRENT_SAVE_VERSION` stays **20** (`schema.ts:42`),
`parsePower`/`serialize`/`deserialize`/`migrate.ts` zero diff, no new store actions. The away
window derives from the existing `lastTick` (`model.ts:241`, already persisted and round-tripped
at `schema.ts:753`/`:764`); the cap is a module constant; starvation/stopped counts/split are
already derived. The autosave-on-hide lifecycle (`storage.ts:94-128`) — the done-when's "loses
nothing" close-time write — already exists and is untouched

**Testing**: Vitest, **CI-only per owner policy — the suite never runs locally**. `tests/unit/mining/save.storage.test.ts`
is EXTENDED with the 067 integration cases (integrated round-trip; 4 h equivalence; 10 h cap;
exhaustion; no-double-credit after load; hidden-tab gap) in new `describe` blocks + a new
producer-state fixture builder; its existing FR-014.a (`:48`) and SC-008 (`:59`) market tests pass
UNMODIFIED (legacy isolation). Expected green UNMODIFIED: `power.test.ts`, `drills.test.ts`,
`labs.test.ts`, `coal-research.test.ts` (settle functions reused unchanged), `autoMiner.test.ts`
(`autoMiner.ts` untouched), the migration suites (no migration), `village.test.ts` +
`VillagePanel.test.tsx` (time-independent), `PowerPanel.test.tsx` / `CoalResearchPanel.test.tsx`
(no UI change). `tests/smoke/app.test.tsx`: the tick-path baseline arithmetic is RE-VERIFIED
against the new fan-out guard (a fresh session's first ticks are unaffected — the guard bites only
above 8 h); the combat regex + buy-label uniqueness are untouched (no new copy). Local gates:
`typecheck`, `lint`, `build` ([quickstart.md](./quickstart.md))

**Target Platform**: browser; fixed 1280×720 stage scaled to fit (`src/lib/viewport.ts`);
Telegram Mini App host unchanged. The settlement is engine/save-only — no platform surface

**Project Type**: web app (idle mining game) — touches two of the four layers downward:
`engine/` (`power.ts`: the cap constant + the `settleProducers` helper; `save/storage.ts`: the
load-chain producer pass + clock consumption) → `state/` (`store.ts`: the live fan-out routes
through the helper). `content/` takes ZERO diff (no new content — the settlement reads the shipped
authored rates generically). `ui/` takes ZERO diff (FR-011 — no visual surface)

**Performance Goals**: 60 fps unchanged — the live fan-out adds ONE `Math.min` per tick (the cap);
the load-time settlement is O(1) (three Decimal-arithmetic passes over the capped window, never a
frame replay — Constitution Technical Standards "offline catch-up computed in O(1)/bounded steps")

**Constraints**: no `Math.random()` / `Date.now()` under `src/engine/` (FR-008 — windows ride in as
parameters); no native `number` arithmetic on unbounded quantities (FR-009 — coal/burn/dig/science
stay `Decimal`; counts/slider are bounded native integers, the R9 precedent); no combat vocabulary
(standing smoke regex gate — no new copy); the do-not-touch list (`autoMiner.ts`, resolver/stages,
shafts/veins/backpacks, `migrate.ts`) takes ZERO diff (FR-007); `importSave` keeps its shipped
shape (Scope decision 2); NO code comments in new code or artifact code examples (FR-012 — the
owner rule; every example in this feature's artifacts carries none, and the cap constant's
"mirrors the legacy value" documentation lives in research.md/contracts, never in a code comment)

**Scale/Scope**: ~4 source files + 1 extended test file — `power.ts` (one constant + one helper),
`store.ts` (the fan-out producer chain → one helper call + import), `storage.ts` (the load-chain
producer pass + clock consumption + import); `save.storage.test.ts` extended. ZERO diff:
`model.ts`, `state.ts`, `schema.ts`, `migrate.ts`, `autoMiner.ts`, the 062–066 engine surfaces,
every UI component, `content/mining.ts`

## Constitution Check

*GATE: passed before Phase 0 research; RE-CHECKED after Phase 1 design — no violations;
Complexity Tracking stays empty. Checked against the branch's `.specify/memory/constitution.md`
(v3.1.0 — Principles I–XIII, VIII retired).*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | ✓ [spec.md](./spec.md) is the binding SDD entry (commit `b2e26f0`; the five flagged choices adopted by the coordinator 2026-12-23 and verified against the code in this plan); this plan + contracts + tasks follow the mandated flow on the row's branch shape |
| II | Data-Driven Content | ✓ NO content change — the settlement reads the shipped authored rates/knobs (`generators[0]`, `drills[0]`, `labs[0]`, `tuning`) generically; no new content entries, no engine fork; the cap is a non-legacy constant, not authored content |
| III | Decimal Everywhere | ✓ FR-009 — coal stock, burn demand, dug coal and science gain stay `Decimal` via the wrapper (the settle functions' shipped arithmetic); counts and the slider are bounded native integers (the R9 identity/count precedent), not unbounded quantities |
| IV | Deterministic Engine | ✓ FR-008 — `settleProducers` and the load pass are pure and clock-free (windows ride in as parameters; `nowMs` is read only at the `storage.ts`/`store.ts` boundary, never inside the engine); `state.rng` is never touched by the settlement; seeded tests reproduce the exact boundaries (4 h equivalence, 8 h cap, exhaustion) bit-for-bit |
| V | Save Compatibility | ✓ FR-006/FR-010 — ZERO new persisted state, no version bump (stays v20), no migration, no parse/serialize branches; `loadGame` never throws (a malformed/absent power slice degrades to authored defaults with the `mine.power` warning exactly as shipped — `parsePower`); the new settlement runs inside the same never-throws load boundary; the save-migration suites are not re-pointed |
| VI | Incremental Shippable Slices | ✓ US1 (save completeness), US2 (away settlement) and US3 (end-to-end cap) are independently testable; each delivers its roadmap clause alone (item 1 "save all amounts and research" / item 2 "same production rules capped at 8 h") |
| VII | Player-Respecting Design | ✓ the away credit is capped and honest (no uncapped windfalls, no silent loss); the done-when is the player's promise ("loses nothing, adds no more than 8 hours"); the 064 slider stays a visible allocation instrument; no buried state |
| VIII | (RETIRED 2026-12-17) | ➖ n/a — durable knowledge lives in the Feature Ledger + this feature dir |
| IX | Model-Tiered Delegation | ✓ plan step = orchestrator tier (this chat); implementation routes per the matrix at the tasks step |
| X | Ponytail Minimalism | ✓ ladder applied throughout research: ZERO new state (rung 1 — the state does not need to exist); the settlement REUSES the three shipped settle functions (rung 2/4 — no new formula); ONE thin helper for a two-call-site reuse of a binding order (rung 6 — the minimum that works, no drift); no new module, no new store action, no UI; the cap duplication is the minimum forced by the absolute do-not-touch list (Scope decision 3), with the upgrade path recorded for merge time |
| XI | Composable Extraction Resolver | ✓ the resolver is NOT forked and NOT edited — `settleProducers` is a thin orchestration helper beside the settle functions; the offline pass rides the existing settle chain (the resolver's stage registry is untouched); the do-not-touch list takes zero diff; no combat code anywhere (standing gate) |
| XII | Frontend-Design Gate | ✓ FR-011 — data/engine/save-only row, NO visual surface; the gate is NOT triggered (the "while you were away" summary is the roadmap's improve-later, noted only — Scope decision 6). If the implement step adds any visual element, the gate fires before any UI edit and Scope decision 6 is revisited |
| XIII | Power Allocation, Era Progression, Always-Visible Goals | ✓ the 064 slider stays the allocation instrument — offline time allocates through the SAME persisted `labSharePercent` read; no goal is buried or reset by the settlement; production rules are the player's visible rules, applied identically away |

**Quality gates planned**: spec acceptance scenarios mapped in [quickstart.md](./quickstart.md)
§2; typecheck/lint/test green in CI (tests CI-only); Feature Ledger row 067 updated at implement;
ponytail engaged + `/ponytail-debt` run (no `ponytail:` marker is expected to be introduced this
row); `/frontend-design` gate NOT triggered (FR-011 exemption); the zero-state contract (SC-006)
proven by the audited suites + the field-mapping table in [contracts/save-roundtrip.md](./contracts/save-roundtrip.md).

## Project Structure

### Documentation (this feature)

```text
specs/067-saving-offline/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # binding spec (specify step, commit b2e26f0 — flagged choices adopted, recorded above)
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — the zero-new-state derivation tables, the field → mapping → proof audit, transitions
├── quickstart.md        # Phase 1 — validation guide (CI policy + SC map + dev-server pass + implement checklist)
├── contracts/
│   ├── offline-settlement.md  # Phase 1 — the settlement pass, load-chain + live integration, exhaustion, equivalence, importSave (binding)
│   ├── cap-guard.md           # Phase 1 — the 8 h cap constant, both-path binding, no-double-credit, the 061 lesson, upgrade path (binding)
│   └── save-roundtrip.md      # Phase 1 — the FR-001 integrated round-trip test contract + the field-mapping audit table (binding)
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── engine/
│   ├── power.ts              # + PRODUCER_OFFLINE_CAP_MS (exported constant, mirrors OFFLINE_CAP_MS — research R1);
│   │                         #   + settleProducers(state, content, elapsedMs) (exported pure helper: caps internally,
│   │                         #   runs settleGenerators → settleDrills → settleLabs in fan-out order — research R2).
│   │                         #   The three settle functions, split, floor rule, prices, buys, buyCoalResearch,
│   │                         #   coalResearchViews, villageView, powerSlice: ZERO diff
│   └── save/
│       ├── storage.ts        # loadGame: ONE capped producer pass after the existing furnace settle + consume lastTick
│       │                     #   (advance to nowMs) — research R3; importSave + the no-save path: ZERO diff
│       ├── schema.ts         # ZERO diff (CURRENT_SAVE_VERSION stays 20; parsePower/serialize/deserialize unchanged)
│       └── migrate.ts        # ZERO diff (do-not-touch; no migration)
├── state/
│   └── store.ts              # tick fan-out: the inline three-call producer chain → settleProducers(furnaceSettled,
│                             #   content, elapsedMs) (the helper caps internally); lastTick = nowMs (full consumption,
│                             #   store.ts:479) UNCHANGED — research R4; + import. All other actions: ZERO diff
├── engine/autoMiner.ts       # ZERO diff (do-not-touch — holds OFFLINE_CAP_MS, the fill core, offlineCatchUpMiner)
├── engine/model.ts           # ZERO diff (PowerState unchanged)
├── content/mining.ts         # ZERO diff (no new content)
└── ui/                       # ZERO diff (FR-011 — no visual surface)

tests/
├── unit/mining/save.storage.test.ts  # EXTENDED — new describe blocks: integrated round-trip (US1/FR-001), 4 h
│                                     #   equivalence (US2/SC-002), 10 h cap (US2/SC-002b), exhaustion (US2/SC-003),
│                                     #   no-double-credit after load (US3/SC-004), hidden-tab gap (US3/SC-004) +
│                                     #   a new producer-state fixture builder. FR-014.a (:48) + SC-008 (:59) UNMODIFIED
└── (audited, expected green UNMODIFIED — verdicts in research R9: power.test.ts, drills.test.ts, labs.test.ts,
     coal-research.test.ts, autoMiner.test.ts, save-migration-v7..v20 + migrate.v4tov5/v5tov6, village.test.ts,
     VillagePanel.test.tsx, PowerPanel.test.tsx, CoalResearchPanel.test.tsx; smoke app.test.tsx re-verified,
     no change expected)
```

**Structure Decision**: single-project web app (existing layout); the dependency flow is respected
— the pure engine helper first (`power.ts`), the two call-site wirings next (`store.ts` live
guard, `storage.ts` load pass), tests last. NO new engine module, NO new store surface, NO content
and NO UI change (research R1/R9): the settlement extends `power.ts` (its inputs ride its slice and
its settle functions), and the two producer paths wire to it. `state/store.ts` is touched ONLY to
route the existing fan-out through the helper (a semantically-neutral refactor for ≤ 8 h windows —
research R4); it is NOT on the do-not-touch list and FR-004 mandates the live guard there.

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: `power.ts` (the cap constant + `settleProducers`) → `store.ts` (route the
   fan-out through the helper) → `storage.ts` (the load-chain producer pass + clock consumption) →
   tests (`save.storage.test.ts` extended) → gates. Engine-only tasks; NO `/frontend-design` gate
   (FR-011 exemption — no UI surface). Ponytail engaged for every code task (Principle X).
2. **Binding contracts**: [contracts/offline-settlement.md](./contracts/offline-settlement.md),
   [contracts/cap-guard.md](./contracts/cap-guard.md) and
   [contracts/save-roundtrip.md](./contracts/save-roundtrip.md) are the implement step's spec —
   the helper signature, the cap location, the load/live wiring, the exhaustion semantics, the
   equivalence requirements and the round-trip field table are decided there; do not re-litigate
   without an owner decision. The 062–066 contracts stay binding for their surfaces (the settle
   functions, the split, the rate seam, the village take zero diff).
3. **The settlement pass reuses, never forks (Scope decision 1 / FR-002)**: `settleProducers`
   runs the THREE shipped settle functions in fan-out order over the capped window — it adds NO
   arithmetic of its own beyond the `min(elapsed, cap)`. The three settle functions, the split,
   the floor rule, the rate seam and every 065 helper take zero diff. If implementation feels the
   need for a second settlement formula or a settle-signature change, the design is wrong — stop
   and record it.
4. **The cap lives in ONE place (the 061 lesson)**: `PRODUCER_OFFLINE_CAP_MS` is applied INSIDE
   `settleProducers`; both producer paths (load + live) route through the helper, so neither
   duplicates the cap. The clock (`lastTick`) consumes the FULL elapsed on BOTH paths (load:
   advanced to `nowMs`; live: `store.ts:479` already does) while production is capped — the exact
   061 `advanceRobotMiner` semantics (`autoMiner.ts:219/235/247`). `autoMiner.ts` takes zero diff.
5. **The load chain consumes the clock (no double credit — FR-004/SC-004)**: `loadGame` settles
   the away window (`nowMs − settled.lastTick`, capped inside the helper) AFTER the furnace settle,
   then advances `lastTick` to `nowMs`, so the first live tick computes a near-zero elapsed and
   adds nothing producer-side. The no-save path (`raw === null`) returns
   `createInitialMiningState(content, nowMs)` UNCHANGED (US2 scenario 5). `importSave` keeps its
   shipped shape (market + furnace only) — the live cap makes its first settle safe (Scope
   decision 2); no import-specific settlement code.
6. **Zero new persisted state (FR-006/SC-006)**: `model.ts`, `schema.ts`, `migrate.ts`, `state.ts`
   take ZERO diff — no field, no seed, no parse branch, no serialize change, no version bump. The
   away window derives from the existing `lastTick`; the cap is a constant. The save-migration
   suites must NOT be re-pointed. If implementation feels the need for a new persisted field, the
   derivation design is wrong — stop and record it (Scope decision 5 is binding).
7. **Equivalence is required only where the legacy pattern proves it (FR-005/SC-002)**:
   constant-rate (fuel-sufficient) windows are byte-identical to chunked step-by-step replay (the
   SC-008 pattern extended — Decimal `.toString()` comparison); exhaustion windows follow the
   engine's single-window semantics (research R5); a > 8 h window credits exactly 8 h (pinned to
   the 8-h totals, NOT compared to an uncapped 10-h replay). Test values are chosen so the Decimal
   arithmetic is exact (clean integers — the `drills.test.ts:119` "ten 1-s windows" precedent).
8. **No hardcoded ids, no combat vocabulary, no code comments (FR-011/FR-012)**: the settlement
   reads content generically (no coal-research id appears in engine logic); no token from the
   smoke regex `COMBAT_FORBIDDEN` (`tests/smoke/app.test.tsx:22` — bans `skill`, `floor`, `zone`,
   `tower` too) is introduced; NO code comments anywhere in this row's code or examples (the cap
   constant's "mirrors the legacy value" documentation lives in research R1 / contracts, never in
   a code comment — the constant name is self-documenting).
9. **CI-only policy**: never run the Vitest suite locally; local gates are typecheck/lint/build
   (+ optional dev-server observation, [quickstart.md](./quickstart.md) §3). CI carries
   SC-001…SC-008.
10. **Branch mechanics**: this step's artifacts commit directly to `coal-era` and push (no PR —
    sandbox row); the implement step cuts `HOT5/067-saving-offline` + PR into `coal-era`,
    auto-merge on green (SC-008). Commit-message conventions per branch history (`plan(067): …`
    for this step). Feature Ledger row 067 updated at implement time; `/ponytail-debt` runs
    before "done".
11. **Do not touch (FR-007, absolute)**: `autoMiner.ts` (all exports — the cap constant, the fill
    core, `tickMiner`, `offlineCatchUpMiner`), resolver/stages, shaft/vein/backpack/durability
    logic, market math, `migrate.ts`, `CURRENT_SAVE_VERSION`, 062's fuel-bound sell guards, the
    legacy research machinery, AND the shipped 065/066 surfaces — zero diff across the board. The
    legacy offline catch-up for the OLD producers (market grid, robots, furnace) is byte-unchanged
    for the same inputs; the storage SC-008 market test passes unmodified.