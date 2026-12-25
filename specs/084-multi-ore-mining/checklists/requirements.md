# Specification Quality Checklist: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-25
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — references to existing modules (fleet rationing precedent, validator pattern, 076 save precedent) are current-code facts and acceptance guards, not new design mandates; the plan step owns the mechanism choices (FR-009 explicitly defers bump-vs-optional-fields)
- [x] Focused on user value and business needs — the player-facing value is the parallel-track feel: multiple ore channels running at once, an income loop, manual choice of what to mine
- [x] Written for non-technical stakeholders — stories and acceptance scenarios are plain player language; design decisions state the guess and the alternative, not code structure
- [x] All mandatory sections completed — User Scenarios & Testing, Requirements (Functional Requirements + Key Entities), Success Criteria, Assumptions; plus house sections (current state, design decisions, direction roadmap, out of scope)

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — the open items (ore set, sell loop, fleet order, follow-on order) are resolved as informed guesses in "Design decisions resolved here — flagged for owner visibility" and reported to the coordinator for owner review; none blocks planning
- [x] Requirements are testable and unambiguous — FR-001–FR-018 each state a checkable behaviour (channels exist, fleet purchase/rationing, tap target, sell math, overview display, Decimal, save load, offline cap, validator rejects, gates)
- [x] Success criteria are measurable — SC-001–SC-007 use counts, time windows, exact amounts, and observable stop/resume behaviour
- [x] Success criteria are technology-agnostic (no implementation details) — outcomes are player-visible (stocks grow in parallel, one-glance overview, exact sell math, lossless old-save load); the CI-gates criterion names policy, not tools
- [x] All acceptance scenarios are defined — three user stories (P1/P1/P2) with Given/When/Then scenarios, each independently testable
- [x] Edge cases are identified — zero-coal starvation, lab diversion, unstaffed fleets, old-save load, corrupt/missing keys, zero-stock sell, tap guarantees, offline cap, invalid content, huge numbers, village invariance
- [x] Scope is clearly bounded — Out of Scope lists the four follow-on systems, the cross-cutting brainstorm ideas, and every mechanism deliberately excluded (dynamic market, per-fleet staffing, research ore costs); the Direction roadmap marks follow-ons as NOT specced here
- [x] Dependencies and assumptions identified — single-currency owner decision, no-gating pacing, first-guess numbers with the fuel-critical invariant, CI-only tests, sequential delivery, brainstorm feedstock

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001–FR-018 map to User Stories 1–3 and the edge-case list (e.g. FR-003/FR-004 ↔ US1 scenarios 2–4 and the zero-coal/diversion edges; FR-006 ↔ US2; FR-005 ↔ US3; FR-009 ↔ SC-005)
- [x] User scenarios cover primary flows — parallel ore production, the sell-for-coal value loop, manual tap-target choice; the fixed coal plan is preserved inside US1/US2 scenario wording
- [x] Feature meets measurable outcomes defined in Success Criteria — SC-001–SC-007 are verifiable from the stories' acceptance scenarios plus the owner playtest (SC-006) and CI gates (SC-007)
- [x] No implementation details leak into specification — the Direction roadmap and design decisions name systems and precedents at what/why level; exact tuning numbers are explicitly deferred to plan

## Notes

- This checklist passes for the specify step. The spec is intentionally gated: `/speckit-plan` starts only after the owner reviews the flagged design decisions (ore set, sell-for-coal loop, coal-first fleet order, proposed follow-on slice order) and the first-guess numbers.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan` — none remain.