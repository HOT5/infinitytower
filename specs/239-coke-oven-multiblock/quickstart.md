# Quickstart Validation Guide: 239 Coke Oven Multiblock

**Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md) | **Contracts**: [contracts/steam-content.md](./contracts/steam-content.md)

Runnable validation scenarios that prove the feature end-to-end. Implementation details live
in `tasks.md` (produced by `/speckit-tasks`); data tables live in [data-model.md](./data-model.md).

## Prerequisites

- Workspace `node_modules` installed (`npm install` if missing — this plan step found it
  already present).
- Local gates: `npm run typecheck`, `npm run lint`. **Tests run in CI only** (owner standing
  rule, Constitution Development Workflow #4): `npm run test` locally is optional debugging,
  not a gate; CI is the counting authority.
- Playtest: `npm run dev` (Vite, fixed 1280×720 viewport). In-game checks use the
  `/web-game-playtest` skill (Constitution XII gate) — real inputs, console-error watch.

## Scenario V1 — Fresh-chain end-to-end (SC-003, US1–US3)

New profile, no admin grants except where noted:

1. Tutorial → Stone Age: gather sand ×64 (`q-t0-sand`) and clay ×64 (`q-t0-clay`).
2. Verify `q-t0-copper-sky` becomes available after sand+clay **without** completing
   `q-t0-coke-fuel` (D1 re-wiring) — quest book shows it Available, objectives visible.
3. Craft the chain at the workbench per [data-model.md §4](./data-model.md): knife →
   blank pattern (4 paper; paper via lathe/pulp gated by `q-t0-barrel`) → wooden brick form
   (knife held, not consumed) → shape unfired bricks ×37 (form retained; 111 unfired).
4. Fire unfired → fired 1:1 in the furnace (`fire-coke-oven-brick`); quest objective
   "Shape Unfired Coke Oven Bricks" advances; install objective tracks the assembly.
5. Craft parts: controller (8 bricks, furnace installed), casing ×24 (4 bricks each),
   hopper (chest + 5 iron plates + 1 iron gear; hammer/file held), chest ×2, iron plates
   (hammer held), iron gear (furnace alloy, 8 ingots), bronze plates ×6 (hammer held),
   bronze fluid pipe (wrench+hammer held → 2 pipes).
6. Assemble `build-coke-oven` from the Build Stations view: consumes controller 1 +
   casings 24 + hatch 1 → `coke-oven` installed. `q-t0-coke-oven` completes;
   `q-t0-coke-fuel` unlocks.
7. Run the oven: wood → **charcoal 1** + creosote 1 (D8); coal → coke 1 + creosote 1.
   Complete `q-t0-coke-fuel` (label says ×1).

Admin-grant shortcut for step 3–5 materials: Admin panel → grant resources (covers all 14
new ids via `content.resources`) — used to isolate furnace/assembly checks from gathering.

## Scenario V2 — Assembly rejection shows what is missing (US2 scenario 5)

1. With furnace/workbench built but parts short (e.g. no hatch), open Build Stations.
2. The `build-coke-oven` row shows Have/Need per part and a blocker note
   "Missing N <part>." (existing `missing-input` rendering); the Craft button is disabled
   (`aria-disabled`), dispatch refused by the engine with `missing-input`.
3. No buried goal: the quest and the row stay visible throughout.

## Scenario V3 — Tool persistence (FR-016, C1 contract)

1. Craft hammer, wrench, file, knife, wooden brick form.
2. Run `craft-wooden-brick-form`, `craft-hopper`, `craft-bronze-fluid-pipe`,
   `craft-iron-plate` with the tools held: each succeeds and the tool counts are unchanged
   afterwards (assert in engine test: inventory delta for tools = 0).
3. Remove a required tool (spend/consume path or fresh profile): the recipe is refused with
   "Missing 1 <tool>." and nothing is consumed.

## Scenario V4 — Old-save compatibility (SC-005, FR-024, C5 contract)

1. Load a v27–v30 steam envelope captured **before** this feature (fixture in
   `tests/unit/steam/persistence.test.ts`): no throw, no console error beyond the sanctioned
   warning path; new resources seeded at 0; installed `coke-oven` (if present) still runs
   `make-charcoal`/`coke-oven-coke`.
2. Quest state: old `q-t0-coke-oven` facts/counters load; the quest remains completable
   through the new objectives (carry-over benign per research R3).
3. In-flight `make-charcoal` batch on load completes with the new 1:1 output.

## Scenario V5 — Data fidelity (SC-002)

Run the content-fidelity test (CI): every recipe in [contracts/steam-content.md C2](./contracts/steam-content.md)
matches the table exactly; the five marked deviations are the only allowed deltas;
`craft-coke-oven-brick` no longer exists; `validateSteamContent` returns zero problems
(no cycles, all goals/recipes/machines reachable).

## Scenario V6 — Gates (SC-006)

1. `npm run typecheck` and `npm run lint` green locally.
2. CI: full Vitest suite green, including the combat-regex UI gate (new UI strings must not
   contain forbidden combat words) and `resource-names.test.ts` (all 14 new resources have
   display names).
3. `/web-game-playtest` on the dev build: V1–V3 with real inputs, zero console errors.
4. `/frontend-design` gate cleared **before** UI implementation; `/pixelfx` or `/pixelorama`
   if bespoke sprite pixels are added; `/ponytail-debt` after implementation.