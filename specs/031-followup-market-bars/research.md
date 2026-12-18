# Phase 0 Research: 031 Follow-up — Bars Display Scope + Market Full Width

All unknowns from the spec were resolved by direct code verification on branch
`031-followup-market-bars` (spec commit `b22dc72`, stacked on `1abb899`, PR #43
OPEN). No NEEDS CLARIFICATION items remain.

## 1. Where the passive bars display lives, and what deletes cleanly

**Decision**: delete the Bars panel JSX from `FurnaceScreen.tsx` (lines 204–219),
remove the now-dead `heldRows` computation (lines 52–56) and the `bars` local
(line 46), and delete the dead `.furn-bars-row*` CSS rules.

**Rationale (verified)**:

- `heldRows` is referenced ONLY by the Bars panel (lines 209–216). No other use.
- `const bars = state.mine.bars ?? {}` (line 46) is used ONLY by `heldRows`.
- The `ZERO` import stays: it is still used at line 162 (`inventory[...] ?? ZERO`).
- `content.bars` stays: still used at lines 103 and 161 (recipe rows).
- `.furn-empty` CSS stays: still used by the Queue empty state (line 98).
- `.furn-section__head` / `.furn-section__eyebrow` CSS stays: used by Queue and
  Recipes sections here and by `ResearchScreen.tsx` (lines 41–42, 71–72).
- `.furn-bars-row`, `.furn-bars-row__name`, `.furn-bars-row__bal`,
  `.furn-bars-row__value` (styles.css ~2699–2731) have no other consumer —
  grep across `src/` and `tests/` finds them only in `FurnaceScreen.tsx`.
- The comment at lines 52–53 ("heldRows still feeds the passive Bars display")
  and the file-header FR-008 note in the test file must be updated.

**Alternatives considered**: hiding the section with CSS only — rejected: leaves
dead JSX, dead computation, and dead CSS; deletion is the shorter end state
(ponytail: deletion over addition).

## 2. Existing test conflict (must be part of the plan)

**Decision**: update `tests/unit/ui/FurnaceScreen.test.tsx` in the same change.

**Rationale (verified)**: two tests assert the passive display's existence:

1. "the nav entry renders the furnace screen…" (lines 61–67): fresh-save case
   expects `screen.getByText(/No bars held/)` — that text disappears.
2. "offers zero bar-selling controls; the passive held-bars display remains
   (031 FR-008)" (lines 108–121): grants bars and asserts a `.furn-bars-row`
   with amount + value — the whole premise is reversed by this feature.
   Update to assert the passive display is GONE even when bars are held
   (and keep the "no sell-all footer" assertion).

The file-header comment (lines 6–7) references 031 FR-008 "passive display
remains" — update it. Repo policy: tests run in CI only, never locally.

No other test references `furn-bars-row`, `mkt-tabs` width, or `760`
(grep across `tests/` is clean).

## 3. Market width root cause and fix policy

**Decision**: DROP `max-width: 760px; margin: 0 auto;` from the three Market
selectors — `.mkt-head` (styles.css ~2290), `.mkt-row` (~2321), `.mkt-tabs`
(~2466) — CSS-only; no component edits.

**Rationale (verified)**:

- Exactly those three rules carry the 760px centering; each already has
  `width: 100%`, so dropping the cap lets them fill the parent.
- The screen area is wide: stage 1280×720, `.screen-area` padding `16px 20px
  18px` (styles.css:136–142). `.mkt-screen`/`.mkt-rows` have no max-width of
  their own, so the 760px caps on head/rows/tabs are the sole cause of the
  empty bands.
- Column template `--mkt-cols` uses `fr` weights (ore 2.1fr / bars 2.6fr, etc.)
  — it stretches automatically inside a width-100% grid; the fixed 152px sell
  column keeps payout text stable. No template change needed.
- Scope safety (FR-006): `.mkt-head` is used only by `MarketPanel.tsx` and
  `MarketScreen.tsx`; `.mkt-tabs` only by `MarketScreen.tsx`; `.mkt-row` only
  by market components. The shared `mkt-row__sell` class (also on the Furnace
  upgrade and Research buttons) is a DIFFERENT selector with no width rules —
  untouched.
- Widening to a larger cap instead of dropping it was rejected: SC-002 requires
  edge space to equal the standard screen padding; any cap leaves bands, and
  dropping the cap is a smaller diff.
- Stale explanatory comments (the 760px rationale in `.mkt-row` lines
  2314–2318 and around `.mkt-rows` 2268–2272) get a one-line update so the CSS
  does not contradict itself.

**Alternatives considered**: (a) widen cap to ~1240px — rejected, still bands,
still a magic number; (b) add a Market-only override wrapper — rejected, more
machinery than deleting three declarations.

## 4. Stacking state

**Decision**: keep stacking on `031-furnace-market-bars` head `1abb899`.

**Rationale**: PR #43 verified OPEN/MERGEABLE at plan time (2026-12-18). Owner
rule: PRs stack while the base is open. If #43 merges before implement, the
implement step rebases onto main first (freshness rule: `git fetch --all
--prune`).

## 5. No data, engine, or state change

**Decision**: zero changes under `content/`, `engine/`, `state/`; no save
migration; no new dependencies; no Decimal touchpoints beyond what already
exists.

**Rationale**: the feature changes display placement and CSS width only (FR-001
… FR-007). Bars balances and market prices keep flowing through existing state
unchanged (FR-002/FR-003/FR-005).