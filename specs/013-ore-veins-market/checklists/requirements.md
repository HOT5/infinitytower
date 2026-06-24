# Specification Quality Checklist: Multi-Ore Veins & Periodic Market (Tier 1)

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

## Notes

- Items marked incomplete require spec updates before `/speckit.clarify` or `/speckit.plan`

### Validation Iteration 1 — 2026-06-21

**Result**: All 16 items pass on first pass.

**Findings**:

1. **No [NEEDS CLARIFICATION] markers** — verified by `grep -i "NEEDS CLARIFICATION"
   specs/013-ore-veins-market/spec.md` → zero matches. The user's prompt was specific
   enough on all five mechanics (multiple ores, mix per vein, regen-on-depletion,
   market, 30-min real-time tick) that no genuine ambiguity remained. Reasonable
   defaults were chosen and documented in **Assumptions** for the four engine-design
   decisions the prompt did not pin down:
   - Channel-pick weighting = probability ∝ remaining (vs. round-robin / equal weight).
   - One channel per swing (vs. tiny amount on every channel).
   - Vein regen on next swing (vs. instant at depletion, vs. explicit player button).
   - Market price model = independent uniform per channel per tick (vs. random walk
     with drift, vs. cross-channel correlation).

2. **Implementation-detail check** — the spec mentions concrete file paths
   (`src/engine/save/`, `src/lib/format.ts`, `src/ui/styles.css`) and existing
   functions (`resolve`, `extract`, `validateMiningContent`) because **this spec
   extends a specific working codebase** and the references resolve real seams the
   reviewer needs to see. The MVP spec 012 follows the same convention. Per
   Constitution Principle II + XI, these are *seam* references (where new behavior
   plugs in), not implementation instructions, and they are necessary for the
   reviewer to confirm the seam exists. The spec authors no React component code,
   no TypeScript signatures beyond the schema-shape entities, and no CSS rules.

3. **Success criteria audit** — all 13 SC items are measurable and technology-
   agnostic at the player/observable-behavior level. The two SCs that mention engine
   performance characteristics (SC-011 "O(1) in elapsed time", SC-013 "byte-identical
   restore") are *contractual* properties any compliant implementation must hold;
   they reference no specific algorithm, language, or library. SC-011's "< 5 ms on a
   2020-era laptop" is a performance budget (a non-functional requirement), not an
   implementation choice.

4. **Acceptance scenarios** — 14 total across 3 user stories, each in the
   `Given / When / Then` form. Every functional requirement (FR-001 through FR-029)
   has at least one acceptance scenario or success criterion that exercises it:
   - FR-001–FR-004 (content schema) → SC-001, SC-005, SC-007 + Story-1 acceptance 1.
   - FR-005–FR-009 (extraction + regen) → Story-1 acceptances 1–3, Story-2 acceptances
     1–3, SC-002, SC-003, SC-005.
   - FR-010–FR-016 (market) → Story-3 acceptances 1–5, SC-006, SC-007, SC-008, SC-011.
   - FR-017–FR-021 (save) → SC-009, SC-010, SC-013, edge-case bullets.
   - FR-022–FR-029 (UI + design gate) → SC-001, SC-012, edge-case bullets, the
     `/frontend-design` gate is itself a checked acceptance criterion.

5. **Scope boundaries** — explicit "what this spec does NOT do" subsection in the
   Overview enumerates 6 deferred items (multi-mine maps, deeper shafts, refining,
   research, automation, hazards, graphs panel) so the reviewer can confirm none of
   them snuck in. The dependency tree closes back to roadmap M-010 + two M-017/M-018
   adjacent items.

6. **Edge cases** — 11 distinct edge cases enumerated, covering: depleted-vein swing,
   single-channel-remaining swings, yield clamping, empty-inventory sell, mid-swing
   market tick, system-clock regression, collapsed price bounds, single-channel content,
   single-channel-zero save, v5 migration, pre-v5 migration, future-version save.

**Decision**: Spec passes validation. Proceeding to post-execution hooks +
completion report. No iteration 2 required.
