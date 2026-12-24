# Tasks: Village Art Assets — Licensed Open-Source Pixel Art (Item 78)

**Input**: Design documents from `specs/078-village-assets/` — `spec.md`, `plan.md`, `checklists/requirements.md` (all boxes checked)

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories). No `data-model.md`, `contracts/`, or `research.md` — design is folded into `plan.md` (Research R1–R5, Data Model, Contracts, Project Structure, Verification).

**Tests**: No PNG test code. Asset acquisition is verified by the ledger audit and file-presence checks; integration uses the existing 076/077 village tests plus, only if a sprite loader is added, one minimal load-fallback test. CI-only per owner policy — never run `npm run test` locally. npm only, no pnpm.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. Acquisition and license verification are foundational and block all user stories.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/`, `public/` at repository root
- Asset tree (new): `public/assets/village/{houses,buildings,villagers,props}/` + `public/assets/village/ASSETS.md`
- Integration target only: `src/ui/components/VillageView.tsx` (no engine, store, content, or save edits)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the asset directory tree and ledger scaffold before any download.

- [X] T001 Create the asset tree `public/assets/village/houses/`, `public/assets/village/buildings/`, `public/assets/village/villagers/`, `public/assets/village/props/`, and `public/assets/village/licenses/` (license text files for CC-BY packs)
- [X] T002 Create the ledger scaffold `public/assets/village/ASSETS.md` with the header (feature, date, rule: no asset without a row) and the table header `| File | Source URL | Author | License | Date | Notes |` — no rows until a license is verified (FR-006)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Source ranking, download hygiene, and the license re-verification gate. No PNG may enter `public/` until every gate in this phase passes for its pack.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Confirm the source ranking from `plan.md` R1: Kenney.nl CC0 first, itch.io CC0/CC-BY second, OpenGameArt gap-filler only, Liberated Pixel Cup CC-BY-SA villagers-only last resort (owner approval), Openclipart rejected — record the ranking in the working notes for this phase
- [X] T004 Set up download staging: unpack each candidate archive into its own fresh, empty staging directory outside the repo; inspect contents by listing only; never run scripts from inside an unpacked archive
- [X] T005 [P] **License gate (FR-010)**: for the first candidate pack, open the canonical source page in the same session as the download and read the license field verbatim — reject the pack if the page cannot be read, the license is not CC0/CC-BY (or owner-approved CC-BY-SA villagers-only), or a restrictive clause (CC-BY-NC, GPL, paid, "free for personal use") is present
- [X] T006 [P] **Archive license check**: verify the archive contains a license file/text matching the source page; reject the pack if the archive contradicts the page
- [X] T007 [P] **Style gate (FR-001)**: verify the candidate pack is 2D top-down pixel art with hard pixels and no anti-aliasing, 3D, isometric, or side-view art; reject on style failure even with a valid license
- [X] T008 [P] **Palette gate (FR-001, SC-004)**: check the pack's hues against the Charcoal Forge palette in `spec.md`; recolour only where the license permits (CC0 always, CC-BY with attribution) and record `recoloured to Charcoal Forge` in the ledger, or reject the pack if recolouring would destroy the art
- [X] T009 Record author, pack name, source URL, and download date (ISO `YYYY-MM-DD`) in `public/assets/village/ASSETS.md` before extracting any PNG from the pack (FR-006, FR-010)

**Checkpoint**: One pack has passed all license/style/palette gates and its metadata is ledgered. No user story can start before this.

---

## Phase 3: User Story 1 — Buildings replace rectangles (Priority: P1) 🎯 MVP

**Goal**: Houses (3 variants × lit/unlit), engine house, mine entrance, lab, campfire, and Steelworks empty-plot marker as top-down Charcoal Forge sprites in the existing slots, with lit/unlit derivation unchanged.

**Independent Test**: With a seeded state (1 house lit, 1 house unlit, all workplaces present), the view shows house variant A lit, variant A unlit, engine house, mine, and lab sprites in their existing slots; job counts and lit/unlit derivation unchanged from 076/077.

### Acquisition for User Story 1

- [X] T010 [P] [US1] Acquire house sprites into `public/assets/village/houses/` — one pack per class (R5): `house-a-lit.png`, `house-a-unlit.png`, `house-b-lit.png`, `house-b-unlit.png`, `house-c-lit.png`, `house-c-unlit.png` at native 64×48 with transparency (FR-002, FR-004), each with a ledger row in `public/assets/village/ASSETS.md`
- [X] T011 [P] [US1] Acquire workplace sprites into `public/assets/village/buildings/`: `engine-house.png`, `mine.png`, `lab.png` at native 96×64 with transparency (FR-002, FR-004), each with a ledger row in `public/assets/village/ASSETS.md`
- [X] T012 [P] [US1] Acquire `campfire.png` (native 48×48) and `steelworks-plot.png` (native 96×64, empty-plot marker, no building) into `public/assets/village/buildings/`, each with a ledger row in `public/assets/village/ASSETS.md`
- [X] T013 [US1] If no licensed pack survives for houses or workplaces after all five sources (R2 routes exhausted), switch that class to the drawn fallback (R4): draw one house variant A lit first, get owner style approval, then draw the remaining buildings — ledger every drawn file as `Original` with author and date (FR-011)

**Checkpoint**: All building PNGs are on disk with exactly one ledger row each; no building sprite is integrated yet.

---

## Phase 4: User Story 2 — Villagers walk to their jobs (Priority: P1)

**Goal**: Animated top-down villager walk sets for idle, stoker (shovel, `#e8873a`), miner (pickaxe, `#f2b135`), and researcher (flask, `#6ea8fe`), at the four existing anchors, cosmetic only.

**Independent Test**: With a seeded state (1 stoker, 1 miner, 1 researcher, 1 idle), the view shows four distinct villager sprites at the four anchors, each with its job marker and walk animation; DOM `+`/`−` controls still dispatch assignment.

### Acquisition for User Story 2

- [X] T014 [P] [US2] Acquire villager walk sets into `public/assets/village/villagers/` — one pack for all four jobs (R5): frame-sheets `{job}-{dir}.png` (preferred) or single files `{job}-{frame}.png` for `idle`, `stoker`, `miner`, `researcher` × directions `n|s|e|w`, at native 16×16 or 24×24 with transparency (FR-002, FR-004), target 4 frames per direction, minimum 2 (FR-003)
- [X] T015 [US2] Record the frame grid (rows × columns, frame size, direction order) for every villager frame-sheet in the `Notes` column of `public/assets/village/ASSETS.md`; flag any set below 4 frames per direction, and any single-static-frame set, as `incomplete` (FR-003)
- [X] T016 [US2] If no top-down CC0/CC-BY villager set survives, use Liberated Pixel Cup only as the last resort: obtain explicit owner approval, villagers only, and record the approval in `public/assets/village/ASSETS.md`; otherwise draw the villager sets originally (R4 order: idle first, then stoker/miner/researcher with tint + tool marker) (FR-007, FR-011)
- [X] T017 [US2] Verify job markers are tools only (shovel, pickaxe, flask) with the correct job tint — no weapons or combat imagery anywhere in the villager art (FR-001, Constitution XI)

**Checkpoint**: All four villager job sets are on disk with frame grids ledgered; no villager sprite is integrated yet.

---

## Phase 5: User Story 3 — Every asset is licensed and recorded (Priority: P1)

**Goal**: The `ASSETS.md` ledger proves the provenance of every committed asset — source URL, author, license, date — and CC-BY attributions are mirrored in the game's credits.

**Independent Test**: Audit `public/assets/village/ASSETS.md` against the files on disk — every PNG has exactly one ledger row with a CC0/CC-BY (or `Original`) license and a source URL; no file exists without a row.

### Licensing for User Story 3

- [X] T018 [P] [US3] Run the ledger audit: list every PNG under `public/assets/village/` and diff against `public/assets/village/ASSETS.md` — every file has exactly one row, every row names an existing file, every row has a CC0/CC-BY/`Original` (or owner-approved CC-BY-SA) license, source URL, author, and date (FR-006, SC-003)
- [X] T019 [P] [US3] Verify native sizes and frame grids for every ledgered asset against FR-003/FR-004 (houses 64×48, buildings 96×64, campfire 48×48, props 32×32, villagers 16×16 or 24×24)
- [X] T020 [US3] Confirm no asset with an unconfirmed, CC-BY-NC, GPL, paid, or unapproved share-alike license is on disk — remove and reject any such file (FR-007, FR-010)
- [X] T021 [US3] For every CC-BY asset, confirm the attribution appears in `public/assets/village/ASSETS.md` and in the game's credits; keep the pack's license text in `public/assets/village/licenses/<pack-slug>.txt` (FR-008)
- [X] T022 [P] [US3] If the set is complete with props, acquire optional props into `public/assets/village/props/` (`fence.png`, `crate.png`, `barrel.png`, `tree.png` at native 32×32) from the same pack as the rest of the set, each with a ledger row — props are desirable, never blocking (FR-002)

**Checkpoint**: The ledger audit passes with 100% coverage; every accepted asset is proven CC0, CC-BY, `Original`, or owner-approved CC-BY-SA.

---

## Phase 6: User Story 4 — One style, one palette (Priority: P2)

**Goal**: All sprites belong to one settlement — top-down angle, Charcoal Forge hues only, hard pixels, one light direction (top-left) — from one pack per class or drawn to match.

**Independent Test**: Render/inspect the full village at a seeded mid-game state — every sprite uses only Charcoal Forge hues, top-down angle, and hard-pixel discipline; no sprite uses a colour outside the palette table.

### Style for User Story 4

- [X] T023 [P] [US4] Inspect the full asset set in `public/assets/village/` against the Charcoal Forge palette table in `spec.md` — reject or recolour any sprite using a colour outside the palette (FR-001, SC-004)
- [X] T024 [US4] Confirm one pack per class (R5) and no visible style clash between classes; if two individually-passing packs clash, re-source or re-draw the clashing class instead of mixing (FR-001)

**Checkpoint**: The set reads as one settlement; style approval is ready for integration.

---

## Phase 7: Integration — Sprites into the existing scene

**Purpose**: Load the acquired sprites into the existing slots/anchors. This phase is the only one that touches code, and only `src/ui/components/VillageView.tsx`.

- [X] T025 Invoke `/frontend-design` before touching `src/ui/components/VillageView.tsx` (Constitution Principle XII) — acquisition and ledger work does not need the gate; integration does
- [X] T026 [US1] Load building sprites in `src/ui/components/VillageView.tsx` into the existing house grid, engine house, mine, lab, campfire, and Steelworks plot slots; cycle house variants A/B/C across all 12 house slots; keep lit/unlit derivation exactly as-is (FR-009)
- [X] T027 [US2] Load villager walk sets in `src/ui/components/VillageView.tsx` at the four existing job anchors, rendering at integer scale (villagers ×2, buildings ×1–×2) and animating walk frames cosmetically only — production never waits for animation (FR-004, FR-009)
- [X] T028 [US1] Keep the current rectangle code path in `src/ui/components/VillageView.tsx` as the load-failure fallback for every slot (FR-012) — a missing sprite falls back without blocking play or controls
- [X] T029 [P] If a sprite loader is added in `src/ui/components/VillageView.tsx`, add one minimal load-fallback test asserting a missing sprite falls back to the rectangle placeholder without blocking play; otherwise leave the existing 076/077 village tests unchanged (SC-005)

**Checkpoint**: The seeded browser check passes — houses lit/unlit, villagers animated at anchors, generators starved → dark windows and no smoke, Steelworks plot marker shown, DOM `+`/`−` still dispatches.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final gates and bookkeeping. No gameplay, engine, store, content, or save changes anywhere in this feature.

- [X] T030 [P] Run `npm run typecheck`, `npm run lint`, and `npm run build` (npm only, no pnpm); do not run `npm run test` locally — CI only
- [X] T031 Run `/ponytail-debt` and confirm no `ponytail:` comments were introduced by this feature
- [X] T032 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the Item 78 outcome
- [X] T033 Commit and push the branch (no PR in this step)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phases 3–6)**: All depend on Foundational completion; US1 and US2 can proceed in parallel once gates pass, US3 audits whatever US1/US2 land, US4 gates the set as a whole
- **Integration (Phase 7)**: Depends on Phases 3–6 (assets present, ledger audited, style confirmed) and the `/frontend-design` gate
- **Polish (Phase 8)**: Depends on all prior phases

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) — no dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) — independent of US1 (different asset class, different files)
- **User Story 3 (P1)**: Audits US1/US2 output; its ledger scaffold (T002) is in Phase 1, its audit tasks (T018–T021) run after US1/US2 acquisition
- **User Story 4 (P2)**: Depends on US1 and US2 sets existing; gates integration

### Within Each User Story

- License/style/palette gates (Phase 2) before any PNG is copied
- Ledger row written before a sprite is used anywhere (FR-006)
- Acquisition before integration; integration only after the ledger audit passes

### Parallel Opportunities

- T005–T008 (license, archive, style, palette gates) can run in parallel once a candidate pack is identified
- T010, T011, T012 (houses, workplaces, campfire/plot) are different files and can run in parallel
- T014 (villager sets) runs in parallel with US1 acquisition
- T018–T019 (ledger audit, size/grid check) and T022 (props) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Acquire building classes together (different files, one ledger row each):
Task: "Acquire house sprites into public/assets/village/houses/"
Task: "Acquire workplace sprites into public/assets/village/buildings/"
Task: "Acquire campfire.png and steelworks-plot.png into public/assets/village/buildings/"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (buildings)
4. **STOP and VALIDATE**: seeded-state render check for buildings only

### Incremental Delivery

1. Complete Setup + Foundational → gates ready
2. Add User Story 1 → buildings on disk and ledgered → validate
3. Add User Story 2 → villagers on disk and ledgered → validate
4. Add User Story 3 → ledger audit passes → validate
5. Add User Story 4 → style confirmed → validate
6. Integrate (Phase 7) → browser check → Phase 8 gates

### Parallel Team Strategy

With multiple workers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Worker A: User Story 1 (buildings)
   - Worker B: User Story 2 (villagers)
3. Worker C: User Story 3 audit + User Story 4 style check as sets land
4. Integration (Phase 7) is sequential — one worker, one file (`src/ui/components/VillageView.tsx`)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- No asset is committed without a ledger row (FR-006); no license is taken on faith (FR-010)
- No code changes in Phases 1–6; only Phase 7 touches `src/ui/components/VillageView.tsx`
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence
- Tests are CI-only; local gates are `npm run typecheck`, `npm run lint`, `npm run build`
