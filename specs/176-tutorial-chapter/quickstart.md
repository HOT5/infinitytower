# Quickstart Validation: Tutorial Chapter Before Stone Age

Runnable validation scenarios proving the feature end-to-end. Local gates only — the test
suite runs in CI (owner rule).

## Prerequisites

```bash
npm install        # once, if node_modules is absent
npm run dev        # Vite dev server — open the printed localhost URL
```

Local gates (in order, per `run-gates`):

```bash
npm run typecheck
npm run lint
```

CI validates the suite: `npx vitest run tests/unit/content/steam-content.test.ts tests/unit/steam/quest-book.test.ts tests/unit/steam/persistence.test.ts`.

## Scenario 1 — Fresh game: tutorial is first and playable (US1, SC-001/SC-002)

1. Clear the steam save (fresh profile) and `npm run dev`; open the quest book.
2. Sidebar shows **All chapters, Tutorial (0/7), Stone Age (0/24), Steam Power (0/4)**;
   selected quest is "Where's the Flint?".
3. Complete in order, using only visible objectives:
   - Forest → collect flint ×2 → quest 1 completes, "Crafting Time" becomes Available.
   - Workshop → build workbench (wood ×2) → quest 2 completes, "Tools" unlocks.
   - Workshop → craft wooden pickaxe and wooden axe (wood ×3 each) → quest 3 completes.
   - Mine → collect loose stone ×32 → quest 4 completes.
   - Forest → scavenge the field ×3 (leather) → quest 5 completes.
   - Scavenge ×3 more (wool) → quest 6 completes.
   - Workshop → build furnace (stone ×8) → quest 7 completes; Tutorial shows 7/7.
4. Console must stay error-free (`/web-game-playtest` for the real-input pass).

## Scenario 2 — Stone Age gate (US2)

1. Fresh game, tutorial incomplete: open Stone Age — "Sand: The Gathering" and
   "Clay: The Gathering" show **Locked**, gate named "Fire, Fire, Grandpa!".
2. Complete `q-tut-fire`; both roots show **Available**.

## Scenario 3 — Old save loads without migration (US2 scenario 3, SC-003)

1. With a mid-Stone-Age or Steam save present, reload the game (no save clearing).
2. Verify: previously completed quests still completed; inventory/machine state unchanged
   (no console warnings); tutorial quests appear incomplete (0/7); Stone Age roots locked
   until the tutorial's final quest is done (retroactive onboarding).
3. Confirm no migration ran: save version is still 23 (`STEAM_SAVE_KEY` envelope in
   localStorage) — no new code path in `migrate.ts` for this feature.

## Scenario 4 — Visual fidelity (US3, FR-009)

1. `/frontend-design` gate runs **before** implementation (Constitution XII).
2. After implementation, open the quest book at 1280×720 and compare the sidebar and quest
   list against `designs/quest-book.html`; any delta is justified or fixed, and the
   comparison verdict is recorded (delegate screenshot review to a subagent returning a
   text-only verdict).

## Expected failures as checks

- Renaming/removing an existing quest id, or referencing a nonexistent source/recipe/station
  in a tutorial objective → `validateSteamContent` / `validateQuestRegistry` problems surface
  at CI (content tests assert `[]`).
- A tutorial objective bound to a mob/hunt/combat word → violates FR-010 and the combat-regex
  smoke gate; wording stays scavenging-placeholder.