# Quickstart Validation Guide

Prerequisites: `npm install` already done (node_modules present; pnpm not used on this machine).

## Gates (local)

```bash
npm run typecheck
npm run lint
```

Tests run in CI only per owner policy; locally run the touched files to verify contracts:

```bash
npx vitest run tests/unit/steam/quest-book.test.ts tests/unit/content/steam-content.test.ts
```

Expected: quest-book contract tests pass against the new registry (bound labels, derived chapters, `validateQuestRegistry(QUESTS)` empty, fault cases fail on corrupted copies); steam-content tests pass with derived goals unchanged.

## Playtest (web-game-playtest skill)

1. Start the dev server detached: `npm run dev` (log `%TEMP%\it-dev.log`), open http://localhost:5173/ (any free port if 5173 is occupied).
2. Fresh Steam Age profile → Mine tab → collect loose stone twice (quest "Collect two loose stone" completes), then collect more stone so the counter passes 2.
3. Open the quest book (top-bar quest button), select "Collect two loose stone":
   - Objective row shows a full bar **inside** the panel and the label reads **Completed** (green) — no "4 / 2", no overflow past the panel edge.
   - Repeat with another quest whose counter can exceed target (e.g. gather wood past 2) — same clamped behavior.
4. Resize the window to 1116 px and 390 px widths — the quest-book panel and rows stay intact at both.
5. Tower tab (after Steam machines are running): keep repeat batches running past the proof targets — `proof-label`/`proof-batches` counts never exceed their targets; bars stay full.
6. Check the browser console for errors during all of the above.

## Migration identity check

- Diff the registry strings against the pre-change tables: every title, description, reward, objective label, chapter name, and quest order is byte-identical (spec SC-002).
- Load an existing Steam Age save before/after: facts, counters, and quest statuses persist (no save-version change).