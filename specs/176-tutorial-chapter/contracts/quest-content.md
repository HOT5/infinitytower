# Contract: Quest Content Entries (spec 176)

The feature's "interface" is the declarative quest/content contract the engine and validators
already define. This contract pins what the tutorial entries MUST satisfy; no new interfaces
are introduced.

## QuestDef shape (existing — `src/content/quest-book.ts`)

```ts
interface QuestDef {
  id: string;            // unique; tutorial ids: q-tut-<step>
  title: string;         // non-empty; no combat/mob/Tinkers wording (FR-010)
  description: string;   // non-empty; mock quests carry placeholder wording (FR-006)
  reward: string;
  glyph: string;         // key of QUEST_GLYPHS: ore | bench | pick | wood | furnace | ...
  chapter: string;       // "Tutorial" for the 7 new quests
  prerequisite: Requirement; // {kind:"all",terms:[]} for quest 1; {kind:"fact",id:<prev>} for 2..7
  objectives: readonly QuestObjective[]; // label non-empty; each distinct event bound by exactly 1 label
}
```

## GoalEvent constraints (existing — `src/content/steam.ts`)

Tutorial quests may only use:

- `{ kind: "gather"; sourceId: "forest-flint" | "mine-stone" | "field-scavenge"; target: number ≥ 1 }`
- `{ kind: "install"; stationId: "workbench" | "furnace"; target: 1 }`
- `{ kind: "recipe"; recipeId: "craft-wood-pick" | "craft-wood-axe"; target: 1 }`

No new event kinds (FR-006). Counts halved from GTNH where applicable (FR-005): 2, —, —, 32, 3, 3, —.

## Gate invariants (validator-enforced, FR-011)

1. `validateQuestRegistry(QUESTS)` returns `[]`: unique ids, known glyphs, one label per
   non-proof event, non-empty title/description/labels.
2. `validateSteamContent(steamContent)` returns `[]`: all referenced sources/recipes/stations/
   facts exist; workbench allows `craft-wood-pick`/`craft-wood-axe`; no gate cycle; every goal,
   machine and recipe reachable from an empty profile — the tutorial chain plus the relaxed
   `build-furnace` keeps all 35 goals (7 tutorial + 24 Stone Age + 4 Steam) reachable.
3. Prerequisite chain is linear and acyclic: flint → table → tools → stone → leather → wool →
   fire; `q-t0-sand` and `q-t0-clay` point at fact `q-tut-fire`.

## Save contract (FR-007)

- `STEAM_SAVE_VERSION` stays **23**; no migration function added or changed.
- Loading any pre-176 v23 save: all saved facts true stay true; the 7 `q-tut-*` facts are
  absent from the save and read `false`; `wool`/`wooden-pickaxe`/`wooden-axe` inventory seeds 0.
- No goal id is renamed or removed (additive-only rule — the `REMOVED_GOAL_IDS` mechanism is
  not used by this feature).

## UI contract (FR-008/FR-009)

- Sidebar rows: `["All chapters", Tutorial, Stone Age, Steam Power]` with counts
  `n/7`, `n/24`, `n/4` on a fresh game (SC-002).
- Default selected quest on open: `q-tut-flint`.
- Any deviation from `designs/quest-book.html` requires a `/frontend-design` gate decision
  recorded before merge.