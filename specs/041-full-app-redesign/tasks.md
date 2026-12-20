---
description: "Task list for feature 041 — Full App Redesign (Singularity UI mock pages)"
---

# Tasks: 041 — Full App Redesign (Singularity UI Mocks)

**Input**: Design documents from `specs/041-full-app-redesign/` — spec.md (FR-001…FR-024, SC-001…SC-010, US1–US5), plan.md (nine-step implementation sequence — binding phase order), research.md (R1–R7), data-model.md (§1–§5), contracts/mock-page-contract.md (C1–C8), quickstart.md.

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md — all present. **Appendix A of this file pins the Mid-Game Snapshot** (the plan assigns snapshot pinning to the tasks step); surface tasks transcribe it, they never invent values (FR-013).

**Tests**: NONE. No `src/` change (FR-005); the Vitest suite stays CI-only and untouched. Feature verification is the owner-mandated Playwright walk — `node docs/mocks/041/_shared/verify.mjs` (FR-023/FR-024, T024) — a verification script, not a unit-test suite. Screenshots are a last resort per owner policy.

**Organization**: Phases follow the plan's nine-step sequence exactly: gate → scaffold → shell+router → 7 surfaces → overlays → logo checkpoint → build+unslop → Playwright walk → close. `[US#]` tags give story traceability; a phase may serve several stories (noted per phase). MVP = end of Phase 5 (T001–T017): the complete set walkable by clicks on a phone = US1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 phone walkthrough (P1, MVP) · US2 surface fidelity (P2) · US3 visual identity (P2) · US4 logo concepts (P3) · US5 handoff structure (P3)
- Exact file paths in every description; pinned snapshot values live in Appendix A — tasks cite "§A" instead of restating them

## Gates (binding — read before T001)

- **`/frontend-design` gate runs at T003, NOT yet cleared** (unlike 036 where it ran at plan time). No mock markup of any kind before design-record.md exists (Principle XII). The gate decides the free axes: exact per-system accent hex, type scale values, ring recipe (SVG stroke-dash vs conic-gradient), glow recipe, popover pattern, whether weight 700 is needed.
- **Ponytail skill (Principle X, full intensity) is ACTIVE for every code/script task (T004–T024).** Every `ponytail:` comment must be resolved by the T025 sweep before "done".
- Owner rules: **npm only — never pnpm**; no PR without explicit owner approval (FR-006); tests CI-only (none added here); dev server never needed (file:// walk); screenshots last resort.
- Git hygiene: stage explicit paths only (`docs/mocks/041/`, `specs/041-full-app-redesign/`, `.specify/memory/roadmap.md`) — NEVER `git add -A`. The untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` at the worktree root are deleted in T002 and must never appear in any commit. PS 5.1 gotcha: use the `-file` twins (`--text-file`/`--body-file`/`--file`/`commit -F`) for quoted or multiline text; after any git wrapper script verify with `git show --stat`.
- Commit trailer on every commit: `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Path Conventions

This feature creates and touches EXACTLY:

- `docs/mocks/041/index.html`, `docs/mocks/041/logo.html` (committed build output — never hand-edited, C8)
- `docs/mocks/041/_shared/` — authoring source, NEVER linked at runtime (binding self-containment rule): `fonts/` (2 woff2), `blocks/` (tokens.css, base.css, shell.html, surface-*.html ×7, overlays.html, router.js, logo block), `logo/` (3 SVG masters), `build.mjs`, `verify.mjs`
- `specs/041-full-app-redesign/design-record.md` (T003 gate output), `specs/041-full-app-redesign/tasks.md` (this file)
- `.specify/memory/roadmap.md` (T027 Feature Ledger)

NOT touched (verify in T026): `src/`, `tests/`, `engine/`, `content/`, `package.json`, CI configs, `.eslintrc.cjs` (only if R7 fallback ever needed), the stray pnpm files. `src/content/mining.ts` and `src/ui/screens/*.tsx` are READ-ONLY fidelity sources.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state and workspace hygiene. No deliverable files yet.

- [x] T001 `git fetch --all --prune`; confirm branch `HOT5/041-redesign` stands on the latest commit (tasks commit `041: tasks — task list for mock implementation` or later — pull if behind). Run `npm install` once if `node_modules` is absent (npm — pnpm is not installed on the owner machine). Confirm `npx playwright --version` works and chromium is present in the local ms-playwright cache (research R4). Run the session-gate check before starting work.

- [x] T002 Delete the stray untracked files `pnpm-lock.yaml` and `pnpm-workspace.yaml` at the worktree root (owner rule: npm only — they are debris, never commit them). Confirm `git status --short` is clean afterward.

**Checkpoint**: Clean worktree on the right branch; npm toolchain + Playwright chromium confirmed.

---

## Phase 2: Foundational — Design Gate + Scaffold (Blocking Prerequisites)

**Purpose**: The design record (T003) blocks ALL markup; the scaffold (T004–T007) is the block/build substrate every surface task consumes. ⚠️ No Phase 3+ work before T003–T007 are complete.

- [x] T003 Invoke the **`/frontend-design` skill** (Constitution XII gate) and write `specs/041-full-app-redesign/design-record.md` — the binding design decision record: (a) per-system accent map — exact hex for 7 accents (mine, inventory, tools, trade, furnace, research, shell) derived from anchors `#58c4dd` / `#9d7bd8` on `#0a0e18` (FR-018); (b) IBM Plex Mono type scale — size/weight/letter-spacing per role (hero counter, section title, row label, row value, caption, guidance) and the 400/600/±700 weight decision (FR-016); (c) ring-gauge recipe — SVG `stroke-dasharray` vs conic-gradient, geometry around the Mine hero (FR-009); (d) glow recipe — `text-shadow` layer stack + `tabular-nums` (FR-017); (e) tap-opened popover pattern (FR-011); (f) per-surface single-column portrait wireframes for all 7 gameplay surfaces + shell (FR-004/FR-008); (g) derived tint/shade set for backdrops/rows (US3 SA1). Spec-pinned values (anchors, family, motifs) are non-negotiable; the gate records only the free axes. Commit design-record.md. [US3]

- [x] T004 [P] Create the scaffold dirs `docs/mocks/041/_shared/{fonts,blocks,logo}/`; download the IBM Plex Mono **latin-subset woff2** for weights 400 and 600 (Google Fonts css2 API with a woff2-capable User-Agent; pick the `latin` unicode-range block) → `docs/mocks/041/_shared/fonts/ibm-plex-mono-400.woff2` + `ibm-plex-mono-600.woff2`; add 700 only if design-record.md (T003) requires it. Verify raw sizes ≈ 14.6 KB / 15.6 KB (research R2 measured). SIL OFL — embedding permitted. [US3]

- [x] T005 [P] Write `docs/mocks/041/_shared/build.mjs` — node ESM, ZERO dependencies: reads `_shared/blocks/` (tokens.css, base.css, shell.html, surface-*.html, overlays.html, router.js, logo block) + `_shared/fonts/` and emits `docs/mocks/041/index.html` + `docs/mocks/041/logo.html` with all CSS/JS inlined and fonts base64-inlined into an `@font-face` block; `--check` mode fails if the committed pages differ from a fresh build (contract C8). Output must contain zero external/relative subresource references (C1): only `data:` URIs and inline `<style>/<script>/<svg>`. Keep eslint-clean (R7 — no config change unless the fallback in R7 becomes necessary). [US5]

- [x] T006 [P] Write `docs/mocks/041/_shared/blocks/tokens.css` strictly from design-record.md: anchors `--bg:#0a0e18`, `--cyan:#58c4dd`, `--violet:#9d7bd8` (non-negotiable, FR-015), derived tints/shades (every value traces to an anchor), the 7-system accent map, type scale, glow recipe, ring recipe, and the `@media (prefers-reduced-motion: reduce)` degradation rules (FR-022). "Declared once, applied everywhere" (US5 SA3). [US3]

- [x] T007 [P] Write `docs/mocks/041/_shared/blocks/base.css` skeleton: two-tier shell frame (fixed status strip + horizontally scrollable tab strip), single-column portrait flow primitives, dense-row idioms, popover + overlay base, button/target sizing ≥ 44 px (SC-003), `:focus-visible` styling (never bare `outline:none`), reduced-motion degradation, no hover-only affordances anywhere (FR-011/FR-022, C6). [US1]

**Checkpoint**: Design record committed; scaffold builds an empty-but-valid self-contained page (`node build.mjs` runs; `--check` green). Markup authoring may now begin.

---

## Phase 3: Shell + Router (plan step 3)

**Purpose**: The persistent frame (surface 8, FR-008) and the click-only walk substrate (FR-003). Serves US1; the shell is present on every route.

- [x] T008 [P] Write `docs/mocks/041/_shared/blocks/shell.html`: status strip (brand mark, credits chip "1.2K", RP chip "0", mining level "8" + XP bar §A, gear button) + 7-tab strip — order **Mine, Inventory, Equipment, Shop, Market, Furnace, Research** (Shop adjacent to Equipment, direction 8), tabs as real `<button>`s, gear opens `#settings`. Values from Appendix A §A. [US1]

- [x] T009 [P] Write `docs/mocks/041/_shared/blocks/router.js`: hash router for all 10 routes (`#mine #inventory #equipment #shop #market #furnace #research #settings #dialogs #admin`; empty/unknown → `#mine`, C2); tab buttons set `location.hash`; route section show/hide with all other sections hidden; gear → settings overlay; popover open/close (tap-outside/✕, FR-011); overlay plumbing for settings/dialogs/admin. Vanilla JS only, no `Math.random()` (deterministic mocks). [US1]

**Checkpoint**: `#mine` renders the shell with all route scaffolding; deep-linking any hash works; zero external references.

---

## Phase 4: The 7 Gameplay Surfaces (plan step 4)

**Purpose**: Surfaces 1–7 as fragments, each leading with its primary question (FR-010), every blocked/locked/depleted/empty depiction carrying exit guidance (FR-012), all content from Appendix A §A (FR-013). Serves US1 (walkable set) and US2 (fidelity); tags reflect each task's primary acceptance lens. All seven touch different files → fully parallel after Phase 3. Each task cites its fidelity source screen (`src/ui/screens/*.tsx`, READ-ONLY) and its contract clauses.

- [x] T010 [P] [US1] Write `docs/mocks/041/_shared/blocks/surface-mine.html` + append the Mine micro-sim section to `router.js` (C5): hero MINE action wrapped in the ring-gauge (fill = vein remainder 103/146 ≈ 70% §A); shaft selector (tier-1 Surface unlocked · tier-2 Iron unlocked+active · tier-5 Gold locked → hint "Earn 2500 cr to unlock"); vein panel (Magnetite 78/110 · Iron 19/24 · Vanadium Magnetite 6/12; block-hit progress 6/9 §A); micro-sim with AUTHORED FIXED deltas — per swing consume 10 units channel-order (Magnetite first), ring fill moves, yield float(s) mirror the real `FloatItem` vocabulary (ore name + qty), XP +10 (bar 69/976 → §A), backpack +10 (213→…≤400); at remainder ≤ 0 (~11 taps): MINE blocked + Resurvey exit guidance; **wallet chip does NOT tick on swing** (see Note B); haul / next-pickaxe / automation summary rows; XP bar mirroring the MineScreen idiom. Fidelity source: `src/ui/screens/MineScreen.tsx`. [US1]

- [x] T011 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-inventory.html`: capacity meter 213/400 (53%) + capacity-upgrade buy row 468.75 cr → 550 (§A); 49-ore stash grid — carried channels with quantities + market estimates (§A prices), undiscovered tiles (Gold, Redstone, Ruby, Cinnabar + plausible implementer picks) with guidance "Deeper shafts · better pickaxes" (direction 7), encountered-but-empty tier-1/tier-2 channels show 0; held-bars chips (Iron Bar ×2, Magnetite Bar ×5); robot backpacks — Crawler idle → "Assign a shaft" guidance, Mining Bot assigned to Iron Shafts 34/50 Magnetite (§A). Near-full meter points at Market sell (FR-012). Fidelity source: `src/ui/screens/InventoryScreen.tsx`.

- [x] T012 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-equipment.html`: equipped Steel Pickaxe hero (yield 8–12/swing, hardness Stony (H4), density Solid (D4), durability 412/600, 3 hits/swing §A); Repair row with have/need materials — Iron 46/15 ✓, Coal 0/8 ✗ → guidance "Coal is mined at Surface Shafts" (FR-012); next-tier Craft card Tungsten — recipe Magnetite 40 (have 84 ✓) + Vanadium Magnetite 20 (have 24 ✓) → Craft enabled (dominant verb); 8-tier ladder — wood/iron owned, steel equipped, tungsten craftable, diamond locked "Own Tungsten Pickaxe", plasma "Own Diamond Pickaxe", quantum "Own Plasma Pickaxe", **neutronium research-locked → names "Neutronium Forging" research and is NOT advertised as craftable** (US2 SA5); rig management rows (Crawler idle, Mining Bot assigned + its upgrade list). Fidelity source: `src/ui/screens/EquipmentScreen.tsx`.

- [x] T013 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-shop.html`: 4 rig purchase rows — Crawler Drone owned (50 cr), Mining Bot owned (500 cr), Industrial Rig 6K cr with prerequisite met but wallet 1.2K → shortfall guidance "need 4.8K more" (FR-012), Quantum Array 100K cr locked → "Own Industrial Rig first"; explicit cross-reference note "Rigs sold here, managed in Equipment" (direction 8); per-row detail: swing interval (10s/6s/3s/1.5s), backpack capacity (50/150/400/1000), tool tier (§A / `autoMiners` content). Fidelity source: `src/ui/screens/ShopScreen.tsx`.

- [x] T014 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-market.html`: **Ores tab** — all 49 rows, names from `OreType.displayName`; carried-7 pinned prices (Magnetite 2.14 · Iron 1.87 · Vanadium Magnetite 8.40 · Brown Limonite 2.42 · Banded Iron 1.63 · Yellow Limonite 1.94 · Malachite 2.71, all within `sellPriceMin/Max` bands), remaining 42 rows any value inside their authored bands; held-quantity + estimate on carried rows; haul footer "Sell everything · +595 cr" (§A arithmetic); header countdown frozen "18:24 to refresh" (30-min interval). **Bars tab** — 9 flat-price rows (Copper 30 · Iron 45 · Magnetite 45 · Cassiterite 45 · Cinnabar 70 · Sulfur 70 · Ruby 130 · Gold 1700 · Redstone 850), held chips (Iron Bar ×2, Magnetite Bar ×5), footer "Sell everything · +315 cr". Per-tab sell-everything mirrors MarketScreen. Fidelity source: `src/ui/screens/MarketScreen.tsx`.

- [x] T015 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-furnace.html`: header Basic Furnace (queue 1/1 busy, speed ×1, upgrade row Improved Furnace 500 cr — affordable at wallet 1.2K §A); smelt queue — Copper batch (10 Copper → 1 Copper Bar, base 60 s) frozen "0:41 left" with progress bar; all 9 recipe rows in icon-flow idiom (ore icon → arrow → tinted ingot icon → title → cost chip): copper/iron/magnetite/cassiterite/cinnabar/sulfur rows available; **Ruby row short of input → "0/10 Ruby — found in Gold Shafts" shortfall guidance** (US2 SA4); **Gold/Redstone rows research-locked → name "Gold Smelting" / "Redstone Smelting" prerequisite** (§A). Fidelity source: `src/ui/screens/FurnaceScreen.tsx`.

- [x] T016 [P] [US2] Write `docs/mocks/041/_shared/blocks/surface-research.html`: RP chip 0 + conversion row "10,000 cr → 25 RP" with shortfall guidance "need 8.8K more credits" (§A, wallet 1.2K); 5-node tree in display order — Efficient Mining **researched** (+25% yield description from content), Gold Smelting available (50 RP — short, "convert 50 RP" guidance), Deep Drilling available (60 RP — short), Redstone Smelting **locked → names missing prerequisite "Gold Smelting"** (US2 SA3), Neutronium Forging **locked → names "Deep Drilling + Gold Smelting"**. Node descriptions quoted from `researchNodes` content. Fidelity source: `src/ui/screens/ResearchScreen.tsx`.

**Checkpoint (MVP — US1)**: All 7 surfaces render as portrait single-column flows with the shell intact; click-only walk reaches every surface; every depicted blocked state shows its exit; snapshot values identical across surfaces (state coherence).

---

## Phase 5: Overlays (plan step 5)

**Purpose**: Surfaces 9–11 — the settings overlay, the three dialog states, and the dev admin console, with current functional entries intact (FR-014). Serves US1 SA2 + US2.

- [x] T017 [US1] Write `docs/mocks/041/_shared/blocks/overlays.html` (one block, three parts): (a) **settings overlay** (`#settings`, above the current surface) with every current entry from `src/ui/App.tsx` — UI size (presets), Cloud save, Export save, Import save, Admin panel (dev), Reset progress — thumb-reachable; entries wire to their dialogs; (b) **dialogs** — reset confirmation, export (read-only code), import (+ error state); the `#dialogs` route renders all three states stacked for review; (c) **dev admin** (`#admin`, marked dev-only per the standing gate) — grant console with categories currency, ores, equipment, backpack, robots, shafts (verify against `src/ui/AdminScreen.tsx`). No feature dropped in translation (FR-014). [US1]

**Checkpoint**: Gear → settings → every entry functional in the mock; `#dialogs` stacked review; `#admin` dev-only marker visible. US1 walkthrough complete.

---

## Phase 6: Logo Concepts (plan step 6)

**Purpose**: US4 — three distinct brand-mark concepts presented at the skill's checkpoint. Sequential pipeline (concepts → SVG masters → presentation + checkpoint).

- [ ] T018 [US4] Invoke the **logo-design skill at its real path `C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md`** in fast-track Design mode (brief already pinned by spec — no discovery questions): name "Infinity Miner", subject depth → singularity, Singularity palette, phone audience. Produce 8–12 one-sentence concepts across ≥ 2 mark types; select the three strongest and most different. Concept names/ideas obey the combat gate and unslop rules; category clichés (stock ∞ glyph, pickaxe-and-mountain clip-art, crossed tools) need a fresh twist or are out (research R5). [US4]

- [ ] T019 [US4] Build the three SVG masters `docs/mocks/041/_shared/logo/concept-a.svg` / `concept-b.svg` / `concept-c.svg` (`viewBox="0 0 256 256"`, black first, no live `<text>`, no rasters/filters per data-model §4); run `python "C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/scripts/svg_audit.py"` on all three + `preview_sheet.py` (Windows: `python`, not `python3`); true size ladder 64/32/16 px — legible at 16 px (US4 SA1, SC-008) — plus one-colour (greyscale) test and palette variants on `#0a0e18` (cyan/violet anchor variants). [US4]

- [ ] T020 [US4] Write `docs/mocks/041/_shared/blocks/logo.html` (concept-presentation block, standalone — no game shell): three concept cards with inline SVG at true 64/32/16 px, one-line idea each, one-colour + palette variants on `#0a0e18`, and **exactly one stated recommendation** (data-model §4). Build (`build.mjs` → `logo.html`), then deliver the checkpoint to the owner THROUGH THE COORDINATOR (orchestration mail: recommendation + full-kit offer) and **STOP — no kit work this cycle** (FR-021, SC-008, US4 SA3). [US4]

**Checkpoint**: `logo.html` committed; concepts pass audit + size ladder; checkpoint message delivered; cycle stops before kit work.

---

## Phase 7: Build + Unslop (plan step 7)

**Purpose**: Committed pages + clean copy (FR-020, SC-006/SC-007). Cross-cutting — no story tag.

- [ ] T021 Run `node docs/mocks/041/_shared/build.mjs` → commit `docs/mocks/041/index.html` + `logo.html` as build output. Pages are NEVER hand-edited after the build (C8) — any copy/markup fix lands in `_shared/blocks/` then rebuilds. `node build.mjs --check` must pass against the committed pages.

- [ ] T022 Run the **`/unslop` skill pass** over ALL drafted copy in `docs/mocks/041/_shared/blocks/` (game voice, plain and specific — FR-020; unslop rules including banned arrow glyphs per R2), then rebuild. Fix-and-rebuild until the C7 text scans (unslop banned vocabulary + `COMBAT_FORBIDDEN` regex mirroring `tests/smoke/app.test.tsx`) come back clean.

---

## Phase 8: Playwright Walk (plan step 8)

**Purpose**: The owner-mandated verification (FR-023/FR-024). Cross-cutting.

- [ ] T023 [P] Write `docs/mocks/041/_shared/verify.mjs` — node ESM + the INSTALLED playwright devDependency (zero new packages), loading both committed pages over `file://` (no server) at phone viewports, asserting every contract clause: C1 request interception (any non-`file:`/`data:` request fails) + static scan for external refs; C2 all 10 routes standalone with shell intact + click-only tab walk; C3 no horizontal overflow at 390×844 and 320×568 + ≥ 44 px interactive targets + 1280 px desktop intact; C4 computed backdrop `rgb(10, 14, 24)`, computed font IBM Plex Mono, anchors present, glowing tabular counters, font-load check; C5 ring on `#mine` + fill bound to depicted remainder + one swing changes remainder/ring; C6 popover opens on tap, focus styles, reduced-motion emulation → no running animations; C7 combat-regex + unslop scans of `document.body.textContent` per route + guidance presence on depicted blocked states; C8 build freshness (`--check` equivalent) + zero `src/` diff. Exit 0/1 with a printed per-route report (research R4, quickstart table). Keep eslint-clean.

- [ ] T024 Run `node docs/mocks/041/_shared/verify.mjs`; fix EVERY failure in `_shared/blocks/` (never in the built pages), rebuild, re-verify — until exit 0 with all checks green (SC-001…SC-008). Any remaining red line is reported, not papered over.

**Checkpoint**: Verification walk green — the feature's acceptance gate short of owner phone review (SC-010).

---

## Phase 9: Close (plan step 9)

**Purpose**: Debt sweep, ledger, hygiene, commit + push. NO PR (FR-006). Sequential.

- [ ] T025 Run the **`/ponytail-debt`** skill: resolve every `ponytail:` comment introduced by this feature (Principle X) — fix, remove, or record the ceiling+upgrade path per the skill; none may remain when done.

- [ ] T026 Repo-hygiene gates: `npm run typecheck` + `npm run lint` green (repo `src/` unchanged; `_shared` scripts lint-clean per R7); zero `src/` diff — `git diff --name-only origin/main...HEAD | grep ^src/` returns nothing (SC-009); the committed tree matches the plan's Project Structure exactly; stray pnpm files still absent and uncommitted.

- [ ] T027 Update the Feature Ledger `.specify/memory/roadmap.md` — current state + decision log entries: mocks-only deliverable under `docs/mocks/041/`, snapshot pinned in tasks.md Appendix A (plan suggested data-model.md — flagged in Note B/C for coordinator), micro-sim fidelity override (Note B), logo checkpoint status (recommendation delivered, kit offer pending owner).

- [ ] T028 Commit + push: stage EXPLICIT paths only (`docs/mocks/041/`, `specs/041-full-app-redesign/design-record.md`, `.specify/memory/roadmap.md`); message `041: implement — Singularity UI mock pages`; trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`; verify with `git show --stat`; push the branch. **Do NOT open a PR** (FR-006 — owner approval required first). Report completion to the coordinator via `worker_done`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: no dependencies — start immediately (session-gate check first).
- **Phase 2 (Foundational)**: T003 gates everything; T004–T007 need T003 (T005 technically needs nothing) → run [P] together after T003. BLOCKS all later phases.
- **Phase 3 (Shell + Router)**: needs Phase 2; T008 ∥ T009 (different files, route ids fixed by C2).
- **Phase 4 (Surfaces)**: needs Phase 3; **T010–T016 all [P]** — seven different fragment files, no cross-dependencies. T010 also appends to `router.js` (created by T009; no other Phase 4 task touches it).
- **Phase 5 (Overlays)**: needs Phase 3 (router wiring); can overlap Phase 4 in principle, but one implementer → sequential after Phase 4 is simplest.
- **Phase 6 (Logo)**: T018 → T019 → T020 strictly sequential (pipeline); needs Phase 2 only (scaffold/tokens) — may run parallel to Phases 4–5 if staffed.
- **Phase 7 (Build + Unslop)**: needs ALL fragments/blocks (Phases 4–6); T021 → T022 sequential (unslop edits blocks, then rebuild).
- **Phase 8 (Verify)**: T023 (author script) is [P] — can run during Phase 7 (different file); T024 needs T021, T022, T023.
- **Phase 9 (Close)**: needs everything; T025 → T026 → T027 → T028 sequential.

### User Story Dependencies

- **US1 (P1, MVP)**: Phases 1–5 — shell + 7 surfaces + overlays walkable end-to-end. Independent of US4.
- **US2 (P2)**: Phase 4 content fidelity — rides the same fragments (snapshot Appendix A is the binding input); verified by T024's C7/C2 scans + manual comparison against `src/content/mining.ts`.
- **US3 (P2)**: T003/T004/T006/T007 tokens + base — applied by every surface task; verified by T024's C4 sampling.
- **US4 (P3)**: Phase 6 — independent pipeline, shares only the scaffold; stops at the checkpoint.
- **US5 (P3)**: structural — `_shared/` blocks + build provenance (T005, C8); no separate build work.

### Parallel Opportunities

- After T003: T004 ∥ T005 ∥ T006 ∥ T007.
- After Phase 3: T008 ∥ T009.
- After Phase 3: T010 ∥ T011 ∥ T012 ∥ T013 ∥ T014 ∥ T015 ∥ T016 (all seven surfaces).
- Phase 6 logo pipeline can overlap Phases 4–5 (different files).
- T023 (verify.mjs authoring) ∥ T021/T022.

---

## Parallel Example: Phase 4 (the seven surfaces)

```bash
# All seven fragments are different files — one implementer works them in any order:
Task: "surface-mine.html + micro-sim in router.js"   (T010)
Task: "surface-inventory.html"                       (T011)
Task: "surface-equipment.html"                       (T012)
Task: "surface-shop.html"                            (T013)
Task: "surface-market.html"                          (T014)
Task: "surface-furnace.html"                         (T015)
Task: "surface-research.html"                        (T016)
# Every task reads Appendix A (§A) for its slice + its cited src/ui/screens/*.tsx for vocabulary.
```

---

## Implementation Strategy

### MVP First (US1 — the phone walkthrough)

1. Phase 1 setup + cleanup.
2. Phase 2: design gate (T003) → scaffold (T004–T007). **STOP: no markup before design-record.md.**
3. Phase 3: shell + router.
4. Phases 4–5: seven surfaces + overlays.
5. **STOP and VALIDATE**: open `docs/mocks/041/index.html` at a phone-width viewport (or on the phone), click-walk all surfaces per quickstart.md — US1's independent test passes here, before logo/build/verify polish.

### Incremental Delivery

1. MVP (T001–T017): the complete set walkable — the owner can review the redesign structure immediately.
2. Phase 6: logo concepts presented at the checkpoint (owner steers; no kit).
3. Phase 7: built pages + unslop-clean copy.
4. Phase 8: mechanical verification green (SC-001…SC-008).
5. Phase 9: debt sweep, ledger, push — handoff-ready (US5), awaiting owner phone review (SC-010).

---

## Notes

- **Strict self-containment is binding** (FR-001, C1): `_shared/` is authoring source ONLY — never linked at runtime; `build.mjs` inlines everything into each final HTML. Zero external/relative subresource references; `data:` URIs and inline `<style>/<script>/<svg>` only. Pages work over `file://`, offline, and as a single artifact link.
- **Pages are build output, never hand-edited** (C8): every fix lands in `_shared/blocks/` then rebuilds.
- **`src/` is frozen** (FR-005): screens and content are READ-ONLY fidelity sources. Zero `src/` diff is a shipped gate (SC-009, T026).
- **Isolation constraint** (FR-007): fresh design from the game's own code + Singularity tokens only; no other redesign effort or mock set referenced, read, or copied.
- **npm only** — never pnpm. No new dependencies anywhere (build/verify are node stdlib + installed playwright).
- **No PR** without explicit owner approval (FR-006); the implement step ends at commit + push + `worker_done`.
- Commit after each task or logical group is fine (explicit paths only); T028 is the closing commit.

---

## Appendix A — Pinned Mid-Game Snapshot (BINDING fidelity input)

The plan assigns snapshot pinning to the tasks step (plan.md "Data fidelity"; data-model.md §3: "the tasks step pins them into the surface fragments"). Every name/number below traces to `src/content/mining.ts` or the current screens; compact notation mirrors `src/lib/format.ts`. Surface tasks transcribe these values — the implementer never invents a name or price outside this table and the cited content. One coherent story: **a mid-game miner working the Iron Shafts, early research done, two rigs owned, Basic Furnace smelting.**

| Field | Pinned value | Trace |
|---|---|---|
| `credits` (wallet) | **1.2K** — display "1.2K" | ≥ 75 → tier-2 unlocked; < 2500 → tier-5 locked (unlock reads the WALLET balance: `state.mine.credits.gte(threshold)`, `src/state/store.ts:160`) |
| `researchPoints` | **0** — one 10K cr → 25 RP conversion spent on Efficient Mining | `tuning.researchConversion` {creditsCost 10000, pointsGain 25} |
| Mining level + XP | **Level 8** · total XP **870** · into-level **69** · next threshold **976** (bar mirrors the MineScreen `formatPair(intoLevel, nextLevelXp)` idiom, fill ≈ 7%) | `LEVEL_XP` (`src/engine/mining/xp.ts`): L8 = 801, L9 = 976; `miningXpPerUnit` = 1 |
| Shafts | tier-1 **Surface Shafts** unlocked · tier-2 **Iron Shafts** unlocked + ACTIVE · tier-5 **Gold Shafts** locked → hint "Earn 2500 cr to unlock" | `mines[]` displayNames + `unlockRule` hints |
| Active vein | magnetite-body: **Magnetite 78/110 · Iron 19/24 · Vanadium Magnetite 6/12** → total **103/146** → ring fill **70%** | `tier-2-veins` magnetite-body material bands (band maxes 110/24/12; remainders after extraction) |
| Block-hit progress | Magnetite block **6/9 hits** (D3 × hitsPerDensityTier 3 = 9 required; Steel delivers 3 hits/swing → 3 swings per block) | `tuning.hitsPerDensityTier`, pickaxe `hitsPerSwing` |
| Backpack | capacity **400** (starter 100 + 2 upgrade levels @ 75 / 187.5 cr); carried **213/400 (53%)**; next upgrade level **468.75 cr** → capacity 550 | `backpackStarterCapacity` 100; `backpackUpgrades` base 75, growth 2.5, delta 150 |
| Carried ore | **Magnetite 84 · Iron 46 · Vanadium Magnetite 24 · Brown Limonite 28 · Banded Iron 16 · Yellow Limonite 9 · Malachite 6** (Σ 213) | all tier-2 channels (data-model: carriedOre ⊆ active shaft's veins); quantities within plausible draw bands |
| Held bars | **Iron Bar ×2 · Magnetite Bar ×5** | `smelt-iron` / `smelt-magnetite` recipes (inputs were carried) |
| Robot backpacks | Crawler Drone **idle** → "Assign a shaft" guidance; Mining Bot **assigned to Iron Shafts**, 34/50 Magnetite | direction 7 idle guidance; `baseBackpackCapacity` 50 / 150 |
| Equipped pickaxe | **Steel Pickaxe** (tier 3): yield **8–12**/swing · hardness **Stony** (H4) · density **Solid** (D4) · durability **412/600** · 3 hits/swing | `pickaxes[steel]` + `HARDNESS_LABELS`/`DENSITY_LABELS`; 412 > wear threshold 150 (0.25 × 600) |
| Pickaxe ladder | owned **wood, iron, steel** · Craft card **Tungsten** (recipe Magnetite 40 ✓have 84, Vanadium Magnetite 20 ✓have 24 → **Craft enabled**) · diamond locked "Own Tungsten Pickaxe" · plasma "Own Diamond Pickaxe" · quantum "Own Plasma Pickaxe" · **neutronium research-locked → names "Neutronium Forging", NOT advertised as craftable** (US2 SA5) | `prereqTierId` chain + `unlockToolTier` gating |
| Repair (Steel) | flat cost **Iron 15 + Coal 8** → Iron 46/15 have ✓ · **Coal 0/8 need ✗ → guidance "Coal is mined at Surface Shafts"** | `pickaxes[steel].repairCost`; coal is a tier-1 channel (FR-012 shortfall depiction) |
| Rigs (Shop rows) | Crawler Drone **owned** (50 cr, 10 s/swing, backpack 50, Wooden tool) · Mining Bot **owned** (500 cr, 6 s, 150, Iron) · Industrial Rig **6K cr** — prereq owned ✓, wallet 1.2K → **shortfall "need 4.8K more"** · Quantum Array **100K cr** — locked "Own Industrial Rig first" | `autoMiners[]` costs/intervals/capacities/prereqs |
| Furnace | **Basic Furnace** (queue 1/1 busy, speed ×1) · upgrade row **Improved Furnace 500 cr** — affordable (wallet 1.2K) · queue: **Copper batch** (10 Copper → 1 Copper Bar, base 60 s) frozen **"0:41 left"** | `furnaceLevels[basic]`, `smelt-copper` (durationMs 60000) |
| Smelt recipes (9) | copper / iron / magnetite / cassiterite / cinnabar / sulfur rows **available** (input qty, output bar, duration from content); **Ruby row short → "0/10 Ruby — found in Gold Shafts"** (US2 SA4); **Gold / Redstone rows research-locked → name "Gold Smelting" / "Redstone Smelting"** prerequisite | `smeltRecipes[]` + `unlockRecipe` gating |
| Research tree (5) | **Efficient Mining researched** (+25% yield, content description) · **Gold Smelting available** (50 RP — short at RP 0) · **Deep Drilling available** (60 RP — short) · **Redstone Smelting locked → prereq "Gold Smelting"** · **Neutronium Forging locked → prereqs "Deep Drilling + Gold Smelting"** (US2 SA3: locked nodes name missing prerequisites) | `researchNodes[]` costs/prereqs/descriptions |
| Research conversion row | **"10,000 cr → 25 RP"** — wallet 1.2K → shortfall guidance "need 8.8K more credits" | `tuning.researchConversion` |
| Market — Ores tab | countdown frozen **"18:24 to refresh"** (30-min interval); carried-7 prices **Magnetite 2.14 · Iron 1.87 · Vanadium Magnetite 8.40 · Brown Limonite 2.42 · Banded Iron 1.63 · Yellow Limonite 1.94 · Malachite 2.71** (each within `sellPriceMin/Max`); other 42 rows: any value inside the authored band; haul footer **"Sell everything · +595 cr"** (Σ 84×2.14 + 46×1.87 + 24×8.40 + 28×2.42 + 16×1.63 + 9×1.94 + 6×2.71 = 594.94 → formatInt) | `OreType.sellPriceMin/Max`; MarketScreen per-tab sell-all |
| Market — Bars tab | 9 flat rows: **Copper 30 · Iron 45 · Magnetite 45 · Cassiterite 45 · Cinnabar 70 · Sulfur 70 · Ruby 130 · Gold 1700 · Redstone 850**; held chips Iron Bar ×2 + Magnetite Bar ×5; footer **"Sell everything · +315 cr"** (2×45 + 5×45) | `bars[].sellPrice` |
| Undiscovered ore tiles | **Gold · Redstone · Ruby · Cinnabar** (+ implementer's plausible picks from unexplored bodies) → undiscovered state with guidance **"Deeper shafts · better pickaxes"**; encountered-but-empty tier-1/tier-2 channels show 0 | direction 7; tier-3/5-exclusive channels |
| Settings entries | **UI size · Cloud save · Export save · Import save · Admin panel (dev) · Reset progress** | `src/ui/App.tsx` settings menu (FR-014: none dropped) |
| Dialogs | reset confirmation · export (read-only code) · import (+ error state); `#dialogs` = all three stacked | `src/ui/App.tsx` dialog states |
| Dev admin | **marked dev-only**; grant categories: currency, ores, equipment, backpack, robots, shafts | `src/ui/screens/AdminScreen.tsx` (verify exact categories at implement time) |

### Micro-sim (the ONLY simulated state — T010)

Per swing, **authored fixed deltas** (R3 — display-only arithmetic on frozen integers, no RNG, no engine):

- consume **10 units/swing total**, channel-order (Magnetite first, then Iron, then Vanadium Magnetite)
- ring fill = remaining/146 (starts 70%; each swing moves it)
- yield float(s) mirror the real `FloatItem` vocabulary (ore display name + qty gained; a swing crossing a channel boundary floats both channels)
- XP **+10/swing** (`miningXpPerUnit` 1 × 10 units; bar 69/976 → 79/976 → …)
- backpack Magnetite +10/swing (213 → … ≤ 400 across the run)
- depleted at total remainder ≤ 0 (**~11 taps**): MINE blocked + **Resurvey exit guidance** (C5)
- **wallet chip does NOT tick** — see Note B

---

## Note B — Micro-sim fidelity override (FLAGGED for the coordinator)

Plan R3 / contract C5 describe the swing micro-sim as ticking "credits + XP". The real game awards **ore + XP only** on a swing — credits come from selling (`MineScreen.tsx` floats ore `FloatItem`s; no credit delta exists on swing). Appendix A pins the **game-faithful** behavior (US2 fidelity outranks the plan's descriptive wording): float = ore items, XP ticks, backpack ticks, wallet frozen. C5's MECHANICAL assertions (ring present, fill bound to remainder, one swing changes remainder + ring) are unaffected. If the coordinator wants the literal credits-tick instead, adjust T010 before implement.

## Note C — Snapshot location (FLAGGED for the coordinator)

The plan says the tasks step pins the snapshot "into `data-model.md`'s snapshot table"; data-model.md §3 says "into the surface fragments". To keep this step's diff to `tasks.md` only (per the dispatch), the pinned table lives HERE (Appendix A) and is binding; T027 records the location decision in the Feature Ledger. The implement step transcribes Appendix A into the fragments — it never re-derives values.