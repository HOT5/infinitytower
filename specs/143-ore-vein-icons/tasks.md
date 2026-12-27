---

description: "Task list for feature 143 — Ore/Vein Icon Set Swap"
---

# Tasks: Ore/Vein Icon Set Swap

**Input**: Design documents from `/specs/143-ore-vein-icons/`

**Prerequisites**: plan.md, spec.md, research.md (D1–D9), data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Mapping coverage (`tests/unit/vein-atlas.test.ts`, new) + fallback-branch recast (`tests/unit/vein-field-art.test.ts`, rewritten) — FR-010 explicitly requires the sweep. Tests run in **CI only** per owner policy: write them locally but do NOT run `npm test`; local gates are `npm run typecheck`, `npm run lint`, `npm run build` plus the DOM-only `/web-game-playtest` pass. npm only, never pnpm. Zero code comments anywhere in the diff (owner rule — no `ponytail:` markers either). `designs/` is read-only. **Owner no-vision rule (2026-12-27)**: no screenshots and no reading images anywhere in this feature — every verification is DOM/programmatic (headless Playwright checks on a non-5173 temp port); the frontend-design gate review is structural (DOM/CSS/state), not visual.

**Organization**: Three user stories. US1 (field, P1) and US2 (rows/ledger, P2) share the Foundational asset pipeline; US3 (P2) is the regression gate. Single-worker sequential; [P] markers are theoretical parallelism only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths included in every description

## Path Conventions

Single project: `src/`, `tests/` at repository root. New files per plan §Project Structure: `scripts/extract-vein-atlas.mjs` (only new top-level folder), `public/assets/veins/ore-atlas.png`, `src/ui/components/mine-vein-cells.json` + `veinAtlas.ts` + `OreSprite.tsx`, `tests/unit/vein-atlas.test.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Baseline the branch before any edit so post-change gate failures are attributable.

- [ ] T001 Confirm branch `HOT5/143-ore-vein-icons` tip is `3dad243` (143 Plan) with a clean tree — the untracked `pnpm-lock.yaml`/`pnpm-workspace.yaml` leftovers stay untouched — then run `npm run typecheck && npm run lint && npm run build` as the green baseline. Do NOT recreate the branch; do NOT push (push happens at the implement step)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The design gate, the extraction pipeline, the atlas loader, and the mapping coverage — every user story consumes these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T002 Invoke `/frontend-design` (Principle XII gate; research D9) with the mixed-icon-language question: designer sprite tokens beside kept chrome masks in vein rows, the inventory ledger, and the wallet (spec Edge Cases). Review must be **structural** — DOM/CSS/state checks only, no screenshots, no image reading (owner no-vision rule 2026-12-27). The gate's binding output governs the implement surfaces; a rejected surface keeps chrome per FR-006 without reopening the spec
- [ ] T003 Write `scripts/extract-vein-atlas.mjs` — deterministic one-shot Node ESM using only `node:fs`/`node:zlib` built-ins (research D3; no dependency added, never wired into any npm script): read the unzipped `image_data/frames/1/layer_1` (raw RGBA, little-endian, 394×417, headerless) + `designs/mine-veins-cell-index.csv`; crop every cell as the 25×25 cel-local slot `(column*25, row*25, 25, 25)` (research D1 — CSV `x`/`y` are verbatim sheet positions, no cel-offset adjustment); write the 400×425 PNG atlas (hand-rolled encoder: filter-0 scanlines + zlib deflate + CRC32 chunks) to `public/assets/veins/ore-atlas.png` and the vendored JSON to `src/ui/components/mine-vein-cells.json` per data-model.md `AtlasCell` fields — `index` dense 1–269, `type` 79 `mix` (indices 1–79) then 190 `material`, `id` unique within `type`, `column`/`row` 0-based, `x = column*25`, `y = row*25`, `width`/`height` always 25. The 3 empty slots (13–15, row 16) render fully transparent; the hidden pickaxe layer (layer 2) is never read; `designs/` is only ever read, never modified (FR-002/FR-013)
- [ ] T004 Run the one-shot procedure to produce and commit the assets (quickstart §2): PowerShell copy `designs/mine-veins.pxo` → temp `.zip`, `Expand-Archive`, `node scripts/extract-vein-atlas.mjs <unzipped>`; verify the PNG header is 400×425 and the JSON has 269 entries; re-run the script and confirm byte-identical output (determinism, FR-013). Outputs: `public/assets/veins/ore-atlas.png` + `src/ui/components/mine-vein-cells.json`
- [ ] T005 Validate the extraction **programmatically** (FR-013; replaces the quickstart's visual comparison per the owner no-vision rule): headless Chromium (Playwright, non-5173 temp port) loads `designs/mine-veins.html` and the extracted `ore-atlas.png`, and compares specimen pixels cell-by-cell via canvas `getImageData` — spot-check `mix:Copper` slot (6,0), `material:Zeolite` slot (12,16), the edge cells (column 0, row 0, column 15, row 16 — spec offset-clipping edge case), and full transparency of slots (13–15, row 16); no screenshot is ever taken or read
- [ ] T006 Write `src/ui/components/veinAtlas.ts` per contracts/ui-contract.md seams: one lazily-created shared `HTMLImageElement` for the sheet from `${import.meta.env.BASE_URL}assets/veins/ore-atlas.png` (VillageView path pattern); lowercase-key lookup maps per type built once at module load from `mine-vein-cells.json` (imported via `resolveJsonModule`, `mine-ore-palettes.json` precedent); `spriteCell(type: "mix" | "material", id: string): AtlasCell | null` case-insensitive, `null` on miss (the FR-007 / gap mechanism — research D5: no allowlist, gap ids simply miss); `atlasImage(): HTMLImageElement | null`; `onAtlasLoad(callback): () => void` idempotent unsubscribe, fires at most once; "not loaded" is treated as "use fallback", never an error
- [ ] T007 [P] Write `tests/unit/vein-atlas.test.ts` — mapping coverage per the data-model.md `AtlasCell` invariants: all 21 game mix ids (`veinContent.mixes` in `src/content/veins.ts`) resolve via case-insensitive `mix` lookup to spec-table indices 1–21 (spot-check `Copper`→7, `Dolomite`→21); all 60 game vein material ids resolve case-insensitively via `material` lookup (spec coverage claim — cross-check against `src/content/veins.ts`); the five ledger ids resolve to 124/247/162/121/146 (`copper`/`tin`/`iron`/`coal`/`gold`); documented gap ids (`wood`, `flint`, `stone`, `water`, `clay`, `gravel`, `dirt`, `charcoal`, `science`, `*-ingot`) → `null` (research D5); sheet geometry (`x = column*25`, `y = row*25`, 269 entries). CI-run only — never executed locally

**Checkpoint**: Foundation ready — atlas assets committed and verified, loader live, mapping proven. User story work can now begin.

---

## Phase 3: User Story 1 - Designer ore specimens in the mine vein field (Priority: P1) 🎯 MVP

**Goal**: Every identified Mine-tab cell renders the designer's 25×25 `mix:<Id>` specimen sprite (FR-001) at the same scene position, grid, and scale as today; the slate field, focus ring, pickaxe overlay, and all mining behavior stay exactly as they are.

**Independent Test** (spec US1): Open the Mine tab on a profile with identified cells of different mixes — each identified tile's pixels match the corresponding `mix:<Id>` cell of the atlas (DOM/canvas readback, no screenshots per owner rule), and mining/discovery flows behave identically. Unidentified cells keep the pre-identification rock art (contract 137).

### Tests for User Story 1 (CI-run only)

- [ ] T008 [P] [US1] Rewrite `tests/unit/vein-field-art.test.ts` per research D8 (FR-010): **keep** the `seedFor`/`shadeOf`/`polygon` goldens (buildBackdrop still consumes them) and the `mixTone` goldens (the fallback path still consumes them); **recast** the coin-appearance case as atlas-absent fallback-branch coverage — in the node test environment the atlas never loads, so `oreCellArt` deterministically takes the `drawCoin` branch (coin tones + index alternation still asserted, explicitly as the no-atlas path). No assertion may present the old coin as the primary path (SC-005). Verified blast radius: no other test file encodes the coin art; `tests/unit/vein/engine.test.ts` and the SteamMvpScreen DOM tests must stay green untouched

### Implementation for User Story 1

- [ ] T009 [US1] Edit `src/ui/components/veinFieldArt.ts` per contracts/ui-contract.md changed seam (research D6): `oreCellArt(ctx, x, y, mixId, index)` keeps its identical signature and call sites; body becomes "atlas image loaded AND `spriteCell("mix", mixId)` hits → one 1:1 `drawImage(img, cell.x, cell.y, 25, 25, x, y, 25, 25)`; else → the existing `drawCoin` path" (FR-007 defensive fallback for unknown ids). `drawCoin`, `mixTone`, `HOST_OUTLINE`, `VEIN_PATH`, coin tones, and the index alternation stay verbatim; `buildBackdrop`, `drawPickaxe`, and the grid geometry (`CELL`, `GRID`, `SCENE_LEFT/TOP`) untouched (contracts 136/137)
- [ ] T010 [US1] Edit `src/ui/components/VeinField.tsx` per contracts/ui-contract.md: one added effect subscribing `onAtlasLoad` (T006) that redraws the current frame via the same `draw` path — the atlas load is async and today's draws are state-change-driven. No prop, geometry, or animation-timing change; the canvas stays strictly display-only (contract 116)

**Checkpoint**: All 21 mixes render their designer sprite in the field (SC-001); unknown ids degrade to the coin art; the field's behavior and geometry are byte-identical apart from the specimen blit.

---

## Phase 4: User Story 2 - Designer ore icons in rows and ledgers (Priority: P2)

**Goal**: `mine-vein-{i}` vein rows show their mix's specimen sprite (FR-005) and the inventory ledger's copper/tin/iron/coal/gold rows show their `material:` sprites at 20×20 pixel-crisp (FR-006/FR-004); every documented gap id keeps its current chrome.

**Independent Test** (spec US2): Identify a `Copper` cell — its vein row shows the `mix:Copper` sprite (index 7), not the generic ore mask; the ledger's copper/tin/iron/coal/gold rows show `material:` sprites (124/247/162/121/146) while wood/flint/water rows keep current icons; smelt and pickaxe-craft rows are unchanged (FR-012). DOM-level checks only (owner no-vision rule).

### Implementation for User Story 2

- [ ] T011 [P] [US2] Write `src/ui/components/OreSprite.tsx` per contracts/ui-contract.md seam (research D7): props `{ cell: AtlasCell; className?: string }` (data-model.md `AtlasCell` — all fields carried through unchanged); renders a 25×25 `aria-hidden` canvas blitting the cell's slot, base class `pixel-icon` so the existing sizing rules (`.pixel-row-name` 26×26, `.pixel-ledger-name` 20×20, mobile 20×20, `image-rendering: pixelated`) apply with **zero CSS changes** (FR-004); repaints on atlas load via `onAtlasLoad`; no-ops safely when `getContext` returns null (jsdom parity with `PixelIcon` — `Image` never fires `onload` in tests, so DOM tests deterministically see the fallback branch)
- [ ] T012 [US2] Edit `src/ui/screens/SteamMvpScreen.tsx` (depends on T011; T002's gate output governs which surfaces ship): add optional `spriteId?: string` to the local `VeinRow` interface per data-model.md `VeinRow.spriteId` — set to `cell.mixId` only where `discoveredVeinRows` is built (`mine-vein-${index}` push, ~line 1102; absent for forest/riverbank/smelt/craft rows, FR-006/FR-012). `renderVeinRow` (~line 855) renders `OreSprite` via `spriteCell("mix", spriteId)` on hit, else the current `PixelIcon name={veinRowIconName(row.id)}`; the ledger row (~line 1460) renders `OreSprite` via `spriteCell("material", row.resourceId)` on hit, else the current `PixelIcon name={row.resourceId}` — no allowlist: every documented gap id misses the lookup and keeps chrome automatically (research D5). Type is explicit per site (mix/material ids collide — `Copper` is both 7 and 124). `PixelIcon.tsx`, wallet tokens, stamps, and all other call sites untouched; no dispatch, announcement, gating, or copy change

**Checkpoint**: Both sprite surfaces live; SC-002 holds — five ledger ids on material sprites, all gaps on current chrome, zero invented art.

---

## Phase 5: User Story 3 - Regression-free swap verification (Priority: P2)

**Goal**: The swap changes nothing but the pictures — no gameplay, economy, save, or contract regressions, and no test left encoding the old coin art.

**Independent Test** (spec US3): Typecheck/lint/build green locally; CI suite green with the swept goldens; `git diff` shows zero changes under the protected trees; contract spot-checks for 116/118/136/137/138/140 pass.

- [ ] T013 [US3] Diff-scope audit (SC-003/FR-008/FR-011): `git diff` shows zero changes under `designs/`, `src/engine/`, `src/content/`, `src/state/`, `src/lib/`; `src/engine/save/schema.ts` untouched (save stays v21 coal / v22 steam — no bump); the unmounted `MineScreen` subtree (`ProductionOverview`, `CoalResearchPanel`, `PowerPanel`, `VillagePanel`, `VillageView`, `SwingButton`) untouched; `PixelIcon.tsx`, `styles.css`, wallet tokens, smelt/pickaxe-craft rows, and action-row stamps untouched; no new dependencies; no code comments in the diff
- [ ] T014 [US3] Contract spot-checks per contracts/ui-contract.md "Preserved frozen contracts" (FR-009/SC-004), all DOM/CSS/state-level (no image reading): 116 (vein-field canvas display-only — no canvas event handling added), 118 (tab rail, header, stamps, Quest Book heading chrome masks untouched), 136/137 (scene surface geometry, `SCENE_LEFT/TOP` offsets, `CELL`/`GRID` math, CSS upscaling untouched; sprites blit 1:1 into existing 25×25 slots), 138 (forest scene untouched), 140 (riverbank art/flow untouched)

**Checkpoint**: All three stories verified — the owner's complaint is fixed with a provably empty regression surface.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T015 [P] Run the local gates green: `npm run typecheck`, `npm run lint`, `npm run build` (build proves the PNG and JSON bundle through Vite); quickstart §6 regression spot-check commands
- [ ] T016 DOM-only in-game verification via `/web-game-playtest` on a distinct non-5173 temp port, headless DOM/canvas checks only (owner no-vision rule — no screenshots anywhere): quickstart §5 walkthrough — identified tiles show their mix sprite, unidentified cells keep rock art, focus ring/pickaxe overlay/character move as before; `mine-vein-{i}` row shows its mix sprite while forest/riverbank/smelt/craft rows keep current icons; ledger's five material rows at 20×20 pixel-crisp and gap rows unchanged; a cell mined through its layers yields identical announcements/progression; console clean with no failed `ore-atlas.png` request
- [ ] T017 [P] Run `/ponytail-debt` — expect nothing to harvest given the zero-comments owner rule (no `ponytail:` markers exist or may be added)
- [ ] T018 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the shipped feature row (post-implement SDD workflow)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 baseline — no dependencies
- **Foundational (Phase 2)**: T002 gate first (binding output governs US2 surfaces); T003 → T004 → T005 sequential (script → run → validate); T006 independent of T003–T005 in principle but needs the JSON shape settled; T007 [P] with T006 (different file) once T004's index exists
- **US1 (Phase 3)**: depends on Phase 2 complete; T008 (test rewrite, different file) [P] with T009; T009 → T010 sequential (VeinField consumes the art module's load subscription)
- **US2 (Phase 4)**: depends on Phase 2 + T002's gate verdict; T011 [P] (new file); T012 after T011 (same-story dependency)
- **US3 (Phase 5)**: after US1 + US2 implementation — T013/T014 are audit-only, [P] with each other
- **Polish (Phase 6)**: after all stories; T015/T017 [P] with each other; T016 after T015; T018 last

### User Story Dependencies

- **US1 (P1, MVP)**: needs the atlas pipeline + loader (Phase 2) — no dependency on US2
- **US2 (P2)**: needs the same pipeline + `OreSprite` + T002's gate verdict; independently testable per spec
- **US3 (P2)**: verification-only over US1+US2 — no code of its own

### Parallel Opportunities

- T007 [P] ∥ T006 (index test vs loader — different files)
- T008 [P] ∥ T009 (test rewrite vs art module — different files)
- T013 [P] ∥ T014 (audit vs contract spot-checks)
- T015 [P] ∥ T017 (gates vs debt sweep)

---

## Parallel Example: Foundational

```bash
# After T004 commits the index:
Task: "Write src/ui/components/veinAtlas.ts loader"          # T006
Task: "Write tests/unit/vein-atlas.test.ts mapping coverage"  # T007 [P] — different file
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001 (baseline) and Phase 2 (gate, extraction, loader, mapping test)
2. Complete US1 (T008–T010): the owner's complaint closes on the dominant surface — the vein field
3. **STOP and VALIDATE**: US1 independent test via DOM/canvas readback (no screenshots)
4. US2 (T011–T012) lands in the same feature — rows and ledger share the same pipeline and the owner's single report covers both surfaces

### Incremental Delivery

1. Setup → Foundational → US1 → validate independently
2. US2 → validate rows/ledger independently
3. US3 audits the regression surface; Polish: gates, DOM-only playtest, ponytail-debt, Feature Ledger — then the standard post-implement hooks (commit-push via `/speckit-git-commit-push`, `/ponytail-debt`)

---

## Notes

- [P] tasks = different files, no dependencies; [Story] labels map tasks to spec stories
- Constrained-field citations: data-model.md `AtlasCell` fields (T003 generation, T006 lookup maps, T007 invariants, T011 props), `VeinRow.spriteId` (T012), `AtlasCell` invariants incl. gap-id absence (T007); extraction geometry per research D1, format per D2, procedure per D3, JSON precedent per D4, no-allowlist gap mechanism per D5, field fallback per D6, DOM component per D7, test sweep per D8, gate placement per D9
- Owner rules enforced throughout: zero code comments, npm only, CI-only tests (never `npm test` locally), `designs/` read-only, no engine/content/state/lib edits, no save bump, no screenshots or image reading anywhere, DOM verification on a non-5173 temp port, untracked pnpm leftovers untouched
- Contracts 116/118/136/137/138/140 preserved via T009/T010/T012's untouched-seam clauses and audited in T014 (contracts/ui-contract.md)