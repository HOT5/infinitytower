# Specification Quality Checklist: Village & Era End (MVP Step 5 — coal era)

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

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed and NO owner questions were asked (NO QUESTIONS RULE, owner 2026-12-23) — every ambiguous point got a coherent minimal choice recorded under "Scope decisions" and mirrored in "Owner-visibility flags" for the specify report; the owner may redirect any of them, which amends the spec before the plan step. Choices made: (1) "total power" = the BUILT capacity (generators owned × effective power rate, Better engine override respected) — NOT the Made/s flow (zero when starved; a flow reading would flicker the village with fuel cycles and need a persisted ratchet); capacity is monotone (purchase-only counts, improving rates) so houses light once and never darken; the 064 slider is irrelevant by construction (it reallocates supply, never generation), (2) ZERO new persisted state — houses lit, goal state and era end are pure derivations of existing slices (`generatorCount`, `coalResearch` content, `researchedIds`); no `PowerState` field, no schema bump (stays v20), no migration, no parse/serialize diff, no new store action, (3) "shown as the goal from the start" = an era-level goal presentation ADDED to 065's research row — verified: 065's panel already renders the Steelworks row from a fresh game (the dispatch's premise did not match the shipped code); what is missing at frame one is the goal AS the goal (name, 40 000-science cost, science progress) plus the Constitution XIII one-line Industry teaser, (4) the era end is a persistent, reload-safe PRESENTATION (coal era complete + clear Industry preview, derived from 065's flag) with everything still playable — no reset, no lockout, no production stop, because Industry does not exist on the branch (deferred row) and progress is sacred; the one-shot celebration is optional gate garnish, (5) "building Steelworks" = 065's existing one-time research purchase — no new buy path, cost or gate, (6) the village lives on the Mine screen's power-loop zone as a dedicated new surface; placement/visuals are the `/frontend-design` gate's call; the era-end presentation renders OUTSIDE `.coal-research` so 065's negative scope assertions stay meaningful, (7) milestones + preview copy are declarative content with load-time validation, (8) minimal default one house per milestone (three total, fully lit at 100) — group sizes are authored content the gate may enlarge.
- **Stale-test audit** (named for the implement step's sweep): `tests/unit/ui/CoalResearchPanel.test.tsx` (065) — asserts the "Coal era complete" marker AND that the research panel contains no `/village/i`, `/next era/i` copy (lines 125-126); re-point ONLY if implement changes the marker copy or renders the era-end presentation inside `.coal-research` — the preferred shape (separate new component on the Mine screen) keeps this suite green unmodified; its recent gating-order fix (commit `14a3b79`) must not be disturbed. `tests/unit/mining/coal-research.test.ts` (065 engine) — additive only: the new derivation helpers get their own new suite (name is the plan step's call); the 065 assertions pass unmodified unless an existing helper contract changes (zero-diff expected). `tests/unit/content/mining-content.test.ts` — gains ADDITIVE validator branches (ascending thresholds, ≥ 1 house per milestone, exactly one era-end preview entry). `tests/unit/ui/PowerPanel.test.tsx` (064) — re-points only if the gate places the village/goal surface inside `.power-strip` markup; preferred shape keeps it green. Save suites (`tests/unit/mining/save.storage.test.ts`, `save-migration-v20.test.ts`) — ZERO diff by construction (FR-006: no new fields); they must NOT be re-pointed. `tests/unit/mining/power.test.ts` (062), `drills.test.ts` (063), `labs.test.ts` (064) — zero diff expected (allocation math untouched, FR-007). `tests/smoke/app.test.tsx` — the combat-regex gate (whole words `HP|attack|defen[cs]e|enemy|skill|dao|tower|floor|zone`) applies additively to the new copy ("Village", "houses", "Industry", preview lines — avoid `floor`/`zone`/`skill` phrasing), and the buy-label uniqueness lesson applies to any new control.
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `45a48a2` — the 065 squash merge) in Background per the repo's established convention (062–065 precedent) so the plan step starts from verified state; these are context, not design constraints.
- This row carries the Principle XII frontend-design gate (village surface, goal presentation, era-end preview) — the gate must be cleared before any UI edit at implement time; engine/content-only parts are exempt. Owner rule FR-014: no code comments in any code or code example this row produces.
- Item 67 done-when interpretation is recorded in Scope decisions 1/3/4 and flagged: "houses light at total power 25/50/100" is read as the built-capacity reading (Flag 1); "Steelworks is shown as the goal from the start" adds the era-level presentation to 065's already-visible research row (Flag 3-era); "building the furnace ends the era with a clear preview" is read as the persistent era-end presentation with everything still playable (Flag 3) — a different owner reading amends the spec before the plan step.
- Improve-later items are OUT of scope, noted only: "village needs that unlock bonuses" (the village is pure presentation — no power consumer, no production effect) and the Industry era content itself (deferred rows gated on 068's tester feedback).
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`