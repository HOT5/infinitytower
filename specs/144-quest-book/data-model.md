# Phase 1 Data Model: Quest Book

Display-only feature: no persisted state changes, no save schema change (steam v22 / coal v21), no engine state shape change. All new structures are **authored content data** and a **pure derived view**.

## Authored content — `src/content/quest-book.ts` (new module)

### Chapter

```ts
{ name: "Handwork" | "Metallurgy" | "Steam Power"; goalIds: readonly string[] }
```

- Fixed ordered list of 3 chapters; goal ids partition the 12 Steam Age goals 4/4/4 per the spec mapping table.
- Order within a chapter = mock order (`quest-book.html` `chapters` array).
- The UI prepends an "All chapters" pseudo-view; it is not data.

### QuestCopy (keyed by goal id)

```ts
{
  description: string;        // verbatim from mock
  objectiveLabels: readonly string[]; // verbatim from mock; length == expanded objective count (D4)
  reward: string;             // verbatim from mock
  glyph: string;              // key into the glyph masks (wood|ore|bench|pick|furnace|ingot|boiler)
}
```

- Exactly 12 entries, one per `steamContent.goals` id. No titles (reused from `GOAL_TITLES`), no targets (live data owns them; `GoalDef.events` owns authored targets).
- Mock `current` values are demo placeholders — **not transcribed**.

### Glyph data (transcribed constants)

- `glyphMasks`: 8 string-mask entries (`book`, `wood`, `ore`, `bench`, `pick`, `furnace`, `ingot`, `boiler`), 16×12 characters, verbatim from the mock.
- `glyphPalette`: `{ s: "#48535a", l: "#829098", c: "#b48163", h: "#edbd95" }`, verbatim.
- `statusPixels`: `Completed` / `Available` / `Locked` 9×9 pixel lists + stamp colors (`#a9c5ad` / `#e1a880` / `#b6bec2`), verbatim.

**Validation rules** (CI unit test, D2): chapter goal ids cover exactly the 12 `steamContent.goals` ids with no duplicates; every goal id has a `QuestCopy`; every `objectiveLabels.length` equals the goal's expanded objective count (events count, proof event counts 3); every `glyph` key resolves in `glyphMasks`.

## Derived view — `selectQuestBook(state, content)` (new pure selector, `src/state/steam-selectors.ts`)

Input: `SteamState` + `SteamContent`. Output: `readonly QuestBookEntry[]` (content order):

```ts
{
  id: string;                          // goal id
  status: "completed" | "available" | "locked";
  objectives: readonly { current: number; target: number; met: boolean }[];
  requiredTitles: readonly string[];   // incomplete prerequisite titles (GOAL_TITLES), for the
                                        // mock's "Requires …" line; empty when unlocked/completed
}
```

Derivation rules (FR-007 — never hardcoded):

| Field | Source |
|---|---|
| `status` | `state.facts[id] === true` → completed; else `requirementMet(state, goal.prerequisite)` false → locked; else available |
| `objectives` (gather/install/recipe events) | `eventProgress(state, goal, i)` / `eventTarget(event)`; `met` = current ≥ target |
| `objectives` (proof event, in order) | batches: `state.proof.batches` / `event.batches`; ticks: `state.proof.ticks` / `event.ticks`; ingots: `state.proof.output["copper-ingot"].toNumber()` (UI-only formatting, Principle III) / `event.output` amount |
| `requiredTitles` | fact terms of `goal.prerequisite` whose quest is not completed → `GOAL_TITLES[id]` |

Chapter counts (per chapter and total) are derived in the component by joining entries to chapter goal ids — pure counting over the view, no second derivation path.

## Session state (component-local, not persisted)

- `bookOpen: boolean` (default false) — overlay mount switch (D7).
- Selected chapter (`-1` = all chapters) and selected quest id — same lifecycle class as the removed pin: session-only, reset on unmount. **No save migration, no storage write.**

## Removed state (deletion inventory, D5)

- `SteamMvpScreen`: `pin` state, pin auto-advance effect, pin announcement effect, `handleGoalClick`, `handleStockJump`, `pinWon`/`pinJumpTarget`/`pinJumpHidden`/`pinJumpText`/`pinHelp` derivations, `questPanel`/`goalsPanel` JSX.
- `selectSteamView`: `pinnedGoalId` parameter; `pinnedGoal`, `pinnedHelpBlocker` outputs (and their private derivation).
- CSS: `.steam-screen .quest*` / `.quest-row` / `.quest-list` / `.quest-links` / `#pin-*` / `#quest-*` rules and wallet/token rules, including responsive variants.
- Kept: `view.goals`, `view.goalCount`, `goalJump`, `jumpTo`, Inventory ledger rows, Settings chip, tab rail.

## State transitions

None — the book reads state; it never writes gameplay state. Opening/closing changes only component-local UI state. Engine tick continues untouched behind the open book (spec Edge Cases).