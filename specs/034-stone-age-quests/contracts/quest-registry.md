# Contract: Quest Registry (034)

`src/content/quest-book.ts` — the declarative registry consumed by `steamContent.goals` (derivation), `selectQuestBook`, and `QuestBook.tsx`.

## Shapes (existing, unchanged)

```ts
QuestObjective = { label: string; event: GoalEvent }
QuestDef = {
  id: string; title: string; description: string; reward: string;
  glyph: string;                 // one of: book wood ore bench pick furnace ingot boiler
  chapter: string;               // "Stone Age" | "Steam Power"
  prerequisite: Requirement;     // fact | installed | legacy-access | all | any
  objectives: readonly QuestObjective[];  // may be empty -> milestone quest
}
```

`GoalEvent` kinds: `gather {sourceId, target}`, `install {stationId, target}`, `recipe {recipeId, target}`, `proof {…}` — **no new kinds** (FR-003).

## Invariants this feature must satisfy

1. **Order**: 24 `q-t0-*` quests (chapter `"Stone Age"`) precede the 4 kept `"Steam Power"` quests; `QUEST_CHAPTERS` derives nav order and counts from array order — no other ordering mechanism.
2. **Id uniqueness**; titles/descriptions non-empty; glyphs from the fixed 8-mask set.
3. **Objective label binding**: each non-proof event appears in exactly **one** objective label; a proof event in 2 + output-row labels. Distinct objectives may share a source with different targets (multi-gain mock source) — each binding is its own label.
4. **Milestones**: `objectives: []` for `q-t0-zinc`, `q-t0-hammer`, `q-t0-coins` — auto-complete on prerequisite settle (existing engine `every()`-on-empty behavior).
5. **Deletions**: ids `q-wood q-stone q-bench q-pick q-ore q-charcoal q-ingots q-bronze` removed from `QUESTS` **and** exported as a shared `REMOVED_GOAL_IDS` constant consumed by the save migration.
6. **Steam Power quests**: `q-boiler`/`q-processor` prerequisites become `fact q-t0-bronze`; `q-first-steam`/`q-steam-proven` unchanged; all display strings byte-identical to today.
7. **Targets**: `gather` targets = press counts; `recipe`/`install` targets = batch/install counts (unit derivations in data-model.md §1); every target half the GTNH original (spec table parentheses), minimum 1.
8. `validateQuestRegistry(QUESTS)` returns `[]`.