# Phase 1 Data Model: Reset Progress Actually Resets

Feature 150 · no new entities, no state-shape changes, no save-format changes.
This file records the data the feature touches and the one state transition it
removes.

## Entities touched

### Save keys (`src/engine/save/schema.ts:16-22`) — unchanged

| Key constant | localStorage key | Version | Role | Reset action |
|---|---|---|---|---|
| `SAVE_KEY` | `infinity-tower/070-save` | v21 (`CURRENT_SAVE_VERSION`) | Live coal/mining save; legacy fallback for steam load | delete + in-memory mining reset |
| `STEAM_SAVE_KEY` | `infinity-tower/steam-save` | v22 (`STEAM_SAVE_VERSION`) | Steam Age save | delete |
| `VEIN_SAVE_KEY` | `infinity-tower/vein-save` | v2 (`VEIN_SAVE_VERSION`) | Vein/mine state | delete |
| `STEAM_BACKUP_KEY` | `infinity-tower/steam-save-backup` | — | Backup slot written by `importSteamSave` | delete |

Validation rule (FR-002): all four deletions complete **before** any in-memory
re-init (`dispatch reset`, `reinitVein`, `reinitSteam`), so
`freshVeinState` (`storage.ts:193-206`) carries nothing and `importSteamSave`'s
backup branch (`storage.ts:158-159`) never fires.

No version constant moves; no migration is added (Constitution V untouched).

### Store seams (`src/state/store.ts`) — reused, not modified

| Seam | Location | Role in reset |
|---|---|---|
| `dispatch({ type: "reset" })` | `store.ts:202-207` | Resets mining channel in memory (`createInitialMiningState`) + `resetGame()` deletes `SAVE_KEY` (idempotent after the explicit wipe) — RC-3/FR-003 |
| `reinitVein()` | `store.ts:286-289` | Rebuilds vein runtime from wiped storage → fresh vein state, no carried stock — FR-002 |
| `reinitSteam()` | `store.ts:268-271` | Rebuilds steam runtime from wiped storage → fresh state, `storageProblem: null`, `originalRaw: null`, `recovery: null`, `offlineSummary: null` — FR-003/FR-006 (research.md Decision 2; replaces `startNewSteamProfile()` in the reset flow only) |

`startNewSteamProfile()` (`store.ts:248-267`) keeps its current behavior for the
recovery flow (`#new-profile`, `handleNewProfile`); its NEW_PROFILE_NOTE is
asserted by an existing test (`SteamMvpScreen.test.tsx:141-158`) and is out of
scope (FR-007).

### In-memory runtime state after reset

- `MiningState` → `createInitialMiningState(content, now)` (fresh coal profile).
- `VeinState` → `createInitialVeinState` via `loadVeinGame` on empty storage
  (`freshVeinState` with no legacy carryover).
- `SteamRuntime` → fresh `SteamState`; `recovery: null`, `offlineSummary: null`,
  `storageProblem: null` (happy path). Under storage failure the existing
  `initSteamRuntime` catch applies (`STORAGE_PROBLEM`), matching normal load
  behavior; the reset announcement switches to the session-only variant (`:638`).

## State transitions removed (FR-004)

`resetArmed` (`SteamMvpScreen.tsx:275`) is deleted. The reset button's lifecycle
changes from `Reset progress → Confirm reset? → (confirm) reset` to a single
`Reset progress → reset`. Removed references: arm branch (`:622-625`), label
ternary (`:1762`), `setResetArmed(false)` in popover `close()` (`:368`) and in the
toggle onClick (`:1738`).

## UI state added

None. The fix adds one `useRef<HTMLDivElement>` for the chip-wrapper inside-check
(research.md Decision 1) — a ref, not reactive state.