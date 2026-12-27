# Feature Specification: Forest Resource Row Cleanup

**Feature Branch**: `155-forest-row-cleanup`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Owner request (annotated screenshots of the Forest screen): (1) Remove the green 'Ready' status line under resource/gathering rows everywhere in the UI, not only on the Forest screen. (2) Remove the 'By hand →' prefix from every row's yield line so it shows only the yield amount and resource (e.g. '1 Wood', '1 Flint', '1 Dirt', '1 Clay', '1 Gravel'). (3) Water row (Riverbank): the locked hint must state what is required, in the style 'Requires a bucket.', and gathering Water must yield 1 Water, not 5 Water. Keep the pixel-art UI style (text/label and yield change only); no code comments; sweep tests that encode the old strings."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Clean resource rows (Priority: P1)

As a player looking at any resource or gathering row (Forest edge: Wood, Flint, Dirt; Riverbank: Clay, Gravel, Water; Stone at the mine; gathering rows on other tabs), I see a row that states the resource and what one action gives me — nothing more. There is no green "Ready" status line under the yield, and no "By hand →" prefix in front of the yield amount.

**Why this priority**: This is the owner's primary visual complaint, visible on every resource row in the game; it is the first thing the annotated screenshots call out.

**Independent Test**: Open the game, look at every resource/gathering row on every tab, and confirm each row shows only the resource name and a yield line like "1 Wood" — no "Ready" line, no "By hand" prefix anywhere in the UI.

**Acceptance Scenarios**:

1. **Given** the Forest screen with the Forest edge rows visible, **When** the player looks at the Wood, Flint, and Dirt rows, **Then** each row shows the resource name and a yield line of exactly "1 Wood" / "1 Flint" / "1 Dirt" — no green "Ready" line and no "By hand →" prefix.
2. **Given** the Riverbank rows visible, **When** the player looks at the Clay and Gravel rows, **Then** each shows "1 Clay" / "1 Gravel" with no "Ready" line and no "By hand →" prefix.
3. **Given** any other screen, tab, or row type in the UI that currently shows a "Ready" status line or a "By hand" prefix on its yield line, **When** the player views it, **Then** neither string appears — the cleanup applies UI-wide, not just on the Forest screen.
4. **Given** an action that is genuinely unavailable (a requirement is missing), **When** the player views its row, **Then** the row still explains what is missing (the requirement hint is kept; only the "Ready" placeholder line is removed).
5. **Given** a completed action whose row shows a "Complete" status, **When** the player views it, **Then** the "Complete" status is unaffected (only "Ready" is removed).

---

### User Story 2 - Correct Water gathering (Priority: P1)

As a player at the Riverbank, the Water row tells me plainly what unlocks it ("Requires a bucket.") while it is locked, and once unlocked, filling my bucket gives me exactly 1 Water — consistent with every other hand-gathered resource.

**Why this priority**: Owner-flagged incorrect behavior (wrong yield, unclear locked hint); the 5-water yield also misrepresents the resource to the player.

**Independent Test**: Before unlocking bronze, view the Water row and confirm the hint reads "Requires a bucket."; after unlocking, use the gather action once and confirm the water amount increases by exactly 1.

**Acceptance Scenarios**:

1. **Given** the player has not yet unlocked the bucket requirement, **When** the player views the Water row, **Then** the hint states what is required in the style "Requires a bucket." (the previous hint text is gone).
2. **Given** the bucket requirement is unlocked, **When** the player uses the Water gather action once, **Then** the player's water amount increases by exactly 1, and the row's yield line reads "1 Water".
3. **Given** the player gathers water successfully, **When** the on-screen feedback message appears, **Then** it reports the actual amount gained ("Collected 1 water.").

---

### Edge Cases

- What happens to rows that have a meaningful input→output relationship (e.g. smelting "1 Copper → 1 Copper ingot")? Only the "By hand" input prefix is removed; genuine input→output rows keep their arrow form.
- What happens to the Stone row at the mine, whose yield line currently reads "+1 Stone" behind a "by hand →" prefix? After the prefix removal it reads "1 Stone" (normalized to the same "amount + resource" style as every other row).
- Does the water-yield change require a save migration? No — existing saves keep their stored water amounts; only the amount granted per future gather changes.
- Does the boiler's water consumption change? No — only the gather yield changes.
- What if a row is both blocked and previously showed "Ready"? The block reason text always took precedence and still does; removing the "Ready" placeholder must not remove block-reason text.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The UI MUST NOT display a "Ready" status line on any resource/gathering row, on any screen or tab — the readiness placeholder is removed everywhere it appears.
- **FR-002**: Rows whose action is unavailable MUST still display their reason/hint text explaining the requirement; only the "Ready" placeholder is removed.
- **FR-003**: The yield line of every hand-gathering row MUST show only the yield amount and resource (e.g. "1 Wood", "1 Flint", "1 Dirt", "1 Clay", "1 Gravel", "1 Water") — the "By hand" / "by hand" prefix and its arrow MUST NOT appear on any row's yield line, UI-wide.
- **FR-004**: Rows with a genuine input→output relationship (e.g. smelting) MUST keep their existing input→output display; the removal applies only to hand-gathering rows whose "input" is "By hand".
- **FR-005**: While the Water gather action is locked, its row MUST display a requirement hint in the style "Requires a bucket." stating what is required.
- **FR-006**: The Water gather action MUST yield exactly 1 Water per use (previously 5), and the row's yield line and any feedback message MUST reflect that amount.
- **FR-007**: The change MUST be a text/label and yield change only — the existing pixel-art visual style, layout, icons, and interactions are preserved.
- **FR-008**: Existing automated checks that encode the removed strings ("Ready", "By hand"/"by hand" prefixes, "5 Water", "Collected 5 water.", the previous locked-water hint text) MUST be updated as part of the implement step so the quality gates (typecheck, lint, test) pass; the implement step owns this test sweep.
- **FR-009**: No code comments may be introduced (owner rule).

### Key Entities *(include if feature involves data)*

- **Resource/gathering row**: A visible row in the UI consisting of a resource name, a yield line (amount + resource), and optionally a status/hint line; the yield line and status line are what this feature changes.
- **Water source**: The gatherable water at the Riverbank; attributes: amount granted per gather (now 1), unlock requirement (bucket, gated behind the bronze milestone), and the locked-state hint text.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero occurrences of the visible string "Ready" remain anywhere in the rendered game UI across all screens and tabs.
- **SC-002**: Zero occurrences of "By hand" / "by hand" appear on any row's yield line; every hand-gathering row's yield line matches the "<amount> <Resource>" form.
- **SC-003**: A player who has not unlocked the bucket sees "Requires a bucket." on the Water row; after unlocking, one gather increases water by exactly 1 and feedback reads "Collected 1 water.".
- **SC-004**: All quality gates (typecheck, lint, test suite) pass after the change, including the swept tests.
- **SC-005**: Visual review of the Forest, Riverbank, and affected rows shows no change to the pixel-art style, row layout, icons, or interaction behavior beyond the specified text and yield changes.

## Assumptions

- The "Complete" status line on finished actions is intentionally kept — the owner's request names only the "Ready" status.
- Action verbs on buttons ("Cut wood", "Fill bucket", etc.) are unchanged — the request targets status lines and yield lines only.
- The small action-descriptor text "Gather by hand" on compact gathering rows is an action descriptor, not the yield line, and is out of scope; the owner's annotated lines are the yield line and the status line. If the owner intends that phrase removed too, it is a one-line follow-up.
- The Stone row's "+1 Stone" is normalized to "1 Stone" for consistency with the "<amount> <Resource>" form required by FR-003.
- The exact locked-water hint wording is "Requires a bucket." per the owner's example; the underlying unlock condition (bronze milestone) is unchanged.
- Existing tests encoding old strings are known to live in the Steam MVP screen UI test file; the implement step sweeps them per FR-008.
- This is a UI-surface change, so the implement step must clear the frontend-design gate (Constitution XII) before implementation begins.