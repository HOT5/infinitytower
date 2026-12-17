---

description: "Task list for feature 026 — GTNH Vein Rework: 17 Overworld Veins as Shafts, GTNH Material Ore Universe"
---

# Tasks: GTNH Vein Rework — 17 Overworld Veins as Shafts, GTNH Material Ore Universe

**Input**: Design documents from `/specs/026-gtnh-vein-rework/` (plan.md, spec.md, research.md R1–R9, data-model.md, contracts/save-migration-v15.md, quickstart.md)

**Tests**: Required by the constitution (economy + migration tests) and the quickstart scenarios V1–V9. **CI-only** (owner policy — never run tests locally; CI must go green).

**Organization**: Tasks are grouped by user story. US1 and US2 are both P1 and ship as one playable increment; US2 (ore universe) is ordered first because the vein material ids reference the ore channels, and every content task edits the same file `src/content/mining.ts` — content phases run **sequentially**, not in parallel.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 map to spec.md user stories
- Exact file paths in every description

## Path Conventions

Single-project repo root: `src/`, `tests/`, `docs/`, `specs/`.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [X] T001 Confirm branch `026-gtnh-vein-rework` is checked out and current with latest `main` (`git fetch --all --prune`; HEAD == main tip 93f3111 or newer — rebase/reset if behind), then `npm install` once (npm — pnpm is not installed on the owner machine).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The frontend-design gate — no UI task (T007, T010, T011) may start before it.

**⚠️ CRITICAL**: Constitution XII / FR-011 — `/frontend-design` runs BEFORE any React/CSS edit. Content/migration phases (3–6) do not touch UI and may proceed after Phase 1 in parallel with this gate if staffed; with one implementer, run it first.

- [X] T002 Run the `/frontend-design` skill gate for the UI widening: 17-item shaft selector (`src/ui/screens/MineScreen.tsx` `.shaft-selector` list + `src/ui/styles.css`) and 49 ore rows / market cards / inventory grid (Charcoal Forge idiom; layout headroom at 17 vs 4 shafts and 49 vs 15 channels — scroll/grouping/column decisions). Record the binding design decisions in `specs/026-gtnh-vein-rework/design-notes.md`. Everything beyond additive widening is out of scope (research R9).

**Checkpoint**: Gate cleared — UI tasks unblocked; content tasks may start.

---

## Phase 3: User Story 2 — GTNH Material Ore Universe (Priority: P1) 🎵 MVP (part 1)

**Goal**: The ore universe becomes the 49 distinct GTNH materials of the 17 veins' slot cells (FR-003/FR-006); the old 15 fantasy channels are removed.

**Independent Test**: Enumerate `content.oreTypes` — 49 channels, each named after a GTNH material of the 17 CSV rows, passing content validation (V1); bulk channel behaves end-to-end (V7).

### Implementation for User Story 2

- [X] T003 [US2] Rewrite `oreTypes` in `src/content/mining.ts`: exactly 49 GTNH material channels replacing the old 15, per data-model.md §1 — `OreType.id` (lowercase-kebab of the GTNH name), `OreType.displayName` (GTNH name with spaces), `OreType.priceMin`/`OreType.priceMax` (Decimal, §1 band per research R8), `OreType.hardnessTier` = `OreType.densityTier` = mapped tier per research R4 {1→2, 2→3, 3→4, 4→6} (max over slot occurrences), `OreType.earliestPickaxeTier` ∈ {1, 2, 3, 5}. Duplicate materials across veins are ONE shared channel (FR-003). All gameplay numbers Decimal (Constitution III).
- [X] T004 [US2] Update the ore-count invariant in `validateMiningContent` (`src/content/mining.ts`, currently `content.oreTypes.length !== 15` at ~line 817) to `!== 49`, with a comment pointing at data-model.md §1 as the derivation (FR-006). All other invariants unchanged — they are content-generic.
- [X] T005 [P] [US2] Update content-validation coverage in `tests/unit/mining/veins.test.ts` (existing `validateMiningContent` problem assertions, ~lines 249–334) for the new universe and add scenario V1: `validateMiningContent(miningContent)` returns `[]` with ore count = 49 (quickstart V1; FR-003/FR-006, SC-001/SC-002). CI-only.
- [X] T006 [P] [US2] Add scenario V7 bulk-channel end-to-end test in `tests/unit/mining/economy.multi-channel.test.ts`: mine Coal → inventory → backpack capacity count → `sellOre` + `sellAll` → robot fill contribution (SC-008, FR-012). CI-only.
- [X] T007 [US2] Verify keyed-channel UI surfaces render 49 channels generically with no 15-ore/4-shaft hardcoding — `src/ui/components/Inventory.tsx`, `src/ui/components/MarketPanel.tsx`, the undiscovered strip, `src/ui/screens/AdminScreen.tsx`, `src/ui/components/oreColors.ts`/`OreIcon.tsx` fallbacks; fix only what T002's design-notes decisions require (FR-011/FR-012; part of quickstart V9). Depends on T002.

**Checkpoint**: A fresh game sees 49 sellable GTNH ore channels; validator green (V1 in CI).

---

## Phase 4: User Story 1 — Every GTNH Overworld Vein Is Its Own Shaft (Priority: P1) 🎵 MVP (part 2)

**Goal**: 17 shafts replace the 4; each shaft IS one GTNH vein with its authored slot mix (FR-001/FR-002/FR-010).

**Independent Test**: Enumerate `content.mines` — 17 `MineDef`s 1:1 with the CSV rows, each node type holding exactly one vein whose materials ⊆ the 49 channels; seeded draws follow slot semantics (V2/V3); selector lists 17 (V9).

### Implementation for User Story 1

- [X] T008 [US1] Author the 17 shafts in `src/content/mining.ts`, replacing the current 4, per data-model.md §2: `MineDef` (id + player-facing GTNH `displayName` per FR-010, richness tier, `dominantOreIds`) → one `SiteDef` → one single-vein `NodeTypeDef` whose `VeinDef.materials` follow the per-vein table (slot role, band bounds `VeinMaterial.startMin`/`startMax` per templates A/B/C, `rareFreq` 15/20/25 rule, `VeinDef.spawnWeight: 1`, `VeinDef.displayName` = GTNH vein name). Vein material ids must be ⊆ the 49 channels from T003. Engine untouched (FR-007 — `src/engine/mining/veins.ts` unchanged).
- [X] T009 [P] [US1] Update `tests/unit/mining/veins.test.ts`: relax the 025-era authored constraint `veins.length >= 2` (line 350) to the single-vein norm (research R2 supersedes it), and add scenarios V2 (17 `MineDef`s 1:1 with the 17 CSV rows; each node type has exactly 1 vein; its material ids ⊆ the 49 channels) and V3 (seeded deposit draws per shaft: primary present 100%, sporadic < 25% over N seeds, identical seed+state → identical composition) (quickstart V2/V3; FR-001/FR-002, SC-001/SC-003/SC-004). CI-only.
- [X] T010 [US1] Widen the shaft selector for 17 items per the T002 design notes: `src/ui/screens/MineScreen.tsx` shaft list (renders `selectShaftSelectorItems` generically — verify scroll/grouping at 17 vs 4) and `.shaft-selector` layout headroom in `src/ui/styles.css`; the new GTNH vein displayNames render as shaft names (FR-010/FR-011). Depends on T002, T008.
- [X] T011 [P] [US1] Add scenario V9 selector coverage in `tests/unit/mining/shaft-selection.test.ts`: the selector lists all 17 shafts in the authored content order of data-model.md §2 (quickstart V9; FR-011). CI-only. Depends on T008.

**Checkpoint**: MVP playable — 17 shafts, each drawing its own vein's material mix; fresh save works.

---

## Phase 5: User Story 3 — Retuned Progression: Tool Gates Over the GTNH Universe (Priority: P2)

**Goal**: Shaft unlock ladder, tier bands and refresh policies retuned for the new universe (FR-005); pickaxe ladder shape/costs unchanged (research R6).

**Independent Test**: Starter (rusty) pickaxe mines the Copper shaft; every shaft has ≥ 1 material minable at the pickaxe tier its unlock rule provides (V4/V5).

### Implementation for User Story 3

- [X] T012 [US3] Author unlock rules + tier bands + refresh policies for the 17 shafts in `src/content/mining.ts` per data-model.md §2 (research R7): starter = Copper (no rule, `refreshPolicy` free-unlimited); credits-earned ladder 10/25/50 (T1 bulk), 75→2 000 ascending T2 bulk ordered by CSV vein weight, Gold 2 500, Redstone `pickaxe-tier: diamond`; `MineDef.tierBand` min = pickaxe tier admitting the primary material, max = min(7, rarest-material tier + 1); `MineDef.refreshPolicy` percent-of-value 0.25/0.28/0.30 (validator band) by rarity rank. No pickaxe-ladder changes (R6).
- [X] T013 [P] [US3] Add scenario V5 in `tests/unit/mining/shaft-unlock.test.ts`: every shaft has ≥ 1 material whose hardness tier ≤ the pickaxe tier its unlock rule provides; every unlock rule fires at its authored milestone (quickstart V5; SC-006, US3 scenario 3). CI-only. Depends on T012.
- [X] T014 [P] [US3] Add scenario V4 in `tests/unit/mining/resolver.thresholds.test.ts`: starter rusty pickaxe mines the Copper shaft's chalcopyrite + copper (H2); a material above the equipped pickaxe's thresholds yields nothing — existing threshold rules unchanged (quickstart V4; US3 scenarios 1–2). CI-only. Depends on T012.

**Checkpoint**: Progression survives the switch — no dead-end (SC-006).

---

## Phase 6: User Story 4 — Old Saves Survive the Switch (Priority: P2)

**Goal**: Forward migration v14 → v15 (FR-008, Constitution V) per the binding contract.

**Independent Test**: A v14 fixture save migrates with the §3 preservation table holding; never throws; immediate playability (V6).

### Implementation for User Story 4

- [X] T015 [US4] Bump `CURRENT_SAVE_VERSION` 14 → 15 in `src/engine/save/schema.ts` (line 28).
- [X] T016 [US4] Implement `migrateV14toV15` and register `MIGRATIONS[14]` in `src/engine/save/migrate.ts` per `specs/026-gtnh-vein-rework/contracts/save-migration-v15.md` §2 (binding algorithm): version guard (`!== 14` → throw, walker "start fresh" boundary unchanged); thread the save's own RNG through re-seed draws; wholesale re-seed of all 17 new sites via `selectVein` + `rollDeposit` (`blockProgress = null`, `regenCount = 0`, old site entries discarded); ore remap of player `inventory` and every `OwnedMinerState.inventory` per data-model.md §3 (`Remap.old id → new channel`: copper→copper, gold→gold, iron-ore→iron, tin→cassiterite; amounts merge); value-preserve the 11 legacy ids without counterpart as `amount × legacyMidpoint` per data-model.md §3 (`ValuePreserve` midpoint table) — one-shot constants with a `ponytail:` comment naming the ceiling (prices frozen at v14 midpoints; upgrade path: none); credits = retained + gains; `unlockedShaftIds` re-derived from retained credits + **owned** pickaxe ids (migrateV6toV7 precedent, corrected); `activeShaftId` kept when authored+unlocked else starter; `market.prices` seeded per contract §2.7; `lastRefreshCostByMine` dropped; everything else 1:1 byte-identical; never throws — malformed input degrades gracefully with `console.warn`. `serialize`/`deserialize` untouched. Depends on T003/T008/T012 (new content).
- [X] T017 [US4] Create `tests/unit/mining/save-migration-v15.test.ts` per contracts/save-migration-v15.md §5 (scenario V6): v14 fixture with built inventory across **all 15** old ids + robots with inventories + credits + owned pickaxes → preservation table §3 holds; remapped channels carry merged amounts; value-preserved conversion asserted as an exact credit delta; all 17 sites re-seeded (`remaining` keys ⊆ the site's single vein materials, `blockProgress === null`, `regenCount === 0`, old site ids absent); unlock re-derivation + `activeShaftId` starter fallback; determinism (same input envelope → byte-identical output); malformed inventory/site → graceful reset + warn, no throw; `migrate` on a v15 envelope is a no-op. CI-only. Depends on T016.

**Checkpoint**: Old saves load silently and mine immediately (SC-005).

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Traceability docs, ledger, debt sweep, gate verification.

- [X] T018 [P] Update `docs/gtnh-2.9.3-ore-reference.md` §5 per data-model.md §5: roster reconciliation bullet (§1 OW filter = 18 rows vs CSV's curated 17 — drops Manganese and Apatite, adds Europa; CSV is the feature's source of truth), tier-mapping note (CSV slot tiers {1,2,3,4} → game H/D {2,3,4,6}; max-over-occurrences; Gold prose-vs-column contradiction — column wins, prose flagged stale; accepted consequences: 41/49 at H3, H5 gates no ore), and 17 per-vein authored notes replacing the 025-era bullets (standing rules 1–6 kept, rules 1/2 reworded for the 17-shaft model) (FR-009, SC-007).
- [X] T019 [P] Update the Feature Ledger `.specify/memory/roadmap.md`: row M-017.2 → ✅ shipped state + Current State snapshot for feature 026 (quality gate 4).
- [X] T020 Run `/ponytail-debt` over all files changed by this feature; resolve and remove every introduced `ponytail:` comment or promote it to a tracked TODO (quality gate 6; quickstart expects 0 unresolved — the legacy price table's marker is resolved or promoted per the sweep).
- [X] T021 Verify quickstart gate completion: `git diff --stat` shows **zero** changes under `src/engine/mining/veins.ts`, the resolver/`actionStages`, and `src/state/store.ts` (FR-007); typecheck/lint/test green in CI (quality gate 2); V8 traceability spot-check — 5 authored values (weight band, rareFreq, price, unlock tier, H/D tier) traced to the CSV/reference §1 or an adaptation note (SC-007).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend gate) — after T001; **blocks T007, T010, T011** (any UI edit). Content phases 3–6 do not depend on T002.
- **US2 (Phase 3)**: after Phase 1 (T003 → T004 → tests/verify; T005/T006/T007 after T002).
- **US1 (Phase 4)**: after Phase 3 — T008 references the ore ids from T003 (same file, sequential).
- **US3 (Phase 5)**: after Phase 4 — T012 edits the shaft entries authored in T008.
- **US4 (Phase 6)**: after Phases 3–5 — T016 re-seeds sites and prices against the new content.
- **Polish (Phase 7)**: after all stories; T018/T019 parallel, T020 after all code edits, T021 last.

### Within Each User Story

- Content authoring before its tests (tests assert the authored tables; CI-only — tests are not run locally).
- T005/T006 touch different test files → parallel with each other after T003/T004.
- T013/T014 touch different test files → parallel with each other after T012.

### Parallel Opportunities

- Single implementer: strictly sequential T001 → … → T021 (all content tasks share `src/content/mining.ts`).
- If split: T018 (docs) ∥ T019 (ledger) ∥ T020 after code is final; T005 ∥ T006; T013 ∥ T014.

---

## Implementation Strategy

### MVP First (US2 + US1, Phases 1–4)

1. T001 setup, T002 frontend gate.
2. T003–T007: 49-ore universe + validation + bulk-channel proof.
3. T008–T011: 17 single-vein shafts + selector widening.
4. **STOP and VALIDATE**: fresh game playable — 17 shafts, 49 ores, selector green (V1/V2/V3/V9 in CI).

### Incremental Delivery

5. T012–T014: progression retune (unlock ladder, tier bands, refresh).
6. T015–T017: save migration v14→v15 (old saves survive).
7. T018–T021: reference-doc traceability, ledger, debt sweep, gate verification.

### Notes

- **Admin panel follow-up (NOT a task — do not pre-build)**: the pending branch `HOT5/feat-admin-panel` hardcodes the old 15-ore/4-shaft grant lists; when it merges after this feature, its grant lists need re-authoring against the 49-channel/17-shaft content. Note it in the PR description; no code here touches it (FR-013 spirit: no pre-building for other pending work).
- **Committing**: the spec/plan/data-model/contracts artifacts in `specs/026-gtnh-vein-rework/` are uncommitted on the working tree — they commit together with the implementation via the mandatory after-implement hook (`speckit.git.commit-push`, forced). **No PR without asking the owner.**
- **Constraints**: Constitution I–XII; all gameplay numbers Decimal (III); seeded RNG only (IV); migration never throws (V); no `veins.ts`/resolver/state-shape edits (FR-007); ponytail skill engaged for all code tasks (X); `/frontend-design` before any UI edit (XII).