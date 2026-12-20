# Implementation Plan: Full App Redesign — Singularity UI Mocks

**Branch**: `HOT5/041-redesign` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Mocks-only deliverable: the One-Thumb Cockpit UX redesign + Singularity visual
layer for Infinity Miner, shipped as self-contained phone-friendly HTML mock
pages under `docs/mocks/041/` covering all 11 inventoried surfaces, plus a logo
concept presentation at the skill's checkpoint. Nothing under `src/` changes
(FR-005); no PR without owner approval (FR-006).

Technical approach (research [research.md](./research.md)):

1. **Two committed pages** — `index.html` (the complete set: persistent
   two-tier shell + all surfaces as hash routes + overlays/dialogs/admin) and
   `logo.html` (concept presentation). Every page is strictly self-contained:
   all CSS, JS, fonts inlined; zero external or relative subresource
   references, so each file works as a single artifact link on the phone and
   over `file://`.
2. **`_shared/` authoring + tiny build script** — canonical blocks (tokens,
   shell, per-surface fragments, router JS, raw woff2) authored once under
   `docs/mocks/041/_shared/`, inlined verbatim into the pages by a
   dependency-free `build.mjs`. Never linked at runtime.
3. **Vanilla HTML/CSS/JS interactivity** — hash router, tap-opened popovers,
   settings/dialog overlays, and one simulated state: the Mine hero swing
   (vein remainder, ring-gauge fill, yield float, credits/XP tick, depleted →
   Resurvey guidance). Everything else is a frozen mid-game snapshot.
4. **Data fidelity** — one coherent mid-game snapshot drawn from the game's
   own content (`src/content/mining.ts`: 49 ore channels, 9 bars, 9 recipes,
   8 pickaxe tiers, 4 rig tiers, 3 shafts, 5 research nodes) and the current
   screens' entries/labels; compact notation mirrors `src/lib/format.ts`.
5. **Verification** — `_shared/verify.mjs`: Playwright click/hash walk over
   `file://` (installed dep, chromium present), asserting the contract in
   [contracts/mock-page-contract.md](./contracts/mock-page-contract.md):
   routes, zero external requests, zero console errors, no overflow at
   390/320 px, token sampling, 44 px targets, combat-regex + unslop text
   scans.
6. **Copy + brand passes** — `/unslop` over all drafted copy before
   verification; `/frontend-design` gate (Principle XII) before any markup;
   `/logo-design` fast-track to three concepts, stopping at the checkpoint.

## Technical Context

**Language/Version**: HTML5 + vanilla ES2020 JS + CSS3 for the mocks (no
TypeScript, no framework, no bundler — pages are authored artifacts). Repo
tooling unchanged (TypeScript strict + React/Vite for `src/`, untouched).

**Primary Dependencies**: NONE new. Reused: `playwright` ^1.61 devDependency
(chromium confirmed installed locally; `npx playwright` 1.66.1), node stdlib
for `build.mjs`/`verify.mjs`, IBM Plex Mono latin-subset woff2 fetched from
Google Fonts (SIL OFL; measured 14.6 KB + 15.6 KB raw for 400/600 → ~40 KB
base64), logo-design skill scripts (dependency-free Python, run with `python`
on Windows), `/unslop` and `/frontend-design` skills.

**Storage**: N/A — static files under `docs/`. Save schema stays **v19**; no
persistence in the mocks; zero diff outside `docs/` (FR-005).

**Testing**: No Vitest tests (no `src/` change; suite stays CI-only per owner
policy). Feature verification is the owner-mandated Playwright walk (FR-023/
FR-024), run locally via `node docs/mocks/041/_shared/verify.mjs` — a
verification script, not a unit-test suite.

**Target Platform**: phone browsers in portrait (~320–430 px) as the review
target; desktop-width rendering must not break (FR-004). Opened via artifact
links, `file://`, or static serving — all with zero external references.

**Project Type**: design deliverable (static mock pages), not app code.

**Performance Goals**: page weight ≤ ~200 KB per file (measured font base64
~40 KB + markup/CSS/JS); instant first paint on a phone connection.

**Constraints**: strictly self-contained pages (binding phone-review
constraint); `src/` frozen (FR-005); no PR without owner approval (FR-006);
fresh design from the game's own code only (FR-007 isolation); `/frontend-design`
gate before any mock markup (Principle XII); ponytail skill active for all
code (Principle X); combat-gate vocabulary banned in rendered copy (FR-022);
all copy unslop'd (FR-020); npm only; untracked `pnpm-lock.yaml` /
`pnpm-workspace.yaml` at the worktree root stay untouched and uncommitted.

**Scale/Scope**: 2 committed pages + ~12 `_shared` block files + 3 logo SVG
masters + 2 scripts. 10 hash routes on `index.html` covering surfaces 1–7, 9,
10, 11; the shell (surface 8) is the persistent frame on every route.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven Development | ✅ Pass | Approved spec exists (`specs/041-full-app-redesign/spec.md`, commit `c1a339d`); this plan follows `constitution → spec → plan → tasks → implement`. |
| II. Data-Driven Content | ✅ Pass | No content edited. Mock copy is *drawn from* the authored content (`src/content/mining.ts`) with every name/value traceable to it (FR-013); adoption into the app is a later data-driven feature. |
| III. Decimal Numbers | ✅ Pass (scoped) | No gameplay math exists in the mocks: snapshot values are pre-formatted display strings mirroring `src/lib/format.ts` compact notation. The Mine micro-sim's arithmetic is display-only on frozen integers, never an engine path; `src/` Decimal invariants are untouched. |
| IV. Deterministic Engine | ✅ Pass | `engine/` untouched — zero diff to resolver, RNG, tick. The mocks are static pages; no `Math.random()` in page JS (the swing micro-sim uses authored fixed deltas, not RNG). |
| V. Save Compatibility | ✅ Pass | Save schema stays v19; no persisted state, no migration. |
| VI. Incremental Slices | ✅ Pass | US1 (P1 phone walkthrough) is the first shippable increment: shell + Mine + the other tab surfaces render and walk. US2–US5 layer fidelity, visual identity, logo, and handoff structure onto the same set. |
| VII. Player-Respecting Design | ✅ Pass | Exit guidance on every blocked state (FR-012), honest snapshot numbers, no dark patterns — the mocks model the respect standard the redesign must meet. |
| VIII. Knowledge Capture (RETIRED) | ✅ N/A | claude-mem retired 2026-12-17; durable knowledge lives in the Feature Ledger + feature artifacts. |
| IX. Model-Tiered Delegation | ✅ Pass | Plan step: orchestrator-tier chat (this session). Implement step: markup authoring routes to Sonnet tier, script-running/verification chores to Haiku tier per the matrix; no silent escalation. |
| X. Ponytail Minimalism | ✅ Pass — **skill ACTIVE (full)** | Recorded per the Constitution Check requirement: every implementation task runs with the ponytail skill engaged. Rung 4 already applied in research: installed Playwright for verification, vanilla platform features (CSS, hash routing, `<dialog>`-free simple overlays) over libraries, no framework/bundler for the mocks. `/ponytail-debt` runs post-implementation and every `ponytail:` comment is resolved before "done". |
| XI. Composable Extraction | ✅ Pass | Mining resolver/`actionStages` untouched; the mock's swing simulation depicts the extraction flow, it does not implement one. No combat code or vocabulary anywhere (combat gate extended to mock copy, FR-022). |
| XII. Frontend-Design Gate | ✅ Pass — **scheduled** | This feature IS the visual surface, so the implement step invokes `/frontend-design` **before any mock markup** (scheduled as gate task T0; the binding design record — token system, per-system accent map, type scale, layout wireframes, ring/glow recipes — is committed to `specs/041-full-app-redesign/design-record.md`). The spec pins palette/typography/motifs; the gate decides the free axes and records them. |

**Gate result**: PASS — no violations; Complexity Tracking empty.

Post-design re-check (after Phase 1): the design adds no runtime dependencies,
no `src/` surface, no persistence, and no engine behavior; all gates above
still hold. PASS.

## Project Structure

### Documentation (this feature)

```text
specs/041-full-app-redesign/
├── plan.md              # This file
├── research.md          # Phase 0 output (R1–R7)
├── data-model.md        # Phase 1 output (Surface, DesignToken, MidGameSnapshot, LogoConcept, MockPage)
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── mock-page-contract.md  # Phase 1 output (DOM/behavior invariants verify.mjs asserts)
├── design-record.md     # /frontend-design gate output (T0, binding design decisions)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Deliverable (repository root — new `docs/` tree; `src/` ZERO diff)

```text
docs/mocks/041/
├── index.html           # committed: the complete mock set (10 hash routes + shell frame)
├── logo.html            # committed: logo concept presentation (checkpoint stop)
└── _shared/             # authoring source — NEVER linked at runtime
    ├── fonts/           # ibm-plex-mono-400.woff2, -600.woff2 (raw, google latin subset)
    ├── blocks/
    │   ├── tokens.css   # Singularity anchors + derived tints + accent map + type scale + glow/ring recipes
    │   ├── base.css     # shell, layout, rows, popovers, overlays, focus/reduced-motion rules
    │   ├── shell.html   # status strip + 7-tab strip fragment
    │   ├── surface-mine.html … surface-research.html   # 7 gameplay surface fragments
    │   ├── overlays.html  # settings overlay + 3 dialog states + dev admin screen
    │   ├── router.js    # hash router, popovers, overlays, Mine micro-sim (display-only)
    │   └── logo.html    # concept-presentation page block
    ├── logo/            # concept-a/b/c SVG masters (+ small-size cuts if the skill requires)
    ├── build.mjs        # node, zero deps: inline fonts/CSS/JS blocks → index.html + logo.html
    └── verify.mjs       # node + installed playwright: contract walk (quickstart.md)
```

**Structure Decision**: mocks live entirely under the new `docs/mocks/041/`
tree. `index.html` and `logo.html` are committed build output (the review
artifacts — each a single self-contained file); `_shared/` is committed
authoring source. `src/`, `tests/`, `engine/`, `content/`, and the save schema
are untouched (FR-005/SC-009). The untracked `pnpm-lock.yaml` /
`pnpm-workspace.yaml` at the worktree root are not touched or committed.

## Deliverable Design (binding direction for the tasks step)

### Page structure & navigation (R1)

- `index.html` is the review artifact: **one file, one artifact link**, the
  whole set walkable by clicks. Hash routes: `#mine` (default), `#inventory`,
  `#equipment`, `#shop`, `#market`, `#furnace`, `#research`, `#settings`
  (overlay above the current surface), `#dialogs` (all three dialog states
  stacked for review), `#admin` (marked dev-only). Unknown/empty hash → `#mine`.
- Two-tier persistent shell on every route (FR-008): fixed status strip
  (brand mark, credits, RP, mining level + XP, gear) above the horizontally
  scrollable 7-tab strip; tab order keeps Shop adjacent to Equipment with the
  explicit "rigs sold here, managed in Equipment" cross-reference (direction 8).
- `logo.html` is standalone (no shell): concept cards with inline SVG at true
  64/32/16 px, one-line idea each, one-colour + palette variants on `#0a0e18`,
  stated recommendation, and the kit offer text (checkpoint, FR-021/SC-008).

### Visual tokens (R2 + design gate)

- `tokens.css` declares everything once (US5 SA3): anchors `#0a0e18` /
  `#58c4dd` / `#9d7bd8`; derived tints/shades; per-system accent map (7
  gameplay systems, hue-positioned between the anchors, gate picks exact hex);
  IBM Plex Mono type scale via size/weight/letter-spacing; glow recipe
  (`text-shadow` + `tabular-nums`); ring-gauge recipe (SVG stroke-dash or
  conic-gradient — gate decides).
- Ring gauge wraps the Mine hero action and communicates vein remaining
  (FR-009/SC-005); the micro-sim moves the fill on each swing.
- Every large number (wallet, yields, prices, counters, timers) renders as a
  glowing tabular compact-notation counter (FR-017), notation mirroring
  `src/lib/format.ts` (K/M/B/T/Qa… suffixes, scientific ≥ 1e33).

### Interactivity (R3)

- Router, tabs-as-buttons, gear→settings, settings entries→dialogs, tap-opened
  popovers (FR-011), Mine micro-sim (only simulated state; depleted vein shows
  Resurvey guidance). Countdowns/prices/queues are frozen snapshot text.
- Quality floor: visible focus, reduced-motion degradation, ≥ 44 px targets
  (FR-022/SC-003), no hover-only affordances anywhere.

### Data fidelity & snapshot (FR-013, data-model.md)

- One coherent mid-game snapshot across all surfaces (edge case "State
  coherence"): same wallet, haul, rigs, smelt batches, research, shafts, level.
- Values trace to `src/content/mining.ts` (names, price bounds, costs, tiers,
  intervals) and the current screens (settings entries, dialog labels, admin
  grant categories). Exact snapshot numbers are authored at design time within
  the content's ranges — the tasks step fixes them in `data-model.md`'s
  snapshot table.
- Blocked-state guidance on every locked/depleted/empty/idle depiction
  (FR-012, US2 scenarios): locked shaft/tier/recipe names its unlock; full
  backpack points to sell; idle rig points to assign; undiscovered ore points
  to deeper shafts + better pickaxes.

### Logo concepts (R5)

- logo-design fast-track: brief stated from the spec (name "Infinity Miner",
  subject depth → singularity, palette, phone audience), 8–12 one-sentence
  concepts → build 3 → audit/preview/size-ladder → present on `logo.html` →
  **checkpoint stop**: offer the kit, wait for the owner. No kit work this
  cycle. Concept names/ideas obey the combat gate and unslop rules.

### Copy polish (R6)

- Draft all fragments in game voice → `/unslop` pass over `_shared/blocks/` →
  `verify.mjs` text scans (unslop banned vocabulary + `COMBAT_FORBIDDEN` regex)
  must come back clean → fix and re-verify until SC-006/SC-007 pass.

### Implementation sequence (for the tasks step to decompose)

1. **T0 gate**: `/frontend-design` → `design-record.md` (tokens, accents, type
   scale, wireframes, ring/glow recipes, popover pattern). Before any markup.
2. **Scaffold**: `_shared/` dirs, font download (400/600 woff2), `build.mjs`,
   `tokens.css` + `base.css` skeletons from the design record.
3. **Shell + router**: status strip, tab strip, router JS, `#mine` default.
4. **Surfaces** (one task each): Mine (hero + ring + micro-sim), Inventory,
   Equipment, Shop, Market, Furnace, Research — each with its primary question
   leading (FR-010), blocked-state guidance, popovers.
5. **Overlays**: settings (all current entries), dialogs (3 states), dev admin
   (marked dev-only).
6. **Logo**: concepts per R5 → `logo.html` block → audit/preview/size tests.
7. **Build + unslop**: run `build.mjs`, `/unslop` pass over all copy.
8. **Verify**: `verify.mjs` full walk; fix until contract-clean.
9. **Close**: `/ponytail-debt`, Feature Ledger update, commit + push (no PR —
   FR-006).

## Complexity Tracking

> No Constitution Check violations — section intentionally empty.