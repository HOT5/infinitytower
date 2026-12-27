# Feature Specification: Audit Cleanup (Orca Item 153)

**Feature Branch**: `HOT5/151-audit-cleanup`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Audit cleanup — bronze-gate copy unification, ledger record, docs refresh, Date.now removal from engine save, contract-doc annotations"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One bronze-gate sentence everywhere (Priority: P1)

The player sees the same locked-water message on every screen where the bronze
gate blocks an action. Today the Forest riverbank row says "Alloy bronze to
unlock water." while the Power/Inventory gather rows say "Alloy bronze to
unlock this." — the same gate, two sentences. The owner decided: rename around
the bucket, ONE string everywhere: **"Alloy bronze to unlock the bucket."**

**Why this priority**: It is player-visible copy inconsistency on the game's
main progression gate; the cheapest owner-visible fix in this batch.

**Independent Test**: On a fresh profile, press the locked Forest water row and
read the Power/Inventory water rows: every rendered reason and every
announcement for the bronze gate reads the single unified string; no occurrence
of either old copy remains in the shipped UI.

**Acceptance Scenarios**:

1. **Given** a fresh profile (pre-bronze), **When** the Forest riverbank water
   row renders, **Then** its visible reason and its press announcement read
   "Alloy bronze to unlock the bucket."
2. **Given** a fresh profile, **When** the Power tab and Inventory ledger water
   gather rows render, **Then** their reasons and announcements read the same
   single string.
3. **Given** the sweep is done, **When** the source and test trees are searched
   for the old copies ("Alloy bronze to unlock water.", "Alloy bronze to unlock
   this."), **Then** zero matches remain in `src/` and `tests/` (mockups under
   `designs/` are read-only and untouched).

---

### User Story 2 - Engine save code is clock-free (Priority: P2)

A code auditor greps `src/engine/` for `Date.now(` — the literal ban of
Constitution Principle IV — and finds nothing. Today
`src/engine/save/storage.ts` calls `Date.now()` at ten sites (autosave
starters for coal/steam/vein, export/import helpers). The owner said "remove
it properly": the clock is injected by callers instead, with **no save-format
change** and existing saves loading identically.

**Why this priority**: Constitution compliance with zero player-visible change;
must not regress saves (owner rule: player progress is sacred).

**Independent Test**: After the change, `src/engine/` contains zero `Date.now`
calls; the app boots, autosaves, exports and imports exactly as before; a saved
profile reloads with identical state (no version bump, no migration).

**Acceptance Scenarios**:

1. **Given** the changed code, **When** `src/engine/` is searched for
   `Date.now(`, **Then** there are zero call sites (prose mentions in existing
   comments aside; no new comments are added anywhere).
2. **Given** an existing v21 coal / v22 steam / vein save, **When** the game
   loads it after the change, **Then** it loads through the unchanged schema
   and migration chain with identical state — no save-version bump, no
   format change.
3. **Given** autosave, export and import flows, **When** exercised, **Then**
   timestamps carry the same wall-clock values as before (callers supply the
   clock; semantics unchanged).

---

### User Story 3 - The ledger tells the truth (Priority: P3)

A maintainer reads the Feature Ledger (`.specify/memory/roadmap.md`) and finds
no gaps and no stale header: the 148 removal of the 142 FR-010 Forest panel
copy is recorded as a supersession; the decision log no longer jumps 138 → 141
(feature 140 shipped without a row); the header no longer claims "Last
updated: 2026-12-26 · 136" while 137–150 shipped.

**Why this priority**: Constitution quality gate (ledger updated after every
feature); docs-only, zero risk.

**Independent Test**: The roadmap header names the latest shipped feature
(150) with the current date; the decision log has a row for every shipped
feature 136–150; a supersession row records the 148 removal.

**Acceptance Scenarios**:

1. **Given** the ledger, **When** read, **Then** the header "Last updated"
   line names 150 (Reset progress) and today's date, not 136.
2. **Given** the decision log, **When** scanned for 136–150, **Then** no
   shipped feature number is missing (140 gets its retroactive row).
3. **Given** the decision log, **When** scanned for 148, **Then** a supersession
   entry records that 148 removed the 142 FR-010 Forest panel explanatory copy
   (including the `#forest-water-requirement` sentence) without recording it at
   the time.

---

### User Story 4 - CLAUDE.md matches main (Priority: P4)

A new contributor reads CLAUDE.md and is not sent hunting for files that do not
exist. The architecture section still describes `src/engine/mining/resolver.ts`
and `src/engine/mining/stages/extract.ts` (deleted in the 070 cleanup) and the
Current State section still claims "two playable cohorts" although `main` routes
every profile to the Steam screen.

**Why this priority**: Onboarding accuracy; docs-only.

**Independent Test**: CLAUDE.md references no deleted engine file; the cohort
description matches what `main` actually routes.

**Acceptance Scenarios**:

1. **Given** CLAUDE.md, **When** its file references are checked against the
   tree, **Then** every referenced engine file exists (the resolver/extract
   prose is replaced by the actual `src/engine/` layout: `steam.ts`, `vein.ts`,
   `power.ts`, `save/`, etc.).
2. **Given** CLAUDE.md, **When** read, **Then** it describes the single playable
   cohort on `main` (Steam screen; coal shell dormant/removed per actual state)
   instead of "two playable cohorts".

---

### User Story 5 - Contract docs annotated where 148 superseded them (Priority: P5)

A future reader of the 142/145/136/137 contract docs is told which MUSTs were
superseded by 148 (and the owner's approvals), instead of treating them as
current law: the water button label ("Fill up bucket" → "Fill bucket"), the
`.row.action-row` layout → compact row, the tool-stamp inside the button
(removed), the panel order, the `#forest-water-requirement` sentence (removed
by 148), and the 136/137 "all six tabs identical squares / nothing cropped"
claims (Forest is now CSS-cropped — owner-approved).

**Why this priority**: Prevents future specs from "fixing" owner-approved
behavior back; docs-only.

**Independent Test**: Each affected contract doc carries a supersession
annotation next to the stale claim; the roadmap decision log records the
annotations.

**Acceptance Scenarios**:

1. **Given** `specs/142-riverbank-fidelity/contracts/ui-contract.md` and
   `specs/145-dig-stone/contracts/ui-contract.md`, **When** read, **Then** the
   superseded claims (label, layout, tool-stamp, panel order, panel copy) are
   annotated as superseded by 148 with the current behavior named.
2. **Given** `specs/136-screen-sizes` and `specs/137-square-scenes` docs,
   **When** read, **Then** the "identical squares / nothing cropped" claims are
   annotated: Forest's crop is owner-approved; restyling the other screens like
   Forest is a separate design track (Orca Item 154), NOT this feature.
3. **Given** the roadmap, **When** read, **Then** the decision log records the
   annotation pass.

---

### Edge Cases

- **Pre-bronze iron gather row**: the shared locked-text entry is also read by
  the Mine-tab iron row (gated behind the same bronze goal). Under "one string
  everywhere" it reads the bucket sentence too — accepted per owner decision;
  noted here so implement does not "fix" it back.
- **Legacy v21 save with iron/water access**: gating logic is untouched; only
  copy changes.
- **Export/import with the injected clock**: callers pass the same wall-clock
  source as today, so envelopes are byte-equivalent for equal timestamps.
- **Hidden-tab / pagehide autosave**: timing semantics unchanged — only who
  supplies the clock changes.
- **Mockups in `designs/`** still contain the old copies: `designs/` is
  read-only; they are not sweep sites.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The bronze gate MUST read ONE sentence everywhere it is rendered
  or announced: "Alloy bronze to unlock the bucket." Both current copies
  ("Alloy bronze to unlock water." on the Forest riverbank row, "Alloy bronze
  to unlock this." on the Power/Inventory gather rows via the shared locked-text
  map) MUST be replaced by that single string; the implementation MUST define
  the string once, not duplicate it per site.
- **FR-002**: All tests asserting the old copies MUST be updated in the same
  change. Known sweep sites: `tests/unit/ui/SteamMvpScreen.test.tsx` line ~302
  (Forest row reason "Alloy bronze to unlock water.") and line ~304
  (announcement "Alloy bronze to unlock this."). A full-tree sweep of
  `src/` and `tests/` for both old strings MUST come back empty.
- **FR-003**: `src/engine/` MUST contain zero `Date.now()` calls. The fix
  injects the clock from callers: the save-storage entry points in
  `src/engine/save/storage.ts` (autosave starters, export/import helpers —
  currently calling `Date.now()` at ten sites) take the timestamp/clock as a
  parameter, matching the `nowMs`-parameter pattern the same file already uses
  for load/save. Call sites (`src/state/store.ts`, affected tests) pass the
  clock.
- **FR-004**: No save-format change: no schema version bump (coal v21, steam
  v22, vein v1/v2 unchanged), no migration, no envelope-shape change. Existing
  saves MUST load identically before and after.
- **FR-005**: The Feature Ledger decision log MUST gain (a) a supersession row
  recording that 148 removed the 142 FR-010 Forest panel copy (explanatory text
  + `#forest-water-requirement` sentence) without recording it, and (b) the
  missing row for feature 140 (log currently jumps 138 → 141); the stale header
  ("Last updated: 2026-12-26 · 136 — Screen sizes") MUST be refreshed to the
  latest shipped feature (150) and date.
- **FR-006**: CLAUDE.md MUST be updated to match `main`: the architecture
  section stops describing deleted files (`src/engine/mining/resolver.ts`,
  `src/engine/mining/stages/extract.ts` — gone in the 070 cleanup) and the
  current-state prose stops claiming "two playable cohorts" (main is
  Steam-only). Everything else in CLAUDE.md stays unless it is wrong about the
  same facts.
- **FR-007**: The contract docs of 142/145 and the spec docs of 136/137 MUST
  carry supersession annotations for the claims 148 (and owner approvals) made
  stale: water button label "Fill up bucket" → "Fill bucket", `.row.action-row`
  layout → compact row, tool-stamp inside the button removed, Forest panel
  order changed, `#forest-water-requirement` sentence removed by 148, and the
  "all six tabs identical squares / nothing cropped" claims vs the
  owner-approved Forest crop. The annotation MUST state that restyling the
  other screens like Forest is a separate design track (Orca Item 154), out of
  this feature's scope. The roadmap decision log MUST record the annotation
  pass.
- **FR-008** (scope guard): Out of scope — the gravel feedback verb (owner:
  leave as is), the Forest crop itself (owner likes it), any game code beyond
  FR-001 and FR-003, restyling other screens (Item 154), and `designs/` (read
  only). No new dependencies. Minimal diff (Constitution X).
- **FR-009** (owner rules, encoded): NO code comments anywhere in new/changed
  code. Tests are CI-only — locally run only targeted typecheck/lint/build.
  npm only, never pnpm. NO vision: no screenshots, no image reads;
  verification is DOM/programmatic only; the frontend-design gate (Principle
  XII, required because FR-001 touches rendered copy) runs structurally.

### Key Entities

- **Locked-text map** (`LOCKED_TEXT` in `SteamMvpScreen.tsx`): keyed by jump
  target; the `recipe-alloy-bronze` entry is the single string source for every
  bronze-gated row (Forest water row today special-cases its own copy and must
  route through the same one).
- **Forest riverbank water row** (`forest-water`): reason + announcement read
  the gate copy; after FR-001 both come from the shared describeBlocker path.
- **Save-storage entry points** (`src/engine/save/storage.ts`):
  `startAutosave`, `startSteamAutosave`, `startVeinAutosave`, `exportSave`,
  `importSave`, `exportSteamSave` — the ten `Date.now()` sites; their sibling
  load/save functions already take `nowMs` and stay untouched.
- **Feature Ledger** (`.specify/memory/roadmap.md`): header, decision log.
- **Contract docs**: `specs/142-riverbank-fidelity/contracts/ui-contract.md`,
  `specs/145-dig-stone/contracts/ui-contract.md`, `specs/136-screen-sizes/` and
  `specs/137-square-scenes/` spec/plan docs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A text search of `src/` and `tests/` for "Alloy bronze to unlock
  water." and "Alloy bronze to unlock this." returns zero matches, and the
  unified string is defined exactly once in shipped code.
- **SC-002**: A text search of `src/engine/` for `Date.now(` returns zero call
  sites.
- **SC-003**: Targeted typecheck, lint and build are green; the save round-trip
  (load → autosave → export → import) behaves identically; no schema version or
  migration file changes.
- **SC-004**: The roadmap header names 150 with the current date; the decision
  log contains a row for every feature 136–150 (including the retroactive 140
  row) plus the 148-supersedes-FR-010 row and the annotation-pass row.
- **SC-005**: CLAUDE.md contains no reference to a file path that does not
  exist on `main`, and describes the Steam-only playable state.
- **SC-006**: The annotated contract docs still describe their features'
  history but mark every superseded claim; zero behavior changes come from the
  docs pass.

## Assumptions

- Feature number **151** is the next available (150 is the last used on
  `main`; verified against `specs/` and the commit log). "Orca item 151"
  mentioned in the 149 ledger row is an Orca item number, not a feature number
  — no collision; this feature is Orca Item 153.
- The shared locked-text entry also serves the pre-bronze iron gather row; per
  the owner's "one string everywhere" decision it reads the bucket sentence
  too (accepted consequence, recorded in Edge Cases).
- Old copies inside `designs/` mockups stay: that directory is read-only.
- `startSteamAutosave` currently has no in-src caller; it is swept for the
  clock parameter anyway (signature consistency) rather than deleted — removal
  is not this feature's job.
- The Forest crop and compact-row treatments are owner-approved facts; the
  annotation pass documents them, it does not re-litigate them.