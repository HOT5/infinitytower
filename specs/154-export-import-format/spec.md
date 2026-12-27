# Feature Specification: Export/Import Save Format Mismatch

**Feature Branch**: `HOT5/154-export-import-format`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Feature 154: Export/import save format mismatch — export downloads raw JSON while import expects base64; a save exported by the game cannot be imported back. Minimal fix so a save round-trips through the import file input."

## Problem Statement

A player who exports their Steam Age save and then tries to import the downloaded file gets a rejection ("invalid save text") instead of their progress coming back. The export and import paths disagree on the transfer encoding of the save file, so the game's own output is not valid input for the game's own importer. This is a pre-existing bug (verified: feature 153 did not touch export/import).

## Root Cause (pinned trace)

**Export path** (writes raw JSON):

1. `SteamMvpScreen.tsx:552-556` — `handleExport` calls `store.exportSteam()`, which returns the save in the pipeline's base64 transfer format (`exportSteamSave`, `src/engine/save/storage.ts:142-145`: `btoa(unescape(encodeURIComponent(json)))` over the v22 steam envelope).
2. `SteamMvpScreen.tsx:555` — `handleExport` then applies `atob(code)` and downloads the **decoded raw JSON** as `steam-save-v22.json`.

**Import path** (expects base64):

1. `SteamMvpScreen.tsx:1629` — file input `#import-save` → `handleImportFile` (`SteamMvpScreen.tsx:563-577`) reads the file as text and calls `store.importSteam(text)`.
2. `src/state/store.ts:200` → `importSteamSave` (`src/engine/save/storage.ts:147-153`) does `JSON.parse(decodeURIComponent(escape(atob(text.trim()))))` — it expects the file content to be **base64**.
3. Raw JSON contains characters outside the base64 alphabet (`{`, `"`, `:`), so `atob` throws, the catch at `storage.ts:151-153` returns `{ ok: false, reason: "invalid save text" }`, and the UI announces the rejection.

The engine's export↔import contract is base64 on both sides and is internally consistent: the fresh-profile round-trip at `src/state/store.ts:214` feeds `exportSteamSave` output straight into `importSteamSave`, and `tests/unit/steam/persistence.test.ts` pins base64 input (lines 33-34, 244-245, 261-264) and base64 rejection of non-base64 text (line 274). The mismatch exists **only** in the UI export handler, which decodes one extra time before downloading.

## Fix Decision (minimal direction, recorded)

**Change the export side: download the base64 transfer string as-is instead of decoding it.** In `handleExport` (`SteamMvpScreen.tsx:555`), the `atob(code)` call is removed so the downloaded file carries exactly what `exportSteamSave` produced — the format `importSteamSave` consumes.

Rationale (ponytail ladder):

- **Fewer callers/tests on the changed side.** The export handler has 1 caller (the Export save button) and **zero** tests encode the raw-JSON download behavior (`SteamMvpScreen.test.tsx:618` uses the button only for popover focus behavior; `persistence.test.ts` pins the engine base64 contract, which stays untouched). The import side has 2 callers (`store.ts:200`, `store.ts:214`) and tests encoding base64 semantics.
- **One-line diff, no engine change.** The save envelope (v22), autosave, reset, and backup behavior are all untouched.
- Making the importer accept raw JSON instead would require changing the shared engine function plus its contract tests — a larger diff that weakens a contract two call sites rely on.
- The download filename stays `steam-save-v22.json` so the file remains selectable through the importer's `accept=".json,application/json"` picker filter. The file content is the game's save-code string (base64 of the v22 envelope), consistent with the format the pipeline already uses everywhere else.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Round-trip a save through export and import (Priority: P1)

As a player, I export my save from the settings panel, then import the downloaded file, so that my progress comes back exactly as it was — the game accepts its own exported file.

**Why this priority**: This is the reported bug and the only user-visible outcome; without it, export is effectively one-way and player saves cannot be moved between browsers or restored after a reset.

**Independent Test**: Programmatically (headless, no vision): trigger export, capture the downloaded text, feed it through the import file input, and assert the restored state matches the pre-export state and no console errors occurred.

**Acceptance Scenarios**:

1. **Given** a game with progress (non-zero ledger/stock values), **When** the player exports the save and feeds the exported file through the import file input, **Then** the import succeeds and the restored ledger/stock values are identical to the pre-export values.
2. **Given** a game with progress, **When** export runs, **Then** zero console errors or warnings are produced during export and the subsequent import.
3. **Given** a fresh game, **When** export then import runs, **Then** the round-trip also succeeds (empty progress imports cleanly).

### User Story 2 - Invalid files are still rejected (Priority: P2)

As a player, I import a corrupt or unrelated file, so that the game rejects it with a clear message and preserves my active save instead of loading garbage.

**Why this priority**: Regression protection — the fix must not weaken the importer's rejection behavior.

**Independent Test**: Feed a non-save text file and a malformed JSON file through the import path; assert rejection with a reason message and that the active save slot is unchanged.

**Acceptance Scenarios**:

1. **Given** an active save, **When** a file containing arbitrary non-save text is imported, **Then** the import is rejected with a reason and the active save slot still holds the original progress.
2. **Given** an active save, **When** a file containing valid JSON that is not a save envelope is imported, **Then** the import is rejected and the active save is preserved.

### Edge Cases

- Exported file contains characters that are valid base64 but decode to invalid JSON → rejected with a reason, active slot preserved (existing behavior retained).
- Trailing whitespace/newlines in the exported file content → import tolerates them (existing `trim()` behavior retained).
- The "export original" debug download (`steam-original.json`, raw localStorage bytes, `SteamMvpScreen.tsx:558-561`) is a separate feature and is **not** changed by this fix.
- The dormant coal-era screens expose no export/import UI; their store-level save-code functions already agree on base64 and are out of scope.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The export action MUST produce a file whose content is directly consumable by the import file input — a file exported by the game MUST round-trip through import without conversion.
- **FR-002**: After a successful export→import round-trip, the restored game state MUST be identical to the pre-export state (same ledger values, same stock values, same machine/goal progress).
- **FR-003**: The save file format (v22 steam envelope) MUST NOT change; no save-version bump, no migration, no change to autosave, reset, or backup behavior.
- **FR-004**: Import of invalid or non-save files MUST continue to be rejected with a clear reason, and the active save slot MUST be preserved on rejection.
- **FR-005**: Export and import MUST produce zero console errors or warnings during a clean round-trip.
- **FR-006**: The fix MUST be minimal: no new UI, no new files beyond tests, no changes to unrelated save behavior.

### Key Entities

- **Save file**: the exported artifact — a text file named `steam-save-v22.json` whose content is the game's save-code string for the v22 steam envelope.
- **Save envelope (v22)**: the structured game state payload (ledger, stock, machines, goals); its schema is unchanged by this feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A headless round-trip (export → feed file through the import path → compare state) restores identical ledger/stock values in 100% of attempts, for both a progressed save and a fresh save.
- **SC-002**: Zero console errors or warnings during the full export→import cycle in the round-trip check.
- **SC-003**: 0% of existing export/import-related tests need modification to accommodate the fix (no test encodes the broken raw-JSON export behavior); the existing suite remains green.
- **SC-004**: Import of invalid files is rejected with a reason message in 100% of malformed-input cases, with the active save preserved.

## Assumptions

- The intended transfer format is the base64 save-code string already used by the engine pipeline and pinned by existing tests; the raw-JSON download in the export handler is the deviation, not the intent.
- The single settings-panel export/import surface in the Steam Age screen is the only place players export/import; no other screen exposes these actions.
- The exported file keeping the `.json` extension is acceptable even though its content is the save-code string, because the importer's file picker filters on that extension.
- Verification is DOM/programmatic only (headless); no visual/vision checks are required for this fix.