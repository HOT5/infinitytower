# Specification Quality Checklist: Drills (MVP Step 2 — coal era)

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

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed — every ambiguous point got a minimal honest choice recorded under "Scope decisions" and mirrored in "Open Questions" for owner confirmation (per the dispatch task: ask ALL now, no questions later). Choices made: (1) power rationing = full-speed drills in purchase order until supply runs out (floor allocation; proportional sharing rejected — it has no visibly-stopped drill, which the done-when demands), (2) drill coal stays in the fuel-bound coal channel as the era's currency (the dispatch note's "sellable / NOT fuel-bound" wording contradicts the shipped 062 state and the owner's binding fuel-coal sell-safety requirement — flagged as Q1), (3) drills coexist with the untouched legacy auto-miner/shaft machinery, no vein contact, no depletion, no assignment, (4) drill count rides the existing optional power slice with graceful default 0 — no schema bump (owner sandbox decision), (5) no offline settlement (row 067 owns it), (6) owner numbers adopted unchanged as explicit declarative knobs.
- The three Open Questions are AWAITING OWNER ANSWERS (asked in the specify-step report, 2026-12-23): Q1 coal sellability contradiction, Q2 rationing rule, Q3 auto-miner coexistence. Each mirrors a recorded Scope decision — a confirming answer leaves the spec as written. The plan step should not start until the owner answers (062 precedent: the owner answered all four before plan).
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `aa92678` — the 062 squash merge) in Background per the repo's established convention (061/062 precedent) so the plan step starts from verified state; these are context, not design constraints.
- This row carries the Principle XII frontend-design gate (status strip, drill buy control, stopped-drill state) — the gate must be cleared before any UI edit at implement time; engine/content-only parts are exempt. The Constitution Check is recorded against the branch's v3.1.0 file (the docs merge landed on `coal-era`; Principle XIII row added).
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`