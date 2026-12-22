# Phase 0 Research: Admin Panel — Single Vertical Scroll List (060)

All spec open questions resolved (Q1, Q3 by their recorded defaults; Q2 — the
width decision — by the `/frontend-design` gate, run during this plan step per
Principle XII; its output is binding). Scope pins: CSS-only where possible,
zero DOM/behavior change, deliberately-boring extensibility preserved, tests
CI-only (owner policy — never run Vitest locally).

## R1. Width treatment — centered 800px instrument column (spec Q2, resolved)

**Decision**: The whole admin surface becomes one centered column:
`max-width: 800px; margin-inline: auto` on `.admin-screen` (header strip and
section cards share the same left/right edges); `.admin-flow` keeps
`flex: 1; min-height: 0; overflow-y: auto` and simply stops being multi-column.

**Rationale**:
- *Reading width per row*: at full stage width (~1240px inside `.screen-area`
  padding), a row's label sits ~1000px from its button cluster — the row stops
  reading as one unit and the eye scans sideways, exactly what the owner
  complained about. At 800px, icon + label → value → buttons fit inside one
  comfortable gaze sweep; "scroll down, stop at a section, pick" works row by
  row (spec US1/SC-003).
- *Fit check against the widest rows*: Credits (5 buttons ≈ 200px cluster +
  label + live value ≈ 400px total) and an ore row (icon + name + amount +
  3 buttons ≈ 320px) both sit under half the column — no wrap, no squeeze,
  existing 30px row density and 13px type untouched.
- *One aligned instrument*: six section heads and six cards share a single
  left edge; the stacked list reads as one tool, not six floating cards. The
  app already centers tool surfaces (`.settings-menu` is a fixed 312px centered
  card), so this is an existing idiom, not a new one.
- *Fixed-stage geometry*: the app renders a 1280×720 stage scaled to fit the
  window (`src/lib/viewport.ts`), so one max-width value behaves identically at
  every window size — no breakpoints, and FR-010 (narrow-window no-regress) is
  satisfied by construction: the column shrinks proportionally like every other
  screen.
- *Scrollbar placement*: centering `.admin-screen` puts the scroll edge at the
  column, reading as a deliberate instrument strip rather than a stray full-width
  bar.

**Alternatives considered**:
- *Full stage width (no max-width)*: zero extra CSS, but rows orphan label
  from buttons across ~1240px; the Ores wall (49 rows) becomes a spreadsheet.
  Rejected — fails the "just pick" reading gesture (SC-003).
- *Centered narrower column (~640px)*: still fine for most rows but crowds the
  Credits cluster against card padding; 800px is the smallest round width with
  ≥2× headroom on the widest row. Rejected as pointlessly tight.
- *Full-width scroller with an inner centered wrapper*: would need a new DOM
  wrapper (JSX change) to keep the header full-width; the coherent design wants
  header and cards aligned anyway. Rejected — DOM change buys nothing.
- *Responsive breakpoints*: meaningless inside a fixed scaled stage. Rejected.

**Signature/restraint note (design gate)**: the brief pins the visual direction
(Charcoal Forge tokens, `.panel-face` cards, `.sketch-btn` grants, Excalifont
title, dashed DEV ONLY stamp) — all reused unchanged; no new colors, type, or
ornament. The one bold move is subtractive: the multi-column packing showcase
(danger stamp aside) is deleted, and the vertical rhythm of six stacked
instrument cards becomes the screen's signature. Density is the point.

## R2. CSS-only implementation — three rule edits, zero JSX change

**Decision**: The single-column stack is the *default* CSS box model: with
`columns` removed, `.admin-flow` is a plain block container and its `<section>`
children stack top-to-bottom naturally. The diff is deletions plus one centering
pair:
1. `.admin-screen` (styles.css:452–457): add `max-width: 800px; margin-inline: auto;`
2. `.admin-flow` (styles.css:491–498): remove `columns: 3; column-gap: 14px;`
   (keep `flex: 1; min-height: 0; overflow-y: auto;` and padding)
3. `.admin-card` (styles.css:500–503): remove `break-inside: avoid;` — a
   multi-column-only property, dead after this change (deletion over addition;
   keep `margin-bottom: 14px`, which becomes the inter-card rhythm)
4. Comment truth pass: styles.css:447–451 and :489–490 describe the
   multi-column flow ("tall cards (ores ×15) pack naturally") and the ore count
   is stale (49 today) — rewrite both to describe the single-column stack;
   `AdminScreen.tsx:9-13` header comment likewise. Comments only — no JSX, no
   classes, no markup changes.

**Rationale**:
- Ponytail ladder rung 3 (native platform feature): the browser's block layout
  *is* the vertical list — no flex/grid rewrite, no wrapper, no JS. Smallest
  possible diff (~6 changed lines + comments).
- `AdminScreen.tsx` JSX is untouched, so every grant button, `AdminSection`
  block, row anatomy, aria-label, and the `<AdminSection>` extensibility pattern
  (FR-003/FR-008) survive byte-identically. The header doc-comment is the only
  edit there because a comment claiming "multi-column flow" after the rework
  would lie.
- No specificity interplay risk: no new selectors are introduced (only
  property edits on three existing single-class rules).

**Alternatives considered**:
- *Rewrite `.admin-flow` as `display: flex; flex-direction: column; gap: 14px`*
  and drop card margins: equivalent result, but a bigger rewrite of working
  rules for zero gain; block stacking is the native default. Rejected (not
  worth the diff).
- *Introduce a new `.admin-list` class or JS-driven layout*: scaffolding for a
  problem that does not exist (YAGNI, rung 1). Rejected.

## R3. Q1 default holds — sections always-expanded, no accordion

**Decision**: All six sections render expanded, always. No collapse/accordion.

**Rationale**: The owner asked to "scroll down and just pick" — scrolling is
the requested navigation mechanism; collapsible sections would add interaction
state (open/closed per section, persisted or not) that nobody requested and
that fights the "one more block = one more feature" pattern (a collapsed
default would hide new sections from the owner). The tallest section (Ores, 49
rows) is simply long — the list is designed to scroll. Spec A1/Q1 default
confirmed; if the owner later wants collapsing, that is a new feature, not a
layout tweak.

**Alternatives considered**: *Collapsible `<details>`-style sections* — native
element exists (rung 3 tempting), but changes the interaction contract (owner
must expand before picking = more sideways... downward *fiddling*), adds
open-state semantics, and was not asked for. Rejected per spec A1.

## R4. Q3 default holds — section order unchanged

**Decision**: Currency → Ores → Equipment → Backpack → Robots → Shafts, the
current DOM order (FR-002, spec A2/Q3).

**Rationale**: The order carries the progression of what the owner grants
(wallet → materials → tools → capacity → automation → access); nothing in the
request asks to reorder, and an unchanged order keeps the diff reviewable
against the current screen. Reordering later is a one-block move if ever wanted.

## R5. No new tests — CI policy + probe verification (spec A8)

**Decision**: No new Vitest files. The existing suite must stay green (no
test asserts admin layout; the `admin` hits in `tests/unit/ui/*` are fixture
`adminGrant` dispatches, untouched). Layout verification is the quickstart's
programmatic dev-server DOM probes (repo precedent: 033/043 probes — no
screenshots per owner policy) plus the CI gates (typecheck/lint/test) and the
production-bundle grep for admin strings (FR-007/SC-004 re-verify).

**Rationale**: A CSS-only layout change has no pure logic to unit-test (ponytail:
trivial change, no runnable check beyond existing gates); the smoke test's
combat-regex gate is unaffected (zero rendered-copy changes — comments only).
AdminScreen has no dedicated test file today and gains none.

## R6. Production guarantee unchanged (FR-007/SC-004)

**Decision**: No action beyond verification. In production builds
`ADMIN_ENABLED` is `false` (`import.meta.env.DEV` → false), so the admin JSX
tree-shakes out and `adminGrant` folds to a no-op; the `.admin-*` CSS rules
already ship inert (Vite does not tree-shake unused class rules — acknowledged
in the Feature Ledger, 2026-12-17 admin entries). This rework edits those inert
rules and adds no new export surface; the bundle story is identical. The
quickstart re-runs the grep to prove it (SC-004).

## R7. Accessibility and motion — no regressions by construction

**Decision**: No new motion, no changed focus order, no changed ARIA. Rows keep
their hover wash; `aria-label` on sections and buttons is untouched (JSX
unchanged); reduced-motion is N/A (nothing animates). The centered column does
not alter tab order (DOM unchanged). Keyboard focus-visible ring is global and
unaffected.

## R8. Clean-tree note for the forced commit step

**Decision**: The implement step's mandatory `speckit.git.commit-push` hook
runs `git add -A` (forced, auto-push). Before it runs, the tree must contain
only intended changes: the 060 spec/plan artifacts, the implementation diff
(styles.css + AdminScreen.tsx comment), and nothing else. The pnpm setup junk
(`pnpm-lock.yaml`, `pnpm-workspace.yaml`) was already removed by the coordinator
(verified 2026-12-22: `git status --porcelain` shows only `specs/060-*` and
`.specify/feature.json`). The implement step re-verifies with
`git status --porcelain` before committing.

## Revision 1 addendum (2026-12-22 — owner feedback overrides R1/R2 details)

The owner tried the shipped layout (8d01920) and overrode the design-gate outputs: **R1 is reversed** — the centered 800px column is rejected; `.admin-screen` is FULL width. **R2 gains one shared rule** — long sections scroll inside their card (`.admin-card__body`: `max-height: 320px; overflow-y: auto`; the cap only bites tall lists — Ores 49 rows, Robots 20 rows — short cards are untouched by max-height), and rows wrap downward when content does not fit (`flex-wrap: wrap` on `.admin-row` + `.admin-row__buttons`). Still CSS-only: properties added to three existing rules plus the R1 centering pair removed; zero new selectors/classes; zero JSX change beyond the AdminScreen.tsx header comment. R3 (always-expanded) is amended: expanded but height-capped, not fully open.

## Revision 2 addendum (2026-12-22 — owner feedback overrides the rev-1 one-card-per-row layout)

Owner: short cards may tile horizontally; one must always stretch (no trailing gap). Decision: `.admin-flow` becomes a wrapping flex row container; short cards `flex: 1 1 340px` with equal grow — every row is fully consumed at every width (a lone card is exactly the stretched card; the only tileable pair in DOM order, Equipment+Backpack, splits the leftover evenly because CSS cannot know line composition — the suggested "tallest/last card grows per row" rules need line-break knowledge no CSS selector has, and a grouping wrapper was preferred-none); tall sections keep own-row via positional `nth-child(2)`/`nth-child(5)` `flex: 1 1 100%` (CSS cannot detect content height; DOM order is the contract; future appended sections tile short by default). `align-items: flex-start` keeps cards content-hugging (a 1-row card is not stretched into a tall empty panel). Rev 1 rules (internal scroll cap, wrap-downward rows, full width) unchanged; zero JSX/DOM change (header comment only).

## Revision 3 addendum (2026-12-22 — owner feedback on fcc2d4c)

Owner: Robots should tile with Shafts in two columns, like Equipment+Backpack. Decision: Robots leaves the positional full-width rule (only Ores, `nth-child(2)`, stays full width — its 320px internal cap makes it row-sized); the shared basis rises 340px → 480px — greedy flex-wrap packing puts three cards on a line only while 3b + 28 ≤ 1234 (b ≤ 402) and a pair while 2b + 14 ≤ 1234 (b ≤ 610), so 480 sits mid-window with margin on both sides: lines pack as Equipment+Backpack then Robots+Shafts, each card growing to ~610px (comfortable for the indented upgrade rows + Lv readout + 2 buttons). Equal grow (rev 2's no-trailing-gap mechanism) and every rev 1–2 rule unchanged; zero JSX/DOM change.