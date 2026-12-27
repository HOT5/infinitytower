# Contract: Quest Registry + Clamped Progress Rendering

Module seams this feature adds or changes, and the frozen contracts it preserves. Shapes live in [data-model.md](../data-model.md); DOM guarantees follow the spec-144 quest-book contract except where this document explicitly changes them.

## New seams

### `src/content/quest-book.ts` (authored content — quest registry)

- Exports `QUESTS: readonly QuestDef[]` — the single source of truth for all 12 quests: `id`, `title`, `description`, `reward`, `glyph`, `chapter`, `prerequisite`, `objectives` (each `{ label, event }`, labels bound to events).
- Exports `validateQuestRegistry(quests): readonly string[]` — pure, deterministic, catalog-order messages naming the quest id and fault class (duplicate id; empty title/description; unknown glyph; empty label; per-event label-count mismatch). Clean registry ⇒ `[]`.
- Exports `questTitle(id): string` — registry title lookup with id fallback (replaces `GOAL_TITLES`).
- Re-exports `QUEST_CHAPTERS` **derived** from `QUESTS` in first-appearance chapter order (same names, same partitions, same quest order as today).
- Deleted exports: `QUEST_COPY`, `QuestCopy` type. Kept: glyph masks (`QUEST_GLYPHS`), palette, status-stamp data — unchanged art.
- Imports from `content/steam.ts` are `import type` only (`GoalEvent`, `Requirement`) — no runtime cycle.

### `src/content/steam.ts`

- `steamContent.goals` is derived from `QUESTS`: `events` = objective events deduped by reference (the shared `STEAM_PROOF` const appears once). Counter keys `${goalId}#${index}` and fact ids unchanged.
- `validateSteamContent` unchanged; it keeps validating the derived goals (prerequisite references, event targets, reachability).

### `selectQuestBook(state, content): readonly QuestBookEntry[]` (`src/state/steam-selectors.ts`)

- Still pure, still returns entries for all 12 goals in content order.
- `QuestBookObjective` gains `label: string` (from the registry, bound per event; proof group labels map positionally to batches/ticks/ingots rows). `{ current, target, met }` semantics unchanged — raw engine values, no clamping in the selector.
- `GOAL_TITLES` deleted; internal title lookups (goal views, gate labels, required titles) route through `questTitle`.

### `src/ui/components/ProgressMeter.tsx` (new shared renderer)

- `ProgressBar({ current, target, met })` — owns ALL row progress math: width `min(current/target, 1) * 100%` (never overflows the track), label `"Completed"` when `met` else `"{clamped current} / {target}"`.
- `clampCurrent(current, target): number` — `Math.min` for consumers that keep their own layout (proof-meter text and `<progress value>`).
- No consumer outside this module computes bar widths or clamps counts.

### `src/ui/components/QuestBook.tsx`

- Copy (description, reward, glyph) and chapter labels come from the registry via `QUESTS`/`questTitle`; objective rows render `objective.label` through `ProgressBar`.
- No hand-rolled progress math remains in the component.

## Changed DOM contract (quest book detail — objectives list)

| Element | Before | After |
|---|---|---|
| Objective count | `{current} / {target}` always | `"Completed"` (completed-green token) when `met`; else `"{min(current,target)} / {target}"` |
| Objective bar width | `(current/target)*100%` unclamped | `min(current/target, 1) * 100%` — never wider than the track |
| Everything else (ids, stamps, nav, focus, Escape, aria) | — | unchanged |

## Frozen contracts (must not change)

- Quest ids, chapter names/partitions, quest order, and every displayed string (titles, descriptions, objective labels, rewards) are byte-identical after migration.
- Save format: no version bump, no migration; facts/counters in existing saves keep working.
- `selectQuestBook` entry order and status logic (`completed`/`available`/`locked`), `requiredTitles` behavior.
- Proof-meter element ids (`proof-label`, `proof-meter`, `proof-batches`) and the quest-book `open-quest-book` wiring.
- Tower/Workshop/Power meters keep their `<progress>` structure; only displayed numbers clamp.

## Validation wiring

- `tests/unit/steam/quest-book.test.ts`: registry contract — bound labels, derived chapters, `validateQuestRegistry(QUESTS)` ⇒ `[]`, plus one fault-injection case per owner fault class (duplicate id, unknown glyph, empty title, label-count mismatch).
- `tests/unit/content/steam-content.test.ts`: derived-goals assertions keep passing (ids, order, event targets unchanged).