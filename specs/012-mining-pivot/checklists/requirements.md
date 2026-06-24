# Specification Quality Checklist: Mining Pivot MVP — Broke Miner (Tier 0)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-06-21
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

## Validation Notes

Validated on first pass (2026-06-21). All items pass.

**Borderline calls — accepted as intentional**:

- **"Implementation details" boundary (Content Quality)**: the spec names
  `src/content/`, `src/lib/decimal.ts`, `src/lib/format.ts`, `src/engine/rng.ts`, and
  `src/engine/save/` in FR-007, FR-021, FR-024, and the Assumptions section. These are
  **constitutional layer boundaries** (Principle II/III/IV/V, Technical Standards
  "Architecture layers") and reused engine seams, not implementation choices being made
  inside this spec. The constitution explicitly mandates these locations; restating
  them keeps the spec checkable against the constitution without re-deriving the rules.
  No language, framework, or API choice originates in this spec.
- **"Technology-agnostic" boundary (Success Criteria)**: SC-003 says "byte-identical"
  and SC-010 says "byte-identically restores" — these are determinism statements
  (Principle IV), not implementation details. They are user-testable: same seed + same
  sequence → same numbers on screen.
- **"Never lose progress" exception (FR-018)**: the v4 → v5 migration intentionally
  discards legacy combat progress. This is the documented pivot semantics, recorded
  in Constitution v2.0.0 and the roadmap Decision Log. The spec is explicit that this
  re-scoping applies to this one migration step only; v5 → v6 and beyond revert to
  the standard rule. This is not a constitutional violation, it is a constitutional
  amendment in effect.
- **Zero [NEEDS CLARIFICATION] markers**: the user supplied defaults for every
  open tuning question (starter vein size, tier count, cost curve, sell price, rusty
  yield range). The spec encodes those defaults as quantitative bounds in FR-008 and
  the success criteria. No further clarification is required to proceed to plan.

## Notes

- Items marked incomplete require spec updates before `/speckit.clarify` or `/speckit.plan`.
- All items passed on the first validation pass; no iteration needed.
