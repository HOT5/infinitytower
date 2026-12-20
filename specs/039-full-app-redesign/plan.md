# Implementation Plan: Full App Redesign (Mock Set)

**Branch**: `HOT5/039-redesign` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

The deliverable is a **design artifact, not app code**: a self-contained,
phone-friendly HTML mock set covering all 11 surfaces (FR-001), built to the
Singularity direction the spec mandates (bg `#0a0e18`, cyan `#58c4dd`, violet
`#9d7bd8`, IBM Plex Mono throughout). Technical approach, all resolved in
[research.md](./research.md):

1. **One file, hash-routed sections** (R1): `docs/mocks/039/index.html` holds
   every surface as a `[data-surface]` section under a shell rendered once —
   progression strip (sticky top), tab rail / bottom thumb bar (sticky), logo.
   Single file = sendable to the owner's phone, zero dead links, walk iterates
   hashes inside one document.
2. **Binding design tokens** (R2 — frontend-design gate invoked at plan time):
   hue-locked HSL derivation table (cyan family for Mine/economy/processing,
   violet family for Research/progression), mono-only type scale by
   weight/tracking, phone-first 600px column, ring-fill gauge signature
   (vein-remaining % around the dominant swing action) plus one quiet risk:
   faint concentric orbit-ring field behind the Mine hero.
3. **Fonts inlined** (R3): IBM Plex Mono 400/600/700 latin woff2 (OFL),
   committed under `docs/mocks/039/fonts/`, base64-inlined in one `<style>`
   block; monospace fallback stack degrades gracefully.
4. **Minimal vanilla interactivity** (R5): ~150–200 lines, no frameworks —
   hash router, the swing micro-loop (the one simulated game flow: ring
   decrements, float text, chips tick), settings overlay + 3 dialogs, touch
   tooltips on dense rows, shaft-selector active swap. Everything else is
   static representative state transcribed from `src/content/mining.ts` (R7).
5. **Automated validation** (R6): `docs/mocks/039/walk.mjs` — standalone
   Playwright script (already a devDependency, chromium installed) run via
   `node`; asserts navigation, zero console errors, zero external requests,
   360px no-horizontal-scroll + ≥44px targets, combat-vocabulary gate, and
   the color/type audit. Not a vitest test, not in CI.
6. **Copy unslop pass** (R8) after all sections are drafted, before commit:
   scripted filler grep + combat regex + manual read; one edit pass.
7. **Isolation** (R9): no reference to the Emerald Glass handoff, `ds-lib`,
   `shop-redesign.md`, or any 038/040/041 mock set. Nothing under `src/` or
   `tests/` changes (FR-015).

## Technical Context

**Language/Version**: static HTML + CSS + vanilla ES2020 JS (no build step);
Node ESM for the walk script. No TypeScript — the mock set is outside the
app's compile surface.

**Primary Dependencies**: none new. Playwright `^1.61.1` (existing
devDependency) powers the walk script only; chromium browsers verified
installed locally. IBM Plex Mono woff2 files are assets (OFL), not deps.

**Storage**: none. Mock state is one in-page JS object; no persistence, no
localStorage (spec edge case: `file://` with no origin-dependent behavior).

**Testing**: no vitest additions — `src/` and `tests/` are frozen (FR-015);
the app's existing smoke + combat-regex gate keeps covering the live app.
Artifact validation = `walk.mjs` (automated) + quickstart checklists (manual:
phone review SC-005, copy pass SC-007).

**Target Platform**: modern mobile browsers ≥ 360px width (owner review) and
desktop Chromium (walk). Opens from `file://` or any static host, offline.

**Project Type**: design-artifact feature inside the game repo — docs-only
delivery under `docs/mocks/039/`.

**Performance Goals**: single file ≤ ~400 KB (markup/CSS/JS + base64 fonts);
first paint on a phone ≤ 1 s; swing feedback transition ≤ 200 ms; no ambient
animation (static-mock discipline, reduced-motion safe by construction).

**Constraints**: zero external references at runtime (FR-010); 360px no
horizontal scroll, ≥ 44px tap targets, viewport metadata (FR-011); mandated
hexes exact, no other saturated hues (FR-005); IBM Plex Mono inlined (FR-006);
no combat vocabulary in rendered text or labels (FR-017); nothing under
`src/` changes, no PR without owner approval (FR-015); no reference to other
redesign efforts or earlier mock sets (FR-016); OFL license text shipped with
redistributed fonts (R3).

**Scale/Scope**: 11 surfaces (7 game screens + shell chrome + settings overlay
+ 3 dialogs + dev admin), 1 HTML file, 1 walk script, 4 font-directory files.
No engine/content/state/ui changes.

## Constitution Check

*GATE: passed before Phase 0 (research.md). Re-checked after Phase 1 below.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | spec.md committed (`7528872`); this plan → tasks → implement chain on item 51. |
| II. Data-Driven Content | ✅ | No game content is authored or changed. Mock rows are *transcriptions* of `src/content/mining.ts` (R7) — the content file stays the single source of truth; no engine or content edit anywhere. |
| III. Decimal | ✅ | No gameplay code exists in the deliverable. Mock numbers are display strings in compact notation (the Constitution III "UI-only display formatting" exemption); no `number` arithmetic on gameplay quantities beyond the bounded ring-percentage display. |
| IV. Deterministic Engine | ✅ | Engine untouched. Mock JS is presentation-only; all values are authored static literals — no `Math.random()`, no `Date.now()` anywhere in the mock (the swing loop steps a fixed percentage). |
| V. Save Compatibility | ✅ | No save schema, migration, or storage path touched. The export/import dialogs show static representative JSON strings only. |
| VI. Incremental Slices | ✅ | US1 (shell + Mine on phone) is a viable P1 alone; US2 (walk coverage), US3 (visual conformance), US4 (offline), US5 (copy) layer additively — matches spec priorities. |
| VII. Player-Respecting | ✅ | Honest numbers transcribed from real content bands; locked states say what unlocks them; reset dialog explicitly "disabled in this preview" — no fake functionality pretending to work. |
| VIII. (RETIRED) | n/a | No knowledge-capture requirement (constitution v3.0.0); decisions live in this plan/research and the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan authored at coordinator tier; implement routes to the cheapest capable worker (markup transcription + ~200 lines of vanilla JS is Sonnet-tier); walk-script pass/fail reading is Haiku-tier. |
| X. Ponytail | ✅ | Skill ACTIVE for implement (mandate). Ladder applied at plan time: one file (fewest that works), vanilla JS over any framework, native CSS over JS for tooltips/hover, existing Playwright dep over a new one, no build step, no npm script additions. Deliberate ceilings (no cross-surface sync, no timers, static dialogs) carry `ponytail:` comments naming the upgrade path; `/ponytail-debt` runs post-implementation. |
| XI. Composable Extraction | ✅ | No resolver, stage, or mining-loop code exists or is touched. Combat-vocabulary gate (FR-017) enforced twice: source grep in the copy pass + rendered-text regex in `walk.mjs`. |
| XII. Frontend-Design Gate | ✅ | `/frontend-design` invoked AT PLAN TIME (2026-12-20); binding token system recorded in research R2 (colors as hue-locked HSL table, type scale, layout geometry, signature + one justified risk, self-critique pass done). Implement writes code only per that record. |

**Gates: PASS — no violations; Complexity Tracking stays empty.**

Post-Phase-1 re-check: data-model, contracts, and quickstart introduce no new
surfaces, dependencies, or code paths beyond what the table covers — gates
hold. (FR-014's logo-design skill is not installed; R4 records the fallback —
the gate obligation itself is still met by R2 + the skill's writing/design
rules for the logo concept.)

## Project Structure

### Documentation (this feature)

```text
specs/039-full-app-redesign/
├── spec.md                          # approved (commit 7528872)
├── checklists/requirements.md       # specify step (commit 7528872)
├── plan.md                          # This file
├── research.md                      # Phase 0 — R1…R10 (all decisions resolved)
├── data-model.md                    # Phase 1 — tokens, nav map, state, row tables
├── quickstart.md                    # Phase 1 — validation/run guide
├── contracts/
│   ├── hash-navigation.md           # hash ↔ surface ↔ assertion contract (walk consumes)
│   └── design-tokens.md             # CSS custom-property contract (sections consume)
└── tasks.md                         # Phase 2 (/speckit-tasks — NOT this step)
```

### Deliverable (repository root)

```text
docs/mocks/039/
├── index.html                       # NEW — the entire mock set: 11 hash-routed
│                                    #   surfaces, shell chrome, inlined base64 fonts,
│                                    #   SVG icon sprite + logo, ~200 lines vanilla JS
├── walk.mjs                         # NEW — Playwright validation walk (R6);
│                                    #   run: node docs/mocks/039/walk.mjs (repo root)
└── fonts/                           # NEW — build inputs, committed for reproducibility
    ├── IBMPlexMono-Regular.woff2    #   400 (OFL, latin subset)
    ├── IBMPlexMono-SemiBold.woff2   #   600
    ├── IBMPlexMono-Bold.woff2       #   700
    └── OFL.txt                      #   license text (redistribution compliance)

# NOT touched (FR-015): src/**, tests/**, package.json, vite/vitest/eslint/tsconfig
# configs, ds-lib/**, design_handoff_*/**, shop-redesign.md (FR-016 isolation).
```

**Structure Decision**: docs-only single-directory delivery. One HTML file is
the whole product (R1 rationale); the walk script sits beside it so the
feature's artifacts travel together; font sources are committed (~100 KB) so
re-inlining never depends on network access. No new npm scripts, no CI
wiring — `node docs/mocks/039/walk.mjs` is the entire toolchain.

## Complexity Tracking

No Constitution violations — table intentionally empty.