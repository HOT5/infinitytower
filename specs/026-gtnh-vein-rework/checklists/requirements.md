# Specification Quality Checklist: GTNH Vein Rework — Full Base Vein Set + Bulk Ore Channels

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
- [x] Scope is clearly bounded (M-004.1 tool rework explicitly out of scope; FR-013)
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- The spec names existing content-schema shapes (`VeinDef`, `VeinDef.materials`) and the
  save schema version (v14) only where they are the contract this feature extends —
  these are established project artifacts from feature 025, not new implementation detail.
- Owner decisions of 2026-12-17 (roadmap M-017.2) are baked in as requirements, not
  re-asked: full 17-vein set, no role split, Option A bulk channels, drop/remap rule,
  M-004.1 out of scope.
- Owner answers (item 22, 2026-12-17) folded into the rewritten spec: 17 GTNH Overworld
  veins, each vein is its own shaft; ore universe = all distinct GTNH vein materials
  (full switch, old 15 channels removed); pickaxe ladder/unlocks retuned; v14→v15
  migration with ore remap. The §1-vs-CSV roster discrepancy (18 vs 17 rows) is an
  explicit planning task recorded in Assumptions/FR-009, not an open owner question.