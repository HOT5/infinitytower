# Feature Specification: Pickaxe card duplicate materials row

**Feature Branch**: `034-pickaxe-card-mats-dedup`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "fix this" — owner screenshot of the Iron Pickaxe "Next Tier" card on the Equipment screen showing the same two material requirements (gold 13/30, ore 0/15) twice: once as a "Materials" row inside the card's stat list, and again directly below the disabled Craft button.

## Background (investigated defect, 2026-12-19)

The Equipment screen's next-tier pickaxe card renders its crafting materials **twice** when the player cannot craft:

1. A full "Materials" row inside the card's stat list — every recipe entry with `have/need`, colored green when covered and red when short.
2. A second "missing materials" row below the Craft button — only the entries stock does not cover.

The second row was added in the 028 tool rework (commit `27239b7`) to satisfy FR-004 ("shows what is missing" when the craft option is unavailable), mirroring the Shop tool-list behavior. But the same commit also replaced the card's old "Cost" stat row with the full Materials row, so on this screen the two rows now stack. When **every** recipe entry is short (the owner's case: 13/30 and 0/15), the rows render identical chips and the card reads as a rendering bug. When only some entries are short, the second row is a strict subset — still redundant, because the first row already color-codes the shortfall.

The duplication is specific to the Equipment screen's next-tier card:

- The **Shop tool list** (ToolPanel) shows a missing-materials row below Craft but has **no** full materials row per tier — its short list is the only display there and is not a duplicate.
- The **Ops column** shows a single full materials row and no below-button row.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Requirements shown exactly once on the next-tier card (Priority: P1)

The player opens the Equipment screen to check what the next pickaxe tier needs. The card lists the crafting requirements exactly once, in the stat list, with covered materials visually distinct from short ones. No matter whether the player can craft, cannot craft, or has partially gathered materials, there is never a second copy of the requirements near the Craft button.

**Why this priority**: This is the defect the owner reported ("fix this"); a duplicated requirements list reads as a broken UI and undermines trust in the whole card.

**Independent Test**: Open the Equipment screen with a next tier whose recipe is not fully covered — the card shows exactly one materials list. Fully testable on the Equipment screen alone; delivers the fix without touching any other surface.

**Acceptance Scenarios**:

1. **Given** a next tier whose recipe is short on **all** entries (the reported case: 13/30 gold, 0/15 ore), **When** the player views the next-tier card, **Then** the requirements appear exactly once, short entries are visibly marked (danger coloring), and the Craft button is disabled.
2. **Given** a next tier whose recipe is short on **some** entries, **When** the player views the card, **Then** the single requirements list shows every entry with covered entries distinguished from short ones, and no additional list appears below the Craft button.
3. **Given** a next tier the player can fully craft, **When** the player views the card, **Then** the requirements still appear once (all covered) and the Craft button is enabled.

---

### User Story 2 - "Shows what is missing" stays true elsewhere (Priority: P2)

The 028 intent — when a craft option is unavailable, the player can see what is missing — is preserved on every surface that has no other materials display. The Shop tool list keeps its below-Craft missing-materials row (it is the only materials display for that tier there). The Ops column keeps its single full row.

**Why this priority**: Protects the shipped 028 behavior from being over-corrected away while the Equipment-screen duplicate is removed; without it, a naive "delete all missing-materials rows" fix would regress the Shop list.

**Independent Test**: With the same save, compare the Shop tool list and Ops column before/after — both render exactly as before; only the Equipment-screen card changes.

**Acceptance Scenarios**:

1. **Given** a next tier the player cannot craft, **When** the player views the Shop tool list, **Then** the missing-materials row below the Craft entry still appears (unchanged).
2. **Given** any state, **When** the player views the Ops column, **Then** its single materials row is unchanged.

---

### Edge Cases

- **Next tier already owned**: the card shows the "Owned" line instead of the Craft button — no materials row of any kind below it, and the stat-list requirements row is unaffected.
- **Max tier reached**: the "Max tier" card renders as before; no materials anywhere.
- **Recipe with zero entries**: no materials row renders (existing behavior); the fix must not introduce an empty row or stray spacing.
- **Partially covered recipe**: the single row must keep showing **all** entries (not just the short ones) so the player sees the full requirement while tracking progress.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Equipment screen's next-tier card MUST display the next tier's crafting requirements exactly once, regardless of craft affordability.
- **FR-002**: The single requirements display MUST visually distinguish covered entries (`have ≥ need`) from short entries, preserving the 028 "shows what is missing" intent (short entries remain recognizable at a glance).
- **FR-003**: The Craft button's enablement MUST NOT change — it remains enabled iff the live stock covers the full recipe.
- **FR-004**: The Shop tool list's below-Craft missing-materials row and the Ops column's materials row MUST remain unchanged (they are not duplicates of anything on their surfaces).
- **FR-005**: This is a presentation-only change — no engine, reducer, content, or save-schema behavior may change; existing saves load identically.
- **FR-006**: Styling that exists solely for the removed duplicate row MUST be cleaned up rather than left as dead rules.

### Key Entities

- **Next-tier card** (Equipment screen): equipped-pickaxe preview showing the following tier's name, Yield / Hardness / Density stats, the crafting requirements, and the Craft affordance.
- **Recipe materials**: ordered `have/need` entries per tier; presentation derives covered/short state from live stock only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On the Equipment screen, the next-tier card renders exactly one materials list in every affordability state (all short, partially short, fully covered) — verified by counting requirement chips on the rendered card: identical counts in one location, zero below the Craft button.
- **SC-002**: A player who cannot craft identifies which materials are short on the card in under 2 seconds (short entries visibly distinguished), matching the pre-fix readability of the coloring.
- **SC-003**: Shop tool list and Ops column render pixel-identically before and after the change for the same save state.
- **SC-004**: All CI quality gates (typecheck, lint, test suite including the UI smoke tests) are green after the change.

## Clarifications

Open questions for the owner (recorded per dispatch; the spec proceeds on the documented assumptions below so planning is not blocked):

1. **Which of the two rows goes?** Recommended resolution: keep the full "Materials" stat row (it renders in every state — including craftable — and already color-codes shortfalls) and remove the below-button missing-materials row on this card only. Alternative: keep the below-button row and drop the stat row — rejected because the card would then show no requirements at all when the player can craft. **Confirm, or state if a different row was intended.**
2. **Is the duplication the whole complaint?** The owner's message was "fix this" on a screenshot. The confirmed code defect is the duplicate rendering. If the complaint also covers other aspects of the card (e.g. the red `0/15` styling, the disabled Craft button, or the "NEXT TIER" badge), that scope is **not** included here and needs a follow-up.

## Assumptions

- The reported card is the Equipment screen's next-tier card (the only surface where both rows stack); the Shop tool list's single below-Craft row is correct behavior and out of scope for removal.
- "Fix" means removing the redundant duplicate, not redesigning the card; no layout, color-system, or copy changes beyond the removal.
- The defect lives on `main` (introduced by 028, merged via the 028/031/033 chain; no open PR touches this card) — the feature branch is cut from latest `main`.
- Tests run in CI only per owner policy; acceptance is verified by CI gates plus the UI smoke suite, not by local test runs.