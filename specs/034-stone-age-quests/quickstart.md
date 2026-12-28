# Quickstart — Validation Guide (034 Stone Age Quest Chain)

Runnable validation scenarios proving the feature works end to end. References: [data-model.md](./data-model.md), [contracts/](./contracts/).

## Prerequisites

- Node deps installed (`npm install` if `node_modules` missing).
- Local gates only per owner policy — **tests run in CI**, never locally:

```bash
npm run typecheck
npm run lint
```

- Load-time content validation is the first line of defense: `validateQuestRegistry(QUESTS)` and `validateSteamContent(steamContent)` must both return `[]` (asserted in the CI suites below).

## Scenario 1 — Fresh profile: the book opens on Stone Age (SC-001, US1)

1. `npm run dev`, open the game (Steam Age MVP screen routes steam saves).
2. Open the quest book.
3. **Expect**: chapter nav = "All chapters", **Stone Age** (first, `0/24`), **Steam Power** (second, `0/4`); no Handwork/Metallurgy entries. Selecting "Sand: The Gathering" shows objectives "Gather sand ×64" `0 / 64`, no "Requires" line. "Making Bronze" is Locked listing "Copper" and "Tin". The four Steam Power rows keep today's strings.
4. Milestone quests (`Options For Finding Zinc`, `When All You Have is a Hammer...`, `Coins! Coins! Coins!`) render **no Objectives section**.

## Scenario 2 — Full chain walk (SC-002/SC-003/SC-007, US2/US3)

Play a fresh profile through the 24 quests in dependency order (scripted or manual): sand+clay → 54 bricks + Coke Oven → charcoal batch → Flint pickaxe (**copper/tin/coal mine rows unlock**) → stone → Mortar → clay bucket (craft + fire) → pulp/paper → stone ×128 → scavenge cotton/string → iron smelts + Copper pickaxe (**iron row unlocks**) → zinc/bronze-tier gathering → gloves → bronze ×16 → five tools → redstone grinding (blocked before tools complete) → hammer milestone → crowbar → coins milestone → bricks + Primitive Blast Furnace → **24/24**.

**Expect**: zero dead ends; `field-scavenge` row visibly labeled as a placeholder; mine rows locked on a fresh profile until their pickaxe quests settle; grinding redstone blocked before `q-t0-tools`.

## Scenario 3 — Old save migrates (SC-004, US4)

1. In devtools, seed `localStorage["infinity-tower/steam-save"]` with a v22 envelope: `{"version":22,"savedAt":<ms>,"state":{…}}` containing facts incl. `q-pick`/`q-bronze`/Steam facts, a counter key like `"q-pick#0"`, non-zero inventory, an installed furnace, and `manualBatch: null` (or an in-progress furnace batch for the resume check).
2. Reload the game.
3. **Expect**: no console warning; inventory/machines/Steam facts intact; cleared facts gone; Stone Age quests start uncompleted; autosave rewrites the slot at version 23; a completed Stone Age quest persists across a second reload.
4. Corrupt payload / version 24 → fresh-start-or-preserve behavior unchanged (bytes preserved, never throws to the UI).

## Scenario 4 — Mockup fidelity & scroll (SC-005, FR-018)

`/web-game-playtest` (or manual) at reference widths **1440 / 959 / 470 / 365**: three-panel layout, chapter counts, quest rows (glyph/name/stamp), detail hero, Requires line, clamped objective progress, Rewards, Back link, focus trap, Escape close — element-for-element per `designs/quest-book.html` (mock content superseded; visual language preserved). The 24-row Stone Age ledger **scrolls inside the panel**; no horizontal overflow at 365px.

## Scenario 5 — Negative greps (SC-003/SC-006)

```bash
grep -ri "tinker" src/ tests/                 # expect: no hits
grep -riE "vending|auto-sell" src/            # expect: no hits
grep -riE "macerator|assembler|electric furnace|mixer" src/content/steam.ts   # expect: no hits (comment-free, data-only)
```

Combat-regex smoke gate stays green (CI).

## CI suites (authored, run in CI only)

| Suite | Covers |
|---|---|
| `tests/unit/content/steam-content.test.ts` | validators `[]`; gate map; reachability |
| `tests/unit/steam/quest-book.test.ts` | 28 quests / 2 chapters / order; milestone shape; re-pointed prereqs |
| `tests/unit/steam/persistence.test.ts` | v22 → v23 lossless migration + carry-over (contract §Test) |
| smoke | combat-regex UI gate |