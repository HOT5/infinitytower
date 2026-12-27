# Phase 1 Data Model: Quest Registry

## QuestDef (single source of truth per quest)

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique across the registry; unchanged from today (`q-wood` … `q-steam-proven`) so saved facts/counters keep working |
| `title` | `string` | Non-empty; list-view name (replaces `GOAL_TITLES`) |
| `description` | `string` | Non-empty (replaces `QUEST_COPY.description`) |
| `reward` | `string` | Non-empty (replaces `QUEST_COPY.reward`) |
| `glyph` | `string` | Must be a key of `QUEST_GLYPHS` (replaces `QUEST_COPY.glyph`) |
| `chapter` | `string` | Chapter membership (replaces `QUEST_CHAPTERS.goalIds`); chapters derived in first-appearance order |
| `prerequisite` | `Requirement` | Type-only import from `content/steam`; validated by existing `validateSteamContent` goal checks |
| `objectives` | `readonly QuestObjective[]` | One entry per displayed objective row; label bound to event |

## QuestObjective

| Field | Type | Rules |
|-------|------|-------|
| `label` | `string` | Non-empty; the row's displayed text |
| `event` | `GoalEvent` | The measuring event; the proof quest repeats one shared `STEAM_PROOF` const across its three rows |

### Derived shapes

- `steamContent.goals`: `QUESTS.map(q => ({ id: q.id, prerequisite: q.prerequisite, events: dedupeByReference(q.objectives.map(o => o.event)) }))` — engine counter indices stay aligned with today's schema.
- `QUEST_CHAPTERS`: derived from `QUESTS` in first-appearance chapter order, preserving the Handwork / Metallurgy / Steam Power partition and quest order.
- `QuestBookObjective` (selector output): gains `label: string`; `{ current, target, met }` unchanged.

## Validation rules (`validateQuestRegistry`)

Deterministic messages in registry order, each naming the quest id:

1. Duplicate `id`.
2. Empty/missing `title` or `description`.
3. `glyph` not a key of `QUEST_GLYPHS`.
4. Empty `label` on any objective.
5. Per-event label count: a non-proof event must be bound by exactly 1 objective; a proof event by exactly `2 + (Object.keys(event.output).length > 0 ? 1 : 0)`; every event in `objectives` must appear at least once.

Clean registry ⇒ `[]`. Fault injection in tests covers each class.

## Progress display model (renderer-owned math)

- `ProgressBar({ current, target, met })`: width `min(current/target, 1) * 100%`; label `"Completed"` (green) when `met`, else `"{min(current,target)} / {target}"`.
- `clampCurrent(current, target): number` — `Math.min(current, target)` for text/`<progress value>` consumers that keep their own layout (proof meters).
- Consumers (QuestBook rows, proof labels) never compute widths or clamps themselves.

## State / save impact

None. Goal ids, fact ids, and counter keys unchanged; no save-version bump, no migration.