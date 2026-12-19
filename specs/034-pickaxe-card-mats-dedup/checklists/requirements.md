# Specification Quality Checklist: Pickaxe card duplicate materials row

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-19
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

- Root cause was confirmed in code before specifying (Equipment-screen next-tier card stacks a full materials row and a below-button missing-materials row; identical when every entry is short). The Background section records this at behavior level; file/line detail lives in the dispatch summary, not the spec.
- Two open questions are recorded in the spec's Clarifications section (which row to remove — recommendation given; whether the owner's "fix this" extends beyond the duplication). Neither blocks planning: the spec proceeds on documented assumptions, and the owner can redirect at `/speckit-clarify` or review time.
- Scope guard: the Shop tool list's below-Craft missing-materials row and the Ops column's single row are explicitly NOT duplicates and must not be removed (FR-004, US2) — an over-broad fix would regress 028 FR-004 behavior.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan` — none remain.