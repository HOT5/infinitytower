# Phase 0 Research: Reset Progress Actually Resets

Feature 150 · branch `HOT5/150-reset-progress` · 2026-12-27

All unknowns from the Technical Context were resolved during the specify step by
source trace + headless-DOM probe; this file records the remaining design
decisions with the evidence verified at `7d2e760`/working tree.

## Decision 1 — RC-1 fix: second ref on the chip wrapper for the inside-check

- **Decision**: keep `settingsChipRef` on the `#settings-toggle` button (it is the
  focus target in `close()`), add one new `useRef<HTMLDivElement>` on the
  `div.settings-chip` wrapper, and change the document `pointerdown` inside-check
  (`SteamMvpScreen.tsx:374-377`) to test `wrapper.contains(target)`.
- **Rationale**: the popover is a sibling of the button inside the wrapper, so only
  the wrapper's containment covers button + popover + import input. The button ref
  must stay for contract 118 ("outside-click close returns focus to
  `#settings-toggle`").
- **Alternatives considered**:
  - `chip.closest(".settings-chip")?.contains(target)` — one-line change, but
    couples JS logic to a CSS class name; a ref is equally small and explicit.
  - Move the ref to the wrapper and `querySelector("button")` in `close()` —
    breaks the natural focus call and adds a query per close. Rejected.

## Decision 2 — FR-006 mechanism: `reinitSteam()` instead of `startNewSteamProfile()`

- **Decision**: the reset handler wipes all four keys, then runs
  `store.dispatch({ type: "reset" })` + `store.reinitVein()` + `store.reinitSteam()`.
  `startNewSteamProfile()` is **not** called by the reset flow; the recovery flow's
  `#new-profile` keeps using it unchanged.
- **Rationale**:
  - `startNewSteamProfile` (`store.ts:248-267`) always sets
    `storageProblem = NEW_PROFILE_NOTE` on success — "Original data is still
    available for export" — which is false after a full wipe and violates FR-006.
    It also leaves `originalRaw` untouched, so a coal-migrated player would still
    see "Export original data" offering wiped bytes (another FR-006 false claim).
  - `reinitSteam()` (`store.ts:268-271`) is an existing Store-interface seam (not
    new machinery) that re-runs the full load path from storage. With all four keys
    deleted: fresh steam state, `storageProblem: null`, `originalRaw: null`,
    `recovery: null`, `offlineSummary: null` — every FR-006 outcome satisfied with
    zero store changes. Semantically it is exactly "reset = behave as freshly
    loaded". `cohort` flips to `"coal"`, but grep-verified: no UI code reads
    `cohort` (written only in `store.ts`), so no rendering impact.
  - The existing recovery test (`SteamMvpScreen.test.tsx:141-158`) locks
    NEW_PROFILE_NOTE for the `#new-profile` flow; that flow is untouched (FR-007).
- **Alternatives considered**:
  - `startNewSteamProfile(silent?: boolean)` — new parameter on an existing seam;
    touches the store and still leaves the stale `originalRaw` claim. Rejected.
  - UI-side suppression of `#storage-status` after reset — adds component state and
    would also hide a legitimate `STORAGE_PROBLEM` warning. Rejected.
  - **Spec-deviation note**: the spec's seam list names `startNewSteamProfile`;
    FR-006 explicitly defers the mechanism to the plan ("mechanism deferred to
    plan; outcome bound by FR-006"). This decision satisfies every binding FR; the
    seam substitution is recorded here and in plan.md. Intended behavior (FRs) is
    unchanged, so no spec update is required under Constitution I.

## Decision 3 — Wipe ordering and the mining channel

- **Decision**: inside `handleResetProgress`: one `try { removeItem x4 } catch`
  deleting `VEIN_SAVE_KEY`, `SAVE_KEY`, `STEAM_SAVE_KEY`, `STEAM_BACKUP_KEY`
  **before** any re-init; then `dispatch({type:"reset"})`, `reinitVein()`,
  `reinitSteam()`; then tab switch, focus, announcement (existing copy at `:638`
  kept for both storage-ok and storage-failure variants).
- **Rationale**: FR-002's ordering is load-bearing — `freshVeinState`
  (`storage.ts:193-206`) carries stock from `SAVE_KEY`/`STEAM_SAVE_KEY` when they
  still exist, and `importSteamSave` (`storage.ts:158-159`) backs up the old steam
  slot. Deleting first makes both no-ops. A single try/catch around all four
  deletions keeps the `storageOk` announcement variant honest (`resetGame` swallows
  its own write errors, so delegating the coal deletion to it would misreport).
  `dispatch({type:"reset"})` (`store.ts:202-207`) resets the mining state in memory
  so the 30 s autosave / pagehide writes persist fresh bytes (RC-3/FR-003); its
  internal `resetGame()` re-delete of `SAVE_KEY` is an idempotent no-op.

## Decision 4 — FR-004: delete the arm step entirely

- **Decision**: remove `resetArmed` state (`:275`), the arm branch (`:622-625`),
  the label ternary (`:1762` → always "Reset progress"), and the two
  `setResetArmed(false)` calls (`close()` `:368`, toggle onClick `:1738`).
- **Rationale**: spec binds single-click reset; the button still requires two
  deliberate opens (chip → popover) and the announcement is instant and visible.
  Deletion over addition (ponytail): the arm state is 4 lines removed, not
  reworked. Rapid double-click re-runs an idempotent reset (spec edge case).

## Decision 5 — Test strategy: `fireEvent.pointerDown` + popover-open assertion

- **Decision**: regression tests live in `tests/unit/ui/SteamMvpScreen.test.tsx`
  (new `describe` block); smoke tests stay unedited. The reset test dispatches
  `fireEvent.pointerDown(#reset-progress)` then `fireEvent.click(...)`, and asserts
  the popover is **still open** after the pointerdown — that assertion is the gate
  that fails on the current bug.
- **Rationale / evidence**:
  - jsdom 24.1.3 has **no** `PointerEvent` constructor; @testing-library/dom
    10.4.1 `createEvent` falls back to `new Event("pointerdown", { bubbles: true,
    cancelable: true })` (event-map `pointerDown` entry verified in
    `node_modules`). The component handler only reads `event.target`, so the
    fallback is sufficient to exercise the document-level listener.
  - jsdom cannot reproduce the browser's "click never lands when the element hides
    mid-gesture" behavior: a synthetic `click` dispatched directly on the button
    still fires `onClick` even while the popover is `hidden`. Therefore the
    open-state assertion after pointerdown (not the click outcome alone) is what
    catches RC-1 in jsdom; the click-then-announce assertion proves the handler
    wiring end-to-end.
  - Key-wipe coverage in the same unit file: the harness already seeds steam via
    `saveSteamGame` + `store.reinitSteam` and veins via `saveVeinGame` +
    `store.reinitVein`; `SAVE_KEY`/`STEAM_BACKUP_KEY` seeded with placeholder bytes
    (the assertion is key absence). Reload persistence (SC-002) is simulated by
    re-running `reinitSteam`/`reinitVein` after the reset against the wiped
    storage. The 30 s autosave race is covered by the in-memory reset (Decision 3),
    not by timer juggling in tests.
  - Contract-118 preservation tests: pointerdown inside popover (on `#export-save`,
    asserting only open-state — no click, so no download side effects), pointerdown
    on `document.body` → hidden + focus on `#settings-toggle`, Escape → hidden.
- **Alternatives considered**: smoke-test placement — rejected; the unit file
  already has the store/localStorage harness and the settings toggle is asserted
  there (`:112`), keeping the diff in one file.

## Decision 6 — Layering and scope

- **Decision**: the handler imports `SAVE_KEY`, `STEAM_SAVE_KEY`,
  `STEAM_BACKUP_KEY` from `src/engine/save/schema.ts` next to the existing
  `VEIN_SAVE_KEY` import (`:13`). No store, engine, content, or save-format
  changes; no new dependencies; no code comments (FR-008).
- **Rationale**: `ui/` may import `engine/` (dependencies point downward only);
  key constants are exported schema data, not engine logic. This matches the
  spec's frozen inventory: the whole fix is one component file + one test file.