# Specification Quality Checklist: ITRTG-Style UI Redesign

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-16
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details in spec.md (palette/hex/CSS live in design-notes.md, the gate output)
- [x] Focused on user value: density, loot-grid feel, feedback, coherence
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed (scenarios, requirements, success criteria, assumptions)

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable: screenshot pairs, tooltip interaction checks, line-count and `!important` diff checks, reduced-motion emulation
- [x] Success criteria are measurable
- [x] All acceptance scenarios defined (7 user stories, 22 scenarios)
- [x] Edge cases identified (max tier, zero miners, all discovered, long numbers, small windows, reduced motion, keyboard)
- [x] Scope clearly bounded: `src/ui/` only; engine/state/content/save/public props untouched (FR-013)
- [x] Dependencies and assumptions identified (CI-only tests, fixed 1280×720, shipped content counts)

## Feature Readiness

- [x] FRs map to user stories and success criteria
- [x] Test-contract preservation is an explicit requirement (FR-012) with the contract enumerated in contracts/ui-theme.md
- [x] Frontend-design gate (Principle XII) satisfied by design-notes.md before implementation
- [x] No combat-era vocabulary in planned copy (smoke regex gate)

## Notes

- The spec deliberately does not pick the rarity colours or layout metrics — those are design-notes.md's job (gate output), keeping the spec technology-agnostic.
- CI-only test policy means FR-012/contract preservation carries the regression weight that local test runs normally would; the contract file lists every asserted selector verbatim.
- Screenshot evidence is part of the deliverable (SC-001): before-captures are taken on the clean tree before any edit.