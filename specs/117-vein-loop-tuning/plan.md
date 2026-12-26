# Implementation Plan: Vein Loop Tuning (117)

**Branch**: `HOT5/117-vein-loop-tuning` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Three engine/content/placement changes fix the owner's dead-end compound without touching a
single UI file. (1) **Discover always moves** (FR-001): the discover scan skips the cell the
miner stands on, so every discover walks somewhere different or reports `exhausted` honestly —
the silent no-op branch in `applyVeinCommand` is deleted. (2) **Primary-role reachability**
(FR-002): the discover scan only walks to cells whose primary ore is minable at the equipped
tier (and whose current layer still offers a minable draw), collapsing the 97–143-click
sporadic-only grind to ≤ ~17 expected clicks (SC-001); the extraction-side `cellMinable`
semantics stay verbatim for the row mine buttons. (3) **GTNH-quantity fill + equal-share
lattice** (FR-003/FR-004): each mix authors its GTNH `size` (16/24/32), the per-layer budget
becomes the generic formula `ceil(size/8) + density` (replacing the `blocksPerLayerBase = 3`
placeholder, which is removed), and the initial field becomes the deterministic residue lattice
— the mix at content index m owns the cells ≡ m (mod 21), consuming no randomness. The vein
save envelope bumps to v2 with a forward migration (field regenerated from the lattice, stock /
pickaxes / rng carried, `characterCell` reset). 116's visual contract is frozen: `SteamMvpScreen`,
`VeinField`, and styles are untouched; residual UI-honesty items are recorded as follow-ups.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18 · Vite · no new dependencies (ponytail
rung 4 — nothing here needs one)

**Determinism**: placement becomes formula-deterministic (zero randomness); extraction draws and
the respawn lottery keep the seeded `RngState` (`src/engine/rng.ts`, Constitution IV — the RNG is
still threaded through state, only placement stops consuming it). No `Math.random()` /
`Date.now()` under the engine.

**Storage**: `localStorage` key `infinity-tower/vein-save`, `VEIN_SAVE_VERSION` 1 → **2**;
serialized shape unchanged; coal v21 / steam v22 envelopes untouched.

**Testing**: Vitest, CI-only per owner policy — the suite is never run locally; local gates are
`npm run typecheck` + `npm run lint`. Targeted engine sims (throwaway vitest files, deleted
before commit) are allowed for verification, per the research precedent. npm only, never pnpm.

**Constraints**: no code comments anywhere (owner rule); engine/content/placement only (FR-009);
`/frontend-design` gate **N/A** — no visual/interactive surface changes in this feature.

**Scale/Scope**: 21 mixes gain one data field; one engine module's field generation + discover
scan change; one save version bump + one pure migration; four existing test files updated plus
contract tests. No new modules, no new runtime slices.

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven Development | ✅ spec.md final → this plan → tasks → implement; scope settled by the coordinator. |
| II. Data-Driven Content | ✅ `size` is one authored field per mix; the fill formula and the lattice formula are generic over the content table — adding a mix or retuning a size is a data entry, never an engine edit (FR-010). |
| III. Decimal Everywhere | ✅ per-layer remainders stay `Decimal` via `src/lib/decimal.ts`; the new budget formula produces the initial Decimal amount; bounded counters (size, level, progress) stay native. |
| IV. Deterministic Engine | ✅ placement is pure formula (no rng); draws/lottery keep the seeded rng; `generateVeinField` becomes rng-free — `Math.random()` stays banned under the engine. |
| V. Save Versioning | ✅ `VEIN_SAVE_VERSION` 1→2 with a forward-only v1→v2 migration (contracts/save-migration.md); `loadVeinGame` never throws to the UI — malformed/unknown starts fresh with one console warning. |
| VI. No Combat | ✅ no combat vocabulary added; the smoke combat-regex gate stays green. |
| VII. Player-Respecting Design | ✅ objectives stay visible; the dead Discover button (the owner's complaint) is removed; stalled veins are announced-free but persistent (tier 2 resumes). |
| X. Ponytail Minimalism | ✅ no new modules; the fix reuses `cellMinable`, `freshCell`, the existing save-parse helpers; the lattice is one modulo expression; the fill is one arithmetic helper; `blocksPerLayerBase` is deleted rather than kept "just in case". |
| XI. Composable Resolution / No Combat | ✅ `applyVeinCommand` stays the single pure transition; the resolver is not forked. |
| XII. Frontend-Design Gate | ✅ **N/A for this feature** — zero UI files touched (FR-009); the follow-up UI spec that adds honest announcement/progress text must run the gate. |
| XIII. Power Is Allocated | ✅ n/a — the mining loop has no power economy. |

No gate violations → Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/117-vein-loop-tuning/
├── spec.md                        (final)
├── research.md                    (specify-step research R1–R4 — unchanged, binding evidence)
├── plan.md                        (this file)
├── data-model.md                  (Phase 1 — entity changes, formulas, invariants)
├── quickstart.md                  (Phase 1 — validation guide)
├── contracts/
│   └── save-migration.md          (binding — v1→v2 transform, loader behavior, 5-item CI contract)
├── checklists/requirements.md
└── tasks.md                       (tasks step — NOT created here)
```

### Source Code (repository root)

```text
src/content/veins.ts               (edit — VeinMixDef += size; VeinTuning − blocksPerLayerBase;
                                    new generic layerBlockBudget(mix) helper; validator rules updated)
src/engine/vein.ts                 (edit — generateVeinField → lattice formula (rng-free);
                                    freshCell budget via layerBlockBudget; nextUnknownCell gains
                                    skip-index + primary-role reachability; discover no-op branch deleted;
                                    createInitialVeinState seeds rng directly)
src/engine/save/schema.ts          (edit — VEIN_SAVE_VERSION = 2; deserializeVein stays strict v2)
src/engine/save/migrate.ts         (edit — new pure migrateVeinV1ToV2 per contracts/save-migration.md)
src/engine/save/storage.ts         (edit — loadVeinGame dispatches version 1 → migration, 2 → deserialize)
src/engine/model.ts                (no change — VeinState/VeinCell shapes are unchanged)
tests/unit/vein/engine.test.ts     (edit — lattice field assertions, always-move discover, primary
                                    reachability, click economy, stall parking, budget formula in mkCell)
tests/unit/vein/content.test.ts    (edit — size authoring, validator rule changes, tuning shape)
tests/unit/mining/vein-save.test.ts (edit — v1→v2 migration per contract §5; v2 round-trip)
tests/smoke/steam-mvp.test.tsx     (verify only — the discover/mine loop test must stay green as-is)
```

Untouched by design: `src/ui/**` entirely (FR-009), coal and steam save envelopes, `store.ts`
(veinRuntime needs no change), `rng.ts`.

**Structure Decision**: single project, four-layer flow (`content/ → engine/ → state/ → ui/`).
All changes live in `content/` and `engine/`; nothing in `state/` or `ui/` moves.

## Technical Approach

### 1. Content — `src/content/veins.ts`

- `VeinMixDef` gains `size: number` — the GTNH Size column, authored per mix (research R2.3
  table: Coal/Lignite/Magnetite/Gold 32; Iron/Cassiterite/Copper/Salts/Redstone/CopperTin/
  MineralSand/GarnetTin/Dolomite 24; Soapstone/Diamond/Apatite/Lapis/Manganese/OilSand/
  KaoliniteZeolite/Mica 16). Weights, densities and roles stay verbatim (FR-005).
- New exported one-liner `layerBlockBudget(mix: VeinMixDef): number` =
  `Math.ceil(mix.size / 8) + mix.density` — the single generic home of the fill formula, used
  by the engine's `freshCell` and the validator, so the formula exists exactly once (FR-004/FR-010).
- `VeinTuning`: **`blocksPerLayerBase` is removed** (plan decision — disposition was left open by
  FR-004; keeping a dead field violates ponytail rung 1). `guaranteedPerMix` stays: it is now the
  respawn floor only. `identificationThreshold`, `gridCells`, `gridCols` unchanged (FR-007).
- Validator rule updates in `validateVeinContent`:
  - `size` must be a positive integer (replaces nothing — new check inside the per-mix loop).
  - The old rule-7 "minable budget at the lowest reachable band ≥ threshold" check is replaced
    by: `layerBlockBudget(mix) ≥ 3` (equivalently total ≥ 12 = threshold + 2, FR-006; the R2.4
    identification-safety proof needs integer budgets ≥ 3 — the 2.5 loss edge is impossible).
  - The initial-field feasibility rule `mixes × guaranteedPerMix ≤ gridCells` is replaced by the
    lattice-share guard `floor(gridCells / mixes.length) ≥ guaranteedPerMix` (min lattice share
    5 ≥ 2 — the respawn floor stays feasible; research R3.3).
  - The "unmineable at every tier" rule stays (Redstone passes via cinnabar).

### 2. Engine — `src/engine/vein.ts` (pure, no fork)

- **Field generation → lattice** (FR-003): `generateVeinField(content): VeinCell[]` — signature
  drops `rng`/`RollResult` (plan decision: an rng parameter that provably consumes nothing is a
  lie at the type level). Cell index `i` is owned by `content.mixes[i % mixes.length]`;
  `freshCell` for each. Every index owned exactly once; shares 6/5 (120 = 21×5 + 15); no
  edge-adjacent same-mix pairs (step 21 = +1 row / +6 cols); identical layout for every seed.
- `createInitialVeinState` keeps seeding `createRng("vein-" + nowMs)` for state.rng directly —
  placement consumes nothing, so the carried stream starts at counter 0 and feeds the first
  extraction draw / lottery (research R3.3 — Constitution IV stays threaded).
- **Discover always moves** (FR-001): `nextUnknownCell(cells, equipped, content, skipIndex)` —
  fourth parameter is the occupied cell; the row-major scan skips `identified`, non-walkable, and
  `skipIndex` cells. `applyVeinCommand` discover becomes: null → `blockReason: "exhausted"`
  (no movement); else set `characterCell = target` — the `target === characterCell` silent no-op
  branch (vein.ts:226) is deleted. Tier 0: `cellMinable` already returns false at equipped ≤ 0 →
  scan finds nothing → honest exhaustion (scenario 3). UI does not call `nextUnknownCell`
  (verified — only `cellMinable`/`equippedLevel` are imported by `SteamMvpScreen`), so the
  signature change touches tests only.
- **Primary-role reachability** (FR-002): inside `nextUnknownCell`, a cell is walkable iff
  `cellMinable(cell, equipped, content)` (unchanged any-role current-layer check, also keeps the
  tier ≥ 1 floor) **and** `levelOf(content, mix.roles.primary) ≤ equipped`. One extra line in the
  scan; `cellMinable` itself is not touched — extraction gating and the row mine buttons keep the
  shipped any-role semantics verbatim (FR-002 second sentence).
- **Identification semantics unchanged** (FR-007 + R2.4): the 10-success threshold, the descend
  branch that keeps `identified`, and the depletion → respawn path are untouched — the proof shows
  identification always precedes depletion for integer per-layer budgets ≥ 3, so no code change
  is needed there.
- `respawnVein`, `weightedPick`, `drawLayerMaterial`, `layerDrawEntries`, `breakBlock`, smelt /
  craft / gather: **unchanged** (FR-005 lottery keeps the weights; min-2 floor preserved).

### 3. Save — v1 → v2 (contracts/save-migration.md)

- `schema.ts`: `VEIN_SAVE_VERSION = 2`. `SerializedVeinState` shape unchanged; `deserializeVein`
  stays strict — it keeps rejecting `version !== VEIN_SAVE_VERSION`, so a v1 envelope routed to it
  would throw and start fresh; the loader dispatch below prevents that.
- `migrate.ts`: new pure `migrateVeinV1ToV2(raw: unknown, content: VeinContent): VeinState` —
  lenient-parse `stock` (via the existing `parseDecimalMap`), `pickaxesOwned` and `rng` (via
  `parseRng`); regenerate `cells = generateVeinField(content)` (new budgets, lattice layout);
  `characterCell: 0`; `version: 2`. Any malformed slice throws → the loader treats it as fresh
  (contract §4). The 115 legacy carry-over does **not** re-fire here (contract §3 — the migrating
  save already owns its stockpile).
- `storage.ts`: `loadVeinGame` dispatches on the parsed envelope's `version` — `1` →
  `migrateVeinV1ToV2`, `2` → `deserializeVein`, anything else / unparseable → fresh state with
  exactly one `console.warn`, never throws (existing catch structure stays).

### 4. UI — untouched (FR-009)

No `src/ui/` file changes. Consequences to record for the implement step (do **not** "fix" in
this feature): after the reachability rule, `fieldExhausted` (all 120 identified) can diverge
from the engine's exhausted answer while Redstone cells stay unidentified, so the frozen
announcement text can still say "You walk toward an unknown cell." on a tier-0/exhausted click —
documented residual, owned by the follow-up UI spec that runs `/frontend-design`. The smoke loop
test keeps passing unmodified (discover/mine-block cycle identifies within its 200-round budget).

## Design Decisions

- **D1 · Reachability lives in the scan, not in `cellMinable`.** The primary rule changes *where
  discover walks*, not *what the rows let you mine*; folding it into `cellMinable` would silently
  change the row-button gating and the smoke test's own reachability probe. Two predicates with
  two jobs beat one overloaded one.
- **D2 · `skipIndex` as a required parameter.** Discover's "never the current cell" is unconditional
  (FR-001), so the occupied index is part of the scan contract, not an optional filter — one
  parameter, no default, no second call site to forget.
- **D3 · `generateVeinField(content)` drops the rng.** Placement provably consumes no randomness
  (FR-003); an rng in the signature would invite a future reader to "use" it. Callers that need an
  rng (createInitialVeinState, respawn, draws) already hold one in state.
- **D4 · `blocksPerLayerBase` is removed, not repurposed.** FR-004 left the disposition open; the
  field has exactly one reader (the budget formula) which becomes `layerBlockBudget`, so the
  residual field would be dead data. `guaranteedPerMix` survives as the respawn floor.
- **D5 · The fill formula lives in `content/veins.ts` as one exported helper.** Both the engine
  (`freshCell`) and the validator need it; putting it in the content module keeps the formula
  data-side (Constitution II — retuning is a data entry) and makes the duplication impossible.
- **D6 · Migration dispatch sits in the loader.** `migrate.ts` owns the pure transform (testable
  standalone, contract §5), `storage.ts` owns the version routing (it already owns the
  lenient-load catch); `schema.ts` stays strict. Wiring a version switch into `deserializeVein`
  would mix strict deserialize with lenient migrate in one function.
- **D7 · Identification code is untouched.** R2.4 proves the loss edge needs a per-layer budget of
  2.5 — impossible once the validator enforces integer budgets ≥ 3. No speculative guard.

## Requirements → Module Mapping

| FR | Where it lands |
|---|---|
| FR-001 always-move discover | `vein.ts` `nextUnknownCell(…, skipIndex)` + deleted no-op branch; `tests/unit/vein/engine.test.ts` |
| FR-002 primary-role reachability | `vein.ts` scan predicate (primary level ≤ equipped, reusing `cellMinable`); tier-ladder tests (14/19/20 mixes, Redstone inert) |
| FR-003 lattice placement | `vein.ts` `generateVeinField(content)` residue formula; share/no-clump/identical-layout tests |
| FR-004 GTNH size + fill formula | `veins.ts` `size` field + `layerBlockBudget`; `vein.ts` `freshCell`; budget table test (12–44, GTNH order) |
| FR-005 verbatim table + lottery | no edit (weights/densities/roles untouched; `respawnVein` unchanged) — exactness test re-run |
| FR-006 identification safety | validator per-layer ≥ 3 rule; full-field simulation scenario (SC-004) |
| FR-007 preserved constants | threshold/grid/min-2 untouched — regression assertions |
| FR-008 save v1→v2 | `schema.ts` version 2, `migrate.ts` `migrateVeinV1ToV2`, `storage.ts` dispatch; contract §5 tests |
| FR-009 frozen UI contract | zero `src/ui/` edits; residual items recorded (§4 above + spec follow-ups) |
| FR-010 data-driven fill | size is data, formula is one generic helper — adding a mix touches data only |

## Complexity Tracking

No violations to justify — see Constitution Check. The deliberate surface is one scan predicate,
one modulo formula, one arithmetic helper, and one pure migration; everything else is deletion or
data.