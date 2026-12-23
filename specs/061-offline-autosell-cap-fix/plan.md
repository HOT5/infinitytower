# Implementation Plan: Offline Auto-Sell Absence Pays Beyond the 8-Hour Cap

**Branch**: `HOT5/061-offline-autosell-cap-fix` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

One uniform guard in the shared fill core fixes a live economy bug: with the
056 Auto-Sell upgrade owned, an absence longer than the 8-hour offline cap
pays far more than 8 hours, because `advanceRobotMiner` credits only the
time-to-fill and advances the clock by that credited time only
(`autoMiner.ts:209/218`), Auto-Sell restores backpack headroom, and the
uncapped online `tickMiner` then pays the leftover clock remainder frame by
frame. Per the owner's directed shape (spec Input, verbatim), the guard sits
at the ONE point both `tickMiner` and `offlineCatchUpMiner` route through —
`advanceRobotMiner` — with no per-caller special cases: **per pass-through,
credit at most `min(E, 8 h)` of production and consume the FULL real elapsed
against the miner clock**. Auto-Sell on: closed-form cycling credit
(`rate × W` total, deposited transiently over capacity, sold by the
byte-unchanged `maybeAutoSell` at settled prices — O(1), no per-cycle loop,
FR-009). Auto-Sell off: the existing single-fill/excess-cut path, additionally
capped by the window (slow-robot edge). The offline entry's own 8-h cap line
(`:280`) is DELETED — keeping it double-pays (research R5) — and
`offlineCatchUpMiner` converges to a one-line delegation to `tickMiner`. No
save migration, no new persisted state, no UI change, no resolver fork; tests
are pure engine cases (a) reload / (b) save import via first tick / (c)
hidden-tab resume / (d) normal frames unchanged, CI-only. All three
spec-deferred design questions are resolved in [research.md](./research.md)
(R2 per-pass-through, R3 frame equivalence, R4 closed-form credit through the
unchanged sell step) — no NEEDS CLARIFICATION remains.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; Vitest for tests.

**Primary Dependencies**: break_infinity.js `Decimal` via the single wrapper
`src/lib/decimal.ts` (Constitution III). No new dependencies — the guard
reuses `OFFLINE_CAP_MS`, the existing core, the existing idle paths, and the
existing unchanged sell step (`maybeAutoSell` → `sellMinerOre` →
`minerBackpackValue`).

**Storage**: localStorage saves, versioned JSON envelopes (`src/engine/save/`).
**UNTOUCHED** — no version bump (stays v6), no migration, no new persisted
fields (FR-006; research R6): `lastSwingMs` keeps its persisted shape
(`schema.ts:60/270/578`); only its consumption RULE changes (full real elapsed
per pass-through). The transient over-capacity backpack exists solely inside
one synchronous call chain and never serializes (data-model §4).

**Testing**: Vitest, CI-only (repo policy — tests authored, never run locally;
local gates are typecheck + lint). Pure engine tests, fixed timestamps,
structural assertions per the existing `tests/unit/autoMiner.test.ts`
convention ("never exact fractional amounts") plus exact Decimal scaling where
permits (4 h total == 8 h reference ÷ 2). One new describe block in the
existing file (research R8).

**Target Platform**: desktop web (existing game), offline-capable, local-first.

**Project Type**: incremental idle game; layered architecture
`content/ → engine/ → state/ → ui/` (dependencies point downward only).

**Performance Goals**: 60 fps UI unchanged; the hot path gains one `Math.min`
and one branch per pass-through (FR-005 — no per-frame overhead beyond the
uniform rule); offline catch-up stays O(1)/closed-form (FR-009 — never a
per-cycle simulation loop or frame replay).

**Constraints**: engine purity (no `Math.random`/`Date.now` under `src/engine/`
— time is an input, FR-007); Decimal for all production/rate/credit quantities
(FR-008); one rate formula, no fork (FR-010 — `robotFillRates` untouched);
save-forward compatibility with zero migration (FR-006); no UI surface change
(FR-011 — Principle XII gate excluded by its own scope clause); cap value
stays authored `OFFLINE_CAP_MS = 8 h` (FR-012).

**Scale/Scope**: one engine file (`src/engine/autoMiner.ts`) + one test file
(`tests/unit/autoMiner.test.ts`) + comment-only touch (`src/engine/model.ts`
doc). ~8–10 new `it` blocks; diff is a guard, a deletion (the `:280` cap
line), a one-line delegation, and doc updates.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design —
passes (no design choice violates any principle; the one spec-internal tension
— the "partial fill stays unsold" edge bullet vs FR-009 closed-form credit —
is resolved in research R4 without violating the constitution).*

Checked against `.specify/memory/constitution.md` **as it exists on this
branch (v3.0.0, Principles I–XII; VIII retired 2026-12-17)**. The unmerged
docs branch (`HOT5/roadmap-v2-docs`, v3.1.0, I–XIII) is NOT referenced.

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This plan implements spec.md @ `b4426ba` (revision 1, owner-directed full SDD flow); the defect is code-not-matching-documented-intent (the 8-h cap is authored 021/024 semantics). No behavior beyond the spec is planned. |
| II. Data-Driven Content | ✅ | No content changes; `OFFLINE_CAP_MS` stays as authored (FR-012); no new engines paths — the guard is accounting inside the existing core. |
| III. Decimal Everywhere | ✅ | Window production is `rate.mul(d(windowMs))` per channel; rates/capacities/credits stay Decimal via the wrapper (FR-008). `elapsedMs`/`windowMs` remain native ms — time anchors, not unbounded gameplay quantities (existing convention, model.ts R9). |
| IV. Deterministic Engine | ✅ | No new `Math.random()`/`Date.now()` under `src/engine/`; time is an input (`nowMs`); the core stays pure (no vein, no RNG draws); tests use fixed timestamps and assert exact outcomes (FR-007). |
| V. Save Compatibility | ✅ | No schema change, no migration, no new persisted state (FR-006); existing saves load identically with zero warnings; the fix stops future over-credit and never claws back earned credits (research R6). |
| VI. Incremental Slices | ✅ | One engine change + tests, independently shippable; story 1 (the cap) alone is the MVP fix; stories 2–3 are preservation coverage in the same diff. |
| VII. Player-Respecting Design | ✅ | Restores the honest, documented idle ceiling uniformly across every resume mode (reload, import, hidden-tab); the plateau makes the cap honest and predictable (FR-001/SC-004). The hidden-tab change is owner-directed, not a dark pattern in either direction. |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem is not used; durable knowledge lives in the Feature Ledger and these artifacts. |
| IX. Model-Tiered Delegation | ✅ | Process principle: this plan step runs on the orchestrator tier; the implement step routes code/tests per the matrix (clear-task implementation → Sonnet tier; CI commands → Haiku tier). No spec impact. |
| X. Ponytail Minimalism | ✅ | Ladder audited (research R11): guard reuses the existing core/constants/sell step/fixtures; the `:280` cap line is a DELETION (deletion over addition); `offlineCatchUpMiner` converges to a one-line delegation; no new state, files under `src/`, or dependencies. Ponytail skill MUST be active for the implement step; `/ponytail-debt` runs post-implementation (quality gates 5–6). |
| XI. Composable Extraction | ✅ | The shared fill core and "one rate formula, no fork" invariant hold (FR-010 — `robotFillRates` untouched); the fix lives in the automation/offline seam, not the resolver; no combat code anywhere. |
| XII. Frontend-Design Gate | ✅ | Engine/state-only — no React/CSS/layout/interaction surface changes (`src/ui/**` untouched; the transient over-capacity backpack never renders); the gate's own scope clause excludes it (FR-011, research R10). |

**Gate verdict**: PASS — no violations, no Complexity Tracking entries needed.

## Project Structure

### Documentation (this feature)

```text
specs/061-offline-autosell-cap-fix/
├── spec.md                          # feature spec (revision 1, b4426ba)
├── checklists/requirements.md       # spec quality checklist (done at specify)
├── plan.md                          # This file (/speckit-plan output)
├── research.md                      # Phase 0 — R1..R11, resolves the 3 deferred questions
├── data-model.md                    # Phase 1 — quantities, invariants, transient state
├── quickstart.md                    # Phase 1 — CI + manual validation guide
├── contracts/
│   └── offline-cap-guard.md         # Phase 1 — binding guard contract + test obligations
└── tasks.md                         # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/engine/
├── autoMiner.ts                     # MODIFIED — the whole fix:
│                                    #   · advanceRobotMiner: window guard (W = min(E, 8h)),
│                                    #     Auto-Sell closed-form cycling credit (unclamped
│                                    #     transient deposit), Auto-Sell-off creditedMs uses W,
│                                    #     clock consumes FULL elapsed on the producing path
│                                    #   · offlineCatchUpMiner: DELETE the :280 entry cap line;
│                                    #     become a one-line delegation to tickMiner
│                                    #   · doc comments updated (core + both entries)
├── model.ts                         # COMMENT-ONLY — lastSwingMs doc: "advanced by the full
│                                    #   real elapsed per pass-through" (field shape untouched)

tests/unit/
└── autoMiner.test.ts                # EXTENDED — new "061 uniform cap guard" describe block:
                                     #   tests (a)–(d) + within-cap preservation + plateau +
                                     #   interaction guards; Auto-Sell state helper; totalValue
                                     #   helper (credits delta + minerBackpackValue)

# NOT touched (verified — research R4/R5/R6/R9/R10): save/schema.ts, save/migrate.ts,
# save/storage.ts (loadGame loop + importSave unchanged — signatures stable),
# state/store.ts, src/ui/** (no surface change), src/content/mining.ts,
# mining/backpack.ts (backpackHeadroom's zero-clamp is relied upon, not modified),
# mining/resolver.ts + stages (no resolver fork), market.ts / furnace.ts,
# all existing test blocks (verified green unmodified — research R8).
```

**Structure Decision**: single-project engine fix — one modified engine file,
one extended test file, one comment-only touch. Test placement follows the
spec's two options by choosing the existing `tests/unit/autoMiner.test.ts`
(ladder rung 2: the offline/auto-sell describe blocks, fixtures, and assertion
convention already live there; research R8).

## Key design resolutions (summary — details in research.md)

1. **Per-pass-through cap, not cumulative** (R2): the owner's directed wording
   is a per-pass rule by construction; a cumulative rule would need persisted
   budget state + recharge semantics (FR-006 violation). Full clock consumption
   self-limits total credit to real time. Residual risk documented: repeated
   sub-cap gaps (e.g. two 7 h hidden absences) sum past 8 h — bounded by real
   time, each absence still ≤ 8 h; flagged to the coordinator, not a blocker.
2. **Normal frame ticks unchanged** (R3): frame elapsed (~16 ms) ≪ 8 h and ≪
   fill time (~30 min) → `windowMs = E` → both branches reduce bit-identically
   to today's formulas; test (d) proves it.
3. **Closed-form window credit through the unchanged sell step** (R4): Auto-Sell
   on credits `rate × W` total via a transient unclamped deposit that the
   byte-unchanged `maybeAutoSell` sells (`backpackHeadroom` clamps negatives to
   ZERO → the sell branch fires; `sellMinerOre` prices the whole backpack).
   O(1), no per-cycle loop (FR-009). The spec's "partial fill stays unsold"
   edge bullet yields to the directed semantics ("backpack ending empty or
   partially filled") — totals identical, composition differs at the window
   edge; documented, flagged in worker_done.
4. **The `:280` entry cap is deleted, not kept** (R5): keeping it double-pays
   (20 h absence → 8 h offline + 8 h first online tick = 16 h). Entries
   converge; the cap lives in exactly one place.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

None — the Constitution Check passes with no violations (table above).