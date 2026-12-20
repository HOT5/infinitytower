---

description: "Task list for feature 039 — Full App Redesign (mock set)"
---

# Tasks: 039 — Full App Redesign (Mock Set)

**Input**: Design documents from `specs/039-full-app-redesign/`

**Prerequisites**: plan.md, spec.md (US1–US5), research.md (R1–R10), data-model.md (§1–§6), contracts/ (hash-navigation.md, design-tokens.md), quickstart.md

**Tests**: No vitest additions — `src/` and `tests/` are frozen (FR-015). The spec-mandated validation artifact is the standalone Playwright walk script `docs/mocks/039/walk.mjs` (research R6), run ad hoc as `node docs/mocks/039/walk.mjs` from the repo root. Not CI-wired, no npm scripts added. Manual checks (owner phone review SC-005, copy pass SC-007) live in quickstart.md.

**Organization**: The deliverable is ONE self-contained file (`docs/mocks/039/index.html`, research R1) — every markup task touches the same file, so tasks run **sequentially** and carry no `[P]` markers. Phases mirror the dependency chain the plan mandates: Setup (fonts) → Foundational (tokens/shell/router) → US1 (Mine core loop) → US2 (all surfaces) → US3 (visual conformance) → US4 (offline) → Validation (walk) → US5 (unslop pass) → Polish.

**Gates (binding — already cleared, do NOT re-run)**:

- `/frontend-design` gate ran AT PLAN TIME (2026-12-20, Constitution XII). The binding token system is research R2 + `contracts/design-tokens.md`. Implement writes code strictly per that record — **no unrecorded color, type, spacing, or geometry decision**; anything missing goes into the contract first.
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every implementation task (T002–T024).** Deliberate ceilings (no cross-surface sync, no timers, static dialogs, no persistence) carry `ponytail:` comments naming the upgrade path; the `/ponytail-debt` sweep is task T027.
- **Logo-design skill (FR-014)**: research R4 recorded it as not installed — that is WRONG. It IS installed at `C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md` (verified 2026-12-20). T004 invokes the real skill; the R4 fallback concept is the floor, not the plan.
- **Isolation (FR-016, research R9)**: never open, read, or reference `design_handoff_infinity_miner_redesign/`, `ds-lib/`, `shop-redesign.md`, or any 038/040/041 mock set. The only content source is `src/content/mining.ts` (+ `src/lib/viewport.ts`, `src/engine/mining/xp.ts`, `src/ui/screens/AdminScreen.tsx` for structure) — **read-only**; FR-015 forbids changing them, not reading them.
- Owner rules: npm only (no pnpm); deps already installed in the worktree (Playwright chromium verified). No combat vocabulary anywhere in rendered text or labels (FR-017). Commit trailer: `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel — none in this feature (single-file deliverable; sequential by design)
- **[Story]**: US1–US5 — which user story the task belongs to
- Exact file paths in every description

## Path Conventions

Docs-only delivery under `docs/mocks/039/`. This feature touches exactly:

- `docs/mocks/039/index.html` (NEW — the entire mock set: 12 hash-routed sections, shell chrome, inlined base64 fonts, SVG sprite + logo, ~200 lines vanilla JS)
- `docs/mocks/039/walk.mjs` (NEW — Playwright validation walk; run `node docs/mocks/039/walk.mjs` from repo root)
- `docs/mocks/039/fonts/` (NEW — 3 woff2 build inputs + OFL.txt, committed for reproducibility)
- `.specify/memory/roadmap.md` (modify — Feature Ledger, polish task only)
- **NOT touched (FR-015/FR-016)**: `src/**`, `tests/**`, `package.json`, vite/vitest/eslint/tsconfig configs, `ds-lib/**`, `design_handoff_*/**`, `shop-redesign.md`. No PR opens without owner approval.

**Scope note**: every task T001–T025 touches `docs/mocks/039/` only (T001 = `docs/mocks/039/fonts/`); tasks citing `src/` files read them, never edit. T026–T027 stay inside `docs/mocks/039/`. T028 touches `.specify/memory/roadmap.md` only. Commit + push after implement runs via the mandatory `speckit.git.commit-push` hook — not a manual task.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Font acquisition — the only build input the mocks need. Everything else is authored from existing repo content and the binding contracts.

- [X] T001 Download IBM Plex Mono latin-subset static woff2 weights 400/600/700 from the google/fonts GitHub repo (`ofl/ibmplexmono/`, stable raw URLs per research R3); commit the three files plus `OFL.txt` (SIL OFL 1.1 license text) to `docs/mocks/039/fonts/` as `IBMPlexMono-Regular.woff2`, `IBMPlexMono-SemiBold.woff2`, `IBMPlexMono-Bold.woff2`. Verify each file is a valid woff2 (~25–40 KB).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The document skeleton, token system, icon sprite, logo, shell chrome, and router — the shell rendered ONCE that every story sits inside (research R1/R2/R4/R5).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete. All tasks edit the same file — run strictly in order.

- [X] T002 Create `docs/mocks/039/index.html` skeleton: `<head>` with proper viewport metadata (FR-011); one `<style>` block containing (a) base64-inlined `@font-face` for the three T001 weights plus the fallback stack `"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace` (research R3), (b) the `:root` design tokens **verbatim** from `contracts/design-tokens.md` §Color/Type/Layout, (c) reset + layout constants (single column `max-width: 600px` centered, padding 16px), (d) reusable primitives (card radius 10px `--bg-panel` 1px `--line`, chip radius 999px `--bg-inset`, interactive row min-height 44px, eyebrow label style), (e) `:focus-visible` outline (`--cyan` 2px offset 2px), (f) `@media (prefers-reduced-motion: no-preference)` guards for all motion. Graceful degradation: fixed chip/row heights via `min-height` so a font-inlining failure does not shift layout (research R3 edge case).
- [X] T003 Add the inline SVG `<symbol>` icon sprite at the top of `docs/mocks/039/index.html` — 24×24 viewBox, stroke 1.75, `currentColor`, round joins; the 14 glyphs from research R4: 7 tab icons (pickaxe, ore-chunk, tool/repair, shop-cart, market-chart, furnace, research-atom), gear, close, arrow, lock, check. No icon library, no icon font, no combat vocabulary in any glyph name or rendered label (FR-017).
- [X] T004 Produce the app logo concept per FR-014 using the **logo-design skill** at `C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md` (fast-track mode: the brief is fixed — brand "INFINITY MINER", Singularity palette, mono type). Floor concept if the skill run stalls (research R4): mark = 270° cyan ring-gauge arc with violet terminal dot cradling a minimal pickaxe-head silhouette ("singularity around the tool"); wordmark = "INFINITY MINER" in IBM Plex Mono 600 uppercase `.08em` tracking. Validate against the skill's shelf tests (16 px, one-colour, reversed); export as one inline SVG `<symbol>` into the T003 sprite in `docs/mocks/039/index.html` (FR-010 — no external asset).
- [X] T005 Build the shell chrome markup in `docs/mocks/039/index.html` (data-model.md §4.8): sticky-top strip — T004 logo mark left (32px), chips Credits **1.24K** / RP **30** / **Lv 12** + XP bar 42% / **Iron Shafts**, gear button right (aria-label); sticky nav — bottom thumb bar < 720px (7 equal slots, icon 20px + label 9px, min-height 56px, each ≥ 44×44 px, labels Mine · Ore · Tools · Shop · Market · Smelt · Research in FR-004 order) and horizontal tab rail ≥ 720px. Chip values transcribe the early-mid-run snapshot identity (data-model.md §4 preamble: balance 1,240 cr, RP 30, level 12 at ~42% XP, active shaft tier-2 "Iron Shafts").
- [X] T006 Add the hash router + overlay model, the first vanilla JS block in `docs/mocks/039/index.html` (~30 lines, research R5 item 1): `location.hash` → toggle `.is-active` on the matching `[data-surface]` section; overlays (`settings`, `dialog-*`) layer over `lastGameSection` per data-model.md §5 OverlayModel (`openOverlay` ∈ {null, settings, dialog-reset, dialog-export, dialog-import}; single depth; close restores); default landing `#mine`; unknown hashes fall back to `#mine` (contract rule 1, no error state); hash changes are the only navigation mechanism (contract rule 5). Create empty `<section data-surface>` / `<div data-overlay>` stubs for all 12 hashes of `contracts/hash-navigation.md`. Also wire the generic sub-tab toggle helper (used by US2 sections) in the same script.

**Checkpoint**: Foundation ready — opening `index.html` lands on `#mine` with the full shell (strip, logo, nav) over an empty Mine stub, at 360px and desktop width, zero external requests.

---

## Phase 3: User Story 1 — Phone Review of the Core Loop (Priority: P1) 🎯 MVP

**Goal**: The shell + Mine surface read on a phone: dominant swing action wrapped in the ring-fill vein gauge, glowing counters, shaft selector, and the one simulated game flow (swing micro-loop).

**Independent Test**: Open `docs/mocks/039/index.html#mine` at 360×800 — strip, thumb bar, and Mine hero render; ring at 62% around one dominant Swing button; tapping Swing steps the ring, floats "+N Ore", ticks chips; no horizontal scroll; all tap targets ≥ 44px.

### Implementation for User Story 1

- [X] T007 [US1] Build the Mine hero in `docs/mocks/039/index.html` per data-model.md §4.1: SVG ring gauge 200px phone / 240px desktop column (track stroke 10 `--bg-inset`, fill stroke 12 round-cap `--cyan`, `rotate(-90deg)` 12 o'clock start, `filter: drop-shadow(0 0 6px var(--cyan))`, fill share = 62% via stroke-dashoffset), `role="img"` + `aria-label="Vein remaining 62%"` (design-tokens accessibility floor); dominant Swing button (≥ 96px circle, `--cyan` border + glow, label "Swing", ≥ 44px target trivially satisfied) centered inside; "Vein 62%" readout under the button inside the ring; the orbit-ring field behind the hero ONLY (concentric circles, `--cyan`/`--violet` ≤ 5% opacity — R2 signature risk).
- [X] T008 [US1] Build the Mine surrounding rows in `docs/mocks/039/index.html` per data-model.md §4.1, at lower visual weight than the hero: shaft selector (3 rows transcribed from `src/content/mining.ts` `mines`, read-only — Surface Shafts unlocked · free refresh; **Iron Shafts active** · unlocked; Gold Shafts locked · "Earn 2,500 cr — 120 to go"); vein rows (Iron 62% active, Magnetite 88%, Banded Iron 41%, Chalcopyrite 0% "Regrowing…" depleted direction row); tool strip row (Iron Pickaxe · 272/400 durability · yield 3–5 · 2 hits/swing); XP row (Level 12 · 42% bar, `--violet-bright` progression accent). Every number is a transcription of authored content (research R7) — no invented game data.
- [X] T009 [US1] Implement the swing micro-loop (~40 lines + state object, research R5 item 2) in `docs/mocks/039/index.html`: MockState per data-model.md §3 — `veinRemainingPct` (int 0–100, initial `62`), `veinStepPct` (initial `2`), `sessionCarried` (`{oreId, qty}[]`, initial `[]`, backs the carried-this-session chip); tap Swing → step remaining %, ring dashoffset transition 200ms ease-out, "+N Ore" float 600ms rise+fade, strip ore/credits chips tick; at `veinRemainingPct === 0` the ring empties, copy switches to the depleted direction state ("Vein depleted — pick another shaft or wait for regen"), floats stop — mark that ceiling with a `ponytail:` comment naming the upgrade path (port into the real app, separate future feature). Hard rules: no `Math.random()`, no `Date.now()` (fixed-value stepping, Constitution IV discipline); all motion inside the reduced-motion guard.
- [X] T010 [US1] Implement the shaft selector swap (~15 lines, research R5 item 5): tapping a shaft row swaps the active highlight and re-labels the ring readout with that shaft's static remaining % (`activeShaftId` per data-model.md §3, initial `"tier-2"`); locked rows are inert with direction copy only (FR-013). Sells "active shaft" without simulating deposits — `ponytail:` comment for the ceiling.

**Checkpoint (MVP)**: US1 alone is reviewable on a phone — send `index.html` and judge the core loop (quickstart step 3 is the owner's flow).

---

## Phase 4: User Story 2 — Walk All 11 Surfaces (Priority: P1)

**Goal**: Every remaining surface renders its characteristic content from the data-model row tables, reachable within two interactions from the index (SC-001).

**Independent Test**: Follow every tab and hash link from the index — all 12 hashes render their signature elements per the `contracts/hash-navigation.md` table; gear → settings → dialogs/admin paths work; overlays close back to the last game surface.

### Implementation for User Story 2

All sections transcribe `src/content/mining.ts` (read-only, research R7) into the early-mid-run snapshot; each section root sets its `--accent` per the design-tokens accent map. Run in list order (same file).

- [X] T011 [US2] Build the Inventory/Ore section in `docs/mocks/039/index.html` per data-model.md §4.2: backpack capacity row 385/400 + 96% fill bar; ore rows Copper 240 · Iron 85 · Cassiterite 12 · Coal 30 · Lignite 18; depleted-vein direction row (Chalcopyrite 0 — "Vein depleted — it regrows on its own; switch shafts meanwhile."); Copper Bar 4 carried row; robot capacity info line (Crawler Drone backpack 50 base).
- [X] T012 [US2] Build the Equipment/Tools section per data-model.md §4.3 with persistent sub-tabs (Tools · Materials · Automation — FR-004 pattern, wired via the T006 helper): Tools = equipped hero row (Iron Pickaxe 272/400 = 68%, repair cost Copper 10 + Coal 5, H3/D3, yield 3–5, 2 hits/swing) + ladder rows (Wooden owned → Iron equipped → Steel craftable with recipe Iron 40 + Coal 25, carried covers it → Tungsten locked "needs Steel" → Diamond/Plasma/Quantum locked chain → Neutronium locked "Research Neutronium Forging"); Materials = carried-ore rows with have/need columns against the Steel recipe and Iron repair cost; Automation = Crawler Drone ×2 (running · tool Wooden · backpack 50) + upgrade rows (Faster Drill 0/5, Power Strike 0/3, Deep Scoop 0/3, Backpack 0/10 — costs from content).
- [X] T013 [US2] Build the Shop section per data-model.md §4.4: miner rows (Crawler Drone 50 · 10s · owned ×2; Mining Bot 500 · 6s · **affordable** at 1,240 cr; Industrial Rig 6,000 · 3s · locked "needs Mining Bot"; Quantum Array 100,000 · 1.5s · locked "needs Industrial Rig"); owned Crawler upgrade rows (Faster Drill 25, Power Strike 50, Deep Scoop 75, Backpack 40 +25 cap/level); Backpack Capacity row (Lv2 owned, +150/level, next 469 cr, affordable). Internal consistency: every affordable/locked row agrees with balance 1,240 / lifetime 2,380 (data-model §4).
- [X] T014 [US2] Build the Market section per data-model.md §4.5 with sub-tabs Prices · Bars: price rows inside authored bands (Copper 1.6 ▲, Iron 2.4 ▲, Cassiterite 1.8 ▼, Coal 0.8, Lignite 0.7; Gold 142 / Redstone 64 as locked-ore hints "Reachable in Gold Shafts (locked)" — deltas coded ▲ `--cyan-bright` / ▼ `--neg`, never a new hue); Sell-all row Σ = 646 cr with action; cycle note "Prices re-roll every 30 min" (`marketTuning.tickIntervalMs` = 1,800,000); Bars sub-tab = flat sell prices from content `bars` (Copper 30 carried 4 → 120 cr, Iron 45, Cassiterite 45, Cinnabar 70, Sulfur 70, Ruby 130, Gold 1,700, Redstone 850 — unowned rows show price + "smelt to obtain" direction).
- [X] T015 [US2] Build the Furnace section per data-model.md §4.6 with sub-tabs Recipes · Queue · Rungs: icon-flow recipe rows (Copper 10→1 · 60s; Iron 12→1 · 90s; Cassiterite 12→1 · 90s; Cinnabar 10→1 · 120s; Sulfur 10→1 · 120s; Ruby 10→1 · 150s; Gold/Redstone research-locked "Research Gold Smelting"); Queue = rung Improved, slot 1/2 Copper running 45s/60s progress bar, slot 2/2 Iron running 20s/90s; Rungs = Basic owned history, **Improved current** (2 slots · ×0.8 speed), Industrial 5,000 cr not-affordable direction "Keep earning — 5,000 cr".
- [X] T016 [US2] Build the Research section per data-model.md §4.7 with sub-tabs Nodes · Convert: all 5 content nodes in display order with prereq edges (Efficient Mining 25 RP **affordable**; Gold Smelting 50 · prereq-locked; Deep Drilling 60 · not affordable "30 RP short"; Redstone Smelting 80 · prereq-locked; Neutronium Forging 150 · prereqs-locked — each locked row states what unlocks it and where, FR-013); Convert = bundle row 10,000 cr → 25 RP (`tuning.researchConversion`), not-affordable direction at balance 1,240.
- [X] T017 [US2] Build the Settings overlay per data-model.md §4.9 (`[data-overlay="settings"]`, opened by the strip gear): UI size row with 3 presets — transcribe names from `UI_SIZE_PRESETS` in `src/lib/viewport.ts` (read-only); Cloud save ("Not connected — saves stay on this device."); Export save → `#dialog-export`; Import save → `#dialog-import`; Reset progress → `#dialog-reset`; Admin ("Developer tools") → `#admin`.
- [X] T018 [US2] Build the three dialogs per data-model.md §4.10 + §5 OverlayModel: `#dialog-reset` (confirm copy "This deletes your mine, ores, and upgrades. It cannot be undone." + Cancel / Reset buttons with destructive tint + honesty line "Preview only — nothing is deleted here."); `#dialog-export` (read-only textarea with a representative v6 save-JSON subset — plausible version, credits, lifetimeEarned, backpack, equipped pickaxe — Copy button + toast); `#dialog-import` (paste textarea "Paste your save JSON" + Import button + toast "Import is disabled in this preview."). Opening a dialog from settings replaces settings (single depth); actions are no-ops with honest plain-verb toasts (research R5 item 3).
- [X] T019 [US2] Build the Dev admin surface per data-model.md §4.11 (`[data-overlay="admin"]`, reached gear → settings → admin): developer-only banner "Developer preview — not part of the player app." (US2 scenario 3); grant rows mirroring the real AdminScreen's section-row structure (read `src/ui/screens/AdminScreen.tsx` for structure only, read-only): Currency (set credits), Vein (refill active vein), Research (grant RP) — buttons no-op with toast per FR-013 honest copy; identical visual language to the rest of the set (no separate styling).
- [X] T020 [US2] Implement the row multiplier tooltips (~20 lines, research R5 item 4, FR-009): CSS `:hover` reveal for pointer devices + click-toggle class for touch, applied to dense value rows across Mine/Inventory/Shop/Market/Furnace/Research; content = base yield × research bonus × tool tier breakdown, numbers from the R7 content bands. Pure CSS + one click handler — no tooltip library.

**Checkpoint**: All 11 surfaces render; every hash in the contract table is reachable ≤ 2 interactions; overlays close back to the last game surface.

---

## Phase 5: User Story 3 — Singularity Visual Layer Conformance (Priority: P2)

**Goal**: Every surface uses the mandated palette and typography exactly — hue-locked accents, glowing tabular counters, IBM Plex Mono throughout.

**Independent Test**: Color/type audit (SC-006): body background `rgb(10, 14, 24)`; mandated hexes present in source; all text in IBM Plex Mono (or the monospace fallback); two surface families side by side are distinguishable by accent while staying inside the mandated family.

- [X] T021 [US3] Wire per-system accents across all sections in `docs/mocks/039/index.html` per the design-tokens accent map (FR-008): each section root sets `--accent` (Mine `--cyan`; Ore/Shop/Market `--cyan-bright`; Tools/Furnace `--cyan-deep`; Research `--violet`; progression level/XP `--violet-bright`); active tab, section title rule, chip border, and row hover all consume `--accent` — never a raw hue.
- [X] T022 [US3] Apply the counter treatment everywhere numbers render (FR-007 + design-tokens §Type): `font-variant-numeric: tabular-nums`, glow `text-shadow: 0 0 10px <accent @ 45%>` on counters only (never body text), compact notation K/M/B… then e-notation for large values; verify the spec edge case — extreme compact-notation values (e.g. `1.23e300`-scale strings) fit their rows and chips without overflow or clipping.
- [X] T023 [US3] Palette/type sweep across `docs/mocks/039/index.html` (FR-005/FR-006): remove any color that is not `#0a0e18`, a cyan-family (`hsl(191 …)`), violet-family (`hsl(262 …)`), or background-family desaturated token from the design-tokens contract; verify all text resolves to IBM Plex Mono or the fallback stack; verify contrast floor (`--txt` on `--bg` ≥ 7:1, `--txt-mut` ≥ 4.5:1); confirm the orbit-ring field stays Mine-hero-only and quiet.

**Checkpoint**: SC-006 audit passes visually; walk step 6 assertions (T025) will confirm mechanically.

---

## Phase 6: User Story 4 — Self-Contained, Offline Delivery (Priority: P2)

**Goal**: Zero external references — the set opens from `file://` or any static host with no network.

**Independent Test**: Open `docs/mocks/039/index.html` from `file://` with the network disabled (quickstart step 2): fonts, icons, ring gauge, and all sections render fully; zero network requests in devtools.

- [X] T024 [US4] Audit `docs/mocks/039/index.html` for zero external references (FR-010/SC-003): no `<link>`/`<script src>`/`<img src>`/`@import`/`url()` pointing off-file, no CDN, no remote font, no network call anywhere in the JS; fonts exist only as base64 `@font-face` data URIs; icons only as inline sprite symbols. Then open the file from `file://` with network disabled and confirm full rendering (quickstart step 2), including graceful monospace-fallback degradation if fonts were stripped.

---

## Phase 7: Validation (Automated Walk — cross-cutting, serves US1/US2/US3/US4)

**Purpose**: The spec-mandated artifact validation tool (FR-012/SC-002/SC-003/SC-004/SC-006, FR-017 gate).

- [X] T025 Write `docs/mocks/039/walk.mjs` — standalone Playwright script (existing devDependency `playwright` ^1.61.1, chromium installed; run `node docs/mocks/039/walk.mjs` from repo root; NOT a vitest test, NOT CI-wired). Implement research R6 + the `contracts/hash-navigation.md` walk assertions, reporting the WalkReport shape from data-model.md §6 (`{ hash, surfaceName, sectionVisible, chromeVisible, noHScroll360, tapTargetsOk, consoleClean, offlineClean, combatClean }` per hash): (1) navigate all 12 hashes via `file://` URL, assert section/overlay visible + chrome visible + signature elements per contract table; (2) zero `console.error`/page errors; (3) zero non-`file://` requests (request listener); (4) at 360×800 viewport — `scrollWidth <= clientWidth` on body per section AND every visible interactive element (`button, a, [role="button"], .tap` — nav slots and swing button included) bounding box ≥ 44×44 px; (5) combat regex `/\b(enem(y|ies)|\bHP\b|attack|defen[cs]e|fight\w*|combat)\b/i` against rendered text of every section — must not match; (6) color/type audit — computed body `background-color` = `rgb(10, 14, 24)`, computed `font-family` starts with IBM Plex Mono (report fallback if used), mandated hexes present via static source grep; (7) depth-2 spot-check: gear click opens `#settings`, Reset row lands on `#dialog-reset`. Print a per-surface pass table, exit non-zero on any failure. **Run it until `ALL PASS` with exit code 0.**

---

## Phase 8: User Story 5 — Copy That Does Not Sound Generated (Priority: P3)

**Goal**: All mock copy plain, specific, and free of AI-sounding filler (FR-013/FR-017, SC-007). Runs ONCE, after every section is drafted and the walk is green (research R8) — the pass is verification, not rewrite.

**Independent Test**: The scripted filler grep finds zero matches; the combat regex finds zero matches at source level; a manual read of every label finds plain verbs, sentence case, and direction in every empty/locked state.

- [X] T026 [US5] Run the unslop copy pass over `docs/mocks/039/index.html` per quickstart step 4 / research R8: (1) scripted filler grep of visible text against the pattern list (`seamless|robust|leverage|dive into|embark|elevate|unleash|game-changer|next level|take your|welcome to|simply|easy-to-use|cutting-edge|state-of-the-art|powerful|awesome|amazing|blazing|lightning-fast|unlock the power|in today's world|whether you're`) plus no `!` and no rhetorical `?` in UI copy; (2) combat regex at source level (FR-017); (3) manual read of every label, button, tooltip, toast, and empty/locked state — each names what the player controls, locked states say what unlocks them and where (e.g. "Locked — research Gold Smelting", "Locked — earn 2,500 cr"), no hedging, no self-praise. Fix all findings in ONE edit pass, then re-run `node docs/mocks/039/walk.mjs` to confirm still ALL PASS.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T027 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced in `docs/mocks/039/index.html` and `docs/mocks/039/walk.mjs` (Constitution X / CLAUDE.md invariant 8): each deliberate ceiling from research R5 (no cross-surface sync, no timers, static dialogs, depleted-vein float stop, no persistence) must be either upgraded or re-expressed as intentional design documented outside the comment — no `ponytail:` markers survive into the commit.
- [X] T028 Update the Feature Ledger `.specify/memory/roadmap.md`: add the 039 entry (mock set delivered, 12 hashes, walk green, review pending owner phone pass SC-005) + decision-log line. Final commit + push happens via the mandatory `speckit.git.commit-push` hook in the implement step (trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`); stage explicit paths only — never `git add -A`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — font files must exist before T002 inlines them.
- **Foundational (Phase 2)**: depends on T001; **BLOCKS all stories** — T002 → T003 → T004 → T005 → T006 run strictly in order (same file).
- **US1 (Phase 3)**: after Foundational. T007 → T008 → T009 → T010 in order (hero markup before its rows; loop JS needs both).
- **US2 (Phase 4)**: after Foundational; sections T011 → T020 in list order (same file). Tooltip task T020 needs the dense rows from US1 + US2 sections.
- **US3 (Phase 5)**: after US1 + US2 markup exists (accents/counters decorate real surfaces). T021 → T022 → T023.
- **US4 (Phase 6)**: after Phase 5 (audit the finished file). T024.
- **Validation (Phase 7)**: after Phase 6 — T025 asserts everything above.
- **US5 (Phase 8)**: after T025 green — T026 edits copy, then re-runs the walk.
- **Polish (Phase 9)**: after T026 — T027 → T028.

### User Story Dependencies

- **US1 (P1, MVP)**: Foundational only — independently reviewable on a phone.
- **US2 (P1)**: Foundational; integrates US1's shell. Same-file sequential with US1.
- **US3 (P2)**: decorates US1 + US2 structures — needs their markup.
- **US4 (P2)**: audits the completed file — runs after US3.
- **US5 (P3)**: final copy pass — runs after the walk is green.

### Within Each Story

- Markup before its interactivity (rows before tooltips, hero before loop).
- Transcribe from `src/content/mining.ts` (read-only) — never invent game data (R7).
- Each task ends with the file still opening cleanly from `file://`.

### Parallel Opportunities

None — single-file deliverable; the design intentionally serializes everything (research R1 ponytail: fewest files that work). One implementer, one order.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (fonts) + Phase 2 (tokens/shell/router) — the shell renders.
2. Complete Phase 3 (US1) — Mine hero + swing loop.
3. **STOP and VALIDATE**: open `#mine` at 360×800 on a phone; the core loop reads or it does not.
4. Phases 4–9 layer the rest additively without breaking US1 (Constitution VI).

### Incremental Delivery

1. Setup + Foundational → shell over empty sections, zero external requests.
2. US1 → phone-reviewable core loop (MVP demo to owner).
3. US2 → all 11 surfaces walkable.
4. US3 + US4 → conformance + offline audits.
5. T025 walk green → T026 unslop → T027/T028 close-out.

### Notes

- Ponytail ACTIVE for all implementation tasks; mark deliberate ceilings as `ponytail:` comments now, sweep them in T027.
- `/frontend-design` gate already cleared at plan time — write code strictly per R2 + `contracts/design-tokens.md`; a missing token goes into the contract first, never improvised.
- FR-016 isolation: never open the paths listed in the Gates block.
- FR-015: `src/` and `tests/` are read-only references; no PR without owner approval.
- Owner delivery: send `index.html` as one attachment or serve the folder from any static host (research R10).
- Commit after each task or logical group is fine; the feature-level commit + push is the mandatory `speckit.git.commit-push` hook after implement.