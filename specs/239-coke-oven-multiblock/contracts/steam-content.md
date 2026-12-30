# Contract: Steam Content & Save Compatibility — 239 Coke Oven Multiblock

**Date**: 2026-12-30 | **Spec**: [spec.md](../spec.md) | **Data model**: [../data-model.md](../data-model.md)

This feature exposes no HTTP/CLI surface. Its "contracts" are (a) the content-schema
semantics the engine interprets, (b) the binding recipe/quest data table that SC-002 tests
assert against, and (c) the save-envelope compatibility guarantees. Precedent:
`specs/034-stone-age-quests/contracts/steam-content.md`.

## C1. `RecipeDef.tools` semantics (new optional field)

```ts
export interface RecipeDef {
  // ...existing fields unchanged...
  tools?: readonly ResourceId[]; // held-but-not-consumed hand tools (GTNH crafting-tool semantics)
}
```

Contract points:
1. Every resource in `tools` MUST exist in `steamContent.resources` (load-time validated).
2. `tools` MUST be disjoint from `inputs` (an ingredient is consumed or a tool — never both).
3. `applyStartRecipe` checks possession (`held ≥ 1` per tool) AFTER requirement/busy/inputs
   checks and BEFORE any subtraction; failure returns `blockReason: "missing-input"` with
   `args { resourceId: <tool id>, count: 1 }`.
4. Successful craft MUST NOT consume tools (they are absent from `inputs`; `subtractInputs`
   never touches them). This holds for instant (`durationTicks: 0`) and batched recipes.
5. UI displays tools in the existing "Tool required (reusable)" row pattern; a missing tool
   renders through the existing `missing-input` blocker text ("Missing 1 <tool>.").

## C2. Binding recipe data table (SC-002 assertions)

Amounts below are the contract; a test asserts each recipe's `inputs`/`outputs`/`tools`
matches this table exactly (dataset facts per spec Source Facts table, 2.9.3-v7).

| recipe id | inputs | tools | outputs | ticks |
|---|---|---|---|---|
| `craft-knife` | ironIngot 2, wood 2 | — | knife 1 | 0 |
| `craft-blank-pattern` | paper 4 | — | blank-pattern 1 | 0 |
| `craft-wooden-brick-form` | blank-pattern 1 | knife | wooden-brick-form 1 | 0 |
| `craft-unfired-coke-oven-brick` | clay 3, sand 5 | wooden-brick-form | unfired-coke-oven-brick 3 | 0 |
| `fire-coke-oven-brick` | unfired-coke-oven-brick 1 | — | coke-oven-brick 1 | 2 |
| `alloy-iron-gear` | ironIngot 8 | — | iron-gear 1 | 5 |
| `craft-iron-plate` | ironIngot 2 | hammer | iron-plate 1 | 0 |
| `craft-bronze-plate` | bronze-ingot 2 | hammer | bronze-plate 1 | 0 |
| `craft-chest` | flint 1, wood 8 | — | chest 1 | 0 |
| `craft-hopper` | chest 1, iron-plate 5, iron-gear 1 | hammer, file | hopper 1 | 0 |
| `craft-bronze-fluid-pipe` | bronze-plate 6 | wrench, hammer | bronze-fluid-pipe 2 | 0 |
| `craft-coke-oven-controller` | coke-oven-brick 8 | — | coke-oven-controller 1 | 0 |
| `craft-coke-oven-casing` | coke-oven-brick 4 | — | coke-oven-casing 1 | 0 |
| `craft-coke-oven-hatch` | coke-oven-brick 6, hopper 1, chest 1, bronze-fluid-pipe 1 | — | coke-oven-hatch 1 | 0 |
| `build-coke-oven` | coke-oven-controller 1, coke-oven-casing 24, coke-oven-hatch 1 | — | installs `coke-oven` | 0 |
| `make-charcoal` | wood 1 | — | charcoal 1, creosote 1 | 3 |
| `coke-oven-coke` | coal 1 | — | coke 1, creosote 1 | 2 |

Requirements (non-EMPTY only): `fire-coke-oven-brick`, `alloy-iron-gear`,
`craft-coke-oven-controller` → `{ kind: "installed", stationId: "furnace" }`; every other
new recipe → EMPTY (D1: materials are the only gate).

Marked deviations (the only allowed mismatches vs the raw dataset, per SC-002):
- `craft-knife` — craftable via `toolRecipe` pattern (D4; GTNH knife loot-sourced).
- `craft-chest` — wood 8 in place of logs 4 + planks 4 (D5; no plank/log items).
- `craft-coke-oven-controller` — furnace expressed as installed-station requirement, not a
  consumed item (R2 mapping; no furnace item exists).
- `build-coke-oven` — simplified single-action assembly (D3/FR-005; no 3D placement surface).
- `make-charcoal` — creosote 1 unit per run (D8; no millibucket fluid scale).

Removed: `craft-coke-oven-brick`. No recipe may reference it afterwards (validator + tests).

## C3. Assembly & station contract

- `build-coke-oven` keeps its recipe id, `stationId: "hand"`, `durationTicks: 0`,
  `installsStationId: "coke-oven"`; requirement EMPTY.
- Assembly consumes exactly controller ×1 + casing ×24 + hatch ×1 and installs the
  `coke-oven` station (id preserved; `maxCount: 1`; behavior `manual`).
- A second assembly attempt is refused with `already-installed` (existing `installationFull`
  path). Missing parts are refused with `missing-input` naming the first short part; the row
  shows Have/Need per part via the generic `inputsText` (US2 scenario 5).
- The old inputs (brick 8 + stone 4) MUST NOT exist in any recipe after this feature.

## C4. Quest contract

- `q-t0-coke-oven` ("Getting (Char)coal"): chapter Stone Age, prerequisite `q-t0-sand`
  (unchanged), objectives: recipe `craft-unfired-coke-oven-brick` ×37, install `coke-oven`
  ×1. Visible from Stone Age start (D1 — no visibility change, no buried goals, XIII).
- `q-t0-coke-fuel`: prerequisite `q-t0-coke-oven` (unchanged); objective recipe
  `make-charcoal` ×1 (unchanged); label/reward text says charcoal ×1 (D8).
- `q-t0-copper-sky`: prerequisite `{ all: [q-t0-sand, q-t0-clay] }` (D1 re-wiring);
  objective gather gravel ×3 unchanged.
- No quest added or removed; `REMOVED_GOAL_IDS` unchanged; quest count 35.
- Validator obligations: no gate cycles (R4 trace), all goals reachable from an empty
  profile, all recipes runnable/reachable (existing `validateSteamContent` checks).

## C5. Save-envelope compatibility contract (Constitution V/IX, FR-024, SC-005)

- `STEAM_SAVE_VERSION` stays **30**; no migration added. Envelopes v27–v30 resume through
  the existing lenient path (`resumeSteamSave` → `deserializeSteamState`).
- Old saves MUST load without console errors beyond the sanctioned fresh-start warning path:
  - new resources are seeded at ZERO by `seedCatalogResources`;
  - `facts`/`counters` validation passes (no goal removed; counter keys are goal-scoped);
  - no serialized batch can reference a removed recipe (removed/changed recipes are all
    `durationTicks: 0`; `build-coke-oven` keeps its id);
  - an installed `coke-oven` station keeps working; its recipes (`make-charcoal` 1:1,
    `coke-oven-coke`) run unchanged in identity.
- `loadGame()` never throws to the UI (existing invariant); a v30 save written by the new
  code loads on the old v30 reader only in the forward direction — no downgrade guarantee is
  claimed or needed.
- Old quest counters for `q-t0-coke-oven#0` may carry over from the removed recipe; benign
  by R3 analysis (target 37 > old target 9; install objective still gates completion).