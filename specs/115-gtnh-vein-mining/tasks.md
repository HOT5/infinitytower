# Tasks: GTNH Vein Mining Rewrite (115)

**Input**: Design documents from `/specs/115-gtnh-vein-mining/` — spec.md (binding owner answers), plan.md (D1–D14), data-model.md, contracts/content-tables.md, contracts/save-migration.md, research.md, quickstart.md.

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅.

**Tests**: INCLUDED (TDD-friendly) — new `tests/unit/vein/content.test.ts`, `tests/unit/vein/engine.test.ts`, `tests/unit/mining/vein-save.test.ts` plus an edit to `tests/smoke/steam-mvp.test.tsx`. **Tests run in CI only (owner policy)** — local gates are `npm run typecheck` + `npm run lint`; never run the full suite locally. npm only — never pnpm.

**Slice shape (recorded ceiling)**: the mining loop lands as a **third runtime slice mirroring the steam triple** — `src/content/veins.ts` + `src/engine/vein.ts` + the steam functions in `src/engine/save/storage.ts` — reusing the `applySteamCommand` pure-transition idiom and the `steamRuntime` store idiom verbatim (plan D1). **CLAUDE.md is stale**: do NOT follow its `engine/mining/resolver.ts` stage-registry references — that seam does not exist in the current codebase; the live precedent is `applySteamCommand` (`src/engine/steam.ts`).

**Global rules for every task**: no code comments anywhere (owner rule); no combat vocabulary — the word **"floor" is banned in UI text** (the coal smoke combat-regex gate in `tests/smoke/app.test.tsx` matches `\bfloor\b` in rendered output) — the min-2 floor vocabulary stays engine-internal only; all unbounded quantities are `Decimal` via `src/lib/decimal.ts`, bounded counters (progress 0–10, layer index, cell index, tier numbers) stay native numbers (FR-016); mock screens (Power/Tower/Overview tabs, coal control room) stay untouched (owner Q1, FR-014).

**Frontend-design gate (Constitution XII / FR-019)**: `/frontend-design` MUST be invoked and cleared BEFORE any UI edit — every task touching `src/ui/` notes this explicitly.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5 from spec.md)

## User Story → Phase Mapping

| Story | Delivered by |
|---|---|
| US1 — Forest flint gathering (P1) | Phase 5 |
| US2 — Smelting + tiered pickaxe crafting (P1) | Phase 6 |
| US3 — Discover-walk + discovered-list extraction (P1) | Phase 3 (walk targeting) + Phase 7 |
| US4 — Vein universe: generation, min-2 rule, determinism (P2) | Phase 2 (data) + Phase 3 (engine + tests) |
| US5 — Unified shell routing + save carry-over (P2) | Phase 4 |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: workspace readiness and the one borrowed data file. No new dependencies (plan Technical Context — ponytail rung 4).

- [X] T001 Verify branch `HOT5/115-gtnh-vein-mining` is checked out at or ahead of the tasks commit; run `npm install` if `node_modules` is missing (npm only, never pnpm). Confirm `npm run typecheck` is green on the untouched tree before any edit.
- [X] T002 [P] Copy the designer's palette handoff `mine-ore-palettes.json` into `src/ui/components/mine-ore-palettes.json` verbatim (Vite JSON import; `material:<Id>` / `mix:<Id>` keys, neutral missing-role tone `#77756A`). Designer files at `C:/Users/danii/orca/workspaces/infinitytower/sabrefish/designs/` are reference-only and stay untouched (plan D12).

---

## Phase 2: Vein Content Catalog + Engine State Types (Foundational)

**Purpose**: the declarative universe (21 mixes, 60 materials, smelt tables, 3-tier ladder) and the state/command contract types. Serves US1–US4; nothing is routable or playable yet.

- [X] T003 Create `src/content/veins.ts`: content types (`VeinMixDef`, `VeinMaterialDef`, `GatherSourceDef`, `SmeltDef`, `PickaxeTierDef`, `VeinTuning`, `VeinContent`) and the authored `veinContent` catalog exactly per `contracts/content-tables.md` — §1 mixes (21, ids/weights/densities verbatim, total weight 1520; `yRange`/`size` not authored — flavor only), §2 materials (60 with GTNH mining levels), §3 layer structure constants (`blocksPerLayerBase = 3` → budget `3 + density`, first-guess tuning), §4a smelt sources (`copperIngot` ← copper/chalcopyrite/malachite; `ironIngot` ← magnetite/brownlimonite/yellowlimonite/bandediron/graniticmineralsand/basalticmineralsand; 1 ore → 1 ingot), §4b `directUseExempt = ["coal", "lignite"]`, §4c pickaxes (exactly 3 tiers, levels 1/2/3, prereq chain null/1/2, inputs flint×5+wood×2 / copperIngot×5+wood×2 / ironIngot×8+wood×2), Forest gather sources (`forest-wood`, `forest-flint`, gain `d(1)` each, requirement always empty), and tuning per data-model.md `VeinTuning` (`identificationThreshold: 10`, `gridCells: 120`, `gridCols: 15`, `guaranteedPerMix: 2`, `blocksPerLayerBase: 3`). Field constraints cite data-model.md: `VeinMixDef.weight` and `VeinMixDef.density` (number > 0, data-model.md §VeinMixDef), `VeinMaterialDef.level` (0–4, data-model.md §VeinMaterialDef), `PickaxeTierDef.tier/level/prerequisiteTier/inputs` (exactly 3 tiers, data-model.md §PickaxeTierDef). Plus `validateVeinContent(content): string[]` running inline at module load (existing `validateMiningContent` idiom in `src/content/mining.ts`) implementing contract §7 rules 1–7 with named problem strings, including the constant-time `21 × 2 ≤ 120` feasibility check and the per-mix minable-block budget ≥ 10 at the lowest reachable tier band. No tiers 4–9 anywhere; no price fields (FR-013 no-selling policy).
- [X] T004 [P] Create `tests/unit/vein/content.test.ts` (red-first against T003's contract): default catalog validates to `[]` and matches the contract tables exactly (21 mixes / 60 materials / 3 tiers / smelt source lists / exemption list — quickstart Scenario 1, US4 scenario 4); each of the 7 contract §7 validator rules rejects a mutated fixture with its named problem string (wrong table sizes, weight ≤ 0, role id not in materials, level outside 0–4, duplicate ids, broken prereq chain, unknown recipe input, empty smelt sources, exemption id outside materials, `21 × 2 > 120` fixture, minable budget < 10 fixture).
- [X] T005 [P] Update `src/content/index.ts` to re-export `veinContent` and `type VeinContent` beside the mining and steam content.
- [X] T006 Update `src/engine/model.ts` with the runtime contract types per data-model.md §Runtime state: `VeinState` (`version`, `rng: RngState`, `cells: VeinCell[]` — exactly 120 row-major, `stock: Record<string, Decimal>`, `pickaxesOwned: number[]` ascending, `characterCell` 0–119 moved only by discover — data-model.md §VeinState), `VeinCell` (`mixId`, `layerIndex` 0–3, `remainders: Decimal[4]` budget `3 + density`, `discoveredProgress` 0–10 successful blocks only, `identified` boolean — data-model.md §VeinCell), the `VeinCommand` union (`gather` / `discover` / `mineBlock` / `mineVein` / `smelt` / `craftPickaxe` — data-model.md §Commands), and the command result `{ state; blockReason }`. Extend the existing `BlockReason` union with exactly two members: `"tool-gap"` (material above equipped level / no pickaxe) and `"exhausted"` (no unknown cell to discover) — plan D11; steam UI maps only the members it emits, so the steam slice is unaffected. No stored discovered list, no stored equipped tier, no `lastTick` (plan D3 — all derived). No code comments.

**Checkpoint**: catalog loads and validates; contract mutation fixtures fail with named problems; engine types compile; steam and coal slices untouched (`npm run typecheck` + `npm run lint` green).

---

## Phase 3: Vein Engine — Generation, Layers, Floor, Walk Targeting (Foundational; delivers US4 engine spine)

**Purpose**: the pure engine core behind tests — no commands, no UI. Serves US4 (universe rules) and provides the targeting helper US3 consumes. **Ceiling note**: this module is a sibling of `src/engine/steam.ts`, not a fork of it; the stale CLAUDE.md `resolver.ts` references do not apply (plan D1).

- [X] T007 Create `src/engine/vein.ts` — pure functions only (no command reducer yet; `applyVeinCommand` lands in Phase 5): `createInitialVeinState(nowMs, content)` — fresh RNG via the engine-state seed idiom (`createRng("vein-" + nowMs)`), generated field, zero stock (carry-over applied by the loader, Phase 4), empty `pickaxesOwned` (FR-012: bare hands mine nothing); `generateVeinField(rng, content)` — 2 entries per mix in catalog order (42 guarantee cells) + 78 `weightedPick` draws over mix weights (total 1520), one Fisher–Yates shuffle with the seeded rng, assigned row-major (plan D5); `weightedPick(rng, entries)` — the 025 contract idiom (cumulative weights, strict `>` boundary, last-entry fallback); `drawLayerMaterial` — current-layer role draw per contract §3 (present roles weight 1, sporadic ×1/7, a material repeated across roles collapses to one entry — plan D7); `respawnVein(cells, cellIndex, rng, content)` — count living instances of the depleted mix across all 120 cells (unknown cells count as instances); count ≤ 2 → same mix respawns (the persistent guarantee — **engine-internal vocabulary only; never surface the word "floor" in any UI string**), else `weightedPick` lottery; new mix, fresh remainders, unknown state, same cell (contract §5); `nextUnknownCell(cells, characterCell, equippedLevel)` — row-major scan from index 0, the character's own cell skipped only when unknown and fully tier-blocked (plan D8, worker decision 3); `equippedLevel(state)` — derived `max(pickaxesOwned)`, 0 for bare hands; row-minability helper for the UI's blocked-row reason. All draws thread the state's seeded `RngState`; no `Math.random()`/`Date.now()` under the engine (Constitution IV); Decimal via `src/lib/decimal.ts` for remainders and stock. No code comments.
- [X] T008 Create `tests/unit/vein/engine.test.ts`: field generation from 100 seeds — every field has ≥ 2 cells of each of the 21 mixes and exactly 120 filled cells (SC-002); identical seed → identical cell-by-cell mixes and identical yield sequence (SC-003 partial); `drawLayerMaterial` role weights incl. the collapse rule and sporadic ×1/7; scripted depletion — floor-protected mix's last 2 instances → same mix respawns in the same cell as unknown; mix above 2 → lottery respawn (quickstart Scenario 3); `nextUnknownCell` scan order incl. the tier-blocked standing-cell skip (D8) and `null`/exhausted when no unknown cell remains. Run only via CI; local gate is `npm run typecheck` + `npm run lint`.

**Checkpoint**: SC-002/SC-003 partial/Scenario-3 behaviors proven by CI tests; every function pure and seeded; steam engine untouched.

---

## Phase 4: Save Envelope + Carry-Over + Store + Routing (Foundational persistence; delivers US5)

**Purpose**: the new mining-loop envelope beside the untouched legacy envelopes, the store slice, and the single route. **Recorded ceilings**: `VEIN_SAVE_KEY = "infinity-tower/vein-save"` at its own version 1 (`VEIN_SAVE_VERSION = 1`) — a fresh version chain; legacy carry-over is a loader step, NOT a version migration of this envelope (plan D2). Coal `SAVE_KEY` v21 and steam `STEAM_SAVE_KEY` v22 keep their exact shapes, keys, and behavior (contract §2 — untouched, never rewritten).

- [X] T009 Update `src/engine/save/schema.ts`: add `VEIN_SAVE_KEY = "infinity-tower/vein-save"`, `VEIN_SAVE_VERSION = 1`, the `SerializedVeinState` wire type per data-model.md §Save envelope (Decimals as strings via the existing `serializeDecimalMap` idiom; cells as `{ mixId, layerIndex, remainders: string[4], discoveredProgress, identified }`), and `toVeinEnvelope`. Leave `SAVE_KEY`/`CURRENT_SAVE_VERSION = 21` and `STEAM_SAVE_KEY`/`STEAM_SAVE_VERSION = 22` constants and codecs byte-identical.
- [X] T010 Update `src/engine/save/migrate.ts`: add `carriedStockFromLegacy(coalRaw, steamRaw, content)` — pure lenient sum per contract §3: parse coal `mine.inventory` and steam `inventory` when each envelope parses; keep only surviving ids (coal/iron/copper/gold from v21; wood/copper/tin/iron/coal/gold from v22); sum across both when both exist (worker decision 7); any parse failure → that source contributes zero; legacy envelopes are never rewritten; the carry does not deplete the frozen legacy copies (documented harmless duplication). All other legacy ids (stone, charcoal, water, bronze, …) are not carried. No code comments.
- [X] T011 Update `src/engine/save/storage.ts`: add `loadVeinGame(nowMs, content)` — read `VEIN_SAVE_KEY`; absent → `createInitialVeinState` (fresh seed, fresh field) with `carriedStockFromLegacy` applied to the stock once; present → strict per-field deserialize (contract §5 round-trip); malformed/truncated/unknown-version → fresh start with exactly one `console.warn`, never throws to the UI (Constitution V — `loadGame` invariant). Add `saveVeinGame` and `startVeinAutosave` mirroring the steam functions (save-after-command; no tick, no offline settlement — the mining loop is player-triggered only). Steam and coal storage functions stay untouched.
- [X] T012 Update `src/state/store.ts`: add the `veinRuntime` slice following `steamRuntime` verbatim (plan §4) — `{ state, storageProblem }`, `getVein()`, `dispatchVein(command)` applying `applyVeinCommand` with save-after-command (no tick slice — no passive production), and `start()` registration of the vein autosave. Coal `state`/`dispatch` and the steam slice keep working untouched (FR-014).
- [X] T013 Update `src/ui/App.tsx`: route EVERY profile to `<SteamMvpScreen />` (worker decision 6) — drop the `cohort === "steam"` branch inversion; the coal top-bar/`MineScreen` JSX leaves App while `src/ui/screens/MineScreen.tsx` and the coal engine stay in the codebase as the dormant mock; App's coal `store.start()`/tick effects stay as-is so the coal envelope behavior is unchanged (plan D13 — "not routed" means JSX only). **frontend-design gate (Constitution XII) applies before this edit** — routing change only, but it touches the interactive surface; clear `/frontend-design` first and confirm no visual regression to the Steam shell chrome.
- [X] T014 Create `tests/unit/mining/vein-save.test.ts` per contract §5 (quickstart Scenario 6): (1) real-shaped coal v21 envelope → carried coal/iron/copper/gold amounts identical, v21 bytes/state unchanged after load, fresh field from the new mining-loop seed, playable in one interaction; (2) real-shaped steam v22 envelope incl. the `legacy` slice → wood/copper/tin/iron/coal/gold carried identically, steam state unchanged; (3) both present → surviving ids equal the sum of both sources, neither envelope modified; (4) malformed garbage (non-JSON, wrong version, missing slices) → fresh start, exactly one console warning, no throw; (5) re-save + reload → lossless round-trip on stock, rng, cells, progress, pickaxes (084 "real-shaped save loads losslessly" precedent). CI-only.

**Checkpoint**: US5 acceptance scenarios 1–5 proven by CI tests; all three keys readable; legacy envelopes byte-identical after load; every profile routes to the Steam shell; coal control room dormant but intact.

---

## Phase 5: User Story 1 — Gather flint in the Forest (Priority: P1) 🎯 MVP start

**Goal**: the Forest tab gains a gate-free flint gathering button beside Cut wood; both feed the mining-loop stockpile. Smallest possible change to a working screen.

**Independent Test**: fresh profile → Forest tab → press Gather flint repeatedly → stock grows; wood felling and the scene animation unaffected; no gate, tool, or requirement blocks either action.

- [X] T015 [US1] Update `src/engine/vein.ts`: create the `applyVeinCommand(state, command, content)` reducer scaffold (ordered concern folding, the `applySteamCommand` idiom — `{ state, blockReason }`, denial paths return the SAME state reference per the store convention) with its first command `gather { sourceId }` — gate-free stock add per `gatherSources` (FR-009); no requirements checked, ever. Extend `tests/unit/vein/engine.test.ts`: fresh profile gathers wood/flint with no gate; stock amounts exact (Decimal); denial-free path. No code comments.
- [X] T016 [US1] Update `src/ui/screens/SteamMvpScreen.tsx` — Forest tab: replace the steam `gather-forest-wood` row with the mining-loop gather rows (Cut wood + Gather flint) dispatching `dispatchVein({ kind: "gather", sourceId })`; Cut wood keeps calling `forestSceneRef.fell()`; `ForestScene` itself untouched; the steam inventory is no longer refilled (worker decision 5 — the kept mock build actions stall once their frozen stock is exhausted, documented consequence). Same immediate, always-available feedback idiom as the existing wood row. **frontend-design gate (Constitution XII) applies before this edit** — invoke `/frontend-design` first (FR-019).

**Checkpoint**: US1 acceptance scenarios 1–3 — flint stock grows on every press, no gate ever blocks it, the scene keeps working, reduced-motion profiles still gather.

---

## Phase 6: User Story 2 — Smelt ores and craft the tiered pickaxes (Priority: P1)

**Goal**: the Workshop tab renders the mining-loop smelt rows and the three one-time pickaxe rows; the tier ladder becomes owned/equipped state. **Recorded ceilings**: smelting has NO station/build gating — the Workshop tab IS the station (plan D10; the furnace-build idiom belongs to the frozen steam economy; `ponytail:` — add a build chain only if the owner asks); pickaxes craft from SMELTED materials, direct-use exemption (coal, lignite) recorded but consumed by no MVP tier.

**Independent Test**: smelt each ingot from its contract ore sources (non-source ore visibly blocked); craft the three pickaxes in order from smelted inputs; prerequisite and missing-input denials show reasons and consume nothing; owned tiers permanent; equipped = highest owned; tiers 4–9 absent.

- [X] T017 [US2] Update `src/engine/vein.ts` — add to `applyVeinCommand`: `smelt { oreId }` (D9 ore-keyed: derive the ingot from the smelt source table; ore not a listed source → `blockReason: "invalid-command"` defensively — UI rows only expose contract ores; consume 1 ore → produce 1 ingot; exempt ids coal/lignite are never smelt inputs, rejected by table lookup — FR-010) and `craftPickaxe { tier }` (one-time: owned → blocked; prerequisite tier not owned → `blockReason: "locked"` with the missing-tier reason; inputs check → `missing-input`; consume, append tier to `pickaxesOwned`; equipped is derived `max(pickaxesOwned)` — no stored equipped field, FR-011). Extend `tests/unit/vein/engine.test.ts` per quickstart Scenario 5 / SC-004: 1:1 smelt from every contract source; non-source blocked with reason; tier-1→tier-3 skip denied by the prerequisite chain (brownlimonite/mineral-sand iron sources must NOT unlock tier 3 without tier 1); one-time crafts, no refund; owned permanence. No code comments.
- [X] T018 [US2] Update `src/ui/screens/SteamMvpScreen.tsx` — Workshop tab: mining-loop rows replace the legacy steam recipe rows (their state stays frozen in v22 — FR-010/FR-014): smelt rows per contract ore → ingot (copper ← copper/chalcopyrite/malachite; iron ← the six iron sources) and the three pickaxe rows with owned/crafted state, prerequisite denials, and missing-input reasons using the existing denial idiom (focusable rows, `aria-disabled`, adjacent reason — the SteamMvpScreen 085 idiom); no station/build gating anywhere (D10); completed tiers show as crafted with no re-craft path; tiers 4–9 absent. **frontend-design gate (Constitution XII) applies before this edit** — invoke `/frontend-design` first.

**Checkpoint**: US2 acceptance scenarios 1–5; SC-004 tier/ingot matrices proven; Workshop renders only mining-loop rows.

---

## Phase 7: User Story 3 — Discover veins by walking, then extract from the discovered list (Priority: P1)

**Goal**: the Mine tab becomes the owner-approved rock field — 15×8 code-drawn grid, discover-walk-identify flow, discovered-list extraction with tier gating.

**Independent Test**: fixed seed + crafted Flint pickaxe → discover walks to the first unknown cell → mine 10 successful blocks → row "… vein" appears with counter incremented → row mine-button extraction yields per current-layer role weights regardless of position → reload persists.

- [X] T019 [US3] Update `src/engine/vein.ts` — add to `applyVeinCommand`: `discover {}` (walk to `nextUnknownCell`; walk is engine-instant, animation is UI-local — plan D4; no unknown cell → `blockReason: "exhausted"`), `mineBlock {}` (mines the occupied cell — unknown cell: draw by current-layer role weights via `drawLayerMaterial`, level gate `material level > equippedLevel` (equipped 0 = bare hands, FR-012) → nothing yielded, no remainder consumed, no progress, `blockReason: "tool-gap"` (D6 — blocked draws consume no block but the rng still advances so the sequence stays deterministic); success → stock +1 Decimal, layer remainder −1 Decimal, `discoveredProgress +1`; progress reaching `identificationThreshold` (10) → `identified: true`; identified cell at the character → same break without progress; remainder 0 → descend; after L4 → depleted: `respawnVein` + cell reset to unknown, progress 0 — FR-004/FR-006/FR-007) and `mineVein { cellIndex }` (same block break on a discovered row regardless of character position; no discovery progress; depletion identical — FR-006). Extend `tests/unit/vein/engine.test.ts` per quickstart Scenario 4 / SC-005: first 9 blocked attempts change nothing; 10th successful block identifies; `mineVein` yields per layer weights regardless of position; tier-blocked mining yields nothing with `tool-gap` and consumes no block; depletion removes the row (derived) and respawns per Phase-3 rules; X = 120 discover is blocked. No code comments.
- [X] T020 [US3] Create `src/ui/components/VeinField.tsx`: Canvas 2D, 400×250 logical, 15×8 grid of 25×25 cells at the approved `[0,25,375,200]` region, slate rock outside the grid (contract §6, owner-approved "Split stone" variant 1); code-drawn cell art from `mine-ore-palettes.json` (T002), materials missing a palette key falling back to the neutral `#77756A` idiom; visually distinct unknown (plain rock — identity hidden) / character's current cell / identified vein states; mined-state pixel-pickaxe overlay (silhouette `#17222C`, handle `#EDB879`, metal `#EFFBFF`, highlight `#FFFFFF`); character marker with staircase walk interpolation (rAF) from the previous cell and `prefers-reduced-motion` instant placement (D4 — reload mid-animation lands on the target); no external image assets (FR-001). **frontend-design gate (Constitution XII) applies before this edit** — invoke `/frontend-design` first.
- [X] T021 [US3] Update `src/ui/screens/SteamMvpScreen.tsx` — Mine tab panel: counter **"discovered veins: X of max (120)"** (X = derived identified-cell count), "Discover a new vein" button (disabled-with-reason at X = 120 — `exhausted`), "Mine block" button (mines the occupied cell), `<VeinField />`, and the discovered list (row per identified cell: "<Mix display name> vein" + mine button; blocked rows show the `tool-gap` reason and stay focusable per the 085 denial idiom); tool-state display (equipped pickaxe or bare hands — FR-011, closes US2 scenario 2); header wallet tokens on the mine/forest/workshop surfaces read `veinRuntime.stock`. Keyboard-operable buttons outside the canvas, no free cell selection, visible focus (FR-018). **Never use the word "floor" (or any combat-gated word) in any rendered string** — the smoke regex gate matches them. **frontend-design gate (Constitution XII) applies before this edit** — invoke `/frontend-design` first.

**Checkpoint**: US3 acceptance scenarios 1–7; SC-001/SC-005 flows; spec edge cases (blocked discovery, unmineable discovered row, X = 120) visibly handled.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: the end-to-end gate and the merge checklist. No new engine/content behavior in this phase.

- [X] T022 [P] Update `tests/smoke/steam-mvp.test.tsx`: every profile (fresh, coal-cohort, steam-cohort) routes to the Steam shell; drive the SC-001 one-sitting loop through ordinary UI actions on the fake clock (Forest flint + wood → Flint pickaxe craft → discover walk → 10 blocks → vein row → row mine-button extraction → reload persists); keep the combat-regex gate green — grep every new rendered string for `\b(HP|attack|defen[cs]e|enemy|skill|dao|spirit stones?|tower|floor|zone)\b` (the `app.test.tsx` forbidden list; **"floor" is the one this feature's vocabulary naturally reaches for — min-2 wording stays engine-internal**). CI-only.
- [ ] T023 Run the quickstart Scenario 7 playable session locally with `npm run dev` on a fresh profile (Forest → craft → discover → mine → row extract → reload); confirm Power/Tower/Overview render frozen mock state and the coal control room is not routed but its code and envelope remain. (Local gates only — never run the test suite locally.)
- [X] T024 Merge checklist: `npm run typecheck` + `npm run lint` green; Feature Ledger row added (`.specify/memory/roadmap.md`); `/ponytail-debt` run and all `ponytail:` comments resolved (the D10 build-chain candidate is a recorded ceiling, not a code comment unless the owner asks); `/frontend-design` gate cleared and recorded before the UI edits (FR-019, SC-009); CI counts the new tests (`tests/unit/vein/`, `tests/unit/mining/vein-save.test.ts`, `tests/smoke/`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: no dependencies — start immediately.
- **Phase 2 (Content + types)**: after Setup — BLOCKS Phases 3–7 (every slice reads the catalog and the state types).
- **Phase 3 (Engine core)**: after Phase 2 — BLOCKS Phases 5–7 (commands fold the pure core) and Phase 4's fresh-envelope path.
- **Phase 4 (Envelope + store + routing)**: after Phases 2–3 — BLOCKS every UI task (T016, T018, T020–T021 need `dispatchVein` + the routed shell) and T014's tests.
- **Phases 5–7 (US1 → US2 → US3)**: each after Phase 4; they touch disjoint regions (`SteamMvpScreen.tsx` tabs are distinct, `vein.ts` commands are additive) and MAY run in parallel once Phase 4 lands, but sequential priority order (P1 stories in spec order) is the default.
- **Phase 8 (Polish)**: after all story phases.

### Within Each Story Phase

- Engine task before its UI task (UI dispatches the command the engine implements); the engine test task rides with the engine task.
- T016/T018 (UI) may be written in parallel with their story's engine task once the T006 command types exist — different files, no code dependency.
- T021 depends on T019 (commands) and T020 (VeinField component).

### Parallel Opportunities

- T001 ∥ T002; T003 ∥ T004 (tests written red-first against the contract) ∥ T005 ∥ T006.
- T009 ∥ T010 (different files) once Phase 3 lands; T011 after both.
- T015 ∥ T016, T017 ∥ T018, T019 ∥ T020 (with T021 last in Phase 7).

### Story Completion Order (as delivered)

US4 engine spine + data (Phases 2–3) → US5 infrastructure + carry-over (Phase 4) → US1 (Phase 5) → US2 (Phase 6) → US3 (Phase 7) → Polish (Phase 8). US4's acceptance scenario 4 closes in Phase 2 (T004); its scenarios 1–3 close in Phase 3 (T008); US5's scenarios 1–5 close in Phase 4 (T014).

## Implementation Strategy

### MVP First

1. Phases 1–4 → foundation ready (no player-visible change yet beyond routing).
2. Phase 5 (US1) → the first working gather button — smallest shippable increment.
3. Phases 6–7 → the full loop: craft → discover → identify → extract.
4. Phase 8 → gates, smoke, ledger, ponytail debt.

### Incremental Delivery

Each phase leaves typecheck + lint green and the steam/coal slices untouched; stop at any checkpoint to validate the delivered stories independently.

## Notes

- No code comments anywhere (owner rule); the implement step reads tests, not code.
- Tests run in CI only — do NOT run the suite locally; local gates are `npm run typecheck` + `npm run lint`.
- The word **"floor" is banned in UI text** (coal smoke combat-regex gate) — the persistent min-2 guarantee is engine-internal vocabulary; player-facing text uses "discovered veins: X of max (120)" and reason strings only.
- CLAUDE.md is stale for this feature: ignore its `engine/mining/resolver.ts` references; ground on the `applySteamCommand` precedent (plan D1).
- Smelting has no station/build gating — the Workshop tab is the station (plan D10).
- `VEIN_SAVE_KEY = "infinity-tower/vein-save"` at its own version 1; legacy envelopes untouched (plan D2, contract §2).
- The mining loop is a third runtime slice mirroring the steam triple — one content module, one engine module, storage functions beside the steam ones (plan D1).