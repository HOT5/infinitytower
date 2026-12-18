---

description: "Task list for feature 027 — Unique Ore Icons: every ore gets its own silhouette"
---

# Tasks: Unique Ore Icons — Every Ore Gets Its Own Silhouette

**Input**: Design documents from `specs/027-unique-ore-icons/` (plan.md, spec.md, research.md R1–R7, data-model.md, contracts/ore-icon.md, quickstart.md) + the binding design reference `specs/027-unique-ore-icons/preview-v2.html` (owner-approved, "Отлично" — FR-004: motifs and palettes are COPIED from it, never re-derived).

**Tests**: Requested by research R4 / the plan — one new CI test file `tests/unit/ui/OreIcon.test.tsx` encoding the owner's acceptance bar. **CI-only** (owner policy — never run vitest locally in a worker; tests are authored after the implementation they assert, since "fail first" cannot be observed without local runs).

**Organization**: Tasks are grouped by user story. US1 (P1, the 49-icon set) is the MVP; US2 (P2, works everywhere + changes nothing else) ships with it as one UI increment (spec assumption). All implementation tasks live in two files plus one test file — a single implementer runs them strictly sequentially.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US2 map to spec.md user stories
- Exact file paths in every description

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [X] T001 Confirm branch `027-unique-ore-icons` is checked out and current with latest `origin/main` (`git fetch --all --prune`; HEAD at or ahead of main tip 0398c06 — rebase/reset if behind), then `npm install` once if `node_modules` is absent (npm — pnpm is not installed on the owner machine).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The frontend-design gate — no UI-layer edit (T003–T007) may start before it.

**⚠️ CRITICAL**: Constitution XII / FR-009 — `/frontend-design` runs BEFORE any edit to `src/ui/components/OreIcon.tsx` or `src/ui/components/oreColors.ts`. The design decision is already made and owner-approved: the gate RECORDS `specs/027-unique-ore-icons/preview-v2.html` as the binding design input — no redesign latitude (49 unique silhouettes, charcoal rock body, per-ore motif + palette, treatment tags keep/reuse/new/redrawn).

- [X] T002 Run the `/frontend-design` skill gate with `specs/027-unique-ore-icons/preview-v2.html` as the binding design input; confirm the session's design decision matches the approved preview (49 distinct motifs, shared ROCK body, per-ore palettes, keep/reuse/new/redrawn tags) before any UI edit.

**Checkpoint**: Gate cleared — the icon tasks (T003–T007) are unblocked. The ponytail skill (default `full`) must be engaged for every code task that follows (Principle X).

---

## Phase 3: User Story 1 — Every Ore Gets Its Own Icon (Priority: P1) 🎯 MVP

**Goal**: All 49 `miningContent.oreTypes` ids render a dedicated motif on the charcoal rock body in their curated palette — the exact art the owner approved in preview v2; every silhouette distinct (FR-001…FR-006).

**Independent Test**: Enumerate the 49 ore ids; render each one; verify every id produces a dedicated motif (never the generic fallback) with a curated palette (never the grey fallback), every silhouette distinct, and 49/49 matching the preview-v2 entry for that ore (spec US1 independent test; SC-001…SC-004 in CI via T007).

### Implementation for User Story 1

- [X] T003 [US1] Update `src/ui/components/oreColors.ts` per preview-v2.html palettes: add the **41** missing palette entries; replace coal's grey-fallback entry with the preview's near-black `["#9ca3af", "#4b5563", "#1f2937"]` (sheen lives in the motif, research R6); leave the 7 already-curated entries that match the preview (lignite, chalcopyrite, iron, copper, gold, redstone, ruby) and the 13 legacy keys untouched. Every entry obeys data-model.md `OrePaletteEntry`: present for all 49 current ids, never deep-equal to `FALLBACK_COLORS` (FR-002; SC-002). Depends on T002.
- [X] T004 [P] [US1] Group `case "iron":` with the existing `case "iron-ore":` block (one-line fallthrough — both keys render the identical legacy art, research R2) in `src/ui/components/OreIcon.tsx`; copper, gold and the 13 legacy dead-key cases stay byte-unchanged (FR-005/FR-006). Depends on T002; parallel with T003 (different file).
- [X] T005 [US1] Add the **24 `new`** motif cases to the per-ore `switch` in `src/ui/components/OreIcon.tsx`, converted MECHANICALLY from the `new`-tagged entries of `specs/027-unique-ore-icons/preview-v2.html` per the research R3 translation table (`${a}`/`${b}`/`${c}` → `{m0}`/`{m1}`/`{m2}`; `${R}` → the existing `round` spread; kebab SVG attributes → JSX camelCase; hardcoded hex — coal sheen `#111827`/`#0b0f19`, spodumene/trona white sheen — copied as-is; zero creative latitude, FR-004). Every added case obeys data-model.md `Motif`: dedicated fragment drawn on the shared `ROCK_BODY`/`ROCK_LIGHT`/`ROCK_SHADE` chunk, viewBox `0 0 24 24`; no current id may reach the `default` fallback; pairwise-distinct markup (FR-001/FR-003). Depends on T002, T003 (palette keys), T004 (same file, sequential).
- [X] T006 [US1] Add the **22 `redrawn`** motif cases to `src/ui/components/OreIcon.tsx` under the same rules as T005, converted mechanically from the `redrawn`-tagged preview entries (R3); the `keep` (copper, gold) and `reuse` (iron) treatment tags get NO new art — they are already covered by T004 and the untouched cases (FR-004/FR-005). Same data-model.md `Motif` rules apply. Depends on T005 (same file).
- [X] T007 [P] [US1] Create `tests/unit/ui/OreIcon.test.tsx` per research R4, established `@testing-library/react` + jsdom pattern of `tests/unit/ui/*.test.tsx`, with the five assertions: (1) **coverage** — all 49 `miningContent.oreTypes` ids (data-model.md `OreId`) render dedicated motif markup that differs from the unknown-id fallback render (FR-001/SC-001); (2) **palette** — all 49 ids have an `ORE_COLORS` entry not deep-equal to `FALLBACK_COLORS`, coal near-black (data-model.md `OrePaletteEntry`; FR-002/SC-002); (3) **distinctness** — all 1,176 pairs of the 49 ids render different motif markup (FR-003/SC-003); (4) **keep/reuse** — copper and gold markup unchanged from an inline snapshot of today's approved art; iron markup === iron-ore markup (FR-005/SC-004); (5) **fallback retained** — an unknown id still renders the generic single-vein motif + `FALLBACK_COLORS` (data-model.md "Generic fallback"). CI-only — author it, never run vitest locally. Depends on T003–T006.

**Checkpoint**: MVP — 49/49 dedicated icons with curated palettes, pairwise distinct, copper/gold/iron unchanged (SC-001…SC-004 asserted in CI by T007).

---

## Phase 4: User Story 2 — The New Icon Set Works Everywhere Ores Appear, and Changes Nothing Else (Priority: P2)

**Goal**: Icons render legibly on every ore surface at every size (16–56 px) with zero consumer edits, and the diff stays confined to the icon component, its palette map and tests (FR-007/FR-008).

**Independent Test**: Render every ore on every surface that shows ores at that surface's size; component contract unchanged; no engine/save/content/market file touched; existing CI suite green (spec US2 independent test).

### Verification for User Story 2

- [X] T008 [P] [US2] Verify the public contract and legacy surface behavior against `specs/027-unique-ore-icons/contracts/ore-icon.md`: `OreIcon({ oreId, size }) → <svg>` unchanged; all 7 consumers (`src/ui/App.tsx` 20, `VeinPanel.tsx` 46, `Inventory.tsx` 56/36/28, `MarketPanel.tsx` 40, `OpsColumn.tsx` 26, `SwingButton.tsx` 30, `AdminScreen.tsx` 16) need NO edits; the 13 legacy dead keys (`iron-ore`, `tin`, `silver`, `platinum`, `obsidian`, `titanium`, `uranium`, `palladium`, `iridium`, `osmium`, `mythril`, `adamantite`, `voidstone`) still resolve harmlessly (FR-006); the dark-rock variant stays tied to the legacy `obsidian`/`voidstone` keys only (research R5). Fix only inside the two allowed files if something is off.
- [X] T009 [US2] Run the programmatic visual validation per `quickstart.md`: `npm run dev` (close your terminal when done; never disturb the owner's own dev server session) and check ores on every surface at its real size (admin 16, App header 20, ops 26, swing 30, market 40, vein card 46, inventory 56/36/28), legibility at 16 px (edge case); compare the rendered set against `specs/027-unique-ore-icons/preview-v2.html` (49 cards with tags) — expected 49 distinct icons, copper/gold/iron visually unchanged, coal near-black with sheen. Programmatic checks FIRST (owner policy: Playwright DOM/state checks, no screenshots); screenshots only as a last resort — at most two (before/after) via a fresh-context subagent, text verdict "окей / не окей" only; more → ask the owner. (US2 scenarios 1–3; SC-005.) Depends on T003–T008.

**Checkpoint**: US1 + US2 both hold — the set renders everywhere and nothing else changed.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Debt sweep, ledger, gate verification, ship flow.

- [X] T010 [P] Update the Feature Ledger `.specify/memory/roadmap.md`: append a short feature-027 entry (shipped state + current-state note; research R7, quality gate #4 — no claude-mem, Principle VIII is retired in Constitution v3.0.0).
- [X] T011 Run `/ponytail-debt` over all files changed by this feature; resolve and remove every introduced `ponytail:` comment or promote it to a tracked TODO (quality gate #6, Principle X).
- [X] T012 Verify the scope gates: `git diff --stat` shows changes ONLY under `src/ui/components/OreIcon.tsx`, `src/ui/components/oreColors.ts`, `tests/unit/ui/OreIcon.test.tsx` (+ the ledger entry) — zero engine/save-schema/migration/market/content changes, no new dependencies (FR-007/SC-005); `npm run typecheck` and `npm run lint` green locally (quality gate #2, local half — tests are CI-only). SC-006 (blind 5/5 identification) is a human review step at PR time, not CI. Depends on T003–T011.
- [X] T013 Commit on `027-unique-ore-icons` (the mandatory after-implement hook `speckit.git.commit-push` commits/pushes), then watch CI: GitHub Actions must run `tests/unit/ui/OreIcon.test.tsx` green (SC-005; quality gate #2 CI half). **PR only after asking the owner; merge only on an explicit owner request.** Depends on T012.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (frontend-design gate) — after T001; **blocks T003–T007** (every UI-layer edit).
- **US1 (Phase 3)**: after T002 — T003 ∥ T004 (different files), then T005 → T006 (same file, sequential), then T007.
- **US2 (Phase 4)**: after T008's prerequisites — T008 after T007; T009 after T003–T008.
- **Polish (Phase 5)**: after all stories — T010 ∥ T011 once code is final; T012 after all; T013 last.

### Within Each User Story

- Implementation before its test file (T007 asserts the authored art; CI-only — not run locally, so "fail first" is unobservable and tests come after implementation, matching research R4 and the plan outline).
- Palette entries (T003) before motif cases (T005/T006): motifs consume `ORE_COLORS` keys.

### Parallel Opportunities

- Single implementer: strictly sequential T001 → T013 (all art work shares the two source files).
- If split: T003 ∥ T004 (oreColors.ts vs OreIcon.tsx); T010 ∥ T011 after code is final.

---

## Implementation Strategy

### MVP First (US1, Phases 1–3)

1. T001 setup, T002 frontend-design gate.
2. T003 palette entries + coal update; T004 iron fallthrough; T005/T006 the 46 motif cases.
3. T007 the CI test file encoding the acceptance bar.
4. **STOP and VALIDATE**: SC-001…SC-004 asserted by CI (T007); typecheck/lint green locally.

### Incremental Delivery

5. T008/T009: contract + surface verification, programmatic visual pass (US2).
6. T010–T013: ledger, debt sweep, scope audit, commit + CI, PR only after asking the owner.

---

## Notes

- **Binding art source**: `specs/027-unique-ore-icons/preview-v2.html` is the ONLY source of per-ore art and palettes (FR-004). Mechanical conversion only (research R3) — no redrawing, no re-derivation, no "improvements".
- **Superseded attempt**: a stopped worker workspace (oyster, branch `HOT5/feat-unique-ore-icons`) exists from the pre-SDD direct-implementation attempt — superseded by this cycle; the implement step decides reuse vs a fresh worker. Do not reuse its art without checking it against preview-v2.html.
- **No retired requirements**: claude-mem is RETIRED (Constitution v3.0.0, Principle VIII) — no memory-capture task; the Feature Ledger (T010) replaces it.
- **Constraints**: UI-only scope (FR-007); public contract unchanged, zero consumer edits (FR-008); legacy dead keys stay (FR-006); npm, not pnpm; tests CI-only; owner rules — PR only after asking, merge only on explicit request.