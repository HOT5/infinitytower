# Phase 0 Research: Quest Progress Clamping + Quest Contract Hardening

No NEEDS CLARIFICATION items remained in the spec. Research resolved the design unknowns below.

## R1. Where does the unclamped pattern actually live?

**Decision**: Two unclamped display sites; everything else safe by construction.

**Findings** (full sweep of routed UI, 2026-12-27):

| Display | Location | Overflow possible? | Evidence |
|---------|----------|-------------------|----------|
| Quest objective row | `src/ui/components/QuestBook.tsx` (~L245-253) | **YES** — `(current/target)*100%` unclamped, count raw | `eventProgress` returns raw counters; `bumpCounters` increments past target (owner screenshot: 4/2 stone) |
| Proof meters (Tower) | `src/ui/screens/SteamMvpScreen.tsx` (~L1342-1355) | **YES (text)** — `proof.ticks`/`proof.batches` keep counting after targets are met while repeat mode runs; proof is only reset when an attempt ends without a counted batch | `<progress>` elements render full when value>max per HTML spec, but the `n/m` text labels do not clamp |
| Manual batch meter | same file (~L1096) | No — `value = durationTicks - ticksRemaining`, `ticksRemaining >= 0` ⇒ value ≤ max | engine clamps batch completion to null |
| Processor meter | same file (~L1335-1340) | No — same construction as manual meter | — |
| Identification samples | same file (~L1491-1493) | No — engine clamps `discoveredProgress` to `identificationThreshold` at the source (`src/engine/vein.ts` L160-163) | — |
| Chapter counts | `QuestBook.tsx` (~L186) | No — `completedCount` is a filtered subset of `group.ids.length` | — |
| Goal rows in `SteamGoalView` | `steam-selectors.ts` `goalProgress` | No — per-event `Math.min(current, target)` already applied; not rendered by any routed screen | — |
| Dormant coal `MineScreen` | unrouted | N/A — contains no progress displays (grep sweep) | out of scope per spec assumption |

**Rationale**: Fix the root cause once (shared renderer + clamp helper) rather than patching the reported row only; document the safe-by-construction sites instead of touching them (ponytail: no change without a defect).

**Alternatives considered**: clamping inside the selector (`questObjectives`) — rejected because the renderer must own display math anyway ("no consumer hand-rolls progress math"), and selector output stays faithful to engine state.

## R2. Schema shape for label-bound objectives

**Decision**: `QuestObjective = { label: string; event: GoalEvent }`; the proof quest binds three labels to one shared `STEAM_PROOF` event constant.

**Findings**:
- Today `QUEST_COPY.objectiveLabels` is a parallel array indexed against `goal.events`; the proof event expands into 3 rows (batches, ticks, ingot) — `quest-book.test.ts` L117 pins this expansion (`proof → 3`).
- Engine counters are keyed `${goalId}#${eventIndex}` over the **deduped** events array, so the derived `events` list must not contain the proof event three times.

**Rationale**: Binding label+event in one object removes positional drift for simple events; repeating the shared proof event const keeps reference identity for dedupe (`out.some((e) => e === o.event)`), and validation checks per-event label counts (non-proof: exactly 1; proof: `2 + (output non-empty ? 1 : 0)`), which is the owner's "label count not matching event count" fault class recast for the bound shape.

**Alternatives considered**:
- Keep `events` + `objectiveLabels` parallel on `QuestDef` with a count check — rejected: owner explicitly said "not a parallel array that can drift".
- Per-metric sub-objects on the proof event (`{batches: {label}, ticks: {label}}`) — rejected: bespoke shape for one quest; ponytail rung 6 (one generic shape) wins.

## R3. Module cycle risk

**Decision**: `content/steam.ts` imports `{ QUESTS }` (runtime) from `quest-book.ts`; `quest-book.ts` imports `{ GoalEvent, Requirement }` as `import type` only.

**Rationale**: TypeScript erases type-only imports; no runtime cycle. The dependency stays within the content layer. Validator stays pure and exported for the test suite (existing `validateSteamContent` pattern — validation runs in tests/CI, not at UI load).

## R4. Where validation runs ("build-time")

**Decision**: `validateQuestRegistry(QUESTS): readonly string[]` — pure, deterministic, catalog-order messages naming the quest id and fault; asserted `toEqual([])` in `tests/unit/steam/quest-book.test.ts`, plus fault-injection cases for each of the four owner fault classes. Existing `validateSteamContent` keeps validating derived goals (it receives them through `steamContent`).

**Rationale**: Mirrors the established seam (`validateSteamContent` is already test-driven, spec 085 FR-004); typecheck catches type-level faults (missing required fields), the registry validator catches data faults. No new runtime machinery.

## R5. Completed-state label and styling

**Decision**: When `met` is true, the row count renders "Completed" in `var(--green)` (the same token as `.fill.met` and the Completed status stamp family), bar full at 100%.

**Rationale**: Owner preference ("Completed" over clamped "2 / 2", green, matching quest status vocabulary). No new CSS concepts; one added class rule, no comments.

## R6. Playtest reachability

**Decision**: Reproduce via dev server (`npm run dev`, detached, log `%TEMP%\it-dev.log`), open quest book through the `open-quest-book` button, gather stone past target in the Mine tab, inspect at 1116 px and 390 px. `web-game-playtest` skill for real-input verification.

**Rationale**: The 4/2 scenario is reachable in the first minutes of a fresh Steam Age profile (owner screenshot confirms); no save editing needed.