# Implementation Plan: Admin Panel — Single Vertical Scroll List of Sections

**Branch**: `HOT5/060-admin-panel-scroll` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

The dev-only Admin panel's section cards stop flowing side-by-side in a
3-column CSS multi-column layout and become ONE vertical stacked list: the
owner scrolls DOWN through six section blocks (Currency, Ores, Equipment,
Backpack, Robots, Shafts) and grants inside them. The change is CSS-only —
three existing rule edits in `src/ui/styles.css` (remove `columns: 3` + the
dead `break-inside`, add an 800px centered-column pair on `.admin-screen`)
plus a comment-truth pass; `AdminScreen.tsx`'s JSX is untouched, so every
grant button, the `adminGrant` plumbing, the localhost gate, and the
"one more `<AdminSection>` block = one more feature" extensibility pattern
survive byte-identically. Design decisions were made under the `/frontend-design`
gate (Principle XII) during this plan step and are recorded in
[research.md](./research.md) R1–R2 (binding): centered 800px instrument
column, native block stacking, zero new selectors.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict) · React 18.3 · Vite 5.4

**Primary Dependencies**: none added — the rework is native CSS box layout
(Ponytail rung 3); `break_infinity.js` untouched

**Storage**: N/A — no save-schema change (FR-011; schema stays at current
version, no migration)

**Testing**: Vitest (CI-only per owner policy — never run locally). No new
test files (research R5); existing suite must stay green; layout verified by
programmatic dev-server DOM probes ([quickstart.md](./quickstart.md))

**Target Platform**: browser; fixed 1280×720 stage scaled to fit window
(`src/lib/viewport.ts`) — one max-width value behaves identically at every
window size (no breakpoints; FR-010 by construction)

**Project Type**: web app (idle mining game), `ui/` layer only

**Performance Goals**: 60 fps scroll (unchanged — the list is plain block
layout; no JS work added)

**Constraints**: zero JSX/behavior diff; zero diff outside
`src/ui/screens/AdminScreen.tsx` (comment only) + `src/ui/styles.css`
(`.admin-*` rules); production bundle keeps 0 admin UI strings (FR-007);
no combat terms introduced (smoke regex gate unaffected — comments only)

**Scale/Scope**: 2 files, ~6 changed CSS lines + comment rewrites; 6 sections,
~76 rendered rows today (1 + 49 + 8 + 1 + 20 + 1) — the list is long by
design; scrolling is the mechanism

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design —
no violations; Complexity Tracking stays empty.*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven | ✓ spec exists and is binding ([spec.md](./spec.md)); this plan follows the mandated flow |
| II | Data-Driven Content | ✓ no content/engine change; section rows stay data-driven (`content.oreTypes`, `pickaxes`, `autoMiners`, `backpackUpgrades`, `mines` — untouched) |
| III | Decimal Everywhere | ✓ no numeric code touched; readouts keep `formatInt`/`Decimal` as-is |
| IV | Deterministic Engine | ✓ no engine/state change; UI renders state and dispatches the same intents |
| V | Save Compatibility | ✓ no schema change, no migration, no save-code path touched (FR-011) |
| VI | Incremental Shippable Slices | ✓ one shippable slice: the reworked layout; US1+US2 are the MVP, US3/US4 are review/verification guarantees |
| VII | Player-Respecting | ✓ dev-only surface; production players never see it (gate + tree-shake unchanged) |
| VIII | Knowledge Capture (RETIRED) | n/a — decisions live in this feature dir + Feature Ledger at implement time |
| IX | Model-Tiered Delegation | ✓ plan = Opus tier (this step); implementation = Sonnet-tier tasks; CI carries mechanical checks |
| X | Ponytail Minimalism | ✓ ladder rung 3 (native CSS block stacking); deletion over addition (`columns`, `column-gap`, dead `break-inside` removed); no new abstractions/classes/deps; expected zero `ponytail:` comments; `/ponytail-debt` runs post-implementation |
| XI | Composable Extraction / No Combat | ✓ no engine change; no combat terms in any diff (comment rewrites only) |
| XII | Frontend-Design Gate | ✓ `/frontend-design` invoked during this plan step (binding output: research R1–R2 — 800px centered column, CSS-only diff, restraint/no new ornament); implementation must follow those decisions exactly |

**Quality gates planned**: spec acceptance scenarios ✓ (mapped in
[quickstart.md](./quickstart.md)); typecheck/lint/test green in CI; Feature
Ledger updated at implement time; ponytail engaged + `/ponytail-debt` run;
frontend-design gate cleared by this plan (implement step must not re-litigate
R1–R2 without an owner decision).

## Project Structure

### Documentation (this feature)

```text
specs/060-admin-vertical-list/
├── plan.md              # This file
├── spec.md              # binding spec (specify step)
├── research.md          # Phase 0 — design decisions R1–R8
├── data-model.md        # Phase 1 — no data change; rendered-DOM contract
├── quickstart.md        # Phase 1 — validation guide (probes + CI)
├── contracts/
│   └── admin-vertical-list.md   # Phase 1 — binding layout rules §1–§7
├── checklists/
│   └── requirements.md  # spec quality checklist (specify step)
└── tasks.md             # Phase 2 — NOT created by /speckit-plan
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   └── AdminScreen.tsx   # COMMENT-ONLY edit (header doc: "multi-column"
│   │                         #   → single-column stack). JSX untouched.
│   └── styles.css            # .admin-* rules only:
│                             #   .admin-screen  + max-width/margin-inline
│                             #   .admin-flow    − columns/column-gap
│                             #   .admin-card    − break-inside (dead)
│                             #   + comment rewrites (styles.css:447–451, 489–490)
# Everything else (state/, engine/, content/, lib/, tests/, save schema) = ZERO DIFF.
```

**Structure Decision**: single-project web app (existing layout); the diff is
confined to the `ui/` layer as the spec requires (FR-011). No new files, no
new directories, no new classes.

## Complexity Tracking

> No Constitution Check violations — this table stays empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Implementation Notes for the Next Step (tasks/implement)

1. **Order of work**: CSS edits + comment rewrites → typecheck/lint (local,
   allowed) → quickstart probes on the dev server (CI policy: no local Vitest)
   → production-bundle grep → Feature Ledger → `/ponytail-debt` → commit.
2. **Binding design decisions** (research R1–R2, frontend-design gate):
   800px centered column on `.admin-screen`; native block stacking in
   `.admin-flow`; delete `columns: 3`, `column-gap: 14px`, and the now-dead
   `break-inside: avoid`; keep card `margin-bottom: 14px` as the rhythm. Do
   not re-litigate width/collapsing/order without an owner decision (spec
   Q1–Q3 defaults hold: always-expanded, current order).
3. **Clean-tree rule for the forced commit**: the mandatory
   `speckit.git.commit-push` hook runs `git add -A` + auto-push. Before it
   runs, `git status --porcelain` must show only intended paths (060 spec/plan
   artifacts + the two-file diff). The pnpm setup junk was already removed
   (research R8, verified 2026-12-22) — re-verify, and if anything untracked
   appears (lockfiles, scratch files), remove or ignore it first; never let
   the forced commit sweep junk.
4. **No DOM/JSX changes**: if implementing seems to require a wrapper element,
   the design is off-plan — re-read research R2 (block stacking needs no
   wrapper) before touching `AdminScreen.tsx` markup.

## Revision 1 (2026-12-22 — owner feedback on the shipped layout, 8d01920)

The owner tried the pushed layout and overrode the binding design decisions (research R1–R2): (1) the centered 800px column is **rejected** — `.admin-screen` is full width (`max-width`/`margin-inline` removed); (2) rows **wrap downward** when content does not fit (`flex-wrap: wrap` on `.admin-row` + `.admin-row__buttons`) — no clipping, no horizontal overflow; (3) long sections **scroll inside their card** — one shared rule `.admin-card__body { max-height: 320px; overflow-y: auto; }`; the cap only bites tall lists (Ores 49 rows, Robots 20 rows), short cards are untouched, so the page stays a short scroll-down list of section cards. Everything else holds: single vertical column, zero JSX change (AdminScreen.tsx header comment only), gate + tree-shake untouched, no new selectors or classes (properties added to three existing rules).

## Revision 2 (2026-12-22 — owner feedback on 6a2a1c2)

Owner: several widgets may sit side by side when there is room; one must always stretch (no trailing gap). Mechanism (CSS-only, zero JSX/DOM change): `.admin-flow` becomes `display: flex; flex-wrap: wrap; align-items: flex-start; column-gap: 14px`; `.admin-card` gets `flex: 1 1 340px` — every card grows, so a row is always fully consumed (a lone card is the stretched one; the Equipment+Backpack pair splits the leftover evenly — pure CSS cannot know line composition, so a per-row designated-grow rule is not expressible without a grouping wrapper, which the brief prefers against); tall sections get `flex: 1 1 100%` via positional selectors (`.admin-flow > .admin-card:nth-child(2)`, `:nth-child(5)` = Ores, Robots — CSS cannot detect content height; DOM order is the contract; a section appended last tiles short by default). Rev 1 rules hold (card-body internal scroll cap, wrap-downward rows, full width). This overrides the "no new selectors" clause for one documented positional pair; zero JSX/DOM change (AdminScreen.tsx header comment only).

## Revision 3 (2026-12-22 — owner feedback on fcc2d4c)

Owner: Robots and Shafts should tile in two columns like Equipment+Backpack. Change: the positional full-width rule drops `:nth-child(5)` (Robots) and keeps only `:nth-child(2)` (Ores); the shared short-card basis rises 340px → 480px so greedy flex packing yields pairs instead of a three-card line (window at the 1234px flow width: three cards fit only while basis ≤ 402px; a pair while basis ≤ 610px). Resulting rows at stage width: Currency (stretched lone — Ores blocks its row), Ores (full width, internal scroll), Equipment|Backpack, Robots|Shafts (~610px each). No JSX/DOM change; all rev 1–2 rules unchanged.