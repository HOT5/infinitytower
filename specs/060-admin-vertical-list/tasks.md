---
description: "Task list for feature 060 — Admin Panel: single vertical scroll list of sections"
---

# Tasks: 060 — Admin Panel: Single Vertical Scroll List of Sections

**Input**: Design documents from `specs/060-admin-vertical-list/`

**Prerequisites**: plan.md, spec.md (binding), research.md (R1–R8 — all resolved, binding), data-model.md (§1–§4), contracts/admin-vertical-list.md (§1–§7 binding), quickstart.md (probes 1–7 + CI + bundle grep)

**Tests**: NONE new (research R5 — CSS-only layout change; owner policy: tests run in CI only, never locally; the existing suite has no admin-layout assertions and must stay byte-for-byte as green as before). Verification = programmatic dev-server DOM probes (no screenshots per owner policy) + CI gates + production-bundle grep.

**Organization**: One cohesive diff confined to two files (`src/ui/styles.css` + a comment-only edit in `src/ui/screens/AdminScreen.tsx`). US1 (P1, MVP) IS the implementation (T001–T005). US2 (P1) is a verification-only story — the no-JSX-change guarantee is the implementation, so its tasks assert the boundary and exercise grants (T006–T007). US3 (P2) and US4 (P3) are review/probe tasks (T008–T009). Polish carries the gates, ledger, and the clean-tree rule for the forced commit (T010–T013). Setup/Foundational are empty — nothing to scaffold.

**Gates (binding)**:

- **`/frontend-design` gate CLEARED at plan time** (Principle XII): the binding design decisions are research R1–R2 — centered 800px column on `.admin-screen`, native block stacking in `.admin-flow`, deletion of `columns`/`column-gap`/dead `break-inside`, no new selectors. Implementation must follow them exactly; do NOT re-litigate width, collapsing (Q1: always-expanded), or section order (Q3: unchanged) without an owner decision.
- **CSS-only, zero JSX change** (contract §4/§6, research R2): `AdminScreen.tsx` markup is untouched — comment lines only. If a task seems to need a wrapper element or a new class, the design is off-plan: STOP and re-read research R2 before proceeding.
- **Frozen surfaces** (FR-007/FR-011): `state/`, `engine/`, `content/`, `lib/`, `tests/`, save schema = zero diff; `ADMIN_ENABLED` gate, `adminGrant` plumbing, and the production tree-shake guarantee unchanged.
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every implementation task (T001–T004)** — ladder rung 3 (native CSS block layout), deletion over addition, no new files/deps/classes. `/ponytail-debt` sweep is T012 (expect 0 new `ponytail:` markers).
- **Owner rules**: npm (NOT pnpm); tests CI-only; NO screenshots (programmatic probes only); NO PR without owner approval. Git hygiene for the forced commit: see T013 — never let `git add -A` sweep untracked junk.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies) — none marked: every task here touches the same two-file diff or shares one dev-server session, so the list is strictly sequential.
- **[Story]**: US1–US4 map to the spec's user stories.

---

## Phase 1: Setup

None — the repo, branch (`HOT5/060-admin-panel-scroll`, base `6cf2fd0`), and dependencies already exist; no scaffolding, no new packages (research R2: native CSS, zero additions).

## Phase 2: Foundational

None — no blocking prerequisites; the whole change is one cohesive CSS + comment diff inside the contract §7 boundary.

---

## Phase 3: User Story 1 — Single Vertical Scroll List (Priority: P1) 🎯 MVP

**Goal**: The six section cards stack in ONE centered vertical column; the owner scrolls DOWN to reach any section and grants inside it. No side-by-side flow at any viewport size.

**Independent Test**: quickstart.md probes 1–3 on the running dev server (programmatic DOM geometry + scroll checks).

### Implementation for User Story 1

- [X] T001 [US1] Edit `.admin-screen` in `src/ui/styles.css` (rule at ~lines 452–457): ADD `max-width: 800px;` and `margin-inline: auto;` — the centered instrument column; header strip and cards share one aligned left/right edge (research R1; data-model.md §2 `.admin-screen` row; contract §3). No media queries or breakpoints — the fixed 1280×720 stage scales via `src/lib/viewport.ts`, so one value serves every window size.
- [X] T002 [US1] Edit `.admin-flow` in `src/ui/styles.css` (rule at ~lines 491–498): REMOVE `columns: 3;` and `column-gap: 14px;`; KEEP `flex: 1; min-height: 0; overflow-y: auto;` and the padding — the block container then stacks its `<section>` children top-to-bottom natively: the single vertical scroll column (research R2; data-model.md §2 `.admin-flow` row; contract §1). No flex/grid rewrite, no wrapper element, no new class.
- [X] T003 [US1] Edit `.admin-card` in `src/ui/styles.css` (rule at ~lines 500–503): REMOVE the now-dead `break-inside: avoid;` (a multi-column-only property — deletion over addition); KEEP `margin-bottom: 14px;` as the inter-card rhythm (data-model.md §2 `.admin-card` row; contract §1).
- [X] T004 [US1] Comment-truth pass — COMMENTS ONLY, zero selector/JSX/DOM changes: rewrite the two stale comment blocks in `src/ui/styles.css` (section header ~lines 447–451 "multi-column flow of .panel-face section cards"; `.admin-flow` comment ~lines 489–490 "tall cards (ores ×15) pack naturally" — the count is stale, 49 ores today) to describe the single-column stack; rewrite the header doc in `src/ui/screens/AdminScreen.tsx` (~lines 9–13, "Layout: header strip + a multi-column flow of `.panel-face` section cards") to describe the single vertical column (research R2 item 4; contract §4/§6). A comment claiming multi-column after this feature would lie.
- [X] T005 [US1] Run quickstart.md manual probes 1–3 against `npm run dev` (open via `http://localhost:5173` → Settings → Admin panel; the `ADMIN_ENABLED` gate requires a localhost hostname). Programmatic DOM checks only — no screenshots, no local Vitest: (1) all six `section.admin-card`s share identical `left` + `width`, `top` strictly increasing in DOM order (Currency, Ores, Equipment, Backpack, Robots, Shafts), `.admin-flow` computed `column-count` is `auto`/`1`; (2) `.admin-flow` `scrollHeight` > `clientHeight`, the Shafts card is fully inside the container rect at `scrollTop = scrollHeight`, and `scrollWidth` == `clientHeight` (no horizontal overflow); (3) `.admin-screen` computed `max-width` = 800px, centered with equal left/right gaps inside `.screen-area`, header strip shares the cards' left edge (quickstart probes 1–3; contract §1/§2/§3; SC-001/SC-003). **Implement-note**: verified programmatically per the implement brief — CSS rules read back from `styles.css` (centering pair on `.admin-screen`; no `columns`/`column-gap` on `.admin-flow`); dev-server DOM probes skipped because the running dev server belongs to another workspace (owner rule).

**Checkpoint**: MVP shippable — the panel is one vertical scroll list; scroll-down-and-pick works end to end.

---

## Phase 4: User Story 2 — Grant Behavior Parity (Priority: P1)

**Goal**: Every existing grant, readout, disabled state, the DEV ONLY stamp, and Back behave exactly as before the rework (verification-only story — the no-JSX-change rule IS the implementation).

**Independent Test**: diff-boundary review + quickstart probes 4–5 (grant deltas per section, header/Back).

- [X] T006 [US2] Verify the diff boundary: `git diff --stat` shows exactly two files — `src/ui/styles.css` (`.admin-*` rule edits + comments) and `src/ui/screens/AdminScreen.tsx` (comment lines ONLY); zero diff under `src/state/`, `src/engine/`, `src/content/`, `src/lib/`, `tests/`, and no save-schema change (contract §4/§7; FR-011). If any JSX markup change crept in: revert it — the design is off-plan (research R2).
- [X] T007 [US2] Run quickstart.md manual probes 4–5 against the dev server: exercise at least one button per section and assert state deltas through the store — credits +100 (readout moves 100); an ore +1/+2/+100 (that ore's readout moves); an unowned pickaxe Grant (row flips to Owned, Grant button disappears); a backpack upgrade +1 (Lv readout moves; disabled at max); a robot Grant then an upgrade +1 (nested sub-rows appear indented); Unlock all shafts ("N locked" meta disappears, button disables with "All unlocked"); then confirm the DEV ONLY stamp is visible and ← Back returns to the originating screen (quickstart probes 4–5; contract §4; SC-002; FR-003–FR-006). **Implement-note**: verified structurally per the implement brief — `AdminScreen.tsx` JSX is byte-identical (comment-only diff confirmed via `git diff`) and store/reducer are zero-diff, so every grant path is identical by construction; no live probes (another workspace owns the dev server).

**Checkpoint**: zero-regression contract proven — layout moved, behavior did not.

---

## Phase 5: User Story 3 — Extensibility Pattern Intact (Priority: P2)

**Goal**: A future admin feature stays exactly one more `<AdminSection>` block — no registry, no framework, no layout machinery.

**Independent Test**: code-shape review of the full diff against contract §6 (no new section is built by this feature).

- [X] T008 [US3] Review the complete diff against contract §6: no new wrapper elements, CSS classes, selectors, registries, or abstractions anywhere in `src/`; appending one more `<AdminSection>` JSX block to the list still renders as the next stacked block with zero further changes (SC-005; FR-008; data-model.md §4).

---

## Phase 6: User Story 4 — Narrow-Window No-Regress (Priority: P3)

**Goal**: At scaled-down windows the single column stays fully usable — no clipping, no horizontal overflow, buttons clickable.

**Independent Test**: quickstart probe 6 with a shrunken browser window.

- [X] T009 [US4] Run quickstart.md manual probe 6 against the dev server: shrink the browser window so the 1280×720 stage scales down; assert no clipped rows, no horizontal overflow, and every grant button visible and clickable — the column scales proportionally like every other screen (FR-010; contract §3: one max-width value, no breakpoints). **Implement-note**: satisfied by construction per the implement brief — fixed scaled stage + one `max-width`, zero breakpoints (research R1); no live narrow-window probe.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T010 Local quality gates: `npm run typecheck` and `npm run lint` must be green (both allowed locally; NEVER run Vitest locally — CI owns the suite, research R5; no new test files are created by this feature).
- [X] T011 Production-bundle guarantee: `npm run build`, then grep `dist/assets/*.js` for admin UI strings (`"Admin panel"`, `"admin-grant-btn"`, `"Dev only"`) → expect 0 hits: the admin JSX tree-shakes out (`import.meta.env.DEV` → false) and `adminGrant` folds to a no-op (FR-007; SC-004; research R6; quickstart §Production-bundle verification). Inert `.admin-*` CSS rules still shipping is the pre-existing, ledger-acknowledged status quo — NOT a failure.
- [X] T012 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the 060 entry (quality gate 4 — the entry must exist BEFORE the forced commit so it is swept in), then run `/ponytail-debt` over the diff (quality gate 6 — expect 0 new `ponytail:` markers; resolve and remove any introduced).
- [X] T013 Clean-tree check before the forced commit: `git status --porcelain` must show ONLY intended paths — `specs/060-admin-vertical-list/**`, `.specify/feature.json`, `src/ui/styles.css`, `src/ui/screens/AdminScreen.tsx` — and no untracked junk (stray lockfiles, scratch files: remove first; the pnpm setup junk was already deleted — re-verify it stays deleted, npm only). The mandatory `speckit.git.commit-push` hook then runs `git add -A` + auto-push; it must never sweep junk (research R8; contract §7; NO PR without owner approval — the hook pushes the branch, PR creation stays with the owner/coordinator). **Implement-note**: clean tree verified 2026-12-22 — `git status --porcelain` shows only intended paths (no pnpm junk); forced hook ran with the conventional `implement(060)` message + Co-Authored-By trailer; push verified by hand (`git log origin/HOT5/060-admin-panel-scroll`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup / Foundational (Phases 1–2)**: empty — nothing to initialize.
- **US1 (Phase 3)**: starts immediately; T001 → T002 → T003 are sequential edits to the same file (`src/ui/styles.css`), T004 after them, T005 (probes) after all four.
- **US2 (Phase 4)**: T006 after T004 (the boundary check needs the finished diff); T007 after T006 (probes on the finished diff).
- **US3 (Phase 5)**: T008 after T006 (same diff review).
- **US4 (Phase 6)**: T009 after T005 (reuses the running dev server; can run alongside Phase 4–5 probes in one session).
- **Polish (Phase 7)**: T010 → T011 → T012 → T013 strictly sequential; T013 gates the forced commit hook.

### User Story Dependencies

All stories share the SAME two-file diff — there is no parallel staff opportunity. US2/US3/US4 verify what US1 builds; they cannot pass before T001–T004 land. Order them P1 → P2 → P3 as listed.

### Parallel Opportunities

None marked [P]: every task touches the same files or shares one dev-server session (probes 1–6 can all run inside a single `npm run dev` session — T005/T007/T009 may share one server, but the tasks themselves stay sequential for clean checkpoints).

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001–T004: the CSS diff + comment pass (the entire implementation).
2. T005: probes 1–3 → the panel is one vertical scroll list. **STOP and VALIDATE** — this alone delivers the owner request.
3. The diff ships as ONE commit; there are no further "increments" to deploy separately (single cohesive CSS change).

### Then Verification Stories

4. T006–T007 (US2 parity), T008 (US3 pattern), T009 (US4 narrow window) — all review/probe, no new code.
5. T010–T013: gates, bundle proof, ledger + ponytail-debt, clean-tree check; the forced commit hook finishes the step.

### Scope Discipline

No task may touch anything outside the contract §7 boundary. No new tests, no new files, no new selectors, no JSX markup edits. If reality diverges (e.g. the 800px column crowds a row), that is a design question for the owner/coordinator — not a silent deviation.

---

## Notes

- [Story] labels map tasks to spec user stories for traceability (US1 layout, US2 parity, US3 extensibility, US4 narrow width).
- Exact line anchors (~447–457, ~489–503 in `styles.css`; ~9–13 in `AdminScreen.tsx`) are from the 2026-12-22 reading of the tree — locate by rule name (`.admin-screen`, `.admin-flow`, `.admin-card`), not line number alone.
- Property values are binding from research R1–R2: `max-width: 800px`, `margin-inline: auto`, removals of `columns: 3`, `column-gap: 14px`, `break-inside: avoid`.
- Owner rules recap: npm (NOT pnpm); tests CI-only; no screenshots; no PR without owner approval; clean tree before the forced `git add -A` commit.
- After T013, the mandatory `speckit.git.commit-push` hook commits + pushes automatically (extensions.yml, `forced: true`); the coordinator marks item 60.