# Specification Quality Checklist: GTNH Vein Mining Rewrite

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-26
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — repo convention noted: this project's specs bind Constitution-referenced seams (engine purity, Decimal wrapper, save schema, content validators) the way 084/025/026 specs do; all user-facing behavior is described without UI-framework choices. Visual/interaction specifics are delegated to the `/frontend-design` gate (FR-019) and the visual contract.
- [x] Focused on user value and business needs — five user stories, each tied to an owner requirement (flint button, pickaxe tiers, vein grid + identification + layers, generation rules, unified shell + migration).
- [x] Written for non-technical stakeholders — stories and acceptance scenarios read as player behavior; GTNH data lives in `contracts/` for the implement step.
- [x] All mandatory sections completed — User Scenarios & Testing (+ Edge Cases), Requirements (+ Key Entities), Success Criteria, Assumptions.

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — zero markers. The two genuine ambiguities (which screen receives the rewrite; the staircase-walking mechanic) were asked to the coordinator; the coordinator stopped without answering and instructed the worker to decide — resolved as documented decisions D1/D2 in the spec's "Resolution of the two open questions" section, explicitly flagged for owner review.
- [x] Requirements are testable and unambiguous — every FR maps to acceptance scenarios or a success criterion; tuning values are marked "first guess" in the contracts with fixed structure.
- [x] Success criteria are measurable — SC-001…SC-009 carry concrete numbers (100 seeds, 1 000-block sessions, zero-divergence determinism, one-interaction playability).
- [x] Success criteria are technology-agnostic — SCs measure player-visible outcomes and repo process gates (typecheck/lint/CI/tests/ledger/ponytail/front-end-design gate), no frameworks or APIs.
- [x] All acceptance scenarios are defined — 5 stories × 3–7 Given/When/Then scenarios each, plus 9 edge cases (inert cells, pre-identification depletion, respawn vs guarantee, blocked attempts, full-field depletion, exhausted recipes, unmapped migration resources, reduced motion, narrow layout).
- [x] Edge cases are identified — see above; each has a documented behavior or a flagged decision.
- [x] Scope is clearly bounded — out of scope: pickaxe tiers 4–9, durability/repair, smelting/furnace, selling/market, hazards, power/village/drills/research rebuilds, passive/offline production; mock screens explicitly removable (FR-014), steam economy explicitly not preserved.
- [x] Dependencies and assumptions identified — Assumptions section (12 entries) + `research.md` (R1–R5: vault truth, designer assets, current code facts, economy defaults, open questions).

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001…FR-020 each trace to a story scenario, an SC, or a contract rule (contracts are binding and validator-checked).
- [x] User scenarios cover primary flows — flint gathering → pickaxe crafting → grid mining/identification → generation/determinism → migration/routing; each independently testable per the story format.
- [x] Feature meets measurable outcomes defined in Success Criteria — SC-008 walks the complete owner requirement set in one session.
- [x] No implementation details leak into specification — see Content Quality note; code-level bindings are contract references (content tables, save migration), not design choices the implement step must re-make.

## Notes

- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`.
- **Owner review pending (not a blocker for planning)**: D1 (unify on the Steam-style tab shell) and D2 (free navigation + walking miner presence; staircase = flavor) are worker decisions made because the coordinator stopped without answering. If the owner rejects either, the affected sections (FR-005, FR-014, routing/migration stories) reopen.
- First-guess tuning values (recipe quantities, `3 + D` layer budgets, role weights, flint per press) are contract-locked in structure only; plan/implement retunes numbers without breaking the contracts.
- Optional after_specify hook (`agent-context` update) was not run by the specify worker — left to the coordinator's discretion per the extensions config.