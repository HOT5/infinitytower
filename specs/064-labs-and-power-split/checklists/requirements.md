# Specification Quality Checklist: Labs and the Power Split (MVP Step 3 — coal era)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-23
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

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed — every ambiguous point got a minimal honest choice recorded under "Scope decisions" and mirrored in "Open Questions" for owner confirmation (per the dispatch task: ask ALL now, no questions later; 062/063 precedent). Choices made: (1) allocation semantics — the slider splits the power supply by percentage, each side applies 063's full-speed-or-stop floor rule to its allocation, the fractional remainder is unused and displayed (continuous proportional sharing rejected — it contradicts the owner-confirmed 063 rationing rule), (2) default slider 0% (fresh behavior identical to shipped 063; regression-safe), (3) science lives as a Decimal on the optional power slice, NOT an OreType inventory channel (the slice's "no Decimal fields" doc invariant consciously amended; explicit serialize mapping per the 024 lesson), (4) the slider percent persists in the save (bounded integer, default 0, clamped at the boundary), (5) no offline settlement (row 067 owns it), (6) owner numbers adopted unchanged as explicit declarative knobs.
- The three Open Questions are AWAITING OWNER ANSWERS (asked in the specify-step report, 2026-12-23): Q1 allocation semantics, Q2 default split, Q3 science placement + slider persistence. Each mirrors a recorded Scope decision — a confirming answer leaves the spec as written. The plan step should not start until the owner answers (062/063 precedent).
- **Stale-test audit expectation** (named for the implement step's sweep): the 063 suites (`tests/unit/mining/drills.test.ts`, `tests/unit/ui/PowerPanel.test.tsx`) encode the purchase-order floor rule against ALL supply. At the recorded default (0% split) every 063 outcome is byte-identical, so **both suites are expected to pass unmodified**; they need re-pointing only if the owner changes the default split (Q2) or an implement-time decision alters the helper contracts (e.g. reasons taxonomy exposure). `tests/unit/content/mining-content.test.ts` gains ADDITIVE lab + `starterLabs` validator branches (integer ≥ 0, the 063 pattern). The combat-regex smoke gate and the buy-label uniqueness lesson apply additively to the new copy ("Lab", "Science", "diverted", slider labels). Sell-safety needs no re-pointing — science never enters an inventory channel (FR-007).
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `30d058b` — the 063 squash merge) in Background per the repo's established convention (062/063 precedent) so the plan step starts from verified state; these are context, not design constraints.
- This row carries the Principle XII frontend-design gate (slider, lab buy control, science readout, power feedback) — the gate must be cleared before any UI edit at implement time; engine/content-only parts are exempt. Owner rule FR-016: no code comments in any code or code example this row produces.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`