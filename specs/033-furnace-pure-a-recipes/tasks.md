---

description: "Task list for feature 033 (HOT-17): copper furnace recipe row becomes the pure-A icon flow (ore icon → bold arrow → copper ingot icon, conversion demoted below, no title); new IngotIcon component; 'Smelt' prefix dropped from all 9 recipe names + 2 stale research descriptions"
---

# Tasks: 033 — Furnace Pure-A Recipe Rows + Copper Bar Icon

**Input**: Design documents from `specs/033-furnace-pure-a-recipes/` (spec.md, plan.md — "Key implementation decisions (binding for tasks)" 1–7 are BINDING, research.md R1–R7, data-model.md §1–§3, contracts/ui-contract.md §1–§4, quickstart.md scenarios 1–7)

**Tests**: Required — plan decision 5 (TDD). **CI-only** (owner policy — never run vitest locally; local gates are `npm run typecheck` + `npm run lint`; GitHub Actions runs `npm test` on the PR push). Test updates land in the SAME commit as the implementation; fail-first is not locally observable.

**Organization**: US1 (P1 — copper flow row, 🎯 MVP) consumes the US2 (P2) `IngotIcon` asset (plan decision 3); US3 (P3 — rename) is independent (Constitution VI — each ships alone). A single Sonnet-tier implementer (Principle IX) owns the whole diff and its PR; execution follows the dependency order in "Dependencies & Execution Order" below. Pure-A is owner-approved — do not re-litigate the layout (research R1); copper only this cycle (iron gets its flow + ingot in a later cycle — spec assumptions).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 map to spec.md user stories
- Exact file paths in every description
- **UI gate**: tasks marked `⚠ XII` write UI code — the `/frontend-design` skill (T002) MUST have run first (Constitution XII); per plan decision 7 the gate precedes ANY implementation task

## Path Conventions

Single-project repo root: `src/`, `tests/`, `.specify/`, `specs/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner's freshness rule; no code changes.

- [ ] T001 Confirm branch `033-furnace-pure-a-recipes` is checked out (stacked on `031-followup-market-bars` head `508f7a1` per the owner stacking rule — PR #43 and #44 verified OPEN at plan time 2026-12-18; if BOTH merged before implement, rebase onto main first), at `ccec234` (plan commit) or later, after `git fetch --all --prune`; working tree clean apart from untracked `specs/032-environmental-hazards/` (belongs to a paused 032 chat — NEVER commit or delete it; stash with `git stash push -u -m '032 pause' -- specs/032-environmental-hazards/` before any `git add -A` wrapper run, pop after); then `npm install` once if `node_modules` is absent (npm — NEVER pnpm; if a worker install stalls on pnpm, use `npm install` and continue, do not restart the worker).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The Constitution XII gate — no implementation task starts before it.

**⚠️ CRITICAL**: Constitution XII + plan decision 7 — `/frontend-design` MUST run BEFORE any implementation task (T003–T010).

**⚠️ CRITICAL**: The ponytail skill (full) MUST be engaged for EVERY code task (Principle X) — no implementation task starts unless it is active; `/ponytail-debt` runs post-implementation (T012).

- [ ] T002 Run the `/frontend-design` skill gate for this feature's UI surfaces: (1) the copper flow row (FR-001–FR-003 — icon-flow main line, demoted conversion sub-line, no title block), (2) the copper ingot icon art (FR-006 — 3D ingot: perspective top face + specular highlight). Binding design input: plan decisions 2–3, contracts/ui-contract.md §1/§3 (DOM shape and class names are the contract; palette from `ORE_COLORS.copper` only), and mockup v5 at `C:\Users\danii\AppData\Roaming\orca\chat-scratch\d12c7eb601172b6c3731957093acf62f\furnace-full-screen-mockup-v5.html` — its pixel values are ILLUSTRATIVE (research R7): the real screen's 40px `OreIcon` size and the owner bullet "ingot the same size as the ore icon" are authoritative. Gate output (the binding design decision): arrow size/weight/color, sub-line size/muted color, icon box + gaps — within the contract constraints; grid template unchanged (contract §3). No new components, screens or states beyond the contract.

**Checkpoint**: Gate cleared — implementation tasks are unblocked. Implementation routes to a Sonnet-tier worker in its workspace (Principle IX); the worker owns the whole diff and its PR.

---

## Phase 3: User Story 1 — Copper recipe row reads as an icon flow (Priority: P1) 🎯 MVP

**Goal**: The copper recipe row's main line is an icon flow — copper ore icon, big bold arrow, copper-bar ingot icon at the same size — with the written conversion ("10 Copper → 1 Copper Bar") demoted to small text underneath and no recipe title (FR-001–FR-003). The right cluster (timer, held/needed, Queue button) is unchanged (FR-004); the button still announces the recipe to assistive technology (FR-010); gating and queueing unchanged (FR-009).

**Independent Test**: Open the Furnace screen and look at the copper row: main line ore icon → arrow → ingot icon, small conversion text under it, no title; right cluster unchanged. (Quickstart scenarios 1, 3, 6, 7; CI via T003.)

### Tests for User Story 1

> **NOTE: CI-only per owner policy — the update lands in the SAME commit as the implementation (intermediate commits must not be red in CI); fail-first is not locally observable.**

- [ ] T003 [P] [US1] Update `tests/unit/ui/FurnaceScreen.test.tsx` per plan decision 5: (a) name locators — lines 71 and 101 `"Queue Smelt Copper"` → `"Queue Copper"`; line 95 copper-row locator `getByLabelText(/Smelt Copper/)` → bare-name match (`/Copper/` — still matches the disabled `"Copper: Need …"` aria-label after the T008 rename); (b) ADD copper flow-row assertions: the copper row contains a `.furn-flow` holding the ore icon + `.furn-flow__arrow` + the ingot icon (`.ingot-icon`), NO `.furn-recipe-row__name` element on the row (FR-002), and `.furn-flow__sub` shows "10 Copper → 1 Copper Bar" (FR-003); (c) a non-copper row (e.g. iron) keeps `__name` + `__detail` and has no `.furn-flow*` elements (FR-007). Follow the file's established testing-library idioms (class queries via `.closest(".furn-recipe-row")`, line 95). CI-only. Depends on T001; lands with T005/T006/T008.

### Implementation for User Story 1

- [ ] T004 [P] [US1] Add the optional `iconFlow?: boolean` field to `SmeltRecipeDef` (`src/content/mining.ts:280`) with the doc comment from data-model.md §1 (`SmeltRecipeDef.iconFlow` — pure-A icon-flow row, 033; display-only; never persisted), and set `iconFlow: true` on `smelt-copper` only (`src/content/mining.ts:1138`); all other recipes omit it (FR-007/FR-008 — classic layout byte-identical apart from the name). NO validator change: an optional display flag needs no `validateMiningContent` branch (data-model.md §1 — no invariant to protect). Depends on T001. Same file as T008 (sequential).

- [ ] T005 ⚠ XII [US1] Add the flow-row branch to the recipe-row map in `src/ui/screens/FurnaceScreen.tsx` (lines 154–196) per plan decision 2 + contracts/ui-contract.md §1: the row div gains the `furn-recipe-row--flow` modifier when `recipe.iconFlow`; inside `__who`, branch on the flag — flow variant: a `.furn-flow` line holding `<OreIcon oreId={recipe.inputOreId} size={40} />`, `<span className="furn-flow__arrow" aria-hidden="true">→</span>`, `<IngotIcon barId={recipe.outputBarId} size={40} />`, then a `.furn-flow__sub` line carrying the same conversion string the classic `__detail` builds (`formatInt(inputQty) {oreName} → formatInt(outputQty) {barName}`); NO `__name` element on the flow row (FR-002). The right cluster (`__duration`, `__held`, Queue button — lines 180–193) is written ONCE and shared by both variants, untouched (FR-004); the aria-label logic stays as-is (FR-010 — after T008 the button reads "Queue Copper" / "Copper: <reason>"). The research-gating filter (lines 142–153) and the Queue section (lines 95–134) are untouched (FR-009; contract §4). Requires T002 (⚠ XII gate), T004 (`iconFlow` flag), T007 (`IngotIcon` component). Depends on T001.

- [ ] T006 ⚠ XII [P] [US1] Add the CSS to `src/ui/styles.css` next to the `.furn-recipe-row` block (lines 2642–2697) per contracts/ui-contract.md §3: `.furn-recipe-row--flow .furn-recipe-row__who` (column variant: `flex-direction: column; align-items: flex-start;` small gap), `.furn-flow` (centered flex row, small gap), `.furn-flow__arrow` (big bold copper-toned glyph — mockup v5 ~22px/800; the T002 gate confirms), `.furn-flow__sub` (small muted text — mockup v5 ~12px `--mut`; gate confirms), `.ingot-icon { display: block }` (match `.ore-icon`, line 1215). The `.furn-recipe-row` grid template stays as-is (contract §3 — the first column already absorbs the wider flow block via `minmax(0, 1.6fr)`); if the T002 gate finds overflow on the standard 1280×720 viewport, adjust only inside these rules (spec edge case: no overlap/wrap). Parallel with T005 (different files). Requires T002. Depends on T001.

**Checkpoint**: US1 holds — the copper row is an icon flow with the demoted conversion and no title; right cluster, gating and queueing unchanged (SC-001 via quickstart scenarios 1, 3 + CI T003). The flow row renders only once T007's `IngotIcon` exists (T005 consumes it).

---

## Phase 4: User Story 2 — Copper bar ingot icon exists (Priority: P2)

**Goal**: A new `IngotIcon` component keyed by bar id renders the copper bar as a 3D ingot (perspective top face + specular highlight) in the copper palette matched to the existing copper ore dots, consistent with feature 027's unique icon system (FR-006). Unknown bar ids render nothing — the iron cycle adds its own case (seam, not speculation; plan decision 3).

**Independent Test**: The ingot icon renders at the row's icon size (40px box, same as the ore icon), reads as a copper ingot (not a coin, not a flat rectangle), and matches the copper palette of the existing copper ore icon. (Quickstart scenario 2; DOM presence covered by T003; the aesthetic verdict is the owner's visual sign-off per the UI validation policy.)

### Implementation for User Story 2

- [ ] T007 ⚠ XII [P] [US2] Create `src/ui/components/IngotIcon.tsx` per plan decision 3 + data-model.md §3: props `{ barId, size? }` (size default 16, matching the `OreIcon` convention — the flow row passes 40); return `<svg className="ingot-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">` mirroring `OreIcon`'s return shape (`src/ui/components/OreIcon.tsx:682–689`). Copper case: ingot geometry adapted from the mockup v5 ingot polygons (perspective top face + specular highlight), colors drawn from `ORE_COLORS.copper` only (`src/ui/components/oreColors.ts` — `#fdba74` light / `#fb923c` body / `#c2410c` shade; FR-006 + contract §1). Unknown barId renders `null` (empty default — the iron case is a later cycle, not speculation). Do NOT extend `OreIcon` (plan decision 3 — bars are not ore; the rock-chunk base does not apply; the two id namespaces stay separate). Requires T002. Depends on T001. T005 consumes this component.

**Checkpoint**: The US2 asset exists — T005 renders it; the icon is verified visually against quickstart scenario 2 (owner sign-off).

---

## Phase 5: User Story 3 — Recipe names lose the "Smelt" prefix (Priority: P3)

**Goal**: Every furnace recipe display name becomes the bare ore name — "Copper", "Iron", "Magnetite", … (FR-005/SC-002); the two research-node descriptions that quote the old recipe names are de-staleed (plan decision 4). Ids, quantities, durations, engine and saves untouched — `displayName` is display-only (data-model.md §2).

**Independent Test**: Open the Furnace screen and read every recipe name: none begins with "Smelt"; everything else on the rows is untouched; the iron row keeps its classic layout with no ingot icon (FR-007). (Quickstart scenarios 4, 5; CI via T009/T010.)

### Implementation for User Story 3

- [ ] T008 [US3] Rename in `src/content/mining.ts` per plan decision 4: the 9 `smeltRecipes` `displayName` values "Smelt X" → "X" (lines 1138–1147: Copper, Iron, Magnetite, Cassiterite, Cinnabar, Sulfur, Ruby, Gold, Redstone — `id`, `inputOreId`, `inputQty`, `outputBarId`, `outputQty`, `durationMs` untouched); de-stale the two research-node descriptions — gold-smelting (line 1167: "Unlock the Smelt Gold furnace recipe…" → "Unlock the Gold furnace recipe…") and redstone-smelting (line 1183, same edit) — one-word edits so the Research screen stops advertising names that no longer exist (research R5). FR-010 holds structurally: the button aria-label stays `Queue ${displayName}` / `${displayName}: ${reason}` → "Queue Copper". Same file as T004 (sequential). Depends on T001.

- [ ] T009 [P] [US3] Update `tests/unit/ui/research-gating.test.tsx` regexes to bare names per plan decision 5 / research R6 (lines 64–77): `/Smelt Copper/` → `/Copper/` (lines 64–65 — including the comment's reason-string example "Smelt Copper: Need …" → "Copper: Need …"), `/Smelt Gold/` → `/Gold/` (lines 67, 75), `/Smelt Redstone/` → `/Redstone/` (lines 68, 77) — anchored to the button names, not bar names. CI-only. Depends on T001. Parallel with T010 (different files).

- [ ] T010 [P] [US3] Add the SC-002 guard to `tests/unit/content/mining-content.test.ts`: one assertion in the `smeltRecipes` loop (lines 147–148) that no recipe `displayName` starts with "Smelt" (mechanically checks SC-002/FR-005; plan decision 5). De-stale the cosmetic comment at `tests/unit/mining/furnace.test.ts:318` ("Smelt Gold / Smelt Redstone are declared by…" → bare names — the recipes are now "Gold"/"Redstone"). CI-only. Depends on T001. Parallel with T009 (different files).

**Checkpoint**: All stories functional — names are bare ore names everywhere (SC-002 via the T010 guard + quickstart scenario 4); iron and other rows keep their layout with shortened names only (SC-004 via quickstart scenario 5); gating/queueing unchanged (SC-003).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Scope audit, local gates, debt sweep, ledger, ship flow.

- [ ] T011 Verify the scope gates: `git diff --stat` shows changes ONLY in the plan's file set — `src/content/mining.ts`, `src/ui/screens/FurnaceScreen.tsx`, `src/ui/components/IngotIcon.tsx` (new), `src/ui/styles.css`, `tests/unit/ui/FurnaceScreen.test.tsx`, `tests/unit/ui/research-gating.test.tsx`, `tests/unit/content/mining-content.test.ts`, `tests/unit/mining/furnace.test.ts` (cosmetic comment only). No engine/state/save changes, no migration, no schema bump (data-model.md §2), no new dependencies (ponytail rung 4), queue-section rows untouched (contract §4). `npm run typecheck` and `npm run lint` green locally — NO local test runs (owner policy; CI runs them). Quickstart scenarios checkable programmatically (1, 3–7) validated DOM-first per the UI validation policy (Playwright MCP, DOM/state only; screenshots only as a last resort per the owner rule). Depends on T003–T010.

- [ ] T012 Run `/ponytail-debt` over all files changed by this feature; every introduced `ponytail:` comment resolved and removed (or promoted to a tracked TODO if genuinely deferred to a future spec) — Constitution X / quality gate 6. Depends on T011.

- [ ] T013 Update the Feature Ledger `.specify/memory/roadmap.md` to reflect the new current state (quality gate 4; plan decision 7 — at implement). Depends on T011.

- [ ] T014 Commit on `033-furnace-pure-a-recipes` (message style `feat(033)` / `tasks(033)`; scope `git add` to the changed files + `specs/033-furnace-pure-a-recipes/` — NEVER `git add -A` while `specs/032-environmental-hazards/` is untracked: stash it first, pop after; `.specify/extensions/.cache/` is gitignored but verify with `git show --stat` anyway; known PS 5.1 gotcha — the mandatory after-implement hook `speckit.git.commit-push` wrapper trips on git stderr (LF/CRLF warnings) and exits 1 even when the step succeeded: verify repo state by hand with `git log` / `git show --stat`; if a crashed wrapper left a stale `.git/index.lock`, confirm no git.exe is running, then remove it). Then the implement step creates the PR (**pre-approved in this Linear flow**; stacked base = `031-followup-market-bars` while PR #43/#44 are open — rebase onto main ONLY if both merged first; merge ONLY on explicit owner request) and owns it until ready to merge: watch GitHub Actions (`npm test` green — no NEW failures), fix what fails or is asked, comment the PR link on Linear HOT-17 (PR created = in review per the owner Linear rule — there is no review status in Linear), comment results on item 39, then hand off one-way to the coordinator chat. Never two tasks at once. Depends on T011, T012, T013.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies.
- **Foundational (Phase 2)**: T002 (`/frontend-design` gate) — after T001; **blocks every implementation task** (plan decision 7).
- **US1 (Phase 3)**: T003 ∥ T004 ∥ T006 ∥ T007 authored/landed together (different files); T005 requires T004 + T007 + T002; T003 lands with T005/T006/T008 in the same commit.
- **US2 (Phase 4)**: T007 — requires T002; T005 (US1) consumes it → in the single-worker order T007 runs BEFORE T005.
- **US3 (Phase 5)**: T008 after T004 (same file `src/content/mining.ts` — sequential); T009 ∥ T010 (different files).
- **Polish (Phase 6)**: T011 after T003–T010; T012 after T011; T013 after T011; T014 last.

### User Story Dependencies

- **US1 consumes US2's asset**: the flow row (T005) imports `IngotIcon` (T007) — plan decision 3 / Constitution Check VI ("US2 is the P2 asset US1 consumes"). Phases stay in priority order per the template; the single worker executes in the dependency order below.
- **US3 is independent** of US1/US2 (Constitution VI) — it shares only `src/content/mining.ts` with T004 (sequential, not parallel).
- Each story is independently testable at its checkpoint.

### Single-Worker Execution Order

T001 → T002 → T003 (tests first, CI-only) → T004 → T007 → T005 → T006 → T008 → T009 ∥ T010 → T011 → T012 → T013 → T014.

### Within Each User Story

- CI-only policy: the test updates (T003, T009, T010) and the implementation land in the SAME commit; fail-first is not locally observable.
- Content flag before the UI branch (T004 before T005); asset before consumer (T007 before T005).
- Implementation before polish gates.

### Parallel Opportunities

- T003 ∥ T004 ∥ T006 ∥ T007 ∥ T009 ∥ T010 (different files) — but one worker runs them in one diff in dependency order anyway.
- The [P] pairs only matter if the work is split.

---

## Implementation Strategy

### MVP First (US1 — the owner-approved core; it consumes the US2 asset)

1. T001 setup; T002 `/frontend-design` gate.
2. T003 (tests first) + T004 (content flag) + T007 (IngotIcon) + T005/T006 (flow row + CSS) → quickstart scenarios 1–3.
3. T008 + T009 + T010 (rename + test de-stale) → quickstart scenarios 4–5.
4. **STOP and VALIDATE**: T011 scope audit + typecheck/lint + quickstart DOM scenarios 6–7.
5. T012 debt sweep → T013 ledger → T014 commit + PR + CI + Linear HOT-17 + item 39.

### Notes

- **Owner decisions are baked in** (spec.md input + assumptions, item 39): pure-A layout (the hybrid was rejected — do NOT re-litigate, research R1); copper only this cycle (iron gets its flow + ingot later); mockup v5 bullets are authoritative, its pixels illustrative (research R7). Do NOT re-litigate.
- **Constraints**: stacked branch (`033-furnace-pure-a-recipes` from `031-followup-market-bars` head `508f7a1`; PR #43/#44 open — untouched; rebase onto main at implement ONLY if both merged first); npm, never pnpm; tests CI-only (local gates typecheck + lint); ponytail skill full for ALL code tasks (Principle X) with `/ponytail-debt` after implementation (T012); `/frontend-design` before any implementation task (Principle XII, T002); no new dependencies (ponytail rung 4); implementation routes to a Sonnet-tier worker in its workspace (Principle IX) — one worker owns the whole diff and its PR.
- **No save change** (data-model.md §2): `displayName` and `iconFlow` are never serialized; recipe `id`s (the saved reference) are stable — no migration, no schema bump, engine untouched.
- **Untracked `specs/032-environmental-hazards/`** belongs to a paused chat — never commit or delete it; stash around any `git add -A` wrapper run.
- **Dev server**: per quickstart — detached via the WMI rule (log `%TEMP%\it-dev.log`, http://localhost:5173/); never touch the owner's terminals.
- **UI validation policy**: programmatic checks FIRST (Playwright MCP, DOM/state only); screenshots only as a last resort via a fresh-context subagent — at most two (before/after), text verdict only; more → ask the owner.
- **Linear flow**: HOT-17 is this feature's issue; PR created = in review — comment the PR link on HOT-17; merge ONLY on explicit owner request.
- Check off each task in this file as it completes; docs commit style `tasks(033)`.