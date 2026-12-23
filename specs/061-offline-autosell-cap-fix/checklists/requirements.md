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

- Validation pass 1 (2026-12-23): all items pass. The spec references current-code anchors (`file:line`, verified against `origin/main` b15790a) in Input/Background per the repo's established convention (see `specs/058-vein-chance-rework/spec.md`, `specs/059-durability-drain-timing/spec.md`) so the plan step starts from verified state; these are context, not design constraints.
- The "Fix Direction" section evaluates the two candidate directions required by the task and recommends (a) with a verified refinement: advancing the clock by only the capped 8 h still leaks the `R − 8 h` online remainder, so the cap must bound production while the clock consumes the full real elapsed. Direction (b) is rejected with rationale (per-call bounds cannot bound the total; would need new state; would change background-tab online semantics).
- The owner-level scope question (`importSave` skips the miner catch-up — same overflow through a sibling entry) is recorded under Open Questions with a documented default rather than as a clarification marker — the spec ships a complete, implementable behavior, and the owner can redirect at plan time (per the 059 checklist precedent).
- Constitution Check is recorded against the constitution as it exists on `main` (v3.0.0, I–XII, VIII retired); the unmerged docs branch (v3.1.0, I–XIII) is not referenced as current.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`