# Feature Specification: Reset Progress Actually Resets

**Feature Branch**: `HOT5/150-reset-progress`

**Created**: 2026-12-27

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner report (Orca item 152): "Reset progress doesn't do anything." The Settings popover (shared header, every tab) has a "Reset progress" action that, when clicked with a mouse, produces no observable effect.

## Background — what exists today (frozen inventory, verified at origin/main `7d2e760`)

### The surface

- The Settings chip and popover live in the shared header of `SteamMvpScreen` (the app renders only this screen — `src/ui/App.tsx:18`), so the popover is present on every tab: toggle button `#settings-toggle` (`SteamMvpScreen.tsx:1731-1743`), popover `#settings-popover` (`:1744-1768`) containing `#export-save` (`:1746`), optional `#original-option` (`:1749-1756`), `#import-save` file input (`:1757-1758`), and `#reset-progress` (`:1761-1763`, label swaps to "Confirm reset?" when `resetArmed`).
- `#reset-progress` is wired to `handleResetProgress` (`:621-639`): first click arms (`setResetArmed(true)`), second click deletes `VEIN_SAVE_KEY`, calls `store.reinitVein()` + `store.startNewSteamProfile()`, switches to the Forest tab, and announces "Progress reset." in `#feedback` (`:1424-1428`, `role="status"`).

### Root cause 1 (primary — "nothing happens"): the popover treats every inner click as outside

`SteamMvpScreen.tsx:363-385` installs a document `pointerdown` listener while the popover is open. The inside-check is `chip.contains(target)` (`:374-377`) where `chip` is `settingsChipRef` — attached to the **Settings toggle button** (`:1734`), not to the `div.settings-chip` wrapper. The popover div (`:1744`) is a **sibling** of that button, so it is never contained by `chip`. Consequence: any pointerdown inside the popover — including on `#reset-progress`, `#export-save`, or the import input — runs `close()`: `setSettingsOpen(false)` + `setResetArmed(false)` + focus back to the chip.

Verified headlessly (Chromium, DOM-only probe against the dev server): a real mouse click (pointerdown + pointerup) on `#reset-progress` leaves `#settings-popover` hidden, the button label unchanged at "Reset progress", `#feedback` empty — the popover hides mid-gesture and the button's click event never lands, so `handleResetProgress` never executes. The same mouse click on `#export-save` fires **no download** — Export save is broken by mouse too; the owner's "Export/Import reportedly work" belief predates this regression (both the reset handler and the close effect landed together in `359fa43`, feature 118). Keyboard activation works (Enter on the focused button: no pointerdown, popover stays open, arm → confirm → "Progress reset." announced) — proving the handler body itself is reachable and the failure is event delivery.

### Root cause 2 (the wipe is incomplete even when the handler runs)

`handleResetProgress` (`:628-638`) deletes only `VEIN_SAVE_KEY` (`infinity-tower/vein-save`, `schema.ts:21`). It leaves:

- `SAVE_KEY` = `infinity-tower/070-save` (`schema.ts:16`) — **not** a dead legacy key: it is the live coal/mining save (v21), read by `loadGame` and by `initSteamRuntime` as the legacy fallback (`store.ts:126-127`, `storage.ts:102-103`).
- `STEAM_SAVE_KEY` = `infinity-tower/steam-save` (`schema.ts:18`) — overwritten only incidentally (see below).
- `STEAM_BACKUP_KEY` = `infinity-tower/steam-save-backup` (`schema.ts:19`).

Ordering makes it worse: `store.reinitVein()` (`:634` → `store.ts:286-289` → `initVeinRuntime` `:165-173` → `loadVeinGame` `storage.ts:208-227`) finds the vein key deleted and falls into `freshVeinState` (`storage.ts:193-206`), which **carries stock over from the still-present coal and steam saves** via `carriedStockFromLegacy` (`migrate.ts:357-367`) — the "fresh" vein profile inherits the player's old resources. Then `store.startNewSteamProfile()` (`:635` → `store.ts:248-267`) round-trips the fresh state through `importSteamSave` (`storage.ts:147-167`), which first **copies the old steam-save into `STEAM_BACKUP_KEY`** (`:158-159`) before writing the fresh state — preserving the old progress in the backup slot.

### Root cause 3 (the wipe does not survive reload): the mining state is never reset in memory

The mining channel's in-memory state is loaded from `SAVE_KEY` at store creation (`store.ts:195`) and rewritten to `070-save` by the 30-second autosave plus visibility/pagehide handlers (`store.ts:303-310`, `storage.ts:23,44-70`). Deleting the key without resetting the in-memory mining state lets the autosave **rewrite the old save within 30 s** (and immediately on tab hide/close). A dormant reset path already exists and is used by nothing: `store.dispatch({ type: "reset" })` (`store.ts:202-207`) calls `resetGame()` (`storage.ts:72-78`, deletes `SAVE_KEY`) and replaces the state with `createInitialMiningState`.

### What works and must not break

- `#export-save` / `#original-option` / `#import-save` logic (`:588-614`) — note Export is currently broken by mouse for the same RC-1 reason; the shared fix unblocks it without touching its handler.
- `#new-profile` "Start a new profile" (`:1556`, recovery section only, `:595-619`) — separate flow, out of scope.
- Escape-to-close and outside-click-to-close of the popover (contract 118 behavior).
- Save formats/versions: v21 coal (`SAVE_KEY`), v22 steam (`STEAM_SAVE_KEY`), vein v2 (`VEIN_SAVE_KEY`), steam backup (`STEAM_BACKUP_KEY`) — no schema or migration changes.

### Tests encoding this surface (sweep sites)

- `tests/unit/ui/SteamMvpScreen.test.tsx` — `:112` asserts `#settings-toggle` exists; **zero** coverage of `#reset-progress`, the arm/confirm flow, or popover pointerdown behavior (grep-verified: no `reset-progress`/`resetArmed`/`Confirm reset` matches anywhere in `tests/`).
- `tests/smoke/steam-mvp.test.tsx` — `localStorage.clear()` in setup (`:20`); drives tabs/gather/craft via `fireEvent.click` (which dispatches only `click`, never `pointerdown` — jsdom cannot reproduce RC-1; a regression test must dispatch `pointerdown` before `click` to match real browser order).
- `tests/unit/mining/save.storage.test.ts`, `tests/unit/mining/vein-save.test.ts`, `tests/unit/steam/persistence.test.ts` — storage-layer tests; the storage layer is not being modified, so these must stay green unedited (verify in the sweep).
- `tests/unit/steam/legacy.test.ts`, `tests/unit/steam/budget.test.ts` — touch save/localStorage helpers; sweep for contradictions only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One click resets everything, visibly (Priority: P1)

As a player, I open Settings on any tab and click "Reset progress" once. The game immediately returns to a fresh profile: resources zeroed, tools/progress cleared, quests back to Available, vein list empty, and a "Progress reset." line appears in the feedback area. I do not have to reload, click twice, or use the keyboard.

**Why this priority**: this is the owner's entire complaint — the action currently produces no observable effect.

**Independent test**: open the page (any save state), open Settings, mouse-click "Reset progress", assert the announcement and fresh state in the DOM. No dependency on other stories.

**Acceptance scenarios**:

1. **Given** a profile with progress (nonzero steam inventory and/or prospected veins), **when** the player mouse-clicks "Reset progress" once, **then** `#feedback` shows "Progress reset." within the same gesture, the popover closes, and focus lands on the Forest tab button.
2. **Given** the reset has fired, **when** the DOM is read, **then** steam inventory reads 0, the vein/ore list shows no discovered veins, and quest facts are back to their initial (Available) state.
3. **Given** the reset has fired, **when** the player reloads the page, **then** the fresh profile comes back — no old resources, no old veins (all four save keys are gone or rewritten fresh; the autosave does not resurrect the old profile).
4. **Given** the player is on any tab (Workshop, Mine, Tower, …), **when** they open Settings and click "Reset progress", **then** the behavior is identical (popover is in the shared header).
5. **Given** browser storage is unavailable (writes throw), **when** the reset fires, **then** the in-memory reset still applies and the announcement says the reset is session-only (existing copy at `:638` is kept).

### User Story 2 - The Settings popover keeps working for everyone (Priority: P1)

As a player, I click Export save, use Import save, or click Reset progress with a mouse, and the action actually runs — while clicking outside the popover or pressing Escape still closes it.

**Why this priority**: RC-1 breaks **every** popover action by mouse, not just reset; fixing only the reset button would leave Export broken and violate root-cause fixing.

**Independent test**: mouse-click `#export-save` → download starts; mouse-click `#reset-progress` → handler runs; pointerdown on the page body → popover closes; Escape → popover closes.

**Acceptance scenarios**:

1. **Given** the popover is open, **when** the player mouse-clicks "Export save", **then** a save file download starts (currently: no download fires).
2. **Given** the popover is open, **when** the player mouse-clicks "Reset progress", **then** the reset executes in that same click (no arm step required — see FR-004).
3. **Given** the popover is open, **when** the player pointerdowns outside the chip wrapper (page body, another header button), **then** the popover closes and focus returns to `#settings-toggle` (118 contract preserved).
4. **Given** the popover is open, **when** the player presses Escape, **then** the popover closes (unchanged).
5. **Given** the player opens and closes Settings repeatedly, **when** they click Reset, **then** no stale armed/confirm state exists (the arm state is gone entirely).

### User Story 3 - Nothing else moves (Priority: P2)

As the maintainer, I merge this with zero changes to save formats, engine mechanics, Export/Import logic, or the other screens, and the CI suite stays green.

**Why this priority**: guard rail — presentation/state-reset only.

**Independent test**: typecheck + lint + targeted build; targeted Vitest for the touched files; contract invariance spot-checks.

**Acceptance scenarios**:

1. **Given** the diff, **when** reviewed, **then** no file under `src/engine/save/` or `src/content/` changed and no save version constant moved.
2. **Given** the change, **when** the suite runs in CI, **then** `save.storage`, `vein-save`, `persistence`, `legacy`, `budget`, and `steam-mvp` smoke tests pass unedited (or only with additions listed in FR-009).
3. **Given** the change, **when** the DOM is inspected, **then** contracts 116/118/136/137/138/140/142/143/144/145/149 surfaces are unchanged (scene canvases, tab routing, quest book, row layouts).

### Edge Cases

- **Zero-progress profile**: reset on a fresh profile still announces "Progress reset." and is a no-op state-wise (idempotent).
- **Steam save exists but coal save absent** (and vice versa): key deletion must tolerate missing keys; carryover paths must not fire.
- **`STEAM_BACKUP_KEY` present from a previous import**: reset deletes it too — otherwise old progress survives in the backup slot.
- **Reset during an active offline-summary or recovery state**: reset clears `offlineSummary`/`recovery` (startNewSteamProfile already nulls both, `store.ts:255-256`); the recovery section hides.
- **Autosave race**: after the key deletions, the next 30 s autosave / pagehide write must persist the **fresh** state, not the old one — this is why FR-003 resets the mining state in memory via the existing `dispatch({ type: "reset" })` path rather than only deleting keys.
- **Storage-status line**: `startNewSteamProfile` sets `storageProblem` to NEW_PROFILE_NOTE ("New profile started. Original data is still available for export.", `store.ts:39,257`) which renders in `#storage-status` (`:1765-1767`). After a full reset the "original data is still available" claim is false — post-reset copy must not assert preserved data (mechanism deferred to plan; outcome bound by FR-006).
- **Rapid double-click**: with the arm step removed (FR-004), a second click re-runs an idempotent reset — harmless, no confirmation needed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (Root-cause fix — popover inside-check)**: The document `pointerdown` handler (`SteamMvpScreen.tsx:374-378`) must treat a pointerdown anywhere inside the `div.settings-chip` wrapper (toggle button **and** popover) as inside. The popover must not close mid-gesture on inner clicks. Escape and true outside-click closing are preserved (contract 118).
- **FR-002 (Full key wipe)**: The reset deletes **all four** game keys before any in-memory re-init runs: `VEIN_SAVE_KEY`, `SAVE_KEY` (070-save — the live coal v21 save, not merely "legacy"), `STEAM_SAVE_KEY`, `STEAM_BACKUP_KEY`. Deletion order requirement: all deletions happen **before** `reinitVein`/`startNewSteamProfile`, so `freshVeinState` carries nothing and `importSteamSave` writes no backup of the old slot.
- **FR-003 (In-memory reset, all channels)**: Reset also resets the mining channel in memory via the existing `store.dispatch({ type: "reset" })` path (`store.ts:202-207`), so the autosave cannot rewrite the old `070-save`. Combined with `reinitVein()` + `startNewSteamProfile()`, every rendered surface reflects the fresh profile without a page reload.
- **FR-004 (Single-click reset, no arm step)**: Remove the `resetArmed` confirm state; one mouse click performs the reset. Rationale (investigated): accidental-reset risk is minimal — the button requires two deliberate opens (Settings chip → popover), carries an explicit label, the popover auto-closes on any outside interaction, and the owner's rule accepts a single click with a clear announcement when the reset is instant and visible. No modal is built.
- **FR-005 (DOM-verifiable feedback)**: After the reset, `#feedback` (the `role="status"` live region) shows "Progress reset." (session-only variant copy preserved for storage failure, `:638`). Tab switches to Forest and focus moves to `#tab-forest` (existing behavior, `:636-637`).
- **FR-006 (No false preservation claims)**: Post-reset, no visible UI copy asserts that wiped data is still available (the `#storage-status` NEW_PROFILE_NOTE text must not appear after a reset; the reset announcement is the single source of truth for that moment).
- **FR-007 (Scope guard)**: No changes to save formats/versions (`CURRENT_SAVE_VERSION` v21, `STEAM_SAVE_VERSION` v22, vein v2), no engine mechanic changes, no content changes, Export/Import handler logic untouched (their mouse breakage is fixed solely by FR-001), `#new-profile` recovery flow untouched. Contracts 116/118/136/137/138/140/142/143/144/145/149 preserved.
- **FR-008 (No code comments)**: Zero code comments in the diff (owner rule).
- **FR-009 (Test sweep)**: Add regression coverage: (a) `tests/unit/ui/SteamMvpScreen.test.tsx` — pointerdown-then-click on `#reset-progress` runs the reset and announces "Progress reset." (jsdom `fireEvent.click` alone cannot catch RC-1; the test must dispatch `pointerdown` first); (b) pointerdown inside the popover does not close it, pointerdown outside does; (c) key-wipe assertions (all four keys absent after reset, seeded progress gone) — smoke or unit per plan. Verify unedited-green: `save.storage.test.ts`, `vein-save.test.ts`, `persistence.test.ts`, `legacy.test.ts`, `budget.test.ts`, `steam-mvp.test.tsx`. Tests run in CI only; locally run targeted typecheck/lint/build (owner rule).
- **FR-010 (Process)**: `/frontend-design` gate invoked before implementation (Principle XII — interactive surface change), structural only, no vision/screenshots (owner rule); `designs/` read-only; minimal diff (ponytail).

### Key Entities

- Settings popover (`#settings-popover`) + chip wrapper (`div.settings-chip`) — the interaction surface.
- Save keys: `infinity-tower/070-save` (coal v21), `infinity-tower/steam-save` (v22), `infinity-tower/vein-save` (v2), `infinity-tower/steam-save-backup` — `schema.ts:16-21`.
- Store reset seams (all existing, reused): `dispatch({type:"reset"})` `store.ts:202-207`, `reinitVein()` `:286-289`, `startNewSteamProfile()` `:248-267`.
- `#feedback` live region — the announcement surface (`:1424-1428`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a seeded progress profile, one mouse click (pointerdown+pointerup) on `#reset-progress` yields: `#feedback` text "Progress reset.", popover hidden, `#tab-forest` focused, steam inventory 0, no discovered veins — measured via DOM assertions, no screenshots.
- **SC-002**: After SC-001, all four `infinity-tower/*` game keys are absent or hold fresh-state bytes; after a page reload the fresh profile persists (no old resources reappear), and after >30 s (or a simulated pagehide) the autosaved bytes are still fresh.
- **SC-003**: Mouse-click on `#export-save` triggers a download event; pointerdown outside the chip closes the popover; Escape closes it (118 contract intact).
- **SC-004**: `git diff --stat` touches no file under `src/engine/save/`, `src/content/`, `src/engine/mining/`; no save-version constant changes.
- **SC-005**: typecheck + lint + build green locally; targeted Vitest files green; full suite green in CI (counting authority).
- **SC-006**: Zero code comments in the diff; zero `ponytail:` markers left at merge.

## Assumptions

- The owner's "Export/Import reportedly work" is stale: verification shows Export is mouse-broken by the same RC-1; FR-001 fixes all popover actions at the shared handler (root cause, not per-button patch).
- "Legacy 070-save" in the task brief is the **live** coal save key (`SAVE_KEY`, v21) — it must be wiped, and its in-memory state reset, or progress resurrects.
- Single-click reset is acceptable per the task's guidance; if the owner later wants a confirm step, it re-enters as a small follow-up (the arm state is 3 lines today).
- The dev-server headless probe used for this investigation is throwaway (chat-scratch, not committed); regression coverage lands in the repo test suite per FR-009.