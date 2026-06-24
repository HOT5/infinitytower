# Feature Specification: Constitution v1.6.0 Compliance Gates (Retroactive)

**Feature Branch**: `011-constitution-v1-6`

**Created**: 2026-06-20

**Status**: Draft

**Input**: User description: "Review the current design state with new constitution rules and apply all changes suggested by the new skill."

## Context

The project constitution was amended on 2026-06-20 from **v1.5.0 → v1.6.0**, adding two new
NON-NEGOTIABLE rules that did not exist when feature `010-skill-token-allocation` was planned,
implemented, and merged:

- **Principle X extension** — every implementation MUST end with `/ponytail-debt` run over all
  changed code; every `ponytail:` comment introduced MUST be resolved (apply the simplification
  and delete the comment) or promoted to a tracked TODO. An implementation is not "done" while
  unresolved `ponytail:` comments remain.
- **Principle XII (Frontend-Design Skill Gate)** — any task touching the visual/interactive
  surface (React components, CSS, layout, interaction patterns, visual hierarchy) MUST invoke
  the `/frontend-design` skill **before** any implementation begins.

Feature 010 shipped UI changes (`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`,
`CharacterPanel.tsx`) and may have introduced `ponytail:` comments without either gate having
run. This feature is a **retroactive compliance pass** that runs the two new gates against the
shipped 010 work, applies the resulting changes, and brings the codebase into conformance with
constitution v1.6.0 going forward.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ponytail-debt resolved on shipped feature 010 (Priority: P1)

As the project maintainer, I want every `ponytail:` comment introduced by feature 010 either
applied-and-deleted or promoted to a tracked TODO, so the codebase honours the v1.6.0
extension of Principle X and feature 010 is genuinely "done".

**Why this priority**: This is the lowest-cost, highest-leverage cleanup — it directly
unblocks the v1.6.0 quality gate 7 against already-shipped code and removes deferred work
that is currently masquerading as permanent annotation.

**Independent Test**: After this story, a repository-wide search for `ponytail:` in files
changed by feature 010 returns either zero matches or only matches that link to a tracked
TODO/issue with an upgrade path. `npx tsc --noEmit` and `npx vitest run` remain green.

**Acceptance Scenarios**:

1. **Given** the shipped 010 code, **When** `/ponytail-debt` is run over the changed files,
   **Then** every `ponytail:` comment is either replaced by the simpler implementation it
   described (and the comment deleted) or, if the deferral is genuine, promoted to a tracked
   TODO with the same ceiling/upgrade path text.
2. **Given** the resolved code, **When** the test suite runs, **Then** all existing unit
   tests still pass and no behaviour visible to the player changes.

---

### User Story 2 - Frontend-design gate cleared for the Skills market UI (Priority: P1)

As the project maintainer, I want the `/frontend-design` skill invoked against the UI shipped
by feature 010 (Skills market panel, player-status surfaces that now show folded skill
bonuses), so the v1.6.0 Principle XII gate is cleared and any design drift introduced before
the gate existed is corrected.

**Why this priority**: Same priority as US1 because both gates are mandatory and were missed
by the same prior feature; deferring one leaves the constitution check failing.

**Independent Test**: The `/frontend-design` skill output is recorded for the affected
components, and any binding design decisions from that output are applied to
`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, and `CharacterPanel.tsx`. A reviewer can read
the recorded design decisions and trace each one to the corresponding code change (or to an
explicit "no change required" note).

**Acceptance Scenarios**:

1. **Given** the shipped Skills market UI, **When** `/frontend-design` is invoked for it,
   **Then** the skill's output is captured in this feature directory (`design-notes.md`)
   as the binding design decision for the surface.
2. **Given** the recorded design decisions, **When** the components are updated, **Then**
   each binding decision is either reflected in the component code or explicitly noted as
   "already conformant — no change required".
3. **Given** the updated components, **When** the test suite and dev server run, **Then**
   no functional regression occurs (`npx tsc --noEmit` and `npx vitest run` green; the
   Skills market still allocates, removes, levels, and gates exactly as 010 specified).

---

### User Story 3 - Quality-gate evidence captured in the Feature Ledger (Priority: P3)

As the project maintainer, I want the Feature Ledger and the Obsidian vault to record that
both new v1.6.0 gates were cleared for feature 010, so future audits can verify compliance
without re-running the gates.

**Why this priority**: Lowest priority because it is record-keeping after the substantive
work in US1 and US2 is done; the codebase is already compliant once US1 and US2 ship.

**Independent Test**: `.specify/memory/roadmap.md` shows feature 010 with both gate-7 and
gate-8 ticked, and the relevant Obsidian note records the date the gates were cleared and
links to this feature directory.

**Acceptance Scenarios**:

1. **Given** US1 and US2 are complete, **When** the ledger and vault are updated, **Then**
   feature 010's ledger row records gate-7 and gate-8 cleared with this feature's number as
   the evidence link.

---

### Edge Cases

- **No `ponytail:` comments exist in feature 010 code**: US1 still runs `/ponytail-debt`,
  records "zero comments found", and closes the gate with no code change.
- **`/frontend-design` recommends a substantial visual redesign**: out of scope for this
  compliance pass — capture the recommendation as a follow-up spec (`012-…`) and apply only
  the changes the skill marks as gate-clearing minimums (alignment, hierarchy fixes).
- **Resolving a `ponytail:` comment would break a test**: keep the original code, convert
  the comment into a tracked TODO with rationale; the test is the evidence that the
  "simpler" path was not in fact simpler.
- **A new `ponytail:` comment is introduced by this feature itself**: it MUST be resolved
  before this feature closes (same gate applies recursively).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Maintainer MUST run `/ponytail-debt` over every file changed by feature 010
  (engine, content, state, save, and UI files listed in `specs/010-skill-token-allocation/plan.md` §Project Structure).
- **FR-002**: For each `ponytail:` comment found, the system MUST either (a) apply the
  suggested simplification and delete the comment, or (b) replace the comment with a tracked
  TODO that preserves the original ceiling and upgrade-path text.
- **FR-003**: Maintainer MUST invoke `/frontend-design` for the UI components shipped by
  feature 010 that present the Skills market and the folded-skill Attack display
  (`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, `CharacterPanel.tsx`).
- **FR-004**: The output of `/frontend-design` MUST be captured in this feature's directory
  as `design-notes.md` and treated as the binding design decision per Principle XII.
- **FR-005**: Each binding design decision from FR-004 MUST be reflected in the relevant
  component file or annotated in `design-notes.md` as "already conformant — no change".
- **FR-006**: After FR-001–FR-005, the full test suite (`npx vitest run`) and type-check
  (`npx tsc --noEmit`) MUST remain green; no behaviour visible to the player changes that
  is not directly authorised by a captured design decision.
- **FR-007**: `.specify/memory/roadmap.md` MUST be updated to record that feature 010 has
  cleared v1.6.0 gates 7 (ponytail-debt) and 8 (frontend-design), with this feature
  (`011-…`) as the evidence link.
- **FR-008**: The Obsidian vault entry for feature 010 MUST be updated (via
  `/speckit.obsidian-mind.log-implement` after this feature implements) to reflect the
  cleared gates.

### Key Entities

- **`ponytail:` comment**: An inline source-code annotation marking a deliberate
  simplification with an optional named ceiling and upgrade path. v1.6.0 treats these as
  deferred work, not permanent documentation.
- **`design-notes.md`**: The captured `/frontend-design` skill output for this compliance
  pass. The binding design decision record per Principle XII.
- **Quality gate evidence row**: The Feature Ledger entry that records *which* feature
  cleared *which* gate and *when*, supplying the audit trail for future Constitution
  Checks.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero unresolved `ponytail:` comments remain in files changed by feature 010
  after this feature closes (measured by repository-wide grep).
- **SC-002**: `/frontend-design` has been invoked once for the Skills market UI surface;
  its output is committed at `specs/011-constitution-v16-gates/design-notes.md`.
- **SC-003**: Every binding design decision in `design-notes.md` maps to either a code
  change in this feature's diff or an explicit "no change required" note in the same file
  (100% coverage; verifiable by reviewer reading both).
- **SC-004**: `npx tsc --noEmit` exits 0 and `npx vitest run` reports all suites passing
  on the final commit of this feature (regression-free compliance).
- **SC-005**: `.specify/memory/roadmap.md` shows gate-7 and gate-8 marked cleared for
  feature 010 with this feature's number cited as evidence.
- **SC-006**: The next plan authored against this codebase that touches UI or introduces
  `ponytail:` comments includes both gates in its Constitution Check by default
  (verifiable when the next feature ships).

## Assumptions

- The `/ponytail-debt` and `/frontend-design` skills are installed and available in the
  agent environment.
- Feature 010 is fully merged and its implementation is the current state of the
  repository on this branch's parent commit.
- Scope is limited to files changed by feature 010; pre-existing `ponytail:` comments
  in older code are out of scope (each prior feature owns its own debt under its own
  ledger row, but applying the gates retroactively to *every* old feature is a separate
  initiative).
- A substantial visual redesign suggested by `/frontend-design` is out of scope for this
  compliance pass and will be captured as a follow-up spec rather than expanded into this
  one.
- This feature is engine-and-UI agnostic in intent: it does not add gameplay, it only
  brings shipped code into conformance with the amended constitution.
