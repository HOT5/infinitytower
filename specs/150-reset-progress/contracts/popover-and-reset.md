# Contracts: Settings Popover + Reset Progress

Feature 150 · the two interaction contracts this feature fixes/preserves.
Contract 118 behaviors (listed below) must survive the change unchanged.

## C1 — Settings popover event contract (`#settings-popover`)

While the popover is open, the document-level listeners in
`SteamMvpScreen.tsx:363-385` obey:

| Input | Outcome | Status |
|---|---|---|
| `pointerdown` inside `div.settings-chip` (toggle button, popover, any child — `#export-save`, `#original-option`, `#import-save`, `#reset-progress`) | Popover stays open; the inner control receives its normal `click` | **Fixed by FR-001** (inside-check tests the wrapper, not the button) |
| `pointerdown` outside the chip wrapper (page body, other header buttons) | Popover hides; focus returns to `#settings-toggle` | Preserved (contract 118) |
| `keydown Escape` | Popover hides; focus returns to `#settings-toggle` | Preserved (contract 118) |
| `click` on `#settings-toggle` | Toggle open/close; no armed state exists (FR-004) | Preserved minus arm step |

Consumer contract: every popover action (`handleExport`, `handleExportOriginal`,
`handleImportFile`, `handleResetProgress`) is reachable by mouse. Export/Import
handler logic is untouched — their mouse breakage is cured solely by C1.

## C2 — Reset progress contract (`#reset-progress`)

One `click` on `#reset-progress` performs, in this order:

1. Close the popover (`setSettingsOpen(false)`).
2. Delete all four keys (`VEIN_SAVE_KEY`, `SAVE_KEY`, `STEAM_SAVE_KEY`,
   `STEAM_BACKUP_KEY`) in a single try/catch; failure sets the session-only
   announcement variant.
3. `store.dispatch({ type: "reset" })` — mining channel fresh in memory (autosave
   can no longer rewrite the old `070-save`).
4. `store.reinitVein()` — fresh vein state, zero carried stock.
5. `store.reinitSteam()` — fresh steam runtime; `storageProblem`/`originalRaw`/
   `recovery`/`offlineSummary` all null on the happy path.
6. `setTab("forest")` + focus `#tab-forest`.
7. Announce in `#feedback` (`role="status"`): `"Progress reset."`, or on storage
   failure `"Storage unavailable — reset applies to this session only."`

Post-conditions (all observable without reload):

- `#feedback` carries the announcement; `#settings-popover` hidden; `#tab-forest`
  focused.
- Steam inventory reads 0; vein list has no discovered veins; quest facts initial.
- `#storage-status` shows no NEW_PROFILE_NOTE; `#original-option` hidden.
- All four `infinity-tower/*` keys absent; a reload (or re-init against storage)
  yields the fresh profile; the next autosave/pagehide write persists fresh bytes.

Idempotent: a rapid second click re-runs the same wipe with no confirmation step.