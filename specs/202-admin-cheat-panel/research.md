# Phase 0 Research: Admin Grant Catalog (202)

All Technical Context unknowns resolved by reading the codebase on branch
`202-admin-cheat-panel`. No NEEDS CLARIFICATION remains; defaults adopted per
task instruction (no owner questions).

## R1 — How resources/materials get granted

- **Decision**: reuse the existing `adjust` engine command semantics inside one
  new pure handler; add `ADMIN_GRANT_AMOUNT` (Decimal, default 100) as content
  data in `src/content/steam.ts`.
- **Rationale**: `applyAdjust`/`addOutputs` in `src/engine/steam.ts` already
  add amounts to `SteamState.inventory` (Decimal everywhere, PR III). The
  inventory is a plain `Record<string, Decimal>` serialized by
  `serializeDecimalMap` with no resource-id whitelist
  (`src/engine/save/schema.ts`), so granting vein-material ids that are not in
  `steamContent.resources` persists fine. FR-014: the catalog derives from
  `steamContent.resources` + `veinContent.materials`, so content additions
  appear automatically.
- **Alternatives considered**: dispatching N `adjust` commands from the UI —
  rejected: N round-trips through the store and each re-runs `advanceSteam`;
  one command, one handler is smaller and atomic.

## R2 — How stations get installed

- **Decision**: the new handler sets `machines[id] = { ...machineDefaults(def),
  installed: true, placement }` for each station in scope, respecting
  `installationFull` semantics (furnace: push one `null` slot when
  `furnaces.length < maxCount`; others: skip when already installed).
- **Rationale**: replaying install recipes via `startRecipe` would consume
  inputs and hard-fail on `requirement` fact gates that quests have not
  completed (e.g. coke oven needs `q-t0-coke-oven`) — a chicken-and-egg the
  spec's edge cases forbid. Direct install writes only already-persisted
  fields (FR-007, FR-010, no save bump).
- **Alternatives considered**: recipe replay chain — rejected per above; it is
  also order-dependent and duplicates failure paths.

## R3 — How quests get completed

- **Decision**: the handler sets `facts[quest.id] = true`, raises
  `counters["<goalId>#<index>"]` to each goal event's `target`, and for the
  proof quest (`q-first-steam`) raises `proof.batches` / `proof.ticks` /
  `proof.output[resourceId]` to the event's required values; then runs the
  existing `settleFacts` to close any facts that follow transitively.
- **Rationale**: quest completion IS `facts[id] === true` plus counters
  (`selectQuestBook` in `src/state/steam-selectors.ts` reads exactly that).
  Setting facts directly makes prerequisite order irrelevant to the final
  state — inherently consistent, satisfying FR-009 and the proof edge case
  ("objective state and proof counters must agree"). `REMOVED_GOAL_IDS` are
  absent from `QUESTS`, so they are never touched (edge case satisfied).
  Legacy coal state is untouched (the handler never writes `state.legacy`).
- **Alternatives considered**: replaying gather/recipe commands to bump
  counters — rejected: brittle, order-dependent, and gather counts would need
  synthetic source ids.

## R4 — How pickaxes get owned

- **Decision**: zero new engine code. Pickaxe ownership lives in `VeinState`
  (`pickaxesOwned`), a separate runtime/save. The UI grant action dispatches
  the existing `craftPickaxe` vein command per tier (1 → 2 → 3) via
  `store.dispatchVein`, which already enforces the prerequisite chain, skips
  owned tiers (`already-installed`), spends inputs from steam inventory
  (satisfied because the resource grant ran first), and mirrors a
  `pickaxeCrafted` steam command for quest counters (`src/state/store.ts`
  `dispatchVein`).
- **Rationale**: ladder rung 2 — the exact command already exists, tested, and
  wired. PR IV determinism unaffected.
- **Alternatives considered**: an adminGrant scope "pickaxes" — impossible:
  the steam engine cannot write VeinState; UI orchestration of the existing
  command is the seam.

## R5 — Command shape

- **Decision**: one new `SteamCommand` variant
  `{ kind: "adminGrant"; scope: "resources" | "materials" | "stations" |
  "quests" | "all"; nowMs: number }`, handled by one new pure function
  `applyAdminGrant` wired into `applySteamCommand`'s dispatch chain.
- **Rationale**: PR II/XI — "data + at most one small pure handler". "all"
  covers Grant everything in one transition. The store needs no changes
  (`dispatchSteam` already autosaves). Deterministic: no RNG, no clock inside
  the handler (PR IV).
- **Alternatives considered**: five separate command kinds — more union
  surface for the same behavior.

## R6 — Catalog derivation and UI

- **Decision**: a selector `selectAdminCatalog` added to the existing
  `src/state/steam-selectors.ts` derives categories from
  `steamContent.resources`, `veinContent.materials`,
  `steamContent.machines`, `veinContent.pickaxes`, `QUESTS`/`QUEST_CHAPTERS`
  and reads owned state from `SteamState` (+ `VeinState` for pickaxes). New
  component `src/ui/components/AdminPanel.tsx` reuses the quest-book CSS
  families (`.quest-book`, `.mast`, `.spread`, `.chapters`, `.ledger`) already
  in `src/ui/styles.css`; opened from a new button in the Settings popover in
  `src/ui/screens/SteamMvpScreen.tsx`.
- **Rationale**: FR-011/FR-014; ladder rungs 1–2 — no new dependency, no
  generic catalog framework, the Quest Book's layout language is the visual
  spec. Confirmation for Grant everything is a two-click inline state, not a
  dialog library.
- **Alternatives considered**: generalizing `QuestBook.tsx` itself into a
  shared panel component — rejected: QuestBook is coupled to quest glyphs,
  chapters, and `QuestBookEntry`; parameterizing it is a bigger diff than
  reusing its CSS classes in a sibling component.

## R7 — Testing and gates

- **Decision**: unit tests for `applyAdminGrant` (grant-all from fresh state;
  idempotency on stations/pickaxes/quests; proof quest consistency; no legacy
  corruption) land in `tests/unit/steam/` and run in CI only per owner policy.
  Local gates: `npm run typecheck` + `npm run lint`. `/frontend-design` runs
  before UI implementation (PR XII); ponytail skill active during
  implementation; `/ponytail-debt` after. No code comments in shipped code
  (owner constraint for this feature).