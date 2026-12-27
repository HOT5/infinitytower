# Feature Specification: Quest Progress Clamping + Quest Contract Hardening

**Feature Branch**: `169-quest-progress-clamp`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Item 169 (+170 merged): game-wide progress clamping and quest-contract hardening — single QuestDef schema, build-time registry validation, generic clamped renderer, migrate 12 quests, clamp every progress display in the game"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Completed objective stops overflowing the quest book (Priority: P1)

As a player who keeps gathering after an objective is met (for example, collecting 4 loose stone when the quest asks for 2), I want the objective row to show a full progress bar and a "Completed" label instead of a "4 / 2" count and a bar that spills past the quest panel, so the quest book stays readable and trustworthy.

**Why this priority**: This is the owner-reported defect: the bar visually escapes the quest-book panel to the screen edge, which reads as a broken UI.

**Independent Test**: Open the quest book, complete the "Collect loose stone" objective past its target, and observe the row: bar full but inside the panel, label reads "Completed".

**Acceptance Scenarios**:

1. **Given** an objective whose progress is below its target, **When** the quest detail is viewed, **Then** the bar width is proportional to progress and the count reads "n / m".
2. **Given** an objective whose progress equals or exceeds its target, **When** the quest detail is viewed, **Then** the bar is full (100% of its track, never wider), the count reads "Completed" in the same green vocabulary as the completed-quest status, and nothing overflows the objective box or the quest-book panel.
3. **Given** a completed objective at viewport widths 1116 px and 390 px, **When** the quest book is open, **Then** the row stays inside the panel at both widths.

---

### User Story 2 - No progress display anywhere can overflow (Priority: P2)

As a player, I want every progress bar and progress count in the game — quest objectives, chapter completion counts, identification samples, batch and proof meters — to be incapable of showing more than its target, so no screen can ever render an impossible "4 / 2" or an overflowing bar.

**Why this priority**: The owner widened the fix from the quest book to the whole game; the same unclamped pattern must not survive in any sibling display.

**Independent Test**: Enumerate every progress display in the running game; each either clamps at its target or is demonstrated safe by construction (its underlying value cannot exceed the target).

**Acceptance Scenarios**:

1. **Given** the Steam proof meters on the Tower tab, **When** production continues past the proof targets (batches or seconds above target), **Then** the displayed counts read at most their targets and the bars stay full.
2. **Given** chapter counts in the quest book sidebar, **When** any chapter is fully or partially complete, **Then** the count never exceeds its total (verified safe by construction: completed entries are a filtered subset).
3. **Given** vein identification samples, **When** samples are collected, **Then** the count never exceeds the identification threshold (already clamped where the value is produced).

---

### User Story 3 - One quest definition, checked at build time (Priority: P3)

As a content author adding a quest, I want a single quest entry — id, title, description, objective labels bound to their events, reward text, glyph, chapter, prerequisite, events — validated when the game content loads, so a typo (unknown glyph, missing title, labels that drifted from events, duplicate id) fails the build instead of rendering broken text in the quest book.

**Why this priority**: Quest copy is currently scattered across four tables that can drift silently; the owner merged the contract-hardening item into this one so the clamp fix lands on a schema that cannot regress.

**Independent Test**: Corrupt a registry entry in a scratch copy (bad glyph key, deleted title, label/event count mismatch, duplicate id) and observe validation naming the offending quest; restore it and validation passes.

**Acceptance Scenarios**:

1. **Given** the shipped 12 quests, **When** the registry is validated, **Then** zero problems are reported and every quest renders exactly the text it renders today (same ids, same order, same strings).
2. **Given** a registry with a duplicate id, an unknown glyph key, a missing title or description, or an objective-label count that does not match its events, **When** validation runs, **Then** each fault produces a deterministic message naming the quest and the fault.
3. **Given** any consumer that renders quest progress, **When** progress exceeds target, **Then** the shared renderer clamps the bar and label; no consumer computes progress width or clamping itself.

---

### Edge Cases

- Progress exceeds target on more than one objective of the same quest (multi-objective quests clamp each row independently).
- The proof quest's single proof event expands into three rows (batches, seconds, ingots); label binding must survive the expansion without drift.
- A goal id that already exists in a player save must keep working: no save-format change, no progress reset.
- Target values are always at least 1 (existing content rules), so clamped division never divides by zero.
- Objectives that are already met when the quest detail opens (e.g. quest completed mid-session) render the completed state, not the in-progress state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The quest-book objective progress bar MUST clamp to 100% of its track when progress reaches or exceeds the target, and MUST stay proportional below the target.
- **FR-002**: An objective at or past its target MUST display "Completed" (in the completed-state green used by quest status) with a full bar; below target it MUST display "n / m" with a proportional bar.
- **FR-003**: Every progress display in the game MUST be clamped to its target or documented as safe by construction: quest objective rows, chapter counts, identification samples, manual/batch/processor meters, and proof meters are all covered.
- **FR-004**: A single quest definition MUST be the source of truth for each quest: id, title (list view), description, objective labels bound to their events, reward text, glyph key, chapter membership, prerequisite, and events — replacing the separate goal-title table, quest-copy table, and chapter table.
- **FR-005**: Registry validation MUST reject, with deterministic messages naming the offending quest: duplicate ids; unknown glyph keys; missing or empty title or description; objective-label counts that do not match the events they are bound to; and chapter membership that does not cover every quest exactly once.
- **FR-006**: All 12 existing quests MUST migrate to the single definition with identical ids, chapter order, quest order, and displayed strings; no save-format or migration change.
- **FR-007**: Quest progress rendering MUST go through one shared renderer that owns the clamping; consumers MUST NOT compute bar widths or clamp counts themselves.
- **FR-008**: All new or changed in-game strings MUST be English.
- **FR-009**: The change MUST NOT introduce code comments in the diff (owner rule: the owner reads only tests).

### Key Entities

- **Quest definition**: one authored entry per quest — identity (id), presentation (title, description, reward, glyph, chapter), gating (prerequisite), and progress structure (objectives: labels bound one-to-one with their events).
- **Objective**: a label plus the event that measures it; a proof event expands into multiple displayed rows, and the label binding must match the expanded rows.
- **Chapter**: a named grouping of quest ids; derived from quest definitions rather than authored separately.
- **Progress display**: any bar/count pair rendered from a current/target value; the shared renderer owns clamping.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The owner's reported scenario (collect 4 loose stone against a target of 2) shows a full bar inside the panel and a "Completed" label at both 1116 px and 390 px viewport widths, with zero pixels of overflow past the quest-book panel edge.
- **SC-002**: After migration, every quest's displayed title, description, reward, objective labels, chapter placement, and order are byte-identical to before (verified by the test suite and a visual pass).
- **SC-003**: Each of the four fault classes (duplicate id, unknown glyph, missing text, label/event mismatch) fails validation with a message naming the quest; a clean registry reports zero problems.
- **SC-004**: Typecheck and lint pass; existing Steam Age and quest-book test contracts pass unchanged except where the schema replacement intentionally re-points them.
- **SC-005**: No screen in the routed game renders a count greater than its target or a bar wider than its container, verified by a playtest sweep of every progress display.

## Assumptions

- "Completed" is preferred over a clamped "2 / 2" count (owner stated both were acceptable and preferred "Completed"); it must match the existing completed-status vocabulary and green.
- The dormant coal `MineScreen` is out of scope: it is unrouted and contains no progress displays; the sweep covers the routed Steam Age UI.
- Goal ids are unchanged, so saved games keep their facts and counters; no save-version bump or migration is needed.
- "Build-time" validation follows the existing content-validation pattern: a pure validator over the registry, exercised by the test suite (the suite runs in CI per owner policy).
- Visual design stays within the established quest-book design system (existing fonts, colors, panel geometry); this is a defect fix, not a redesign.