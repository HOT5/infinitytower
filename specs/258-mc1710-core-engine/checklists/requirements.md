# Specification Quality Checklist: MC 1.7.10 Core Engine Rebuild

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2027-01-02
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — repo convention: constitution invariants (Decimal wrapper, seeded RNG, purity) and owner process rules (stacked PRs, CI-only tests) appear as requirements, matching specs/238-hand-tab; no framework/API design choices are made here
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders — mechanics described in player-facing terms; data-sourcing constraints stated as requirements per owner rule
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — all decisions were owner-approved 2027-01-02 (grilling session); the one open item (vanilla table sourcing method) is pinned as FR-012 + Assumption with the plan step owning the extraction work list
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details) — SC-007 references the repo's CI gate suite per owner rule, consistent with prior specs
- [x] All acceptance scenarios are defined — 7 user stories, 27 Given/When/Then scenarios
- [x] Edge cases are identified — 9 edge cases including fractional burn, tier-gate hand mining, inventory overflow, torn saves, auto-attack idle RNG
- [x] Scope is clearly bounded — Out of Scope section + FR-009 progressive GTNH addition + exclusions from owner decision 4
- [x] Dependencies and assumptions identified — data sources (gtnh-recipe-browser, questbook-vault, serverpack), vanilla data gap, combat/constitution conflict (FR-020), pending UI mockups

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001..FR-020 map to the 7 user stories' scenarios and SC-001..SC-007
- [x] User scenarios cover primary flows — mining, crafting/furnace, inventory, questbook, combat, mob loot, save/settings
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification — kernel/contracts design is referenced only as an input (FR-016, Item 247 audit), not prescribed

## Notes

- Flagged for the plan step: the constitution's "no combat" clause (Principle VI) and the smoke-test combat-regex gate conflict with owner decision 5 (panel-based combat). FR-020 requires the constitution amendment and gate reconciliation as explicit plan work.
- Flagged for the plan step: FR-012 vanilla table sourcing (the main data gap) must produce a concrete extraction work list before tasks are written.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`