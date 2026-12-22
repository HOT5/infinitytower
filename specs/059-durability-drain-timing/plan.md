# Implementation Plan: Pickaxe Durability Drains on Mined-Out Blocks, Not Per Strike

**Branch**: `HOT5/059-pickaxe-durability-drain-timing` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

One timing change to the 028 tool economy: the equipped pickaxe's durability
drops **once per mined-out block** instead of once per swing. The break event
already exists — `hitExtract` clears `blockProgress` when
`hitsLanded ≥ densityTier × hitsPerDensityTier` — so the plan adds a single
`blockBroken` outcome flag at that branch, widens `ResolveResult` with it, and
gates the store's **existing** `applyWear` call on it. `applyWear`'s math is
untouched (clamp at 0, absent-key-reads-full, same-reference no-ops); the
per-tier wear field is mechanically renamed `wearPerSwing` → `wearPerBlock`
(values stay authored `d(1)` — owner: timing only, no retune). Robots stay
exempt by construction (they never route through `reduceSwing`), saves need no
migration (persisted shapes unchanged), determinism is untouched (no new PRNG
draws or clock reads), and no UI surface changes (FR-012 — the silent
durability bar keeps rendering live values). All decisions resolved in
[research.md](./research.md) — no NEEDS CLARIFICATION remains.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts` (Constitution III). No new dependencies — every piece
exists: the break branch in `hitExtract`, the `applyWear` helper, the
`resolve` → `reduceSwing` result channel that 036 mining XP already uses.

**Storage**: localStorage saves, versioned JSON envelopes (`src/engine/save/`).
**UNTOUCHED** — no version bump, no migration (FR-009; research R4): the
persisted `pickaxeDurability` map and `blockProgress` shapes are unchanged;
only the frequency of decrements changes, and frequency is not persisted.

**Testing**: Vitest, CI-only (owner policy — tests authored TDD-first, never
run locally; CI runs typecheck/lint/test on the PR). Store-level acceptance
tests follow the 036 `xp-accrual.test.ts` pattern (pinned coal-only fixture,
seeded RNG, exact Decimal assertions).

**Target Platform**: desktop web (existing game), offline-capable, local-first.

**Project Type**: incremental idle game; layered architecture
`content/ → engine/ → state/ → ui/` (dependencies point downward only).

**Performance Goals**: 60 fps UI unchanged; the swing path gains one boolean
field read and loses a per-swing state write (strictly less work); no tick-loop
cost.

**Constraints**: engine purity (no `Math.random`/`Date.now` in engine);
determinism — zero new RNG draws, `rng.counter` invariant unchanged (FR-010);
save-forward compatibility with NO migration (FR-009); Decimal for all wear
and durability math (FR-011); no numeric retune (owner decision — binding);
no new UI surface (FR-012 — Principle XII gate not applicable, research R8).

**Scale/Scope**: 7 source files touched (1 content rename, 4 small engine
edits, 1 comment, 1 store gate), 1 new test file, 3 test files renamed/
extended. Zero new modules, zero new dependencies, zero schema changes.

## Constitution Check

*GATE: passed before Phase 0 (research.md) and re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | spec.md binding (commit 2e83130); this plan → tasks → implement; no scope widened. |
| II. Data-Driven Content | ✅ | The per-block wear amount stays authored content data (`PickaxeTier.wearPerBlock`, one entry per tier — already exists). No engine fork: the resolver fold is byte-identical; the change is the sanctioned additive-widen seam (v6 `ctx.yields` precedent). |
| III. Decimal | ✅ | Wear amount and durability map remain `Decimal` end-to-end (FR-011); `applyWear` math unchanged. |
| IV. Deterministic/Seeded | ✅ | `blockBroken` derives from existing control flow — zero new PRNG draws, `rng.counter` advances identically (research R5); no clock reads; stage purity grep gates untouched. |
| V. Save Compatibility | ✅ | No version bump, no migration (FR-009, research R4): `pickaxeDurability` and `blockProgress` persist exactly as today; reload-mid-block cannot double-drain (the drain is tied to the break event inside one `resolve` call). `schema.ts`/`migrate.ts`/`storage.ts` untouched. |
| VI. Incremental Slices | ✅ | Single shippable behavior change; US1 (core timing) is independently testable, US2/US3 are regression coverage of the same slice. |
| VII. Player-Respecting | ✅ | The durability readout keeps rendering live values — honest numbers, clearer cause-and-effect (wear tracks output, not effort); no dark patterns. |
| VIII. (RETIRED) | n/a | No external KB capture (constitution v3.0.0). |
| IX. Model-Tiered Delegation | ✅ | Plan authored at coordinator tier; implement step routes to the cheapest capable worker per the matrix. |
| X. Ponytail | ✅ | Skill ACTIVE mandated for implement; ladder applied in research (reuse: existing break branch, existing `applyWear`, 036 result-channel precedent; no new modules/deps/knobs — R1 alternatives rejected as over-built); `/ponytail-debt` run post-implementation. |
| XI. Composable Extraction | ✅ | No resolver fork, no per-ore branches, no new stage: one outcome flag on the existing `hitExtract` break branch, surfaced through the existing `ResolveResult` channel. Robot exemption stays structural (R6). |
| XII. Frontend-Design Gate | ✅ (n/a) | No UI surface change (FR-012, research R8): no React/CSS/layout file touched; the gate does not apply to engine/content/state-only changes. Any future break-feedback is its own gated change. |

**Gates: PASS — no violations; Complexity Tracking stays empty.**

## Project Structure

### Documentation (this feature)

```text
specs/059-durability-drain-timing/
├── spec.md                          # binding (commit 2e83130)
├── plan.md                          # This file
├── research.md                      # Phase 0 — R1…R10 (all decisions resolved)
├── data-model.md                    # Phase 1 — entities + the blockBroken seam
├── quickstart.md                    # Phase 1 — validation guide (CI + manual)
├── contracts/
│   └── durability-drain-timing.md   # binding contract (signal seam, gating,
│                                    #   rename, FR mapping) — supersedes
│                                    #   028 tool-economy.md §3 CALL TIMING only;
│                                    #   §1/§2/§4/§5/§6 remain binding
└── tasks.md                         # Phase 2 (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # MODIFY — rename PickaxeTier.wearPerSwing →
│                                    #   wearPerBlock (field + doc comment, 7 tier
│                                    #   entries values UNCHANGED d(1), validator
│                                    #   check + message, §1145 comment). No other
│                                    #   content edits.
├── engine/
│   ├── mining/
│   │   ├── extractable.ts           # MODIFY — ExtractionContext gains optional
│   │   │                            #   `blockBroken?: boolean` (outcome
│   │   │                            #   accumulator, default unset; +1 doc line).
│   │   ├── stages/hitExtract.ts     # MODIFY — break branch sets
│   │   │                            #   `blockBroken: true` (one field on the
│   │   │                            #   existing return object); header doc
│   │   │                            #   updated (draw table UNCHANGED).
│   │   ├── resolver.ts              # MODIFY — ResolveResult gains
│   │   │                            #   `blockBroken: boolean`; return adds
│   │   │                            #   `blockBroken: ctx.blockBroken ?? false`.
│   │   │                            #   Fold + actionStages UNCHANGED.
│   │   └── toolWear.ts              # MODIFY — `tier.wearPerSwing` →
│                                    #   `tier.wearPerBlock`; doc comment: called
│                                    #   on block-break events only (059), math
│                                    #   untouched.
│   ├── model.ts                     # MODIFY — pickaxeDurability doc comment:
│                                    #   decremented by wearPerBlock per mined-out
│                                    #   block (comment only; shape unchanged).
│   └── save/                        # NOT TOUCHED (FR-009 — no bump, no migration).
├── state/
│   └── store.ts                     # MODIFY — reduceSwing tail:
│                                    #   `return result.blockBroken ? applyWear(next, content) : next;`
│                                    #   + comment update (028→059 timing). No
│                                    #   other reducer touched.
└── ui/                              # NOT TOUCHED (FR-012 — readout renders live
                                     #   durability; no surface change).

tests/
├── unit/mining/
│   ├── durability-timing.test.ts    # NEW — acceptance suite (US1/US2/US3,
│   │                                #   SC-001/SC-003/SC-005; xp-accrual pattern).
│   ├── hitExtract.test.ts           # MODIFY — flag assertions (break sets,
│   │                                #   partial/depleted leave unset).
│   └── toolWear.test.ts             # MODIFY — rename references; semantics
│                                    #   unchanged.
├── unit/content/
│   └── mining-content.test.ts       # MODIFY — rename + validator negative case.
└── unit/ui/
    └── ToolPanel.test.tsx           # MODIFY — fixture rename (typecheck only).

# NOT touched (verified — research R2/R4/R6/R7): save/schema.ts, save/migrate.ts,
# save/storage.ts, autoMiner.ts, economy.ts (repair), resolver fold + actionStages,
# all other stages, every src/ui/** file, existing migration tests v16–v19.
```

**Structure Decision**: single-project layout as above. Zero new source files
(ponytail rung 1: the break event, the wear helper, and the result channel all
already exist); one new TEST file. The seam is the existing stage→ctx→
ResolveResult→store channel — the same one 036 mining XP rides.

## Complexity Tracking

No Constitution violations — table intentionally empty.