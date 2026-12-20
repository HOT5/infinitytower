---
description: "Task list for feature 041 — Full App Redesign v2 (hub-map paradigm, Singularity UI mock pages)"
---

# Tasks: 041 — Full App Redesign v2 (Hub-Map Singularity UI Mocks)

**Input**: Design documents from `specs/041-full-app-redesign/` — spec.md v2 (hub-map paradigm binding; FR-001…FR-024, SC-001…SC-011, US1–US5), plan.md v2 (nine-step implementation sequence — binding phase order), research.md (R1–R10; R1/R3/R4 revised, R8–R10 new), data-model.md (§1 Surface/Zone, §1b ZoneNode v2, §2 DesignToken, §3 MidGameSnapshot, §4 LogoConcept, §5 MockPage + state transitions), contracts/mock-page-contract.md (C1–C8 v2 — map walk, forbidden-pattern check), quickstart.md (v2 map walk), design-record.md (v1 record — **T002 revises it for the hub-map paradigm**).

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md — all present. **Appendix A of this file pins the Mid-Game Snapshot** (carried from v1 — content fidelity is paradigm-neutral, v2 plan "Data fidelity (carried)"; the v2 plan also confirms the wallet-frozen micro-sim, resolving v1 Note B). Map/node/surface tasks transcribe Appendix A — they never invent values (FR-014).

**Tests**: NONE. No `src/` change (FR-005); the Vitest suite stays CI-only and untouched. Feature verification is the owner-mandated Playwright walk — `node docs/mocks/041/_shared/verify.mjs` (FR-023/FR-024, T019–T020) — a verification script, not a unit-test suite. Screenshots are a last resort per owner policy.

**Organization**: Phases follow the plan's v2 sequence exactly: setup → design gate + scaffold → map + router → 7 zone panels (Mine first) → overlays → logo sheet → build + unslop → Playwright map walk → close. `[US#]` tags give story traceability; a phase may serve several stories (noted per phase). MVP = end of Phase 5 (T001–T015): the complete hub-map set walkable by taps on a phone = US1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 phone walkthrough (P1, MVP) · US2 surface fidelity (P2) · US3 visual identity (P2) · US4 logo concepts (P3) · US5 handoff structure (P3)
- Exact file paths in every description; pinned snapshot values live in Appendix A — tasks cite "§A" instead of restating them

## Gates (binding — read before T001)

- **`/frontend-design` gate runs at T002, NOT yet cleared for v2.** `design-record.md` exists but is the v1 record (tab-strip era — its §0/§6/§9 are paradigm-bound). No mock markup of any kind before the record is revised for the hub map (Principle XII). Paradigm-neutral sections (§1 accent map, §2 type scale, §3 ring gauge, §4 glow, §5 popover, §7 neutrals, §8 layout/buttons, §10 quality floor) carry over; the gate re-decides only the map-specific free axes.
- **The combat-gate regex includes the word `zone`** (`/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i`, contract C7). The paradigm's internal vocabulary ("hub map", "zone panel", "zone node") must NEVER appear in rendered copy. Rendered labels are surface names (MINE, INVENTORY, …), map/map-home wording, and the "‹ Map" back control — "zone" lives in docs only.
- **Locked map nodes are authored but NOT exercised**: the game gates no screen, so a locked zone in the snapshot would misrepresent the game (deliberate choice, plan). The locked variant ships as CSS capability (US5); do NOT add tasks or steps that force-exercise a locked map node.
- **Ponytail skill (Principle X, full intensity) is ACTIVE for every code/script task (T003–T024).** Every `ponytail:` comment must be resolved by the T021 sweep before "done".
- Owner rules: **npm only — never pnpm**; no PR without explicit owner approval (FR-006); tests CI-only (none added here); dev server never needed (file:// walk); screenshots last resort. Isolation (FR-007): no other redesign effort, branch, or mock set read or referenced.
- Git hygiene: stage explicit paths only (`docs/mocks/041/`, `specs/041-full-app-redesign/`, `.specify/memory/roadmap.md`) — NEVER `git add -A`. The stray pnpm files were deleted in the v1 cycle — confirm they stay absent and uncommitted. PS 5.1 gotcha: use the `-file` twins (`--text-file`/`--body-file`/`--file`/`commit -F`) for quoted or multiline text; after any git wrapper script verify with `git show --stat`.
- Commit trailer on every commit: `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Path Conventions

This feature creates and touches EXACTLY:

- `docs/mocks/041/index.html`, `docs/mocks/041/logo.html` (committed build output — never hand-edited, C8)
- `docs/mocks/041/_shared/` — authoring source, NEVER linked at runtime (binding self-containment rule): `fonts/` (2 woff2, carried), `blocks/` (tokens.css, base.css, **strip.html + map.html replace shell.html — shell.html is deleted in T003**, surface-*.html ×7, overlays.html, router.js, logo block), `logo/` (3 SVG masters, carried), `build.mjs`, `verify.mjs`
- `specs/041-full-app-redesign/design-record.md` (T002 v2 revision), `specs/041-full-app-redesign/tasks.md` (this file)
- `.specify/memory/roadmap.md` (T023 Feature Ledger)

NOT touched (verify in T022): `src/`, `tests/`, `engine/`, `content/`, `package.json`, CI configs, `.eslintrc.cjs` (only if the R7 fallback ever becomes necessary). `src/content/mining.ts` and `src/ui/screens/*.tsx` are READ-ONLY fidelity sources.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state and toolchain confirmation. The v1 cycle already cleaned the workspace (pnpm debris deleted, fonts downloaded, scaffold built) — v2 starts from a committed, clean state. No deliverable files yet.

- [x] T001 `git fetch --all --prune`; confirm branch `HOT5/041-redesign` stands on the v2 tasks commit (`041: tasks v2 — hub-map task list` or later — pull if behind). Run `npm install` once if `node_modules` is absent (npm — never pnpm). Confirm `npx playwright --version` works and chromium is present in the local ms-playwright cache (research R4). Confirm `git status --short` is clean and no pnpm debris exists at the worktree root. Run the session-gate check before starting work.

**Checkpoint**: Clean worktree on the right branch; npm toolchain + Playwright chromium confirmed.

---

## Phase 2: Foundational — Design Gate + Scaffold (Blocking Prerequisites)

**Purpose**: The revised design record (T002) blocks ALL markup; the scaffold revisions (T003–T004) are the block/build substrate every later task consumes. ⚠️ No Phase 3+ work before T002–T004 are complete.

- [x] T002 Invoke the **`/frontend-design` skill** (Constitution XII gate) and **revise `specs/041-full-app-redesign/design-record.md` for the hub-map paradigm** (v2 revision of the v1 record). Revise the paradigm-bound sections: §0 pinned restatement (two-tier shell + scrollable tab strip → hub map + persistent status strip only; "persistent tabbed panels" family trait dropped per FR-010), §6 wireframes (shell wireframe → status-strip-only wireframe; the 7 surface wireframes re-framed as pushed panels with a back header; Market wireframe → stacked ore+bar sections, sub-tabs removed), §9 router contract (v2 route list: `#map` default + 7 panel routes + `#settings` + `#dialogs` + `#admin`; empty/unknown → `#map`), §11 self-critique. **Decide the new map-specific free axes inside the committed paradigm** (research R8 — the gate refines, never re-decides): (a) coordinate layout for the 7 nodes in the ~390×640 design space (Mine hero top-center; rows Inventory·Equipment → Shop·Market → Furnace·Research); (b) node badge shape — hexagonal facet echoing the brand mark vs circle; (c) spine glow treatment (cyan→violet gradient along the descent) + strata bands (tints/shades of `#0a0e18` only); (d) panel header + back control ("‹ Map" + zone title in system accent); (e) motion budget for the map↔panel transition (150 ms fade/slide; reduced-motion instant). Carry over unchanged: §1 accent map, §2 type scale (400+600, no 700), §3 ring-gauge recipe (208 px — now wrapping the Mine panel hero), §4 glow recipe, §5 popover pattern, §7 neutrals, §8 layout/spacing/buttons, §10 quality floor + glyph rules. Commit design-record.md. [US3]

- [x] T003 [P] Revise `docs/mocks/041/_shared/build.mjs` block list: `strip.html` + `map.html` replace `shell.html`; **delete `docs/mocks/041/_shared/blocks/shell.html`** (R10 — replace in place; git history preserves v1). Keep `--check` mode (contract C8), zero-dependency inlining semantics (authoring blocks inlined verbatim into built output), and eslint-clean (R7).

- [x] T004 [P] Revise `docs/mocks/041/_shared/blocks/base.css` per the revised design record: **remove all tab-strip / two-tier-shell styles** (FR-010 — no tab markup may exist); add map styles (aspect-ratio container for the ~390×640 design space, strata-band backdrop, node button + badge ≥ 56 px with ≥ 44 px hit floor (SC-003), label/hint rows, SVG edge layer, spine gradient glow, locked-variant CSS: dimmed badge + unlock-condition caption — authored, not exercised), panel header + back control styles, pushed-view enter transition (150 ms fade/slide; `prefers-reduced-motion` → instant, FR-022). Keep the carried primitives: single-column portrait flow, dense-row idioms, popover + overlay base, `:focus-visible` styling (never bare `outline:none`), reduced-motion degradation, no hover-only affordances (C6). `tokens.css` is carried **unchanged** (accent map, type scale, glow/ring recipes, neutrals — paradigm-neutral per R10); do not edit it. [US1]

**Checkpoint**: Revised design record committed; scaffold builds a valid self-contained page (`node build.mjs` runs; `--check` green); no tab-strip styles remain in base.css. Markup authoring may now begin.

---

## Phase 3: Hub Map + Status Strip + Router (plan step 2–3)

**Purpose**: The navigation substrate (FR-003/008/009) — map nodes over SVG edges, the persistent status strip (surface 8), and the click-only view router. Serves US1; all three are present on every route.

- [x] T005 [P] [US1] Write `docs/mocks/041/_shared/blocks/map.html`: map container (aspect-ratio box), strata-band backdrop, inline `<svg>` edge-layer element, and the **7 node `<button>`s** — one per gameplay surface, `data-node` ids `mine inventory equipment shop market furnace research` (citations: `data-model.md` §1b `ZoneNode.id`, `ZoneNode.label`) — each with badge (shape per design record §6 v2), label, one-line hint row, and optional alert dot. Hints/alerts transcribed from §A.5 (citations: `data-model.md` §1b `ZoneNode.hint`, `ZoneNode.alert` — derived from §A, never independent numbers, FR-014). Positions and edge paths are NOT hand-tuned per node: the single `NODES` coordinate table (`data-model.md` §1b `ZoneNode.x, y`) lives in `router.js` (T007) and drives both placement and the SVG elbow connectors (research R8).

- [x] T006 [P] [US1] Write `docs/mocks/041/_shared/blocks/strip.html` — the status-strip fragment, **strip only, zero tab-rail markup** (C6/SC-008): brand mark (neutral placeholder — unchanged by the paradigm), credits chip "1.2K", RP chip "0", mining level "8" + XP bar (69/976) — values per §A (citations: `data-model.md` §3 `credits`, `researchPoints`, `miningLevel` + `xp`) — gear button → `#settings`. Persistent frame on every view: the map and all panels/overlays (citations: `data-model.md` §1 `Surface.route` — the strip has none of its own; §1 coverage invariant surface 8). Rendered copy: no "zone" word (C7 note), glowing tabular counters per §4 recipe (FR-017).

- [x] T007 [US1] Revise `docs/mocks/041/_shared/blocks/router.js` — the view machine, not a tab system (FR-010): (a) `NODES` coordinate table `{x, y}` per `data-model.md` §1b + design-record §6 v2 layout — node `left/top` percentages and the SVG elbow-edge paths (central spine, rounded corners, cyan→violet gradient glow, no path crossings at 320 px) are BOTH derived from this one table (R8); (b) `hashchange` routing for all 11 routes (`#map` default; `#mine #inventory #equipment #shop #market #furnace #research` pushed panels; `#settings` overlay sheet over the current view; `#dialogs`; `#admin`) — empty/unknown hash → `#map` (citations: `data-model.md` §1 `route` + state-transitions diagram); (c) node buttons and the panel back control ("‹ Map") set `location.hash` (click-only walk); opening a panel hides the map, keeps the strip fixed, single vertical scroll — no nested scroll containers (R9); (d) deep link (`index.html#market`) opens that panel directly with strip + back control intact; (e) gear → `#settings`, settings entries → dialogs/`#admin` plumbing; (f) tap-opened popovers (open/close on tap-outside/✕ — carried from v1); vanilla JS only, ~40 lines of map logic, **no `Math.random()`, no `Date.now()`-derived display values** (deterministic mocks).

**Checkpoint**: `#map` renders the 7-node map with edges + strip; every node tap opens its (still-empty) panel section and back returns; deep links work; zero external references; no tab markup anywhere in the DOM.

---

## Phase 4: The 7 Zone Panels (plan step 4)

**Purpose**: Surfaces 1–7 restructured from v1 fragments as **pushed panels** (R9): panel header (back control + title in system accent), primary-question lead (FR-011), single-column portrait flow, every blocked/locked/depleted/empty depiction carrying exit guidance (FR-013), all content from §A (FR-014). **Mine first** (T008 — the ring-gauge hero home, FR-009); the remaining six touch different fragment files → fully parallel after T008 (T008 also appends to `router.js`; no other Phase 4 task touches it). Each task cites its fidelity source screen (`src/ui/screens/*.tsx`, READ-ONLY) and keeps rendered copy combat-clean + "zone"-free (C7).

- [x] T008 [US1] Restructure `docs/mocks/041/_shared/blocks/surface-mine.html` as the Mine panel (FIRST — the hero surface): panel header (back + "MINE" title in the mine accent); lead with the primary question (FR-011: what am I swinging at and what do I get); **ring-gauge hero** — 208 px SVG ring per design record §3 wrapping the MINE action, fill = vein remainder **103/146 ≈ 70 %** (§A; citation: `data-model.md` §3 `activeVein` — remainder drives the ring, FR-009/SC-005); shaft selector (tier-1 Surface unlocked · tier-2 Iron unlocked+active · tier-5 Gold locked → "Earn 2500 cr to unlock" — citation: `data-model.md` §3 `unlockedShafts`); vein panel (Magnetite 78/110 · Iron 19/24 · Vanadium Magnetite 6/12; block-hit 6/9 §A); XP bar (69/976), haul / next-pickaxe / automation rows carried from the v1 fragment. **Append the Mine micro-sim to `router.js`** (the ONLY simulated state; citation: `data-model.md` state-transitions "Mine micro-sim"): AUTHORED FIXED deltas per §A micro-sim — per swing consume 10 units channel-order (Magnetite first), ring fill moves, yield floats mirror the `FloatItem` vocabulary, XP +10/swing, backpack ticks, **wallet chip does NOT tick** (game-faithful — swings award ore + XP, not credits; v2 plan "Deliberate choices" confirms v1 Note B); at remainder ≤ 0 (~11 taps): MINE blocked + Resurvey exit guidance; depleted state also readable on the map node hint (§A.5). Fidelity source: `src/ui/screens/MineScreen.tsx`.

- [x] T009 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-inventory.html` as a panel: header + primary-question lead ("what am I carrying and how much room is left", FR-011); capacity meter 213/400 (53 %) + upgrade buy row 468.75 cr → 550 (§A; citation: `data-model.md` §3 `backpack`); 49-ore stash grid — carried channels with quantities + market estimates (§A `carriedOre`, `marketPrices`), undiscovered tiles (Gold, Redstone, Ruby, Cinnabar + plausible implementer picks) with guidance "Deeper shafts · better pickaxes", encountered-but-empty channels show 0; held-bars chips (Iron Bar ×2, Magnetite Bar ×5 — citation: `data-model.md` §3 `heldBars`); robot backpacks — Crawler idle → "Assign a shaft" guidance, Mining Bot assigned to Iron Shafts 34/50 Magnetite (§A); near-full meter points at Market sell (FR-012). Fidelity source: `src/ui/screens/InventoryScreen.tsx`.

- [x] T010 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-equipment.html` as a panel: header + lead ("what am I swinging with and what is next"); equipped Steel Pickaxe hero (yield 8–12/swing, Stony H4, Solid D4, durability 412/600, 3 hits/swing §A — citation: `data-model.md` §3 `equippedPickaxe`); Repair row have/need — Iron 46/15 ✓, Coal 0/8 ✗ → "Coal is mined at Surface Shafts" guidance (FR-012); next-tier Craft card Tungsten (Magnetite 40 ✓have 84 + Vanadium Magnetite 20 ✓have 24 → Craft enabled); 8-tier ladder — wood/iron owned, steel equipped, tungsten craftable, diamond/plasma/quantum locked with their "Own X Pickaxe" hints, **neutronium research-locked → names "Neutronium Forging" and is NOT advertised as craftable** (US2 SA5; citation: `data-model.md` §3 `ownedPickaxeIds`); rig management rows — **Crawler idle → "Assign a shaft" guidance — this is the Equipment map-node alert** (§A.5; citation: `data-model.md` §3 `rigs`). Fidelity source: `src/ui/screens/EquipmentScreen.tsx`.

- [x] T011 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-shop.html` as a panel: header + lead ("which rigs can I buy"); 4 rig purchase rows — Crawler Drone owned (50 cr), Mining Bot owned (500 cr), Industrial Rig 6K cr with prerequisite met but wallet 1.2K → shortfall guidance "need 4.8K more" (FR-012), Quantum Array 100K cr locked → "Own Industrial Rig first"; cross-reference note "Rigs sold here, managed in Equipment"; per-row detail: swing interval (10s/6s/3s/1.5s), backpack capacity (50/150/400/1000), tool tier (§A; citation: `data-model.md` §3 `rigs`). Fidelity source: `src/ui/screens/ShopScreen.tsx`.

- [x] T012 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-market.html` as a panel — **the biggest restructure**: REMOVE the ORES/BARS segmented sub-tabs (forbidden in v2, FR-010/C6) and present ore rows + bar rows as **two stacked sections in one scroll, both visible simultaneously**; header + lead ("what is my haul worth and how do I cash out"). Ore section: all 49 rows, names from `OreType.displayName`; carried-7 pinned prices (Magnetite 2.14 · Iron 1.87 · Vanadium Magnetite 8.40 · Brown Limonite 2.42 · Banded Iron 1.63 · Yellow Limonite 1.94 · Malachite 2.71 — each within `sellPriceMin/Max`), remaining 42 rows any value inside their authored bands; held-quantity + estimate on carried rows; sell-everything footer "Sell everything · +595 cr" (§A arithmetic — citation: `data-model.md` §3 `marketPrices`). Bar section: 9 flat-price rows (Copper 30 · Iron 45 · Magnetite 45 · Cassiterite 45 · Cinnabar 70 · Sulfur 70 · Ruby 130 · Gold 1700 · Redstone 850), held chips, footer "Sell everything · +315 cr". Header countdown frozen "18:24 to refresh" (citation: `data-model.md` §3 `marketCountdown`). Node hint "+595 cr" agrees (§A.5). Fidelity source: `src/ui/screens/MarketScreen.tsx`.

- [x] T013 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-furnace.html` as a panel: header + lead ("what am I smelting and for how long"); Basic Furnace header (queue 1/1 busy, speed ×1, upgrade row Improved Furnace 500 cr — affordable at wallet 1.2K §A); smelt queue — Copper batch frozen "0:41 left" with progress bar (§A; citation: `data-model.md` §3 `smeltQueue`) — this is the Furnace map-node hint (§A.5); all 9 recipe rows in the icon-flow idiom: copper/iron/magnetite/cassiterite/cinnabar/sulfur available; **Ruby row short → "0/10 Ruby — found in Gold Shafts" shortfall guidance** (US2 SA4); **Gold/Redstone rows research-locked → name "Gold Smelting" / "Redstone Smelting" prerequisite** (§A; citation: `data-model.md` §3 `recipes`). Fidelity source: `src/ui/screens/FurnaceScreen.tsx`.

- [x] T014 [P] [US2] Restructure `docs/mocks/041/_shared/blocks/surface-research.html` as a panel: header + lead ("what do I know and what is next"); RP chip 0 + conversion row "10,000 cr → 25 RP" with shortfall guidance "need 8.8K more credits" (§A; citation: `data-model.md` §3 `researchPoints`); 5-node tree in display order — Efficient Mining **researched** (+25 % yield description from content), Gold Smelting available (50 RP — short, "convert 50 RP" guidance), Deep Drilling available (60 RP — short), Redstone Smelting **locked → names missing prerequisite "Gold Smelting"** (US2 SA3), Neutronium Forging **locked → names "Deep Drilling + Gold Smelting"**; node descriptions quoted from `researchNodes` content (citation: `data-model.md` §3 `researchNodes`). Fidelity source: `src/ui/screens/ResearchScreen.tsx`.

**Checkpoint (MVP — US1)**: All 7 panels render as pushed views with header + back control; map node hints/alerts agree with panel content (FR-014); click-only walk reaches every panel and back; every depicted blocked state shows its exit; snapshot values identical across surfaces (state coherence).

---

## Phase 5: Overlays (plan step 5)

**Purpose**: Surfaces 9–11 — the settings sheet, the three dialog states, and the dev admin console, with current functional entries intact (FR-012/FR-014). Modal overlays stay modal (R9). Serves US1 SA3 + US2.

- [x] T015 [US1] Revise `docs/mocks/041/_shared/blocks/overlays.html` (carried from v1, rewired): (a) **settings sheet** (`#settings`) now opens as a bottom sheet **over the current view** (map or panel) via the strip gear — every current entry from `src/ui/App.tsx` intact: UI size (presets), Cloud save, Export save, Import save, Admin panel (dev), Reset progress — thumb-reachable; entries wire to their dialogs (citations: `data-model.md` §1 `route` — `settings` opens as an overlay sheet; state-transitions diagram); (b) **dialogs** — reset confirmation, export (read-only code), import (+ error state); the `#dialogs` review route renders all three states stacked; (c) **dev admin** (`#admin`, marked dev-only per the standing gate) — grant console with categories currency, ores, equipment, backpack, robots, shafts (verify against `src/ui/AdminScreen.tsx`). No feature dropped in translation (FR-014).

**Checkpoint**: Gear → settings → every entry functional in the mock from any view; `#dialogs` stacked review; `#admin` dev-only marker visible. US1 walkthrough complete.

---

## Phase 6: Logo Sheet (plan step 6)

**Purpose**: US4 — the concept presentation carries over from v1 unchanged; the checkpoint already stopped before kit work.

- [ ] T016 [US4] Confirm the logo sheet carries over: `docs/mocks/041/_shared/blocks/logo.html` and `_shared/logo/concept-{a,b,c}.svg` are unchanged (the paradigm change does not touch the mark — the strip's brand-mark placeholder is neutral, per the v2 plan "Logo sheet"). No size-ladder re-audit needed (mark unchanged; R5 carried). Rebuild confirms `logo.html` matches the v1 output; the v1 checkpoint (recommendation + full-kit offer, delivered through the coordinator) stands — **stop at the concept checkpoint, no kit work this cycle** (FR-021, US4 SA3; citations: `data-model.md` §4 `LogoConcept` fields — carried as-is).

**Checkpoint**: `logo.html` committed as carried build output; cycle stops before kit work.

---

## Phase 7: Build + Unslop (plan step 7)

**Purpose**: Committed pages + clean copy (FR-020, SC-006/SC-007). Cross-cutting — no story tag. Unslop runs BEFORE the final verification walk (R6: after every fragment is drafted, before verification — the dispatch's "unslop pass before the final walk/commit").

- [ ] T017 Run `node docs/mocks/041/_shared/build.mjs` → commit `docs/mocks/041/index.html` + `logo.html` as build output. Pages are NEVER hand-edited after the build (C8) — any copy/markup fix lands in `_shared/blocks/` then rebuilds. `node build.mjs --check` must pass against the committed pages. Authoring blocks are inlined verbatim — zero runtime external/relative references in either page (C1, FR-001).

- [ ] T018 Run the **`/unslop` skill pass** over ALL drafted copy in `docs/mocks/041/_shared/blocks/` (game voice, plain and specific — FR-020; unslop rules including banned arrow glyphs per R2), then rebuild. Fix-and-rebuild until the C7 text scans (unslop banned vocabulary + `COMBAT_FORBIDDEN` regex mirroring `tests/smoke/app.test.tsx`, **including the `zone` ban in rendered copy**) come back clean.

---

## Phase 8: Playwright Map Walk (plan step 8)

**Purpose**: The owner-mandated verification (FR-023/FR-024), adapted to map navigation (research R4 v2, contract C1–C8 v2). Cross-cutting.

- [ ] T019 [P] Write (revise) `docs/mocks/041/_shared/verify.mjs` — node ESM + the INSTALLED playwright devDependency (zero new packages), loading both committed pages over `file://` (no server) at phone viewports, asserting every contract clause: **C2 map walk** — `#map` renders 7 node buttons + SVG edge layer + strip; click each node → its panel opens (panel visible, map hidden, strip visible, back control present) → click back → map visible; deep-link every panel route; gear → `#settings` → dialogs/`#admin` click-only reachability; **C6 forbidden-pattern structural check** (SC-008) — DOM query for `role="tablist"` / tab-strip / sub-tab / mode-switch patterns across ALL views returns empty; Market shows ore + bar sections simultaneously; popovers open on tap; **C3 geometry** — no horizontal overflow at 390×844 and 320×568 on the map AND every panel, no node overlap/clipping at 320 px, ≥ 44 px targets including map nodes, 1280 px desktop intact; **C1** request interception (any non-`file:`/`data:` request fails) + static external-ref scan + **zero console errors**; **C4 token audit** — computed backdrop `rgb(10, 14, 24)` or derived tint per view, computed font IBM Plex Mono, anchors present, glowing tabular counters, font-load check; **C5 ring** — gauge present in the Mine panel (via deep link AND node tap), fill bound to the depicted remainder, one simulated swing moves remainder + ring; **C7 copy** — combat-regex (incl. `zone`) + unslop scans of `document.body.textContent` per view + guidance presence on depicted blocked states; **C8** build freshness (`--check` equivalent) + zero `src/` diff. Exit 0/1 with a printed per-view report. Keep eslint-clean.

- [ ] T020 Run `node docs/mocks/041/_shared/verify.mjs`; fix EVERY failure in `_shared/blocks/` (never in the built pages), rebuild, re-verify — until exit 0 with all checks green (SC-001…SC-008). Any remaining red line is reported, not papered over.

**Checkpoint**: Verification walk green — the feature's acceptance gate short of the owner phone review (SC-011).

---

## Phase 9: Close (plan step 9)

**Purpose**: Debt sweep, ledger, hygiene, commit + push. NO PR (FR-006). Sequential.

- [ ] T021 Run the **`/ponytail-debt`** skill: resolve every `ponytail:` comment introduced by this feature (Principle X) — fix, remove, or record the ceiling+upgrade path per the skill; none may remain when done.

- [ ] T022 Repo-hygiene gates: `npm run typecheck` + `npm run lint` green (repo `src/` unchanged; `_shared` scripts lint-clean per R7); zero `src/` diff — `git diff --name-only origin/main...HEAD | grep ^src/` returns nothing (SC-010); the committed tree matches the plan's Project Structure exactly (`shell.html` gone; `strip.html` + `map.html` present); stray pnpm files still absent and uncommitted.

- [ ] T023 Update the Feature Ledger `.specify/memory/roadmap.md` — current state + decision log entries: v2 hub-map paradigm revision (owner rejected the v1 tab-strip direction; v1 files replaced in place per R10), tasks v2, snapshot Appendix A carried (content fidelity paradigm-neutral), wallet-frozen micro-sim confirmed by the v2 plan, locked map nodes authored-but-not-exercised (deliberate choice), logo checkpoint status unchanged (recommendation delivered, kit offer pending owner).

- [ ] T024 Commit + push: stage EXPLICIT paths only (`docs/mocks/041/`, `specs/041-full-app-redesign/design-record.md`, `.specify/memory/roadmap.md`); message `041: implement v2 — hub-map mock pages`; trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`; verify with `git show --stat`; push the branch. **Do NOT open a PR** (FR-006 — owner approval required first). Report completion to the coordinator via `worker_done`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: no dependencies — start immediately (session-gate check first).
- **Phase 2 (Foundational)**: T002 gates ALL markup; T003 ∥ T004 need T002 (T003 technically needs nothing) → run [P] together after T002. BLOCKS all later phases.
- **Phase 3 (Map + Strip + Router)**: needs Phase 2; T005 ∥ T006 (different files); T007 needs T005 + T006 markup (selectors, `data-node` ids) — the NODES table, positioning, and edge drawing live in router.js.
- **Phase 4 (Panels)**: needs Phase 3; **T008 (Mine) first** — the ring-gauge hero home and the only task touching `router.js` (micro-sim); then T009–T014 all [P] (six different fragment files, no cross-dependencies).
- **Phase 5 (Overlays)**: needs Phase 3 (router wiring); single implementer → sequential after Phase 4.
- **Phase 6 (Logo)**: carried-over confirmation only — needs Phase 2 (build substrate); can run any time after T003.
- **Phase 7 (Build + Unslop)**: needs ALL fragments/blocks (Phases 4–6); T017 → T018 sequential (unslop edits blocks, then rebuild).
- **Phase 8 (Verify)**: T019 (author/revise script) is [P] — can run during Phase 7 (different file); T020 needs T017, T018, T019.
- **Phase 9 (Close)**: needs everything; T021 → T022 → T023 → T024 sequential.

### User Story Dependencies

- **US1 (P1, MVP)**: Phases 1–5 — map + strip + router + 7 panels + overlays walkable end-to-end by taps. Independent of US4.
- **US2 (P2)**: Phase 4 content fidelity — rides the same fragments (snapshot Appendix A + §A.5 map badges are the binding input); verified by T020's C7/C2 scans + comparison against `src/content/mining.ts`.
- **US3 (P2)**: T002 accent/type/ring/glow decisions + T004 styles + carried tokens.css — applied by every map/panel task; verified by T020's C4 sampling.
- **US4 (P3)**: Phase 6 — carried pipeline; stops at the checkpoint (v1 checkpoint delivered).
- **US5 (P3)**: structural — `_shared/` blocks + build provenance (T003, C8) + the authored-but-unexercised locked-node variant (T004, documented for adoption).

### Parallel Opportunities

- After T002: T003 ∥ T004.
- After Phase 2 scaffold: T005 ∥ T006 (map block ∥ strip block).
- After T008: T009 ∥ T010 ∥ T011 ∥ T012 ∥ T013 ∥ T014 (the six remaining panels).
- T016 (logo carry-over confirmation) can overlap Phases 4–5.
- T019 (verify.mjs revision) ∥ T017/T018.

---

## Parallel Example: Phase 4 (the six panels after Mine)

```bash
# T008 (Mine panel + micro-sim) lands first — it touches router.js.
# Then the six remaining fragments are different files — any order:
Task: "surface-inventory.html panel restructure"   (T009)
Task: "surface-equipment.html panel restructure"   (T010)
Task: "surface-shop.html panel restructure"        (T011)
Task: "surface-market.html stacked sections"       (T012)
Task: "surface-furnace.html panel restructure"     (T013)
Task: "surface-research.html panel restructure"    (T014)
# Every task reads Appendix A (§A + §A.5) for its slice + its cited src/ui/screens/*.tsx for vocabulary.
```

---

## Implementation Strategy

### MVP First (US1 — the phone walkthrough)

1. Phase 1 setup confirmation.
2. Phase 2: design gate (T002) → scaffold revisions (T003–T004). **STOP: no markup before the revised design-record.md.**
3. Phase 3: map block + strip block + router.
4. Phases 4–5: Mine panel first, then the six panels + overlays.
5. **STOP and VALIDATE**: open `docs/mocks/041/index.html` at a phone-width viewport (or on the phone), tap-walk map → every panel → back per quickstart.md — US1's independent test passes here, before logo/build/verify polish.

### Incremental Delivery

1. MVP (T001–T015): the complete hub-map set tap-walkable — the owner can review the v2 structure immediately.
2. Phase 6: logo sheet carried; checkpoint stands (no kit).
3. Phase 7: built pages + unslop-clean copy.
4. Phase 8: mechanical verification green (SC-001…SC-008).
5. Phase 9: debt sweep, ledger, push — handoff-ready (US5), awaiting owner phone review (SC-011).

---

## Notes

- **Strict self-containment is binding** (FR-001, C1): `_shared/` is authoring source ONLY — never linked at runtime; `build.mjs` inlines every block verbatim into each final HTML. Zero external/relative subresource references; `data:` URIs and inline `<style>/<script>/<svg>` only. Pages work over `file://`, offline, and as a single artifact link.
- **Pages are build output, never hand-edited** (C8): every fix lands in `_shared/blocks/` then rebuilds.
- **`src/` is frozen** (FR-005): screens and content are READ-ONLY fidelity sources. Zero `src/` diff is a shipped gate (SC-010, T022).
- **Isolation constraint** (FR-007): fresh design from the game's own code + Singularity tokens only; no other redesign effort or mock set referenced, read, or copied.
- **npm only** — never pnpm. No new dependencies anywhere (build/verify are node stdlib + installed playwright).
- **No PR** without explicit owner approval (FR-006); the implement step ends at commit + push + `worker_done`.
- **Rendered copy never says "zone"** (C7 note — the combat regex includes it): labels are surface names, map wording, "‹ Map". The paradigm vocabulary lives in docs only.
- **Locked map nodes**: authored in CSS (T004), documented for adoption (US5), NOT exercised in the snapshot — deliberate choice, do not force-exercise.
- Commit after each task or logical group is fine (explicit paths only); T024 is the closing commit.

---

## Appendix A — Pinned Mid-Game Snapshot (BINDING fidelity input — carried from v1)

The v1 cycle pinned this snapshot here (v1 Note C decision carries over; the plan assigns snapshot pinning to the tasks step). **The v2 plan confirms Appendix A stays binding — content fidelity is paradigm-neutral.** Every name/number below traces to `src/content/mining.ts` or the current screens; compact notation mirrors `src/lib/format.ts`. Map/node/surface tasks transcribe these values — the implementer never invents a name or price outside this table and the cited content (FR-014). One coherent story: **a mid-game miner working the Iron Shafts, early research done, two rigs owned, Basic Furnace smelting.**

| Field | Pinned value | Trace |
|---|---|---|
| `credits` (wallet) | **1.2K** — display "1.2K" | ≥ 75 → tier-2 unlocked; < 2500 → tier-5 locked (unlock reads the WALLET balance: `state.mine.credits.gte(threshold)`, `src/state/store.ts:160`) |
| `researchPoints` | **0** — one 10K cr → 25 RP conversion spent on Efficient Mining | `tuning.researchConversion` {creditsCost 10000, pointsGain 25} |
| Mining level + XP | **Level 8** · total XP **870** · into-level **69** · next threshold **976** (bar mirrors the MineScreen `formatPair(intoLevel, nextLevelXp)` idiom, fill ≈ 7 %) | `LEVEL_XP` (`src/engine/mining/xp.ts`): L8 = 801, L9 = 976; `miningXpPerUnit` = 1 |
| Shafts | tier-1 **Surface Shafts** unlocked · tier-2 **Iron Shafts** unlocked + ACTIVE · tier-5 **Gold Shafts** locked → hint "Earn 2500 cr to unlock" | `mines[]` displayNames + `unlockRule` hints |
| Active vein | magnetite-body: **Magnetite 78/110 · Iron 19/24 · Vanadium Magnetite 6/12** → total **103/146** → ring fill **70 %** | `tier-2-veins` magnetite-body material bands (band maxes 110/24/12; remainders after extraction) |
| Block-hit progress | Magnetite block **6/9 hits** (D3 × hitsPerDensityTier 3 = 9 required; Steel delivers 3 hits/swing → 3 swings per block) | `tuning.hitsPerDensityTier`, pickaxe `hitsPerSwing` |
| Backpack | capacity **400** (starter 100 + 2 upgrade levels @ 75 / 187.5 cr); carried **213/400 (53 %)**; next upgrade level **468.75 cr** → capacity 550 | `backpackStarterCapacity` 100; `backpackUpgrades` base 75, growth 2.5, delta 150 |
| Carried ore | **Magnetite 84 · Iron 46 · Vanadium Magnetite 24 · Brown Limonite 28 · Banded Iron 16 · Yellow Limonite 9 · Malachite 6** (Σ 213) | all tier-2 channels (data-model: carriedOre ⊆ active shaft's veins); quantities within plausible draw bands |
| Held bars | **Iron Bar ×2 · Magnetite Bar ×5** | `smelt-iron` / `smelt-magnetite` recipes (inputs were carried) |
| Robot backpacks | Crawler Drone **idle** → "Assign a shaft" guidance; Mining Bot **assigned to Iron Shafts**, 34/50 Magnetite | direction 7 idle guidance; `baseBackpackCapacity` 50 / 150 |
| Equipped pickaxe | **Steel Pickaxe** (tier 3): yield **8–12**/swing · hardness **Stony** (H4) · density **Solid** (D4) · durability **412/600** · 3 hits/swing | `pickaxes[steel]` + `HARDNESS_LABELS`/`DENSITY_LABELS`; 412 > wear threshold 150 (0.25 × 600) |
| Pickaxe ladder | owned **wood, iron, steel** · Craft card **Tungsten** (recipe Magnetite 40 ✓have 84, Vanadium Magnetite 20 ✓have 24 → **Craft enabled**) · diamond locked "Own Tungsten Pickaxe" · plasma "Own Diamond Pickaxe" · quantum "Own Plasma Pickaxe" · **neutronium research-locked → names "Neutronium Forging", NOT advertised as craftable** (US2 SA5) | `prereqTierId` chain + `unlockToolTier` gating |
| Repair (Steel) | flat cost **Iron 15 + Coal 8** → Iron 46/15 have ✓ · **Coal 0/8 need ✗ → guidance "Coal is mined at Surface Shafts"** | `pickaxes[steel].repairCost`; coal is a tier-1 channel (FR-012 shortfall depiction) |
| Rigs (Shop rows) | Crawler Drone **owned** (50 cr, 10 s/swing, backpack 50, Wooden tool) · Mining Bot **owned** (500 cr, 6 s, 150, Iron) · Industrial Rig **6K cr** — prereq owned ✓, wallet 1.2K → **shortfall "need 4.8K more"** · Quantum Array **100K cr** — locked "Own Industrial Rig first" | `autoMiners[]` costs/intervals/capacities/prereqs |
| Furnace | **Basic Furnace** (queue 1/1 busy, speed ×1) · upgrade row **Improved Furnace 500 cr** — affordable (wallet 1.2K) · queue: **Copper batch** (10 Copper → 1 Copper Bar, base 60 s) frozen **"0:41 left"** | `furnaceLevels[basic]`, `smelt-copper` (durationMs 60000) |
| Smelt recipes (9) | copper / iron / magnetite / cassiterite / cinnabar / sulfur rows **available** (input qty, output bar, duration from content); **Ruby row short → "0/10 Ruby — found in Gold Shafts"** (US2 SA4); **Gold / Redstone rows research-locked → name "Gold Smelting" / "Redstone Smelting"** prerequisite | `smeltRecipes[]` + `unlockRecipe` gating |
| Research tree (5) | **Efficient Mining researched** (+25 % yield, content description) · **Gold Smelting available** (50 RP — short at RP 0) · **Deep Drilling available** (60 RP — short) · **Redstone Smelting locked → prereq "Gold Smelting"** · **Neutronium Forging locked → prereqs "Deep Drilling + Gold Smelting"** (US2 SA3: locked nodes name missing prerequisites) | `researchNodes[]` costs/prereqs/descriptions |
| Research conversion row | **"10,000 cr → 25 RP"** — wallet 1.2K → shortfall guidance "need 8.8K more credits" | `tuning.researchConversion` |
| Market — ore section | countdown frozen **"18:24 to refresh"** (30-min interval); carried-7 prices **Magnetite 2.14 · Iron 1.87 · Vanadium Magnetite 8.40 · Brown Limonite 2.42 · Banded Iron 1.63 · Yellow Limonite 1.94 · Malachite 2.71** (each within `sellPriceMin/Max`); other 42 rows: any value inside the authored band; sell-everything footer **"Sell everything · +595 cr"** (Σ 84×2.14 + 46×1.87 + 24×8.40 + 28×2.42 + 16×1.63 + 9×1.94 + 6×2.71 = 594.94 → formatInt) | `OreType.sellPriceMin/Max`; MarketScreen sell-all idiom |
| Market — bars section | 9 flat rows: **Copper 30 · Iron 45 · Magnetite 45 · Cassiterite 45 · Cinnabar 70 · Sulfur 70 · Ruby 130 · Gold 1700 · Redstone 850**; held chips Iron Bar ×2 + Magnetite Bar ×5; footer **"Sell everything · +315 cr"** (2×45 + 5×45) | `bars[].sellPrice` |
| Undiscovered ore tiles | **Gold · Redstone · Ruby · Cinnabar** (+ implementer's plausible picks from unexplored bodies) → undiscovered state with guidance **"Deeper shafts · better pickaxes"**; encountered-but-empty tier-1/tier-2 channels show 0 | direction 7; tier-3/5-exclusive channels |
| Settings entries | **UI size · Cloud save · Export save · Import save · Admin panel (dev) · Reset progress** | `src/ui/App.tsx` settings menu (FR-014: none dropped) |
| Dialogs | reset confirmation · export (read-only code) · import (+ error state); `#dialogs` = all three stacked | `src/ui/App.tsx` dialog states |
| Dev admin | **marked dev-only**; grant categories: currency, ores, equipment, backpack, robots, shafts | `src/ui/screens/AdminScreen.tsx` (verify exact categories at implement time) |

### §A.5 — Map-node badges (v2 — DERIVED from the snapshot above; FR-014 coherence)

Every map node hint/alert is the same value the panels render — never an independent number (citations: `data-model.md` §1b `ZoneNode.hint` / `ZoneNode.alert`; plan "Node states at a glance"). Rendered copy: no "zone" word (C7).

| Node | Hint (one line under the label) | Alert (dot + word) | Derivation |
|---|---|---|---|
| mine (hero) | **"103/146"** | — | `activeVein` total remainder |
| inventory | **"213/400"** | — | `carriedOre` Σ / `backpack` capacity |
| equipment | — | **"rig idle"** + dot | `rigs`: Crawler Drone idle (the §1b example) |
| shop | — | — | quiet node (prices live in the panel) |
| market | **"+595 cr"** | — | haul sell-everything total |
| furnace | **"0:41"** | — | `smeltQueue` frozen countdown |
| research | — | — | quiet node (RP 0 reads in the panel) |

All 7 nodes render `state: unlocked` (`data-model.md` §1b `ZoneNode.state` — the game gates no screen; the locked variant is authored CSS only, not exercised).

### Micro-sim (the ONLY simulated state — T008)

Per swing, **authored fixed deltas** (R3 — display-only arithmetic on frozen integers, no RNG, no engine):

- consume **10 units/swing total**, channel-order (Magnetite first, then Iron, then Vanadium Magnetite)
- ring fill = remaining/146 (starts 70 %; each swing moves it)
- yield float(s) mirror the real `FloatItem` vocabulary (ore display name + qty gained; a swing crossing a channel boundary floats both channels)
- XP **+10/swing** (`miningXpPerUnit` 1 × 10 units; bar 69/976 → 79/976 → …)
- backpack Magnetite +10/swing (213 → … ≤ 400 across the run)
- depleted at total remainder ≤ 0 (**~11 taps**): MINE blocked + **Resurvey exit guidance** (C5); the same state readable on the map node hint
- **wallet chip does NOT tick** — game-faithful: swings award ore + XP, not credits (credits come from selling; `MineScreen.tsx` floats ore `FloatItem`s, no credit delta on swing). The v2 plan's "Deliberate choices" confirms this over the v1 plan's earlier "credits + XP tick" wording (v1 Note B resolved — no adjustment needed).