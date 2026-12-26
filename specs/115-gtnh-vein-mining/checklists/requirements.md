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

- [x] No [NEEDS CLARIFICATION] markers remain — zero markers. The two genuine ambiguities (which screen receives the rewrite; the staircase-walking mechanic) were asked to the coordinator and then **answered by the owner (binding, 2026-12-26)** — recorded in the spec's "Owner's binding answers" section; the interim D1/D2 worker decisions are superseded and the revision implements the answers.
- [x] Requirements are testable and unambiguous — every FR maps to acceptance scenarios or a success criterion; tuning values are marked "first guess" in the contracts with fixed structure.
- [x] Success criteria are measurable — SC-001…SC-009 carry concrete numbers (100 seeds, 1 000-block sessions, zero-divergence determinism, one-interaction playability).
- [x] Success criteria are technology-agnostic — SCs measure player-visible outcomes and repo process gates (typecheck/lint/CI/tests/ledger/ponytail/front-end-design gate), no frameworks or APIs.
- [x] All acceptance scenarios are defined — 5 stories × 3–7 Given/When/Then scenarios each, plus 10 edge cases (tier-blocked unknown cell + skip/revisit, unmineable discovered vein, depletion vs the persistent min-2 floor, blocked identification attempts, full discovered list, exhausted recipes, smelt-source denial, dual-envelope migration, reduced motion, narrow layout).
- [x] Edge cases are identified — see above; each has a documented behavior or a flagged decision.
- [x] Scope is clearly bounded — out of scope: pickaxe tiers 4–9, durability/repair, selling/market, hazards, passive/offline production; **in scope per the owner's modified default 3**: smelting (ore → ingot processing rows) with the coal-named/fuel-capable exemption list (coal, lignite). Per the owner's Q1 answer, mock screens are **not** removed: Power/Tower tabs, boilers/processors, and the coal control-room systems stay untouched as independent mocks keeping their existing state (FR-014, save-migration contract §2).
- [x] Dependencies and assumptions identified — Assumptions section (12 entries) + `research.md` (R1–R5: vault truth, designer assets, current code facts, economy defaults, open questions).

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001…FR-020 each trace to a story scenario, an SC, or a contract rule (contracts are binding and validator-checked).
- [x] User scenarios cover primary flows — flint gathering → pickaxe crafting → grid mining/identification → generation/determinism → migration/routing; each independently testable per the story format.
- [x] Feature meets measurable outcomes defined in Success Criteria — SC-008 walks the complete owner requirement set in one session.
- [x] No implementation details leak into specification — see Content Quality note; code-level bindings are contract references (content tables, save migration), not design choices the implement step must re-make.

## Notes

- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`.
- **Resolved 2026-12-26**: the owner answered both open questions (binding) and all seven defaults; the revision implements the answers. The interim D1/D2 worker decisions are superseded (D1's mock-screen removal reverted — mocks stay untouched; D2's free navigation replaced by the owner's explicit discover-walk → 10-block identify → discovered-list extraction flow).
- **Worker decisions inside the owner's answers (flagged for review, not a blocker for planning)** — seven, listed in the spec's "Owner's binding answers" section: prerequisite chain kept; depleted-row lifecycle (row removed, cell returns to unknown); walk targeting (row-major scan + blocked-cell skip + revisit after tier-up); smelting placement (Workshop rows, 1:1); Forest feeding the mining-loop stockpile; routing (all profiles → Steam shell, coal screen kept but not routed); dual-envelope carry sums. Rejecting any one re-opens the section it touches.
- First-guess tuning values (recipe quantities, `3 + D` layer budgets, role weights, flint per press, 1:1 smelt step) are contract-locked in structure only; plan/implement retunes numbers without breaking the contracts.
- The optional after_specify hook (`agent-context` update) was **skipped per the dispatch instruction** for this revision.