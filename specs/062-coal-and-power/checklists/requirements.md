# Specification Quality Checklist: Coal and Power (MVP Step 1 — coal era)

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

- Validation pass 1 (2026-12-23): all items pass. No [NEEDS CLARIFICATION] markers were needed — every ambiguous point got a minimal honest choice recorded under "Scope decisions" and mirrored in "Open Questions" for owner confirmation (per the dispatch task: ask ALL now, no questions later). Choices made: (1) tap path flattened to 1 coal/tap (legacy pickaxe/durability/XP/vein/backpack machinery inert for tap output), (2) coal-replaces-credits reaches only new purchases in this row (legacy credit-priced systems unchanged until their own row), (3) no schema-version bump / no migration on the branch (optional slice + graceful default; migration decision at merge time), (4) no offline generator settlement in this row (row 067 owns it), (5) owner numbers adopted unchanged as explicit declarative knobs (Step 1 has no progression gate to calibrate against).
- Validation pass 2 (2026-12-23, owner revision): all items still pass. The owner answered Q1–Q4 — every answer confirms the recorded choice — and Open Questions now reads RESOLVED across the board. One new binding requirement folded in: fuel-bound coal must never be sold by "Sell all", "Sell everything" or any auto-sell (Scope decision 6 names the chosen mechanism — one authored `fuelBound` content flag enforced at the shared pure sell helpers `sellAll`/`sellOre`/`minerBackpackValue`+`sellMinerOre`, grounded in `economy.ts:50-106` and `autoMiner.ts:231-320`; FR-015 states it; SC-008 carries the CI test requirement: sell-all does not consume coal, auto-sell does not sell it; US3 gains acceptance scenario 4; Edge Cases + Non-goals + Constitution Check rows II/VII updated). The fuel-coal exclusion is an owner-mandated exception to the "legacy systems unchanged" boundary — recorded explicitly so the plan step does not read it as scope creep.
- The spec references current-code anchors (`file:line`, verified against `coal-era` @ `b9b9a07`) in Background per the repo's established convention (061/058/059 precedent) so the plan step starts from verified state; these are context, not design constraints.
- Branch-vs-main divergence recorded: `coal-era` predates PR #57 (Constitution v3.1.0 / Principle XIII, ledger rows 061–068) and PR #58 (061 offline-cap fix); the Constitution Check is recorded against the branch's v3.0.0 file, and the row implements XIII's direction. The ledger row update happens at implement time.
- This row carries the Principle XII frontend-design gate (status display, buy control, starvation state) — the gate must be cleared before any UI edit at implement time; engine/content-only parts are exempt.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`