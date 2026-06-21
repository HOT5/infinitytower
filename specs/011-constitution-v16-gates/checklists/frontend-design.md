# Frontend-Design Checklist: Constitution v1.6.0 Compliance Gates

**Purpose**: Validate the quality of the frontend-design *requirements* that will be captured
in `design-notes.md` when `/frontend-design` runs during US2, **before** any of the three
in-scope components (`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, `CharacterPanel.tsx`) is
edited. This is a "unit tests for English" pass — it asks whether the recorded design
decisions are complete, clear, consistent, measurable, and traceable, not whether the
resulting UI behaves correctly.

**Created**: 2026-06-21
**Feature**: [spec.md](../spec.md) · [plan.md](../plan.md) · [research.md](../research.md)
**Gate**: Constitution v1.6.0 Principle XII (Frontend-Design Skill Gate, NON-NEGOTIABLE)
**Depth**: Standard reviewer (not exhaustive design audit)
**Scope**: Skills market panel + folded-Attack player-status surfaces (3 components, single
`/frontend-design` session per [Research §R4](../research.md))

> Each item asks a question about `design-notes.md`. Tick when the answer is "yes" with
> evidence quotable from that file. Items prefixed `[Gap]` are checking for a requirement
> the design notes MUST add; items prefixed `[Ambiguity]` are checking for a requirement
> that exists but needs sharpening.

## Visual Hierarchy

- [x] CHK001 Does `design-notes.md` define a clear, ranked visual hierarchy between the SkillsPanel title ("Skill Market"), per-skill row content, and per-skill action buttons? [Completeness, Spec §FR-003, Spec §FR-004] — *decision 1: title > name ≈ amber payoff > meta > buttons, with token & size refs.*
- [x] CHK002 Are the relative typographic weights of skill name vs. level/bonus vs. token/XP meta vs. action buttons specified with *measurable* rules (size, weight, or token name), not adjectives like "prominent"? [Measurability, Spec §FR-004] — *decision 2 spells each rule out as size + weight + colour token.*
- [x] CHK003 Is the visual prominence of the unified Attack stat — which now folds skill bonuses — specified relative to its peers (Defence, attributes) consistently across both `CharacterPanel` and `CompactPlayerStatus`? [Consistency, Spec §FR-005] — *decision 3: byte-identical `.derived-stats` block; Attack first child in both.*
- [x] CHK004 Does `design-notes.md` address whether the player needs an affordance signalling that the displayed Attack value already includes skill bonuses (vs. how the prior pre-010 surface separated them)? [Gap, Spec §FR-005] — *decision 4: explicit "no affordance" with rationale (nothing to compare against post-010).*

## Typography & Iconography

- [x] CHK005 Are typography requirements (family, weight, minimum size) specified for the numeric segments of the Allocate (`+ Token · {price}`) and Remove (`− Token · +{refund}`) buttons so they remain legible as prices climb? [Completeness, Spec §FR-004] — *decision 5: 0.82rem / 700, tabular-nums via `--num-features`, `formatInt` separators.*
- [x] CHK006 Is the 🔒 emoji used in the locked-skill hint either confirmed as the binding icon, replaced with a defined alternative, or scoped to environments with adequate emoji-font support? [Ambiguity, Spec §FR-003] — *decision 6 APPLIED: emoji removed; dashed border + dimmed text carries the lock semantic.*

## Interaction States

- [x] CHK007 Are hover-state requirements defined for both the Allocate (+ Token) and Remove (− Token) buttons, consistent with other `sketch-btn` instances in the codebase? [Completeness, Consistency, Spec §FR-003] — *decision 7: inherits `.sketch-btn:hover` (rotate -0.6deg, reduced-motion safe).*
- [x] CHK008 Are keyboard focus-visible requirements specified for both action buttons so reviewers can verify visible focus is present in the design? [Coverage, Spec §FR-003] — *decision 8: project-wide dashed violet ring at `styles.css:128–132`.*
- [x] CHK009 Is the active/pressed-state appearance specified consistently between the Allocate and Remove buttons (they share visual language)? [Consistency, Spec §FR-003] — *decision 9: shared `.sketch-btn:active` translate + reduced shadow.*
- [x] CHK010 Are disabled-state visual requirements defined separately for the Allocate button (when `spiritStones < price`) and the Remove button (when `tokens === 0`), such that a reviewer can distinguish disabled-because-unaffordable from disabled-because-nothing-to-refund without reading the code? [Measurability, Spec §FR-004] — *decision 10: shared disabled shape; the **button label** disambiguates (Allocate keeps price; Remove shows bare `− Token`).*

## Locked-State Messaging

- [x] CHK011 Is the locked-row message template fully specified, including the exact wording, the placeholder names (`{N}`, `{PrevSkillName}`), and the fallback when no previous skill exists ("the previous skill" — currently inferred from code, not the spec)? [Completeness, Spec §FR-003] — *decision 12: `Reach Lv {unlockLevel} in {prev.name ?? "the previous skill"}`; fallback preserved defensively.*
- [x] CHK012 Is the visual distinction between a locked row (`skills-panel__item--locked`) and an unlocked row defined with measurable rules (opacity, colour, contrast ratio) rather than only by class-name reference? [Measurability, Spec §FR-003] — *decision 13: three independent signals (background, 2px dashed border, opacity 0.65) at `styles.css:685–707`.*

## Allocation-Button Feedback

- [x] CHK013 Does `design-notes.md` specify whether the Allocate button must continue to show the next-token price when unaffordable (current behaviour) or hide / dim it? [Clarity, Spec §FR-004] — *decision 14: stays visible at 0.45 opacity with price intact (informational disabled).*
- [x] CHK014 Are the Allocate and Remove button label formats specified as a single typographic pattern (separator, sign convention, ordering) so they read as a matched pair, not as two ad-hoc strings? [Consistency, Spec §FR-004] — *decision 15: `{sign} Token · {value}` with true `+` / `−` and middle dot.*
- [x] CHK015 Are post-action feedback requirements addressed for both the successful-allocate moment (Spirit Stone count debits, level/XP ticks) and the successful-refund moment (Spirit Stone count credits, token count decrements), or is the absence of such feedback explicitly recorded as a design decision? [Coverage, Gap] — *decision 16: synchronous data update IS the feedback; no toast / flash by design.*

## Layout & Whiteboard-Theme Consistency

- [x] CHK016 Does `design-notes.md` either confirm that all three components remain on the existing `sketch-card` / `sketch-btn` whiteboard theme or call out and justify each deviation? [Consistency, Spec §FR-005] — *decision 17 confirms; decision 6 eliminates the only deviation (🔒 emoji).*
- [x] CHK017 Are layout rules for the three-line skill row (head / meta / actions) specified so the row stays legible at the narrowest supported viewport without wrapping the action buttons into a state the design hasn't accounted for? [Coverage, Spec §FR-003] — *decision 18: `flex: 1` per button at the 420px app max-width keeps 50/50 split without action-row wrap.*
- [x] CHK018 Is the on-screen ordering of derived stats (Attack before Defence) specified consistently across `CharacterPanel` and `CompactPlayerStatus` so the two surfaces present the folded-bonus story identically? [Consistency, Spec §FR-005] — *decision 19: both render Attack then Defence.*
- [x] CHK019 Are fixed-width / reflow-prevention requirements for the ticking numerics (price, tokens, XP, HP, MP, Attack, Defence) carried into `design-notes.md` as a binding rule, not left only as a code-level comment in `CompactPlayerStatus.tsx`? [Traceability, Spec §FR-005] — *decision 20 promotes the rule: tabular-nums + `min-width: 7rem` cells; cross-band reflow only at level boundaries (acceptable).*

## Accessibility

- [x] CHK020 Are accessible-section-name requirements (`aria-label`) specified for each of the three components, with binding wording (not "whatever the code currently says")? [Completeness, Spec §FR-003] — *decision 21: SkillsPanel = "Combat skills"; CompactPlayerStatus = "Player status"; CharacterPanel = "Character".*
- [x] CHK021 Is the accessible name of each action button specified — including whether the embedded price/refund value is part of the accessible name or only a visual decoration? [Clarity, Spec §FR-003] — *decision 22 APPLIED: explicit `aria-label` is the full sentence; visual text remains the typographic pair.*
- [x] CHK022 Are keyboard-navigation requirements defined for the Skills market (tab order across rows, Enter/Space activation of Allocate / Remove, focus restoration after refund collapses a row's state)? [Coverage, Gap] — *decision 23: native button behaviour is sufficient; future refocus-after-Remove is a 012 candidate.*
- [x] CHK023 Are colour-contrast requirements stated to a named WCAG level (or equivalent) for the locked-vs-unlocked and disabled-vs-enabled visual differentiations, so a reviewer can verify rather than judge? [Measurability, Gap] — *decision 24: WCAG AA on accent tokens (encoded in `styles.css:16`); disabled UI under 1.4.3 incidental exception.*
- [x] CHK024 Is screen-reader announcement behaviour specified for asynchronous state changes (token allocated, refund processed, previously-locked skill becomes unlocked)? [Coverage, Gap] — *decision 25: same-button label change IS the announcement; no `aria-live` to avoid SR spam.*

## Edge Cases & Ambiguities

- [x] CHK025 Is the boundary-affordability case (`spiritStones === price` exactly) defined unambiguously — is the Allocate button enabled (current `gte` behaviour) and is that the binding design decision? [Edge Case, Spec §FR-005] — *decisions 11 + 26: `gte` is binding; equal-price is enabled.*
- [x] CHK026 Does `design-notes.md` explicitly mark any substantial visual redesign suggested by `/frontend-design` as "deferred to 012" rather than silently expanding scope, per the spec's edge-case clause and [Research §R4](../research.md)? [Coverage, Spec Edge Cases] — *decision 27 marks both surfaced redesigns (preview tag, spirit-stone glyph component) as `deferred to 012`.*

## Traceability & Decision Tagging

- [x] CHK027 Is every binding decision in `design-notes.md` tagged with exactly one of `applied`, `no change required`, or `deferred to 012`, per [Research §R4](../research.md)? [Traceability, Spec §SC-003] — *"Decision count summary" confirms 2 applied + 23 no-change-required + 2 deferred = 27/27 tagged.*
- [x] CHK028 Does each `applied` decision carry a one-line reference to the specific file + symbol (component name, class, or element) it modifies, so a reviewer can map decision → diff per FR-005? [Traceability, Spec §FR-005, Spec §SC-003] — *decisions 6 and 22 carry `→ file:symbol` placeholders; T014 finalises the symbol after T011 lands.*
- [x] CHK029 Does each `no change required` decision carry a one-line reason explaining *why* the current code already satisfies it (so SC-003's "100% coverage by reviewer reading both" is satisfiable)? [Completeness, Spec §SC-003] — *each of decisions 1–5, 7–21, 23–26 includes the satisfying-evidence sentence.*
- [x] CHK030 Does each `deferred to 012` decision carry a one-line summary that is specific enough to seed the follow-up spec without re-running `/frontend-design`? [Completeness, Spec Edge Cases] — *decision 27 supplies two scoped summaries (preview tag scope, glyph component scope).*
- [x] CHK031 Is `design-notes.md` structured as a single document covering all three components together — matching the [Research §R4](../research.md) "one invocation, three components" decision — rather than split into per-component sections that risk drift? [Consistency, Research §R4] — *organized by concern (hierarchy / typography / states / locked / feedback / layout / accessibility / edge cases), not per component; explicit cross-component decisions (3, 17, 19) tie the surfaces together.*
- [x] CHK032 Does `design-notes.md` cite the exact `/frontend-design` invocation evidence (date, agent, surface scope) so the gate-7/gate-8 row in `roadmap.md` (US3) can point at it as audit evidence? [Traceability, Spec §FR-007, Spec §SC-005] — *"Session metadata" block at the top: date 2026-06-21, agent identifier, surface scope, invocation receipt.*

## Notes

- Check items off as completed: `[x]`.
- A failing item means `design-notes.md` needs another pass *before* component code is
  touched — Principle XII forbids implementation ahead of the gate.
- Items prefixed `[Gap]` flag absent requirements; items prefixed `[Ambiguity]` flag
  present-but-unmeasurable requirements; items prefixed `[Consistency]` flag cross-component
  alignment that must be deliberate, not accidental.
- Scope is intentionally reviewer-level (~30 items). A deeper audit (animation timing,
  motion-reduced fallbacks, exhaustive viewport matrix) is explicitly out of scope and
  belongs in a follow-up `012-…` spec per the parent spec's edge-case clause.
- Out of scope for this checklist: the implementation itself, the `/ponytail-debt`
  outcomes (covered by US1 / Gate 7), and the roadmap/vault evidence rows (covered by US3).
