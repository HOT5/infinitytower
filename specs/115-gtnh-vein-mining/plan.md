# Implementation Plan: GTNH Vein Mining Rewrite (115)

**Branch**: `HOT5/115-gtnh-vein-mining` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

The rewrite lands the mining loop as a third runtime slice beside coal and steam: a new vein
content catalog (21 GTNH 2.9.3 Overworld mixes, 60 materials with mining levels, 4-layer vein
structure, smelt tables, 3-tier pickaxe ladder — validated at load against
`contracts/content-tables.md`), a new pure engine module (`src/engine/vein.ts`: field
generation with the min-2-per-mix guarantee, weighted lottery, per-block material draws,
respawn floor, discover-walk targeting, smelting, one-time pickaxe crafts), and a new save
envelope (`VEIN_SAVE_KEY`, own version chain starting at 1) whose first creation carries
surviving legacy stock 1:1 (summed across coal v21 + steam v22) into the mining-loop
stockpile while both legacy envelopes stay untouched. The Steam shell (`SteamMvpScreen`)
becomes the only routed screen (worker decision 6): the Forest tab gains a flint button and
its Cut wood button feeds the mining-loop stockpile, the Mine tab becomes the 15×8 / 120-cell
code-drawn grid with the discover action and the discovered list, the Workshop tab renders
the mining-loop smelt + pickaxe rows; Power/Tower/Overview stay frozen steam mocks and the
coal control room stays in the codebase unrouted. Graphics are code-drawn from the
designer's frozen palette data (copied in as JSON, reference files untouched); the
`/frontend-design` gate (Constitution XII) runs before any UI edit in the implement step.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict, `noUnusedLocals`) · React 18 · Vite · no new
dependencies (ponytail rung 4)

**Numbers**: all stockpile amounts, recipe inputs/outputs, yields and per-layer block remainders
are `Decimal` via `src/lib/decimal.ts` (Constitution III, FR-016 — the spec names vein block
budgets as Decimal quantities); bounded counters (identification progress 0–10, layer index,
character cell, tier numbers) are native numbers per the existing pattern.

**Determinism**: every draw (field generation, shuffle, lottery, per-block material, respawn)
threads the mining loop's own `RngState` (mulberry32, `src/engine/rng.ts`); no `Math.random()`,
no `Date.now()` in the vein engine (Constitution IV). The engine is player-triggered only — no
tick, no offline settlement, no `lastTick` in the envelope.

**Storage**: `localStorage` — new key `infinity-tower/vein-save` (version 1); legacy keys
`infinity-tower/070-save` (v21) and `infinity-tower/steam-save` (v22) keep their exact shape.

**Testing**: Vitest, CI-only per owner policy; local gates are `npm run typecheck` +
`npm run lint`. New test files under `tests/unit/vein/` + `tests/unit/mining/vein-save.test.ts`.

**Target Platform**: browser, fixed 1280×720 fit-to-window viewport (`src/lib/viewport.ts`),
Canvas 2D + React (no PixiJS).

**Constraints**: no code comments anywhere (owner rule); no combat semantics (Constitution VI —
combat-regex smoke gate stays green); mock screens untouched (owner Q1).

**Scale/Scope**: 120 cells × 4 layers of state, ~60 stockpile ids, 21 mixes, 3 pickaxe tiers —
one new content module, one new engine module, one runtime slice, one screen rework.

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven Development | ✅ spec.md (revised, binding answers) → this plan → tasks → implement; the 7 flagged worker decisions are approved and settled. |
| II. Data-Driven Content | ✅ mixes, materials, layers, smelt sources, exemption list, pickaxe tiers, gather sources, and tuning are one declarative catalog (`src/content/veins.ts`); adding a mix/material/recipe is one data entry, zero engine edits. |
| III. Decimal Everywhere | ✅ stockpile, inputs/outputs, yields, and block remainders are Decimal; bounded counters stay native per FR-016's explicit allowance. |
| IV. Deterministic Engine | ✅ all draws thread the save's seeded RNG; the vein engine is pure (state, content, rng in → result out); no wall-clock or `Math.random()` under the engine. |
| V. Save Compatibility & Versioned State | ✅ new envelope + own version chain (starts at 1); legacy v21/v22 envelopes untouched; one-time carry-over is forward-only, lossless, and `loadVeinGame` never throws to the UI. |
| VI. Incremental Slices | ✅ tasks step slices content+engine → save → UI; each story (US1–US5) is independently testable per the spec. |
| VII. Player-Respecting Design | ✅ objectives always visible (counter, discovered list, visible block reasons); no selling; no countdowns; reduced-motion honored. |
| VIII. Project Knowledge Capture | RETIRED — n/a. |
| IX. Model-Tiered Agent Delegation | ✅ dispatched plan-step worker; no escalation needed. |
| X. Ponytail Minimalism | ✅ reuses the steam runtime/store/storage idioms verbatim; no resolver framework, no build chain, no walk-path state, no new dependencies (D1, D10, D13). |
| XI. Composable Extraction / No Combat | ✅ one pure `applyVeinCommand` folds ordered concerns; no HP/attack/defence/enemy code; combat-regex gate untouched and green. |
| XII. Frontend-Design Skill Gate | ⏳ recorded for the implement step — this plan touches the visual surface heavily; `/frontend-design` must clear before any UI edit (FR-019). |
| XIII. Power Is Allocated, Not Accumulated | ✅ n/a for the mining loop (coal-era power principle applies to the untouched coal mock); the mining loop has no power economy. |

No gate violations → Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/115-gtnh-vein-mining/
├── spec.md                        (final, binding answers)
├── research.md                    (specify-step research — R1–R5, unchanged)
├── plan.md                        (this file)
├── data-model.md                  (Phase 1 — entities, state shape, transitions)
├── quickstart.md                  (Phase 1 — validation guide)
├── contracts/
│   ├── content-tables.md          (binding — GTNH truth, validator rules)
│   └── save-migration.md          (binding — envelope reconciliation, carry-over)
├── checklists/requirements.md
└── tasks.md                       (tasks step — NOT created here)
```

### Source Code (repository root)

```text
src/content/veins.ts                        (new — VeinContent types, veinContent catalog, validateVeinContent)
src/content/index.ts                        (edit — re-export veinContent + type)
src/engine/model.ts                         (edit — VeinState / VeinCell / VeinCommand types; BlockReason += "tool-gap" | "exhausted")
src/engine/vein.ts                          (new — pure engine: createInitialVeinState, applyVeinCommand, generateVeinField, weightedPick, drawLayerMaterial, respawnVein, nextUnknownCell, equippedLevel)
src/engine/save/schema.ts                   (edit — VEIN_SAVE_KEY / VEIN_SAVE_VERSION, SerializedVeinState, toVeinEnvelope)
src/engine/save/migrate.ts                  (edit — carriedStockFromLegacy: pure sum of coal v21 + steam v22 surviving ids)
src/engine/save/storage.ts                  (edit — loadVeinGame / saveVeinGame / startVeinAutosave; never throws)
src/state/store.ts                          (edit — veinRuntime slice: getVein(), dispatchVein(), autosave; steam + coal slices untouched)
src/ui/App.tsx                              (edit — route every profile to SteamMvpScreen; coal branch dropped from App, MineScreen.tsx kept in codebase)
src/ui/screens/SteamMvpScreen.tsx           (edit — Forest: vein gather rows; Mine: grid + counter + discovered list; Workshop: vein smelt/pickaxe rows; Overview/Power/Tower untouched)
src/ui/components/VeinField.tsx             (new — 400×250 canvas grid, code-drawn Split-stone cells, character walk animation, reduced-motion)
src/ui/components/mine-ore-palettes.json    (new — palette data copied from the designer handoff; designer files untouched)
src/ui/styles.css                           (edit — grid/list/button styles per the frontend-design gate)
tests/unit/vein/content.test.ts             (new — validator rules 1–7, contract table exactness)
tests/unit/vein/engine.test.ts              (new — field generation, determinism, draws, floor, walk targeting, tier gate, smelt, crafts)
tests/unit/mining/vein-save.test.ts         (new — envelope round-trip, legacy carry v21/v22/both/malformed)
tests/smoke/steam-mvp.test.tsx              (edit — routing + one-interaction playability; combat gate stays green)
```

**Structure Decision**: single project, existing four-layer flow (`content/ → engine/ → state/ → ui/`). The mining loop is a sibling of the steam runtime, not a fork of it: same `applyXCommand` pure-transition idiom (`src/engine/steam.ts`), same store-runtime + autosave idiom (`src/state/store.ts`, `save/storage.ts`), same content-validator idiom (`src/content/mining.ts`, `src/content/steam.ts`).

## Technical Approach

### 1. Vein content catalog — `src/content/veins.ts`

One `VeinContent` aggregate, authored exactly per `contracts/content-tables.md`:

- `mixes: VeinMixDef[21]` — `{ id, displayName, weight, density, size, roles: { primary, secondary, inBetween, sporadic } }` (ids/weights verbatim GTNH; Y-range is flavor only and not authored — the grid has no depth axis).
- `materials: VeinMaterialDef[60]` — `{ id, displayName, level }` (ids lowercase GTNH names; levels per vault `Ore Mining Levels.md`).
- `layers` — structure is engine-fixed (contract §3: L1 Primary+Sporadic → L4 Secondary+Sporadic; present-role weight 1, sporadic weight 1/7, repeated material collapses to one entry); only the block budget is authored tuning: `blocksPerLayer = 3 + density` (first guess; validator checks ≥ 10 minable at the lowest reachable band, contract §7 rule 7).
- `gatherSources: GatherSourceDef[]` — `forest-wood` (+1 wood/press) and `forest-flint` (+1 flint/press, first guess), no requirements (FR-009). Wood/flint are gathered ids, not mined materials.
- `smeltRecipes: SmeltDef[]` — `{ ingotId, sources: oreId[] }` for `copperIngot` ← copper/chalcopyrite/malachite and `ironIngot` ← magnetite/brownlimonite/yellowlimonite/bandediron/graniticmineralsand/basalticmineralsand; 1 ore → 1 ingot.
- `directUseExempt: ["coal", "lignite"]` (contract §4b — enforced rule recorded now; no MVP tier consumes them).
- `pickaxes: PickaxeTierDef[3]` — `{ tier, name, gtnhLevelName, level, prerequisiteTier, inputs }`: 1 Flint 01-Copper lvl 1 (flint×5 + wood×2, prereq none), 2 Copper 02-Iron lvl 2 (copperIngot×5 + wood×2, prereq 1), 3 Iron 03-Tin lvl 3 (ironIngot×8 + wood×2, prereq 2). Quantities are first-guess tuning, tunable at implement.
- `tuning` — `identificationThreshold = 10`, `gridCells = 120`, `gridCols = 15`, `guaranteedPerMix = 2`.

`validateVeinContent(content): string[]` runs inline at module load (existing `validateMiningContent` idiom) implementing contract §7 rules 1–7 with named problem strings: table sizes (21/60/3), weights/densities > 0, role ids ∈ materials, levels ∈ 0–4, duplicate ids, tier levels/prereq chain/input ids/quantities, smelt source validity + exemption ⊆ materials, `21 × 2 ≤ 120`, and per-mix minable-block budget ≥ 10 at the lowest reachable tier band.

### 2. Vein engine — `src/engine/vein.ts` (pure)

State: `VeinState` (see `data-model.md`) — `rng`, `cells: VeinCell[120]` (row-major), `stock: Record<string, Decimal>`, `pickaxesOwned: number[]`, `characterCell: number`. No tick slice.

- `createInitialVeinState(nowMs, content)` — fresh RNG (`createRng("vein-" + nowMs)`, engine-state idiom), generated field, zero stock (except carry, applied by the loader), no pickaxes (FR-012: bare hands mine nothing).
- `generateVeinField(rng, content)` — build the 120-entry mix array: 2 entries per mix in catalog order (42 guarantee cells), then 78 `weightedPick` draws over mix weights (total 1520); Fisher–Yates shuffle with the seeded rng; assign row-major. One shuffle pass keeps positions uniform and the draw order deterministic.
- `weightedPick(rng, entries)` — the 025 contract idiom: cumulative weights, strict `>` boundary, last-entry fallback (~8 pure lines; no helper exists in the current codebase).
- `applyVeinCommand(state, command, content)` — one pure transition (`{ state, blockReason }`), ordered concern folding, the `applySteamCommand` idiom:
  - `gather { sourceId }` — gate-free add to stock (FR-009).
  - `discover {}` — `nextUnknownCell(cells, characterCell, equippedLevel)`: row-major scan from index 0; the character's own cell is skipped only when it is unknown and fully tier-blocked (all current-layer materials above equipped level); first other unknown cell becomes the new `characterCell` (walk is engine-instant; the UI animates). No unknown cell → `blockReason: "exhausted"` (FR-005/FR-007, edge case X=120).
  - `mineBlock {}` — mines the occupied cell. Unknown cell: draw material by current-layer role weights (repeated material collapses; sporadic ×1/7); level gate — material level > equipped level (equipped 0 = bare hands) → nothing yielded, no block consumed, `blockReason: "tool-gap"`; success → stock +1 Decimal, layer remainder −1 (Decimal), discovery progress +1; progress reaching 10 → cell `identified: true` (row appended — derived, FR-006). Identified cell at the character → same block break without progress. Layer remainder 0 → descend; after L4 → vein depleted: `respawnVein` + cell reset to unknown (FR-007).
  - `mineVein { cellIndex }` — same block break on a discovered row regardless of character position (FR-006); no discovery progress; depletion identical.
  - `smelt { oreId }` — ingot derived from the smelt table (ore not a listed source → `blockReason: "invalid-command"` defensively; UI rows only expose contract ores); consume 1 ore, produce 1 ingot; exempt ids (coal/lignite) are not smelt inputs and are rejected here by table lookup (FR-010).
  - `craftPickaxe { tier }` — one-time (owned → blocked), prerequisite tier owned → `blockReason: "locked"` with the missing-tier reason, inputs check → `missing-input`; consume, append tier to `pickaxesOwned`. Equipped = derived `max(pickaxesOwned)` (FR-011, no stored equipped field).
- `respawnVein(cells, cellIndex, rng, content)` — count living instances of the depleted mix across all 120 cells (unknown cells count — identity hidden but present); count ≤ 2 → same mix respawns (persistent min-2 floor); else `weightedPick` lottery. New mix, fresh layers/remainders, unknown state, same cell (contract §5, default 5 modified).
- `equippedLevel(state)` / row-minability helper — used by `nextUnknownCell` and the UI's blocked-row reason (edge case: fully unmineable discovered vein).

No combat vocabulary anywhere (Constitution VI).

### 3. Save envelope + carry-over

- `schema.ts`: `VEIN_SAVE_KEY = "infinity-tower/vein-save"`, `VEIN_SAVE_VERSION = 1` — the new envelope starts its own version chain (legacy carry-over is a loader step, not a version migration of this envelope). `SerializedVeinState` + `toVeinEnvelope`; coal `SAVE_KEY` v21 and steam `STEAM_SAVE_KEY` v22 constants/shapes untouched.
- `migrate.ts`: `carriedStockFromLegacy(coalRaw, steamRaw, content)` — pure lenient sum: parse coal `mine.inventory` and steam `inventory` when both envelopes parse, keep only surviving ids (coal/iron/copper/gold from v21; wood/copper/tin/iron/coal/gold from v22), add across both (worker decision 7); any parse failure → that source contributes zero; legacy envelopes are never rewritten (contract §3).
- `storage.ts`: `loadVeinGame(nowMs, content)` — read `VEIN_SAVE_KEY`; absent → `createInitialVeinState` + field generation + `carriedStockFromLegacy` applied to the stock; present → deserialize (strict per-field, contract §5 test 5 round-trip); malformed/unknown-version → fresh start with one `console.warn`, never throws (Constitution V). `saveVeinGame` / `startVeinAutosave` mirror the steam functions; no export/import UI for the vein envelope in MVP scope beyond what the shell settings already expose (steam export stays for the frozen mock — vein export/import is a `ponytail:` candidate only if the owner asks).

### 4. Store + routing

- `store.ts`: third runtime slice following `steamRuntime` verbatim — `veinRuntime { state, storageProblem }`, `getVein()`, `dispatchVein(command)` (save-after-command, no tick — the mining loop has no passive production), `start()` gains the vein autosave registration. Coal `state`/`dispatch` and the steam slice keep working untouched (FR-014).
- `App.tsx`: delete the `cohort === "steam"` branch inversion — always render `<SteamMvpScreen />` (worker decision 6). The coal top-bar/`MineScreen` JSX leaves App; `MineScreen.tsx` and the coal engine stay in the codebase as the dormant mock. App's coal `store.start()`/tick effects stay as-is (coal envelope behavior unchanged).

### 5. Steam shell rework — `SteamMvpScreen.tsx` + `VeinField.tsx`

- **Forest tab**: the steam `gather-forest-wood` row is replaced by the mining-loop gather rows (Cut wood, Gather flint) dispatching `dispatchVein({ kind: "gather", … })`; Cut wood keeps calling `forestSceneRef.fell()`; `ForestScene` itself untouched (FR-009, worker decision 5 — steam inventory is no longer refilled).
- **Mine tab**: new panel content — counter "discovered veins: X of max (120)" (X = derived identified-cell count), "Discover a new vein" button, "Mine block" button (mines the occupied cell), `<VeinField />`, and the discovered list (row per identified cell: "<Mix display name> vein" + mine button; blocked rows show the tool-gap reason). Layout/chrome is decided by the `/frontend-design` gate against the frozen mockups.
- **Workshop tab**: mining-loop rows — smelt rows (per contract ore → ingot) and the three one-time pickaxe rows with owned/crafted state and prerequisite denials (existing denial idiom); legacy steam recipe rows no longer render (their state stays frozen in v22, FR-010/FR-014).
- **Overview/Power/Tower tabs**: untouched frozen steam mocks reading `steamRuntime` (FR-014). Header wallet tokens: mine/forest/workshop surfaces read `veinRuntime.stock`; token choice is a frontend-design-gate decision.
- **`VeinField.tsx`**: Canvas 2D, 400×250 logical, 15×8 grid of 25×25 cells at the approved `[0,25,375,200]` region, slate rock outside; code-drawn Split-stone cell art from `mine-ore-palettes.json` (copied from the designer handoff into the repo; designer files at `sabrefish/designs/` are reference-only and untouched); visually distinct unknown/current/identified states; character marker with a staircase walk interpolation (rAF, ~duration per cell) and `prefers-reduced-motion` instant placement; keyboard-operable buttons outside the canvas (no free cell selection, FR-018); mined-state pixel-pickaxe overlay colors per contract §6.

## Design Decisions

- **D1 · Module placement.** Vein loop = one content module + one engine module + one store slice + one save envelope, mirroring the steam triple (`content/steam.ts`, `engine/steam.ts`, `save/storage.ts` steam functions) instead of inventing new seams. The stale CLAUDE.md `engine/mining/resolver.ts` stage registry does not exist in the current codebase; the live precedent for "pure transition + registry-style commands" is `applySteamCommand`.
- **D2 · Envelope naming.** `VEIN_SAVE_KEY = "infinity-tower/vein-save"`, `VEIN_SAVE_VERSION = 1`. A fresh version chain avoids fake forward-migrations from unrelated legacy versions; the carry-over lives in the loader (one-time), exactly as `resumeSteamSave` reads v21 today.
- **D3 · Derived, not stored, UI aggregates.** Discovered list, counter X, and equipped tier are pure derivations of cell state / owned tiers — no duplicate stored copies to drift (worker decision 2's row lifecycle falls out: row exists iff cell identified).
- **D4 · Walk is engine-instant, animation is UI-local.** `discover` moves `characterCell` in one pure step; `VeinField` interpolates the staircase animation from the previous cell. No walk-path or mid-walk state in the save; reduced-motion just skips interpolation. Reload mid-animation lands on the target — harmless (the walk is flavor).
- **D5 · Guarantee-cell placement via one shuffle.** 42 fixed (2/mix) + 78 lottery entries, one Fisher–Yates shuffle with the seeded rng: uniform positions, deterministic, no per-cell feasibility bookkeeping.
- **D6 · Blocked draws consume no block.** A tier-blocked draw yields nothing, consumes no remainder, advances no progress (spec edge cases: "the vein does not deplete while blocked", "blocked attempts never count"); the rng still advances so the draw sequence stays deterministic.
- **D7 · Role collapse rule.** Within a layer draw, a material repeated across roles collapses to one entry with weight 1 (contract §3 — "weights never double-count the same material"); sporadic keeps its 1/7 weight when distinct.
- **D8 · Discover skip targets "first unknown in scan order".** Per contract §5 the scan always restarts from the top-left; the character's own cell is skipped only when unknown-and-tier-blocked, so a fresh bare-hands player walks forward while an unblocked standing cell means "stay put". After a tier-up the scan naturally revisits earlier skipped cells — no cell is ever stranded (worker decision 3).
- **D9 · Smelt command is ore-keyed.** `{ smelt, oreId }` derives the ingot from the source table — one command covers both ingots and makes "not a listed source" a table miss (`invalid-command`), with no per-ingot command variants.
- **D10 · No station/build gating in the mining loop.** Workshop rows gate on materials + the pickaxe prerequisite chain only; the Workshop tab is the station. The furnace-build idiom belongs to the frozen steam economy (FR-014) — inventing a parallel build chain violates ponytail. `ponytail:` — add a build chain if the owner wants furnace construction later.
- **D11 · BlockReason union += `"tool-gap" | "exhausted"`.** Two new members on the existing shared union (steam UI unaffected — it maps only the members it emits): visible reasons for the tier gate (FR-008) and the X=120 / no-unknown discover block (FR-005 edge case). Human wording is a frontend-design-gate decision.
- **D12 · Palette data copied in, not referenced.** `mine-ore-palettes.json` is copied from the designer handoff into `src/ui/components/` and imported (Vite JSON import); materials missing a palette key fall back to the neutral `#77756A` idiom. Designer files stay untouched (reference-only, per the handoff).
- **D13 · Coal runtime untouched, including background ticking.** `loadGame`, coal autosave, and App's coal rAF tick keep running as-is — the dormant control room's envelope behavior must not change (FR-014), so "not routed" means JSX only.
- **D14 · First-guess tuning frozen in content.** flint/wood per press (1/1), layer budget `3 + density`, recipe quantities (flint×5, copperIngot×5, ironIngot×8, wood×2), 1:1 smelt — authored in `veinContent.tuning`/recipes; retuning is a content edit, never an engine edit (contract: structure fixed, numbers tunable).

## Requirements → Module Mapping

| FR | Where it lands |
|---|---|
| FR-001 grid render | `VeinField.tsx` (canvas, 400×250, `[0,25,375,200]`), `mine-ore-palettes.json`, Mine-tab panel in `SteamMvpScreen.tsx` |
| FR-002 21 mixes / 60 materials / validator | `src/content/veins.ts` + `validateVeinContent` (contract §7), `tests/unit/vein/content.test.ts` |
| FR-003 generation + determinism | `engine/vein.ts` `generateVeinField`/`weightedPick`, seeded `RngState` in `VeinState`; `tests/unit/vein/engine.test.ts` (100-seed assertion) |
| FR-004 4 layers + role weights | `veins.ts` layer structure constants + `engine/vein.ts` `drawLayerMaterial` (collapse + 1/7 sporadic, D6/D7) |
| FR-005 discover-walk flow | `engine/vein.ts` `nextUnknownCell` (D8), `VeinField.tsx` walk animation, Mine-tab counter/button |
| FR-006 identification + discovered list | `VeinState` cell `discoveredProgress`/`identified`, derived list rows + `mineVein` command |
| FR-007 depletion → row removal + respawn | `engine/vein.ts` depletion path in `applyVeinCommand` + `respawnVein`; rows derived (D3) |
| FR-008 tier gating | `engine/vein.ts` level check vs `equippedLevel`, `BlockReason "tool-gap"` (D11) |
| FR-009 flint button | `veins.ts` `gatherSources`, Forest tab rows in `SteamMvpScreen.tsx` (DispatchVein), `ForestScene` untouched |
| FR-010 smelting + pickaxe recipes | `veins.ts` smelt/tier tables, `engine/vein.ts` `smelt`/`craftPickaxe`, Workshop tab rows |
| FR-011 owned/equipped permanence | `VeinState.pickaxesOwned`, derived equipped (D3), Mine-tab tool-state display |
| FR-012 fresh start bare hands | `createInitialVeinState` (no pickaxes, zero stock), gate in `mineBlock` (equipped 0 → `locked`) |
| FR-013 no selling / stockpile only | stock-only economy — no market code anywhere; content has no price fields |
| FR-014 mocks untouched + routing | `App.tsx` (single route), `MineScreen.tsx` kept unrouted, steam slice + Overview/Power/Tower unchanged |
| FR-015 save envelope + carry | `schema.ts` (key/v1), `migrate.ts` `carriedStockFromLegacy`, `storage.ts` `loadVeinGame`, `store.ts` slice; `tests/unit/mining/vein-save.test.ts` |
| FR-016 Decimal | `VeinState.stock` + remainders via `lib/decimal.ts`; native only for bounded counters |
| FR-017 pure engine seam | `engine/vein.ts` single `applyVeinCommand`; content-only additions (no engine fork) |
| FR-018 keyboard/reduced-motion/viewport | Mine-tab buttons outside canvas, `VeinField` reduced-motion path, existing viewport scaling |
| FR-019 frontend-design gate | recorded in Constitution Check + tasks step (implement precondition) |
| FR-020 no combat | no combat vocabulary in new code; `tests/smoke` regex gate stays green |

## Complexity Tracking

No violations to justify — see Constitution Check. The deliberate complexity is the content
validator (contract-mandated rejection) and the one pure command reducer; everything else is
data, derivation, and reuse of the steam idioms.