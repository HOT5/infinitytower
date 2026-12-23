# Specification Quality Checklist: Research Trio with the Steelworks Era Goal (MVP Step 4 — coal era)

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

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed — every ambiguous point got a minimal honest choice recorded under "Scope decisions" and mirrored in "Open Questions" for owner confirmation (per the dispatch task: ask ALL now, no questions later; 062/063/064 precedent). Choices made: (1) the trio rides NEW declarative coal-era research content, NOT the legacy 030 slice/screen (currency mismatch — science vs credits-bought RP; effect mismatch — rate overrides + era goal vs extraction/smelting/tool unlocks; validator entanglement avoided; the ledger row explicitly delegates this decision to the spec), (2) completion flags ride the optional power slice as a new field (default `[]`, unknown ids dropped with a warning, no schema bump, no migration — the 062/063/064 pattern), (3) Steelworks' 065-visible effect is the era-goal completion marker, not a production change (the era-end presentation is row 066; the done-when's production clause is carried by the two rate items), (4) flat one-time science costs (200 / 2 000 / 40 000) with exact deduction — no scaling curve exists for a one-time item, (5) Steelworks gated behind the other two items (prereq ids as data, requirement visible on screen; the rate items ungated — the cost ladder self-orders them), (6) effects are live absolute rate overrides read at derivation (2 → 3 power, 3 → 5 coal/s; burn and draw unchanged), (7) allocation math (064 split, 063 floor rule) takes zero diff — research enters the settles only as effective-rate reads, (8) no offline change, no balance tuning (owner numbers adopted unchanged as explicit knobs).
- The three Open Questions are AWAITING OWNER ANSWERS (asked in the specify-step report, 2026-12-23): Q1 trio placement/mechanism, Q2 Steelworks observable effect, Q3 Steelworks gating. Each mirrors a recorded Scope decision — a confirming answer leaves the spec as written. The plan step should not start until the owner answers (062/063/064 precedent).
- **Stale-test audit expectation** (named for the implement step's sweep): the base content values (generator `powerPerSec` 2, drill `digPerSec` 3) are NOT edited by this row — overrides compose over them — so `tests/unit/mining/drills.test.ts` (063) and `tests/unit/mining/labs.test.ts` (064) pass UNMODIFIED at the default `[]` flags; they need re-pointing only if the owner changes the override reading (Q-adjacent) or an implement-time decision alters the helper contracts. The LEGACY research suites (030: research-engine tests, ResearchScreen tests) assert credits→RP semantics this row never touches — zero diff to `research.ts` / `ResearchScreen.tsx` / `parseResearch` / `content.researchNodes` means they stay green unmodified and must NOT be re-pointed. `tests/unit/content/mining-content.test.ts` gains ADDITIVE validator branches for the new content array (unique ids, positive Decimal costs, valid effect targets, exactly one era-goal item, prereq ids resolvable). `tests/unit/ui/PowerPanel.test.tsx` (064) re-points only if the frontend-design gate places the research UI in the strip — the gate's call. The save-schema suite gains an ADDITIVE round-trip case for the flags field (missing/malformed → `[]` + warning; unknown id dropped). The combat-regex smoke gate and the buy-label uniqueness lesson (063/064) apply additively to the new copy ("Better engine", "Better drill bit", "Steelworks", "researched", preview strings).
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `f729398` — the 064 squash merge) in Background per the repo's established convention (062/063/064 precedent) so the plan step starts from verified state; these are context, not design constraints.
- This row carries the Principle XII frontend-design gate (research list, pre-purchase previews, buy controls, researched states, era-goal marker) — the gate must be cleared before any UI edit at implement time; engine/content-only parts are exempt. Owner rule FR-014: no code comments in any code or code example this row produces.
- Item 66 done-when interpretation is recorded in Scope decision 3 and surfaced as Q2: "every research item visibly changes your production" is carried literally by Better engine (power made/s 2→3 per generator, downstream coal/s and science/s rise) and Better drill bit (coal/s 3→5 per running drill); Steelworks visibly changes the always-visible era-goal state (marker), its production consequence belonging to row 066 — if the owner reads the done-when as demanding a production effect for ALL three, Q2's answer amends the spec before the plan step.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`