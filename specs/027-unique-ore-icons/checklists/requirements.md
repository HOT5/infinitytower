# Specification Quality Checklist: Unique Ore Icons — Every Ore Gets Its Own Silhouette

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-17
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
- [x] Scope is clearly bounded (UI-only; engine/save/market/content changes, dead-key cleanup and new ores explicitly out of scope — FR-007, Edge Cases)
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- The spec names the established artifacts this feature extends or is scoped to — the
  ore-icon component and its palette map (the owner-set scope boundary, FR-007), the
  49-ore universe of `miningContent.oreTypes` (feature 026, merged), and the committed
  design reference `preview-v2.html` — these are the contract the owner approved, not
  new implementation detail (same convention as the 026 spec naming content-schema
  shapes and the save version).
- All owner decisions of 2026-12-17 are baked in as requirements, not re-asked: full
  49-ore coverage with distinct silhouettes (v1 rejected for shared shape families,
  v2 approved), copper/gold art kept, iron reuses the legacy iron-ore art, coal gets a
  new near-black palette, the other 45 ores get a new motif + palette entry, legacy
  dead keys stay, UI-only scope with no engine/save/market/content changes and no
  migration.
- The exact per-ore artwork and colours live in the committed design reference
  (preview-v2.html, tag keep/reuse/new/redrawn per ore) — FR-004 forbids re-deriving
  them downstream, so no per-ore detail is duplicated here.
- No owner questions were raised during specifying: every decision the feature needed
  (roster, treatment per ore, palette policy, scope boundary) was already made by the
  owner and is recorded in the spec.