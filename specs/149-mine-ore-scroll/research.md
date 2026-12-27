# Phase 0 Research: Mine — Ore List Scroll

All NEEDS CLARIFICATION items from the spec resolved. Every decision names the alternatives rejected and why. Code facts were verified against the working tree on `HOT5/149-mine-ore-scroll` (post-#108).

## D1 — Where the bound lives, and how the ">3 rows" trigger emerges

**Decision**: pure CSS on the existing `#vein-list` container — `max-height: <bound>` + `overflow-y: auto` + `scrollbar-width: thin`, written as house-style id selectors beside the existing `#mine-controls`/`#vein-counter` rules (`styles.css:1220-1222`). No TSX change, no conditional class, no JS.

**Why the threshold needs no code**: `max-height` never reserves space. With ≤3 rows the content height is at or under the bound → no scrollbar, no reflow, layout identical to today (FR-002 holds by construction, including the zero-row fresh profile). The fourth row pushes content past the bound → the scrollbar appears and the row becomes reachable by scrolling (FR-001). The "more than three" trigger falls out of geometry, not logic.

**Rationale**: the spec froze the mechanism class (FR-004: CSS on the existing container, minimal diff); the codebase already ships this exact pattern — the desktop sticky aside `.steam-screen .summary` (`styles.css:1122` `overflow: auto`, `:1140` `scrollbar-width: thin`) is pure-CSS bounded scroll with no tabindex and no JS. Reusing the precedent keeps the scrollbar treatment consistent for free (FR-007).

**Alternatives considered**:
- *JS row-count check toggling a class/style* — rejected: rung 4 of the ponytail ladder (native CSS before code); adds render logic, state coupling, and more test surface for zero outcome difference.
- *`overflow: auto` with no bound* — no-op today (nothing to scroll); rejected.
- *Virtualization/pagination* — explicitly out of scope (spec Assumptions): worst case is 120 DOM rows; this is a height bound, not a performance feature.
- *`overscroll-behavior: contain`* — skipped: the `.summary` precedent doesn't set it, native scroll chaining to the page is acceptable, minimal diff wins.

## D2 — Deriving the bound height (FR-003)

**Decision**: per-breakpoint px constants measured from the live compact-row rendering, locked by the implement step after headless measurement, with a small slack (≤2px) so sub-pixel rounding cannot produce a scrollbar at exactly three rows. Two rules:

1. Base rule (applies below 660px) — sized so three **full** rows fit at the *tallest* row configuration among the reference widths (worst copy wrapping at 320px). A base sized to the worst case is safe at 390/470/959 too: rows there are no taller, so the bound shows ≥3 full rows and never clips the third.
2. `@media (min-width: 660px)` override — smaller bound, because `.compact-copy` becomes a two-column grid at that breakpoint (`styles.css:1509-1513`) and rows get shorter; measured at 1440.

**Row-metric inputs (verified)**: `.compact-row` = `padding-block: 7px` + `border-top: 1px` + content-driven height (`styles.css:1492-1500`); the row's Mine button carries `min-height: 44px` from the global `.button` rule (`styles.css:1363-1366`), so the minimum row height is ≈59px; rows grow when copy wraps at narrow widths or a `.compact-reason` line ("Too hard for your pickaxe.") shows (`:1504`, hidden when `:empty` at `:1507`). Font stack 15px/1.45.

**Why measurement, not a formula**: the spec made this a plan-step decision *validated by measurement* ("verification re-measures at the reference widths so row-metric drift is caught"). The implement step measures one rendered row at 320 and 1440 in the headless DOM, computes `3 × rowHeight + slack`, and writes those two px constants. The quickstart's verification re-measures all three reference widths against the locked constants.

**Alternatives considered**:
- *Single px constant for all widths* — rejected: rows are materially taller stacked (<660px) than two-column (≥660px); one value either clips the third row at the wide bound or overshoots at the narrow one. FR-003 demands three full rows at *each* reference width.
- *`em`/`lh`-relative bound* — rejected: the row height is dominated by px-fixed metrics (44px button, 7px padding), so no single em multiple tracks it; `lh` support is not universal for this pattern.
- *Container queries / `cqh`* — rejected: solves a problem this doesn't have (the bound tracks row count, not container size).
- *JS measurement of row height* — rejected: rung 4; CSS constants beat a ResizeObserver for a stable metric set, and drift is caught by the verification protocol instead.

**Known ceiling (documented, no comment — owner no-comments rule)**: if future content changes compact-row metrics, the locked px constants must be re-measured. That is exactly what FR-003's re-measure-at-reference-widths verification guards.

## D3 — Keyboard reachability of the region (FR-006)

**Decision**: rely on **native focus auto-scroll** — Tab moves focus onto each row's Mine button in the existing order, and the browser scrolls the focused element into view inside the scroll container. Zero TSX changes: no `tabindex`, no `role`, no new ids, no accessible name needed, no focus trap (the region introduces no stop; buttons behave exactly as today). SC-003's outcome ("a focused row outside the visible bound is scrolled into view") is the browser's standard focus behavior; native wheel/touch/keyboard scrolling of the region itself covers the rest.

**Fallback (documented, not expected)**: if headless verification shows a target browser fails to auto-scroll the container on focus, add `tabindex="0"` to `#vein-list` only — a focused scrollable region scrolls with arrow keys natively, and the existing `:focus-visible` rule already covers `[tabindex]` (`styles.css:1430`). Any accessible name would reuse the on-screen "prospected veins" wording (FR-006). This costs one tab stop and must be decided from measurement, not guesswork.

**Alternatives considered**:
- *Ship `tabindex="0"` region preemptively* — rejected: adds a tab stop and an accessible-name question for a capability the browser already provides; the spec's floor is the outcome, and minimal diff wins.
- *Custom key handlers (arrow-key scrolling on the container)* — rejected: JS for native behavior; rung 4.
- *`scroll-margin` tweaks* — not needed: default focus scroll-into-view suffices.

## D4 — Test strategy given jsdom has no layout (FR-009)

**Decision**: three-layer split, each layer using an existing precedent:

1. **CSS contract (smoke, `tests/smoke/steam-mvp.test.tsx`)**: raw-text `steamStyles` `toContain` assertions for the new rules — the established precedent at `:113-134`/`:163-174` (additive CSS survives; reduced-motion assertions unaffected because the new rules add no animation/transition). Assert the base rule and the `min-width: 660px` override carry `max-height`, `overflow-y: auto`, `scrollbar-width: thin`.
2. **Structural non-mutation (unit, `tests/unit/ui/SteamMvpScreen.test.tsx`)**: seed multi-row states (discover/mine-block loop precedent at smoke `:79-93`, or direct `store.getVein()` cell seeding — a tasks-step choice) and assert: rows render with unchanged ids/order (`mine-vein-<n>`), the container gains no attributes/inline styles (CSS-only diff), `#mine-actions` still holds exactly one button at 10+ rows (`:411-413` contract), and the row-button reachability order is preserved. jsdom cannot measure overflow, so these assert *nothing changed*, which is the DOM-visible half of FR-002/FR-005.
3. **Real measurement (FR-010 headless DOM verification, not a test file)**: `scrollHeight` vs `clientHeight` at seeded 4-row and 10-row states, `offsetHeight` bound at reference widths, focus auto-scroll check (`scrollTop > 0` after focusing an out-of-bound row button), horizontal-overflow check — all in the quickstart's protocol.

**Rationale**: the spec froze this split (FR-009: "attribute/CSS-rule presence — jsdom has no layout, so overflow measurement belongs to the FR-010 headless DOM check"). Swept sites stay intact: the unit file's `:42-53`/`:219-228`/`:339-373` assertions and the smoke `:77-110`/`:113-134`/`:163-174` blocks pass unchanged; new assertions are additive describes. No new ids anywhere (smoke `:131-132` id-uniqueness).

**Alternatives considered**:
- *Layout emulation in jsdom* — rejected: jsdom does not implement layout; there is nothing to emulate against.
- *Only extend smoke raw-text assertions* — rejected: misses the FR-009 requirement that row reachability/order and the single-button contract be covered as the list grows.

## D5 — Where the CSS goes

**Decision**: base rule adjacent to the existing `#mine-controls`/`#vein-counter` id rules (`styles.css:1220-1222` — house pattern: `#vein-list` id selector under `.steam-screen`); the `min-width: 660px` override as its own small media block right below (the file already carries compact-row media rules at `:1509-1517`, but keeping the two `#vein-list` rules together beats scattering them). Zero code comments (owner rule) — the surrounding rules are comment-free too, so the diff blends in.

**Rationale**: FR-004 names this exact placement ("house-style id selector alongside the `#mine-controls`/`#vein-counter` rules"); grouping both bound rules in one place keeps the pair reviewable as one decision.

**Alternatives considered**: co-locating the override with the `.compact-row` media block at `:1509` — rejected: splits the feature's CSS across the file for no benefit.