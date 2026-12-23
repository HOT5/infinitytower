# Specification Quality Checklist: Offline Auto-Sell Absence Pays Beyond the 8-Hour Cap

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

- Validation pass 1 (2026-12-23): all items pass.
- Validation pass 2 (2026-12-23, owner follow-up on the `importSave` question): all items still pass after the directed revision. Changes: `importSave` is IN SCOPE (Q1 resolved; the out-of-scope default and follow-up framing removed); the guard re-anchored to the shared pass-through point both callers route through (`advanceRobotMiner`, identified with anchors); directed semantics recorded (per pass-through: credit ≤ the 8 h window + consume the full real elapsed against the clock); the owner-required tests added (one each for reload / save-import-via-first-tick / hidden-tab-sleep resume, plus normal-frame-ticks-unchanged — test plan items (a)–(d), SC-007, FR-005); plan-step deferrals recorded without resolving them (per-pass-through vs cumulative cap across hidden-tab cycles; frame-tick equivalence confirmation; window-credit vs bounded-steps reconciliation).
- The spec references current-code anchors (`file:line`, verified against `origin/main` b15790a) in Input/Background/Fix Direction per the repo's established convention (see `specs/058-vein-chance-rework/spec.md`, `specs/059-durability-drain-timing/spec.md`) so the plan step starts from verified state; these are context, not design constraints.
- Constitution Check is recorded against the constitution as it exists on `main` (v3.0.0, I–XII, VIII retired); the unmerged docs branch (v3.1.0, I–XIII) is not referenced as current. The directed change (hidden-tab/sleep resume now capped, previously uncapped online elapsed) is consistent with Principle VII's honest-numbers guarantee — the cap becomes uniform across every resume mode; no table row changes status.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`