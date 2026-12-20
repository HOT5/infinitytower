---

description: "Task list for feature 040 — Full App Redesign (mock pages)"
---

# Tasks: Full App Redesign — UX + Singularity Visual Layer

**Input**: Design documents from `/specs/040-full-app-redesign/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R11), data-model.md (§1–§4), contracts/mock-pages.md, quickstart.md

**Tests**: No TDD tasks — the spec does not request a test suite. The Playwright walk (Phase 8) is the programmatic verification gate; Vitest stays untouched (standing rule: CI-only).

## ⚠ Binding override — self-contained pages (coordinator decision)

This decision **overrides** plan.md Summary item 1, research R1/R3, and contracts §1–§2's shared-asset file layout:

- **Every mock page is strictly self-contained**: all CSS, JS, and fonts (base64 `@font-face`) inlined **inside each HTML file**. Zero external references AND zero relative references (`<link href>`, `<script src>` to sibling files are forbidden — the owner reviews from a phone via a single artifact link per file; relative links do not resolve on share.orca.dev).
- The eight pages from the spec coverage table stay as separate files, plus `logo.html` (9 HTML files total).
- Duplicated inline assets across pages are acceptable — phone correctness wins over DRY.
- **Authoring strategy**: canonical shared blocks are authored once in `docs/mocks/040/_shared/` (authoring source only — no page ever links to it) and copied verbatim into every page. `_shared/` exists to prevent copy drift, not as a runtime asset.
- The contract's DOM hooks (`[data-shell]`, `[data-tab]`, `[data-panel]`, `[data-action]`, `[data-pops]`, `body[data-page]`, `#shell` mount), navigation mechanics (§4), interaction contract (§5), and walk assertions (§6) **remain binding** — only the assembly changes (identical inline copies per page instead of `assets/mocks.js`).
- **All work stays in `docs/mocks/040/`**: nothing under `src/`, `tests/`, `package.json`, or `.github/` changes. The walk script lives at `docs/mocks/040/mocks-walk.mjs` and runs via `node docs/mocks/040/mocks-walk.mjs` from the repo root. Plan R8's `scripts/` location, npm script, and CI wiring are **deferred pending owner approval**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US4 from spec.md)
- Exact file paths included in every description

## Path Conventions

All deliverables live under `docs/mocks/040/` (repo root = worktree `C:/Users/danii/orca/workspaces/infinitytower/040-redesign`, branch `HOT5/040-redesign`). The repo itself is npm-only; no new dependencies (playwright `^1.61.1` is already a devDependency).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo hygiene, design gate, font assets. No page code before Phase 1 completes.

- [X] T001 Verify branch `HOT5/040-redesign` at latest (`git fetch --all --prune`; HEAD should include `43f87d8`), then delete the stray untracked `pnpm-lock.yaml` and `pnpm-workspace.yaml` from the worktree root (repo is npm-only — these files are broken leftovers; delete them, never commit them). Confirm `git status --short` shows only intended changes afterward.
- [X] T002 Run the `/frontend-design` gate (Constitution XII, FR-015) with the brief = spec.md "Design Direction" + token table + style-family reference. Record the binding design decisions it produces (shell layout, panel/row styling, ring-gauge presentation, edge-variant card presentation per research R9, icon treatment per R10) in the implement completion report. **No page code may be written before this gate has run.**
- [X] T003 Download IBM Plex Mono woff2 (weights 400, 500, 700; latin subset) from Google Fonts into `docs/mocks/040/fonts/` — source files for regeneration only (research R5); no page may reference them at runtime (FR-002).

**Checkpoint**: gate cleared, fonts on disk, worktree clean.

---

## Phase 2: Foundational — Tokens + Shell Blocks (Blocking Prerequisites)

**Purpose**: The canonical shared blocks every page inlines. ⚠️ No user-story page work may begin until this phase is complete.

- [X] T004 [P] Author canonical inline source blocks in `docs/mocks/040/_shared/` (authoring source only — pages copy them verbatim, nothing links to `_shared/` at runtime):
  - `_shared/fonts.css` — base64 `@font-face` for the three weights from T003 + fallback stack `ui-monospace, monospace` (R5)
  - `_shared/tokens.css` — CSS custom properties exactly per data-model.md §3 token table (`--void #0a0e18` … `--danger #ef6a5a`; owner tokens non-negotiable, SC-006 audits exact hex values)
  - `_shared/shell.css` — shell layout (status strip; bottom tab bar ≤900 px viewport, left rail above — contract §3), shared components (panels, dense rows, counters + `glow-cyan`/`glow-violet` classes, ring gauge, chips), motion rules with `prefers-reduced-motion` collapse (FR-012)
- [X] T005 [P] Logo concepts per the logo-design skill at `C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md`, fast-track mode per research R7: brief from spec assumptions (name "Infinity Miner", Telegram idle-mining audience; adjectives deep-space / precise / luminous / industrial; constraints 16 px, one colour, on `#0a0e18`); category cliché scan (pickaxe literalism is the trap); three concepts across mark types, black-first SVGs; audit loops with the skill's `svg_audit.py` + `preview_sheet.py` (`python`, not `python3`; text/HTML output only — any PNG review routes through a subagent per owner memory); save the recommended mark to `docs/mocks/040/_shared/logo.svg` for the shell brand slot. Stop at the skill's concept checkpoint; describe the Phase 7 kit in the completion report (the worker cannot relay a mid-task owner answer). FR-013, FR-016 (no reference to any other redesign or mock set).
- [X] T006 Author `docs/mocks/040/_shared/shell.js` (depends on T004, T005): the shell renderer — identical copy inlined into every page. Renders into the `#shell` mount per contract §3 hooks: brand slot (`[data-shell="brand"]` = recommended logo mark inline SVG + wordmark, links to `index.html`), status strip (`[data-shell="credits"]` `420` cyan glow, `[data-shell="rp"]` `50` violet glow, `[data-shell="backpack"]` `95 / 100` with `is-full` class rule, `[data-shell="settings-gear"]` ≥44 px link to `settings.html` — values per data-model.md §1 "Wallet and progression"), `[data-nav]` with five `[data-tab]` links (mine | haul | tools | furnace | research, loop order per FR-005), `.is-active` driven by `body[data-page]`; inner-tab hash toggle per contract §4 (`data-panel` sections, unknown/absent hash falls back to first tab); compact-notation formatter matching `src/lib/format.ts` behavior (`< 1000` plain, `K/M/B/T…`, trimmed zeros); scripted deterministic interaction framework per contract §5 — no `Math.random` anywhere (Constitution IV discipline keeps the walk stable).
- [X] T007 Author `docs/mocks/040/logo.html` — standalone logo concept sheet (depends on T004, T005): self-contained (inline copies of the T004 blocks + the three concepts); NOT part of the five-tab nav (contract §1); inline SVGs at the 64/32/16 px size ladder with the recommendation marked (contract §6 logo row).

**Checkpoint**: canonical blocks + logo mark exist; every page can now be assembled by inlining them.

---

## Phase 3: User Story 1 — Mine home screen on a phone (Priority: P1) 🎯 MVP

**Goal**: The owner opens `index.html` on a phone and sees the full shell (glowing credits/RP/backpack status strip, bottom tab bar), shaft chip row, dense ore-channel vein readout, and one dominant ring-gauge MINE button; every tab link navigates to a working page.

**Independent Test**: Open `docs/mocks/040/index.html` at a 390 px viewport; verify shell, Mine content, and that each tab link navigates to its page (spec US1).

### Implementation for User Story 1

- [X] T008 [US1] Author `docs/mocks/040/index.html` — the Mine page: self-contained (inline verbatim copies of the T004 blocks + T006 `shell.js`); page skeleton per contract §2 (`<body data-page="mine">`, `#shell` mount, `<main class="page" data-surface="mine">`, no inline event handlers, no `style` attributes except one-off nudges); content per data-model.md §1 "Mine page" table: shaft chip row (Surface active · Iron Shafts unlocked · Gold Shafts locked with hint "Earn 2500 cr to unlock"), vein readout with dense ore-channel rows (Chalcopyrite `72 / 78`, Iron `30 / 32`, Pyrite `16 / 17`, Copper `0 / 9`) + block-hit progress `4 / 6`, ring-gauge MINE button as the single dominant central action (signature element, FR-006), mining level `2` + XP `37 / 174`, Resurvey, compact ops summaries (top haul rows, next-pickaxe craftable preview, Crawler Drone rig status); edge-variant cards per data-model.md §2 (depleted vein, backpack full → link `haul.html`). All strings trace to `src/content/mining.ts` (FR-008, R11); unslop vocabulary applied inline (FR-011); icons as small inline SVGs tinted by per-system accent custom properties (R10).

**Checkpoint**: US1 fully functional — shell + home screen reviewable on a phone alone (MVP).

---

## Phase 4: User Story 2 — Economic loop: carry, sell, upgrade (Priority: P2)

**Goal**: The owner verifies the merged Haul and Tools screens: every element of the current Inventory/Market and Equipment/Shop screens survived the merge.

**Independent Test**: Open `haul.html` and `tools.html`; verify all inner tabs and all elements in the spec's surface-coverage table (spec US2).

### Implementation for User Story 2

- [X] T009 [P] [US2] Author `docs/mocks/040/haul.html` — Haul (Inventory + Market merged): self-contained (inline T004 blocks + T006 `shell.js` verbatim); `<body data-page="haul">`; inner tab panel `Ores | Bars | Storage` (`data-panel="ores|bars|storage"`, hashes `#ores` default / `#bars` / `#storage`); Ores rows Copper `24` @ `1.6` · Iron `41` @ `2.4` · Coal `30` @ `0.8` with per-row Sell 1 / Sell all controls and tooltip price bands; "Sell all" total `160.8` cr; Bars rows Copper Bar `3` @ flat `30` · Iron Bar `1` @ flat `45` with per-row sell; Storage: backpack `95 / 100`, capacity upgrade row "Backpack Capacity +150 — 75 cr", Crawler Drone backpack `12 / 50` with held ores — all values per data-model.md §1 "Haul page" table, strings from `src/content/mining.ts` (FR-008).
- [X] T010 [P] [US2] Author `docs/mocks/040/tools.html` — Tools (Equipment + Shop merged): self-contained; `<body data-page="tools">`; inner tab panel `Pickaxes | Rigs` (`#pickaxes` default / `#rigs`); Pickaxes: equipped Iron Pickaxe hero card (durability `240 / 400`, Repair control with Copper `10` + Coal `5` — held amounts ✓), Steel Pickaxe craft preview with have/need (`41 / 40` ✓, `30 / 25` ✓ → craft enabled), full ladder tiers 1–7 with prereq chain ("Requires … Pickaxe"), tier 8 Neutronium hidden (research-gated); Rigs: Crawler Drone owned (shaft assignment Surface, status "Mining", backpack `12 / 50`, upgrade rows Faster Drill / Power Strike / Deep Scoop / Backpack), Mining Bot purchase row `500` cr in disabled "Need 500" state (balance 420), Industrial Rig + Quantum Array locked with prerequisite hints; edge-variant cards per data-model.md §2 (no rigs owned, max tier) — values per data-model.md §1 "Tools page" table, strings from `src/content/mining.ts` (FR-008).

**Checkpoint**: US2 complete — the merged economic screens independently reviewable.

---

## Phase 5: User Story 3 — Production and progression (Priority: P3)

**Goal**: The owner verifies Furnace (queue, recipes, upgrade) and Research (RP, conversion, tree).

**Independent Test**: Open `furnace.html` and `research.html`; verify every element in the surface-coverage table (spec US3).

### Implementation for User Story 3

- [X] T011 [P] [US3] Author `docs/mocks/040/furnace.html` — Furnace: self-contained; `<body data-page="furnace">`; Basic Furnace tier header (rung 1/3, queue `1 / 1`), running batch Copper → Copper Bar with `23s` remaining of `60s` + progress bar, seven icon-flow recipe rows (Copper `10 → 1 bar, 60s` · Iron `12 → 1, 90s` · Magnetite `12 → 1, 90s` · Cassiterite `12 → 1, 90s` · Cinnabar `10 → 1, 120s` · Sulfur `10 → 1, 120s` · Ruby `10 → 1, 150s`), research-locked rows Gold ("Requires Gold Smelting research") and Redstone ("Requires Redstone Smelting research"), Improved Furnace upgrade `500` cr disabled ("Need 500"), sequential rung numerals 1–3 only; edge-variant card per data-model.md §2 (empty queue) — values per data-model.md §1 "Furnace page" table, strings from `src/content/mining.ts` (FR-008).
- [X] T012 [P] [US3] Author `docs/mocks/040/research.html` — Research: self-contained; `<body data-page="research">`; RP balance `50` (violet glow), conversion row `10,000 cr → 25 RP` disabled at balance 420 with direction "Sell ore in Haul to raise credits", five-node tree in content order with verbatim descriptions from `src/content/mining.ts`: Efficient Mining `25` researched · Gold Smelting `50` available · Deep Drilling `60` short (`50 / 60` RP) · Redstone Smelting `80` locked ("Requires Gold Smelting") · Neutronium Forging `150` locked ("Requires Deep Drilling + Gold Smelting"); edge-variant card per data-model.md §2 (zero RP) — values per data-model.md §1 "Research page" table.

**Checkpoint**: US3 complete — all seven tab surfaces now exist and are reviewable.

---

## Phase 6: User Story 4 — Shell states: settings, dialogs, admin (Priority: P4)

**Goal**: The owner reviews the secondary surfaces: settings (four regroupped sections), the three dialog states, and the dev-only admin console.

**Independent Test**: Open each page; verify all states and controls listed in the surface-coverage table (spec US4).

### Implementation for User Story 4

- [X] T013 [P] [US4] Author `docs/mocks/040/settings.html` — Settings: self-contained; `<body data-page="settings">`; four sections in order Display (UI size control) · Save (Export Save → `dialogs.html#export`, Import Save → `dialogs.html#import`, Cloud Sync toggle) · Danger (Reset progress — `--danger` `#ef6a5a`, visually separated from harmless items → `dialogs.html#reset`) · Dev (Admin panel → `admin.html`, "dev build only" note); cross-links wired per contract §4 (data-model.md §1 "Settings / Dialogs / Admin pages" table).
- [X] T014 [P] [US4] Author `docs/mocks/040/dialogs.html` — Dialogs: self-contained; `<body data-page="dialogs">`; three states hash-addressable per contract §6: `#reset` confirm stating consequences plainly ("This erases all progress. There is no undo.") + Cancel / Reset buttons, `#export` save-code block + Copy control, `#import` code field + error state ("Save code is not valid — check for typos."); exact presentation (stacked showcase vs hash-driven panels) decided by the T002 `/frontend-design` gate output.
- [X] T015 [P] [US4] Author `docs/mocks/040/admin.html` — Admin: self-contained; `<body data-page="admin">`; dev-only badge; six grant sections: Currency, Ores, Equipment, Backpack, Robots, Shafts (data-model.md §1 "Settings / Dialogs / Admin pages" table).

**Checkpoint**: all 9 HTML files exist; every surface reachable from every other by following links (SC-005).

---

## Phase 7: Interactivity (contract §5 — decorative mock interactions)

**Purpose**: The scripted interaction layer, added after all page markup exists. Shared shell interactions (tab fade ≤150 ms, hash toggles, reduced-motion collapse) already shipped inside the inlined `shell.js`/`shell.css` copies; these tasks add the per-page decorative interactions. All deterministic — no `Math.random` (Constitution IV discipline).

- [X] T016 [P] [US1] Add MINE-button scripted interaction to `docs/mocks/040/index.html`: click on `[data-action="mine"]` → strike animation + floating compact-notation ore pops in `[data-pops]` + ring-gauge step-down + vein/channel counter decrement + backpack counter increment; scripted deterministic sequence per contract §5.
- [X] T017 [P] [US2] Add sell interaction to `docs/mocks/040/haul.html`: `[data-action="sell"]` click → row qty decrement + credits counter glow pulse (contract §5).
- [X] T018 [P] [US2] Add craft/repair/upgrade interactions to `docs/mocks/040/tools.html`: `[data-action]` clicks → disabled-state flip or row-marks-done; no economy math (contract §5).
- [X] T019 [P] [US3] Add button state-flip interactions to `docs/mocks/040/furnace.html` and `docs/mocks/040/research.html`: upgrade / convert `[data-action]` clicks flip disabled state or mark done; decorative only (contract §5).

**Checkpoint**: every contract §5 interaction works on its page; `prefers-reduced-motion` collapses everything.

---

## Phase 8: Validation (Playwright walk + audits)

**Purpose**: Prove FR-001…FR-010 / SC-001…SC-008 programmatically, without screenshots (owner policy).

- [X] T020 Author `docs/mocks/040/mocks-walk.mjs` — Playwright walk implementing contract §6: chromium library mode via the already-installed `playwright` devDependency (run `npx playwright install chromium` once if the browser binary is missing; no new dependencies, no test-runner config); opens pages from `file://` URLs resolved from the repo root (R2 — no dev server); per nav page at viewport 390×844 asserts: (1) `document.scrollWidth <= window.innerWidth` (SC-003), (2) zero `http:`/`https:` requests — and zero relative subresource references, i.e. the self-contained decision (SC-002), (3) shell hooks present with exactly one `[data-tab].is-active`, (4) every interactive control ≥44 px on the narrow axis, (5) `getComputedStyle(document.body).backgroundColor === "rgb(10, 14, 24)"` (SC-006); navigation walk (click each tab → expected file + active tab; inner-tab hashes → matching `data-panel` visible, others hidden); per-page content strings per the contract §6 table; `logo.html` asserted for three concept SVGs + 64/32/16 px ladder + recommendation marker, exempt from shell/tab-bar assertions (not part of the five-tab nav, contract §1); banned-filler copy scan (unslop list: "delve", "enhance", "foster", "landscape", "pivotal", "showcase", "testament", "underscore", "vibrant", "Welcome to", exclamation marks in UI copy); exit 0 = pass, failures print page + assertion id. **Location override**: script lives in `docs/mocks/040/` and runs via `node docs/mocks/040/mocks-walk.mjs` from the repo root — no `package.json` script, no CI step (coordinator constraint; R8 wiring deferred pending owner approval).
- [X] T021 Run the walk until exit 0: `node docs/mocks/040/mocks-walk.mjs` (local verification gate per 037 precedent); fix any page or script issue the failures name; zero screenshots taken.
- [X] T022 Repo-hygiene gates: `git diff --stat main...HEAD -- src/` empty (SC-008 — mocks only); `npm run typecheck` and `npm run lint` green (lint is `eslint .` — keep `docs/mocks/040/mocks-walk.mjs` clean under the existing config, change no config); token audit per quickstart §3 (SC-006: only data-model.md §3 hex values appear; background exactly `#0a0e18`, accents exactly `#58c4dd` / `#9d7bd8`).

**Checkpoint**: all measurable success criteria (SC-001…SC-008 except the manual phone review) verified.

---

## Phase 9: Unslop Pass + Ship (Polish & Cross-Cutting Concerns)

**Purpose**: Final copy sweep and SDD close-out. Final tasks per the coordinator's order (validation → unslop); the unslop task re-runs the walk so the walk validates final copy (research R11 intent preserved).

- [X] T023 Unslop copy pass over every text string in all nine HTML files per the unslop skill at `C:/Users/danii/.orca/bots/clicker-dev/skills/unslop/SKILL.md` (FR-011): banned filler list, sentence case, plain verbs, specific game vocabulary matching `src/content/mining.ts` exactly, no exclamation marks, no "Welcome to" framing; then re-run `node docs/mocks/040/mocks-walk.mjs` → exit 0.
- [X] T024 Run `/ponytail-debt` over everything introduced (Constitution X): resolve or promote every `ponytail:` comment created during Phases 1–8 before the feature is "done".
- [X] T025 Update the Feature Ledger `.specify/memory/roadmap.md`: current state + decision log entry for 040 (mocks-only redesign artifact, self-contained-page decision, R8 CI wiring deferred).
- [X] T026 Commit + push `HOT5/040-redesign` (speckit.git.commit-push conventions; message e.g. `040: implement — self-contained mock pages + walk`; trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`). **No PR without owner approval** (FR-014). Completion report describes the logo Phase 7 kit options for the owner's pick (R7).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: no dependencies — T001 first; T002 (design gate) blocks all page code; T003 feeds T004.
- **Phase 2 (Foundational)**: depends on Phase 1 — **BLOCKS all page work**. T004 ∥ T005; T006 needs T004+T005; T007 needs T004+T005.
- **Phases 3–6 (User Stories)**: all depend on Phase 2. US1 (P1) first as the MVP; US2/US3/US4 pages are mutually independent (different files) and may proceed in any order once Phase 2 is done.
- **Phase 7 (Interactivity)**: each task depends on its page existing (T016→T008, T017→T009, T018→T010, T019→T011+T012); the four tasks are parallel with each other.
- **Phase 8 (Validation)**: depends on Phases 3–7 (all pages + interactions complete). T020→T021→T022 sequential.
- **Phase 9 (Unslop + Ship)**: depends on Phase 8; T023→T024→T025→T026 sequential (walk re-run inside T023 must pass before debt/ledger/commit).

### User Story Dependencies

- **US1 (P1)**: after Foundational — no dependencies on other stories. Alone it is a viable reviewable artifact (MVP).
- **US2 (P2)**: after Foundational — independent of US1/US3/US4 (separate files; shell blocks already shared).
- **US3 (P3)**: after Foundational — independent.
- **US4 (P4)**: after Foundational — cross-links to `dialogs.html`/`admin.html` are within-story (T013 links to T014/T015 targets; write links first, pages land in the same phase).

### Within Each User Story

- Page markup/content before its interaction task (Phase 7).
- Copy written from `src/content/mining.ts` values with unslop rules inline (FR-008, R11) — the Phase 9 sweep is the backstop, not the first pass.

### Parallel Opportunities

- Phase 1: T002 ∥ T003 (T001 first).
- Phase 2: T004 ∥ T005.
- Pages: T009 ∥ T010 ∥ T011 ∥ T012 ∥ T013 ∥ T014 ∥ T015 (all different files) once Phase 2 is done; T008 first if delivering the MVP increment alone.
- Phase 7: T016 ∥ T017 ∥ T018 ∥ T019.

---

## Parallel Example: Pages after Foundational

```text
# Once T004–T007 are done, all page tasks touch different files and can run together:
Task: "Author docs/mocks/040/index.html (US1)"
Task: "Author docs/mocks/040/haul.html (US2)"
Task: "Author docs/mocks/040/tools.html (US2)"
Task: "Author docs/mocks/040/furnace.html (US3)"
Task: "Author docs/mocks/040/research.html (US3)"
Task: "Author docs/mocks/040/settings.html (US4)"
Task: "Author docs/mocks/040/dialogs.html (US4)"
Task: "Author docs/mocks/040/admin.html (US4)"

# Then all interactivity tasks together (different files):
Task: "index.html MINE interaction"
Task: "haul.html sell interaction"
Task: "tools.html craft/repair interactions"
Task: "furnace.html + research.html state flips"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (gate, fonts, cleanup).
2. Complete Phase 2: Foundational (⚠️ blocks all pages) — shared blocks + logo mark + `logo.html`.
3. Complete Phase 3: `index.html` (US1) + its interactivity task T016.
4. **STOP and VALIDATE**: open `index.html` at 390 px — shell, ring-gauge MINE button, tab links all work. P1 alone is the reviewable artifact the spec promises.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 (Mine + shell) → MVP demo on a phone.
3. US2 (Haul + Tools) → economic loop reviewable.
4. US3 (Furnace + Research) → full five-tab loop.
5. US4 (Settings / Dialogs / Admin) → 11-surface coverage complete.
6. Validation walk + audits → unslop → debt → ledger → commit/push.

### Model-Tier Routing (Constitution IX, per plan)

- Opus tier: T002 (design gate), T005 (logo concepts), T006 (shell.js), T020 (walk script), review of page output.
- Sonnet tier: page authoring (T007–T015), interactivity (T016–T019), unslop pass (T023).
- Haiku tier: mechanical chores (T001, T003, T021–T022, T024–T026 command runs).

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Every page inlines identical copies of the `_shared` blocks — when a shared block changes, re-inline it into **all** pages (the walk's shell/token assertions are the drift backstop).
- No combat vocabulary anywhere (Constitution XI); copy stays in mining/extraction terms.
- FR-016: no reference to, or copying of, any other redesign effort or mock set — everything derives from `src/content/mining.ts`, the mandated palette, and this spec.
- Self-contained pages mean each file is large (~font payload inlined per page); that duplication is the accepted cost of phone-sharing correctness.
- Commit after each task or logical group; stop at any checkpoint to validate independently.