# Specification Quality Checklist: Saving & Offline (MVP Step 6 — coal era)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed and NO owner questions were asked (NO QUESTIONS RULE, owner 2026-12-23) — every ambiguous point got a coherent minimal choice recorded under "Scope decisions" and mirrored in "Owner-visibility flags" for the specify report; the owner may redirect any of them, which amends the spec before the plan step. Choices made: (1) the offline settlement REUSES the live producer settle functions (`settleGenerators → settleDrills → settleLabs`, live order) over the capped window — no separate offline formula; (2) the load chain settles away time and consumes `lastTick` (no first-tick double credit — the 061 lesson, "the offline path owns the cap end-to-end" per ledger row 067), the live fan-out carries the same 8-hour window guard for hidden-tab gaps, and `importSave` keeps its shipped shape because the live cap already makes its first settle safe; (3) the 8-hour cap value is MIRRORED in one new non-legacy constant, not imported from `autoMiner.ts` — the do-not-touch list is absolute; hoisting the constant is recorded as the merge-time upgrade path; (4) fuel-exhaustion boundaries follow the engine's own single-window semantics (063's shipped, test-locked post-burn read) — byte-identity with fine-grained step replay is required only for constant-rate windows (the legacy SC-008 pattern extended); (5) ZERO new persisted state (066 precedent taken further): the window derives from the existing `lastTick`, no `PowerState` field changes, schema stays v20, no migration, no new store actions; (6) no UI surface — the "while you were away" summary is the roadmap's improve-later, noted only; the `/frontend-design` gate is exempt (data/engine/save-only row).
- **Save-completeness audit (FR-001 — field → mapping → proof, verified against `coal-era` @ `4007143`)**: `generatorCount` → serialize `schema.ts:738` / `parsePower` `schema.ts:510-516` → `tests/unit/mining/power.test.ts:245-268`; `drillCount` → `parsePower` `schema.ts:517-528` → `drills.test.ts:247-290` (SC-005); `labCount` + `labSharePercent` + `science` → `parsePower` `schema.ts:529-562` → `labs.test.ts:232` (SC-005 — "all five fields survive serialize → deserialize, science as a string, no Decimal leak"); `researchedIds` → `parsePower` `schema.ts:563-581` → `coal-research.test.ts:317-368` (SC-004 — round-trip + every degradation branch + `loadGame` never throws); coal + every inventory channel → per-channel Decimal map with the v6 completeness invariant (`schema.ts:223-229`, `:254-258`) → the existing inventory/economy suites + `fuel-bound-sell.test.ts` (coal fuel-bound, never sold); credits → `schema.ts:614`/`:690` → economy suites; `rng` → `schema.ts:200-205`/`:676`; `lastTick` → `schema.ts:753`. Power MADE/USED are flows — nothing cumulative is stored (062 data-model §2.5; by design, not a gap). Village/era state — zero new persisted state (066 FR-006). **MISSING coverage this row adds as requirements**: (a) ONE integrated save/load cycle exercising the whole new slice set together (FR-001 / US1 scenario 1-2 — the per-field proofs are fragmented across four suites); (b) offline settlement proofs per producer (US2); (c) the cap + no-double-credit proofs (US3 / FR-004-005). No schema bump, no migration, no serializer/parser diffs expected — the mappings shipped with 062–065.
- **Stale-test audit** (named for the implement step's sweep): `tests/unit/mining/save.storage.test.ts` — EXTENDED with the producer offline cases (US2/US3); its existing SC-008 market test (line 59) and the FR-014.a test must pass UNMODIFIED (legacy isolation). `tests/unit/mining/power.test.ts` (062), `drills.test.ts` (063), `labs.test.ts` (064), `coal-research.test.ts` (065) — zero diff expected: the settle functions take zero diff (FR-002 reuses them); re-point ONLY if the implement step changes a settle-function signature or the tick fan-out's observable behavior (none expected). `tests/unit/autoMiner.test.ts` — zero diff (`autoMiner.ts` untouched, FR-007). Migration suites `save-migration-v7..v20` + `migrate.v4tov5`/`v5tov6` — zero diff by construction (FR-006: no migration, `migrate.ts` on the do-not-touch list). `tests/unit/mining/village.test.ts` + `tests/unit/ui/VillagePanel.test.tsx` (066) — time-independent derivations, zero diff. `tests/smoke/app.test.tsx` — the tick-path baseline arithmetic must be re-verified against the new fan-out guard (a fresh session's first ticks are unaffected; the guard bites only above 8-hour windows); the combat regex + buy-label uniqueness are untouched (no new copy, FR-011). `tests/unit/ui/PowerPanel.test.tsx` / `CoalResearchPanel.test.tsx` — zero diff (no UI change).
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `4007143` — the 066 squash merge) in Background per the repo's established convention (062–066 precedent) so the plan step starts from verified state; these are context, not design constraints.
- Principle XII exemption: this row is data/engine/save-only (Scope decision 6 / FR-011) — the `/frontend-design` gate is NOT triggered; if the implement step adds any visual element, the gate fires before any UI edit.
- Owner rule FR-012: no code comments in any code or code example this row produces.
- Item 68 done-when interpretation is recorded in Scope decisions and flagged: "closing and reopening loses nothing" is read as the FR-001 audit + the integrated round-trip proof (the autosave-on-hide lifecycle already exists — no new persistence mechanism); "adds no more than 8 hours" is read as the FR-004 end-to-end cap (BOTH producer paths: load-time away settlement AND the live hidden-tab guard, with the clock consumed so no path double-pays) — a different owner reading amends the spec before the plan step.
- Improve-later item is OUT of scope, noted only: the "while you were away" summary (no UI this row — the credit lands in the numbers the screens already render).
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`