# Specification Quality Checklist: Multi-ore Mining — Breadth Gameplay Step 1 (084)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-25 · **Revised**: 2026-12-25 (owner amendment — no selling; stockpile semantics)
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — references to existing modules (fleet rationing precedent, validator pattern, 076 save precedent) are current-code facts and acceptance guards, not new design mandates; the plan step owns the mechanism choices (FR-009 explicitly defers bump-vs-optional-fields)
- [x] Focused on user value and business needs — the player-facing value is the parallel-track feel: multiple ore channels running at once, stockpiles accumulating toward the improvement sinks the owner directed, manual choice of what to mine
- [x] Written for non-technical stakeholders — stories and acceptance scenarios are plain player language; design decisions state the guess and the alternative, not code structure
- [x] All mandatory sections completed — User Scenarios & Testing, Requirements (Functional Requirements + Key Entities), Success Criteria, Assumptions; plus house sections (current state, design decisions, direction roadmap, out of scope)

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — the owner reviewed the spec on 2026-12-25 and accepted the decisions, amending the value-loop decision to no selling (stockpile semantics toward the directed resource-production sink); nothing blocks planning
- [x] Requirements are testable and unambiguous — FR-001–FR-018 each state a checkable behaviour (channels exist, fleet purchase/rationing, tap target, stockpile semantics, overview display, Decimal, save load, offline cap, validator rejects, gates)
- [x] Success criteria are measurable — SC-001–SC-007 use counts, time windows, observable monotonic stock growth, and stop/resume behaviour
- [x] Success criteria are technology-agnostic (no implementation details) — outcomes are player-visible (stocks grow in parallel, one-glance overview, monotonic stockpiles with no selling surface, lossless old-save load); the CI-gates criterion names policy, not tools
- [x] All acceptance scenarios are defined — two user stories (P1 parallel mining, P2 tap target) with Given/When/Then scenarios, each independently testable
- [x] Edge cases are identified — zero-coal starvation, lab diversion, unstaffed fleets, old-save load, corrupt/missing keys, stockpile invariant (nothing consumes non-coal ore), tap guarantees, offline cap, invalid content, huge numbers, village invariance
- [x] Scope is clearly bounded — Out of Scope lists the four follow-on systems, the cross-cutting brainstorm ideas, and every mechanism deliberately excluded (dynamic market, per-fleet staffing, research ore costs); the Direction roadmap marks follow-ons as NOT specced here
- [x] Dependencies and assumptions identified — single-currency owner decision, no-gating pacing, first-guess numbers with the fuel-critical invariant, CI-only tests, sequential delivery, brainstorm feedstock

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001–FR-018 map to User Stories 1–2 and the edge-case list (e.g. FR-003/FR-004 ↔ US1 scenarios 2–5 and the zero-coal/diversion edges; FR-006 ↔ the stockpile edge case and SC-003; FR-005 ↔ US2; FR-009 ↔ SC-005)
- [x] User scenarios cover primary flows — parallel ore production with stockpiling toward the improvement sinks, manual tap-target choice; the fixed coal plan and the fuel-critical invariant are preserved inside US1 scenario wording
- [x] Feature meets measurable outcomes defined in Success Criteria — SC-001–SC-007 are verifiable from the stories' acceptance scenarios plus the owner playtest (SC-006) and CI gates (SC-007)
- [x] No implementation details leak into specification — the Direction roadmap and design decisions name systems and precedents at what/why level; exact tuning numbers are explicitly deferred to plan

## Notes

- This checklist passes for the specify step and was revised 2026-12-25 per the owner amendment (no selling — stockpile semantics toward the directed resource-production sink). The owner reviewed the design decisions and accepted them (decision 3 amended); `/speckit-plan` may start.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan` — none remain.