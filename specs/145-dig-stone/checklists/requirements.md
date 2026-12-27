# Specification Quality Checklist: Mine — Always-Available Dig Stone

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-27
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — repo convention exception: the frozen-inventory Background names the exact current sites, ids, and test files the change touches (style of specs 143/142/144); the exact DOM id, markup, and announcement string are deliberately deferred to the plan step (FR-004/FR-005)
- [x] Focused on user value and business needs — the owner's ask ("всегда есть клавиша чтоб копать просто stone") drives every story; US1 delivers it standalone
- [x] Written for non-technical stakeholders — stories and scenarios read as player-visible outcomes; the technical tables are a reference appendix
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — placement/wording resolved to one coherent proposal per the task brief (owner tweaks come after the MVP is live); "Mine" disambiguated to the SteamMvpScreen Mine tab via verified App.tsx evidence
- [x] Requirements are testable and unambiguous — each FR names its surface, data source (existing `mine-stone` source), and observable outcome; FR-001/FR-004 map to concrete DOM assertions
- [x] Success criteria are measurable — exactly one enabled button in every profile state, +1 per press, 2/2 quest flip, six-button Forest invariance, contract measurements at the reference viewports, CI-green gate
- [x] Success criteria are technology-agnostic — outcomes and DOM text, not mechanisms; verification is DOM-only per the owner's removed vision capability (FR-010/SC-003)
- [x] All acceptance scenarios are defined — 5 + 3 + 5 scenarios across the three stories
- [x] Edge cases are identified — legacy save, exhausted field, post-victory, rapid presses, no cap, 365px layout, quest-book overlay, reduced motion, keyboard/touch
- [x] Scope is clearly bounded — no economy rebalance (FR-007), Inventory row untouched (FR-006), dead `MineScreen` out of scope, frozen contracts 116/118/136/137/138/140/142/143/144 preserved (FR-008), no new content entries
- [x] Dependencies and assumptions identified — existing `mine-stone` source reused as-is, riverbank VeinRow precedent, `stone` PixelIcon exists, plan-step deferrals (DOM id, markup, announcement string) listed

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — FR-001/002/003→US1 scenarios, FR-004→US2 scenarios, FR-005→US1/US3 + plan deferral, FR-006/007/008→US3 scenarios, FR-009 sweep sites frozen in Background, FR-010/011 process rules carried into tasks
- [x] User scenarios cover primary flows — always-available button + yield (P1), press feedback (P1), contract/sweep preservation (P2); US1 alone is a viable MVP
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification — dispatch mechanism named only as "the existing gather source"; row rendering pattern cited as precedent, not prescription

## Notes

- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`
- All items pass. The spec is ready for `/speckit-plan`.