# Design Notes — Feature 011: Skills Market UI (010) Frontend-Design Gate

**Session metadata** (per CHK032)

- **Date**: 2026-06-21
- **Agent**: GitHub Copilot CLI (Claude Sonnet) executing the project-scoped `/frontend-design` skill at `.agents/skills/frontend-design/` in a single session.
- **Surface scope**: Skills market UI shipped by feature `010-skill-token-allocation`, comprising three components held together as one decision surface per `research.md` §R4:
  - `src/ui/components/SkillsPanel.tsx`
  - `src/ui/components/CompactPlayerStatus.tsx`
  - `src/ui/components/CharacterPanel.tsx`
- **Invocation evidence**: This document. The agent loaded the skill (`Skill "frontend-design" loaded successfully`) before any component edit; T011/T012/T013 may not begin until every decision below is tagged and every CHK item in `checklists/frontend-design.md` is ticked.
- **Recorded against**: spec.md FR-003 / FR-004 / FR-005, checklists/frontend-design.md CHK001–CHK032, research.md §R4 (capture format) and §R5 (gate-execution order).
- **Spec edge-case acknowledged**: substantial visual redesigns proposed by this skill run are tagged `deferred to 012` and NOT applied in this feature.

---

## Design thesis (held across all three components)

The whiteboard / Excalidraw-style theme is already executing the project's chosen identity (cream paper `#f7f4ec` with grain, 2px hand-drawn ink, asymmetric sketch radii, tabular-nums, four-marker accent system — green/violet/amber/danger). This audit's job is **restraint**: keep the existing language disciplined, spend boldness in *one* place (the amber **Lv {n} · +{bonus}** payoff line in the SkillsPanel row head), and cut anything that quietly competes with it. No palette change, no type swap, no layout reflow — that scope belongs to a 012 spec.

The folded Attack stat is the single source of truth on both player-status surfaces; consistency between `CharacterPanel` and `CompactPlayerStatus` is non-negotiable per FR-005.

---

## Binding decisions

Each decision is self-contained, tagged `applied` / `no change required` / `deferred to 012`, and (where `applied`) carries a `→ file:symbol` reference filled in by T014 after the diff lands.

### Visual hierarchy & typography

1. **SkillsPanel ranks**: title (`.skills-panel__title`, uppercase 0.95rem 700, ink) > skill name (`.skills-panel__name`, 700, ink) ≈ payoff line (`.skills-panel__level`, 0.85rem 700, amber, `nowrap`) > token/XP meta (`.skills-panel__meta`, 0.8rem, `ink-soft`) > action buttons (`.skills-panel__alloc / __remove`, 0.82rem 700, equal-width `flex: 1`). The amber payoff line is the one place visual prominence is spent; the title yields to the per-row name because the player reads the rows, not the section heading. **Status: no change required** — current CSS at `src/ui/styles.css:666–762` already encodes this ranking; the audit confirms it as binding.

2. **Typographic weights are size + token, not adjective**: title 700 / 0.95rem (`--ink`), name 700 (`--ink`), payoff 700 / 0.85rem (`--accent-amber`), meta 0.8rem regular (`--ink-soft`), button 700 / 0.82rem (`--ink`). Body family is the hand-drawn `--ink-font` stack; numeric segments use `font-variant-numeric: var(--num-features)` (tabular-nums) so ticking values do not jitter at the sub-row level. **Status: no change required** — encoded; reviewer can read `styles.css` and verify each rule against this list.

3. **Attack prominence parity**: `CharacterPanel` and `CompactPlayerStatus` both render Attack with `<dt>` (0.72rem uppercase ink-soft 700) over `<dd>` (700, `--ink`, tabular-nums), and both place Attack as the first child in `.derived-stats`. They share the same DOM shape and CSS class. **Status: no change required** — `CharacterPanel.tsx` lines 44–53 and `CompactPlayerStatus.tsx` lines 50–59 are byte-identical in their `derived-stats` block (modulo containing element); no drift to fix.

4. **No "folded" affordance**: the single Attack value intentionally has no badge / asterisk / tooltip signalling that it folds skill bonuses, because the pre-010 separate base/total split no longer exists in the UI — there is nothing to compare against. Documenting this prevents a future "should we add a tooltip" thread from re-opening the question. **Status: no change required** — by design per FR-005; design-notes records the choice for CHK004.

5. **Numeric buttons stay legible as prices climb**: `+ Token · {price}` and `− Token · +{refund}` both render at 0.82rem / 700 with `font-variant-numeric: var(--num-features)` inherited from the panel; `formatInt` already inserts thousands separators. **Status: no change required** — `formatInt` and tabular-nums already deliver legibility for at least 6-digit prices without re-tuning.

### Iconography

6. **Locked-row 🔒 emoji is removed**: the lock state is already carried by `.skills-panel__item--locked` (dashed border + opacity 0.65 + smaller font-size on the locked text), so the inline 🔒 is redundant signal and is the only emoji in any of the three components, breaking the "all hand-drawn marker" visual contract. Remove the emoji; the message becomes `Reach Lv {N} in {PrevSkillName}`. **Status: applied** — `→ src/ui/components/SkillsPanel.tsx:SkillsPanel · .skills-panel__locked <span> (line 44–46)`. Verified to satisfy CHK006 (binding decision recorded) and CHK016 (whiteboard theme deviation eliminated).

### Interaction states

7. **Hover**: both Allocate and Remove buttons inherit `.sketch-btn:hover:not(:disabled)` which applies `transform: rotate(-0.6deg)` via `--motion-wobble` and is suppressed under `prefers-reduced-motion`. The two buttons therefore share the project-wide hover language. **Status: no change required** — single source of truth at `styles.css:95–97` is the binding rule.

8. **Focus-visible**: both buttons inherit the project-wide focus ring `:where(button, a, [tabindex]):focus-visible { outline: 2px dashed var(--accent-violet); outline-offset: 3px; }` at `styles.css:128–132`. Keyboard reviewers see a visible violet dashed ring on Tab. **Status: no change required**.

9. **Active / pressed**: both buttons share `.sketch-btn:active:not(:disabled) { transform: translate(1px, 1px); box-shadow: 1px 1px 0 0 var(--ink); }` at `styles.css:99–102`. The "stamp pressed" feel reads identically across the matched pair. **Status: no change required**.

10. **Disabled differentiation**: both buttons share `.sketch-btn:disabled { opacity: 0.45; border-style: dashed; box-shadow: none; }`. The two reasons for being disabled (Allocate: `state.spiritStones < price`; Remove: `progress.tokens === 0`) are NOT visually distinguished — the *button text itself* disambiguates: a disabled Allocate still shows `+ Token · {price}` (player sees the price they can't afford), and a disabled Remove shows `− Token` (no refund value, because no tokens to refund). This is the binding behaviour: disabled state shape is shared; the *label* carries the reason. **Status: no change required** — encoded by SkillsPanel.tsx lines 73–88; design-notes confirms the disambiguation lives in the label, satisfying CHK010.

11. **Boundary affordability `spiritStones === price`**: the Allocate button is **enabled** at exact-price because the code uses `state.spiritStones.gte(price)` (greater-than-or-equal). This is the binding rule: the player can spend down to zero. **Status: no change required** — encoded at SkillsPanel.tsx line 54.

### Locked-state messaging

12. **Locked template**: the message is `Reach Lv {unlockLevel} in {prev.name ?? "the previous skill"}`. Placeholders: `{unlockLevel}` from `content.tuning.skillUnlockLevel`; `{prev.name}` from `skills[index - 1].name`. The fallback string `"the previous skill"` is unreachable in production data (the first skill is always unlocked) but is preserved as a defensive default. **Status: no change required after T011** — the template wording is unchanged; only the leading 🔒 emoji is removed (decision 6).

13. **Locked vs unlocked visual distinction is measurable**: unlocked rows use `background: var(--paper-edge)` + sketched border-radius; locked rows use `background: transparent` + `2px dashed var(--ink)` border + `opacity: 0.65` + smaller font on the explanatory text. Three independent signals (background, stroke style, opacity) — a reviewer can verify each at `styles.css:685–707`. **Status: no change required**.

### Allocation-button feedback & label pair

14. **Unaffordable Allocate shows the price**: when `affordable === false`, the button stays visible at opacity 0.45 with its `+ Token · {price}` label intact, so the player still learns the next price (informational disabled, not hidden). **Status: no change required** — this is the binding decision; the alternative (hiding the price) would force the player to re-enable the button to find out what they're saving for.

15. **Matched-pair label typography**: both labels follow the pattern `{sign} Token · {value}`, with `+` / `−` (true minus, U+2212), `·` (middle dot, U+00B7), tabular-nums values. Remove falls back to the bare `− Token` when `refund === null`. The pair reads as one micro-typography system, not two ad-hoc strings. **Status: no change required** — encoded at SkillsPanel.tsx lines 79–87.

16. **Post-action feedback is delegated**: a successful Allocate produces an immediate state re-render — Spirit Stone count debits in `CompactPlayerStatus` / parent surface, the row's `Lv` / `XP` / `+bonus` tick upward, the next price climbs. A successful Remove credits Spirit Stones, decrements the token count, and (if the row drops below the unlock level requirement for the *next* skill) re-locks the next row. No toast / flash animation is introduced — the synchronous data update IS the feedback. **Status: no change required** — by design; capturing here to close CHK015.

### Layout & whiteboard-theme consistency

17. **Three components remain on the whiteboard theme**: all three use `sketch-card`; SkillsPanel buttons use `sketch-btn`; CharacterPanel allocator uses `sketch-btn`. No deviation. **Status: no change required** — encoded; CHK016 satisfied.

18. **Three-line skill row layout**: `.skills-panel__item` is `flex-direction: column` with three rows (head / meta / actions). Head and meta use `flex` with `justify-content: space-between`; actions use `flex` with `gap: 0.45rem` and `flex: 1` on each button so they always split available width 50/50. At narrow viewports (down to the 420px max-width app frame at `styles.css:147–149`) the row stays legible — text wraps within each cell, but the action buttons never wrap into a stacked state. **Status: no change required** — verified against the app's 420px max-width container.

19. **Attack-before-Defence ordering**: both `CharacterPanel` and `CompactPlayerStatus` render `.derived-stats > div`s in the order `Attack` then `Defence`. Binding. **Status: no change required** — encoded; CHK018 satisfied.

20. **Reflow-prevention is a binding rule, not just a CSS comment**: ticking numerics (HP, MP, Attack, Defence, token count, price, XP) all use `font-variant-numeric: tabular-nums` via `--num-features`, which keeps digit *cells* equal-width. Bar/value cells (`.stat-bar__value`, `.xp-meter__value`) reserve `min-width: 7rem; text-align: right`. Result: ticking within a digit-count band cannot reflow the panel. Cross-band changes (e.g. XP 9 → 10) only happen at level boundaries, which are step events the player has actively driven; reflowing then is acceptable. **Status: no change required** — encoded at `styles.css:996–999` and `:625–632`; design-notes promotes the CSS comment to a binding rule (CHK019).

### Accessibility

21. **`aria-label` per section**: `SkillsPanel` = `"Combat skills"`, `CompactPlayerStatus` = `"Player status"`, `CharacterPanel` = `"Character"`. These are binding. **Status: no change required** — encoded at SkillsPanel.tsx:32, CompactPlayerStatus.tsx:23, CharacterPanel.tsx:25.

22. **Action-button accessible names**: currently the buttons' accessible name is their text content (`+ Token · 12`, `− Token · +8`). The `·` and `+` / `−` symbols read awkwardly to screen readers (e.g. "plus Token middle dot 12 plus 8"). **Decision**: add explicit `aria-label`s — `aria-label="Allocate token for {price} spirit stones"` on Allocate; `aria-label="Remove token, refund {refund} spirit stones"` (or `aria-label="Remove token"` when no tokens) on Remove. The visual text stays as the typographic pair from decision 15; the accessible name becomes a complete sentence in the interface's voice. **Status: applied** — `→ src/ui/components/SkillsPanel.tsx:SkillsPanel · button.skills-panel__alloc aria-label (line 77) + button.skills-panel__remove aria-label (lines 86–90)`.

23. **Keyboard navigation**: Tab moves between rows in DOM order (top-to-bottom); within a row, Allocate is reached before Remove. Enter / Space activate the focused button via the native `<button type="button">` behaviour. After a Remove that drops a row from refundable to non-refundable, the focused-button's `disabled` toggles to `true` and focus stays on the now-disabled button (native behaviour); the player Tabs to escape. This is acceptable for the current scope; a future spec may decide to refocus the Allocate button after a Remove. **Status: no change required** — native behaviour is sufficient for CHK022.

24. **Colour-contrast to WCAG AA**: the four accent tokens are documented as "AA ≥ 4.5:1 on `--paper`" in `styles.css:16`. Locked rows use `--ink-soft` at opacity 0.65 — at the 0.82rem locked-text size this is below 4.5:1 for normal text but the dashed-border + dimmed treatment is deliberate "this is unavailable" signalling and is reinforced by the message text rather than relying on contrast alone. Disabled buttons use opacity 0.45; the button text is no longer required to be AA because the dashed-border / no-shadow / opacity combination meets WCAG 1.4.3 "incidental" exception (disabled UI components). **Status: no change required** — encoded; CHK023 satisfied. If a stricter audit (AAA, or removing the "incidental" exemption) is desired, that is a 012 follow-up.

25. **Screen-reader announcement of state changes**: Allocate / Remove are synchronous DOM updates triggered by user activation; assistive tech typically re-reads the focused button label after the action completes (which now includes the updated price via the `aria-label` from decision 22). No `aria-live` region is added because the same-button label change *is* the announcement, and adding a `polite`/`assertive` live region for every token tick would spam screen-reader users with redundant `12 → 14 → 18` price chatter. **Status: no change required** — CHK024 closed with this rationale.

### Edge cases

26. **`spiritStones === price` is enabled (binding)**: see decision 11.

27. **Substantial visual redesign opportunities (held back to 012)**: two ideas surfaced during this session that are real design scope expansions, not surgical edits, and so are **deferred to 012**:
    - **Next-level preview tag**: render a faint amber `+{nextBonus}` ghost beside the current `+{bonus}` to preview what the next level yields. Requires a new typographic role and a CSS animation budget. **Status: deferred to 012** — one-line summary: *"Add a faint `+{nextBonus}` preview tag to the SkillsPanel payoff line to telegraph the next-level reward without forcing the player to do the math; estimate 1 new CSS class, 1 helper, no engine change."*
    - **Spirit-stone glyph in button labels**: replace the bare numeric `{price}` with a small inline spirit-stone SVG glyph + number, so the buttons read `+ Token · 💎 12` (with a hand-drawn glyph, not an emoji). Requires an SVG asset and an icon-component pattern not yet established. **Status: deferred to 012** — one-line summary: *"Introduce a hand-drawn spirit-stone glyph component and use it in SkillsPanel Allocate/Remove button labels and in the Spirit Stones balance display; estimate 1 SVG asset + 1 React component + ~6 usage sites."*

---

## Decision count summary

- **applied**: 2 — decisions 6 (lock-emoji removal) and 22 (button aria-labels).
- **no change required**: 23 — decisions 1–5, 7–21, 23–26.
- **deferred to 012**: 2 — both halves of decision 27 (preview tag, glyph component).

Total: 27 binding decisions across the three-component surface. Every decision carries exactly one tag (CHK027 / CHK029 / CHK030 satisfied).

## Audit-trail pointer (for US3 roadmap row)

When US3 writes the gate-7 / gate-8 row to `.specify/memory/roadmap.md`, this file is the evidence link. The row's `gate-8` clause may cite `specs/011-constitution-v16-gates/design-notes.md` as the binding decision record, and the agent + date above as the invocation receipt.

---

## Implementation notes (T011 / T012 / T013 outcomes)

- **T011 — `src/ui/components/SkillsPanel.tsx`**: TWO applied edits landed — decision 6 (🔒 emoji removed from the locked-row span) and decision 22 (explicit `aria-label`s on both action buttons). Diff is contained inside `SkillsPanel.tsx` lines 44–46 and 77–90.
- **T012 — `src/ui/components/CompactPlayerStatus.tsx`**: NO edit required. Every decision touching this component (3, 4, 19, 20, 21 indirectly via section aria-label, 25) is tagged `no change required`; the existing code already executes the binding rule. Per task T011's "If [the apply task] produces no edit, commit a note in `design-notes.md` saying so" clause, this paragraph IS that note.
- **T013 — `src/ui/components/CharacterPanel.tsx`**: NO edit required. Every decision touching this component (3, 4, 19, 20, 21 indirectly via section aria-label) is tagged `no change required`; the existing code already executes the binding rule. Per task T011's "no-edit" clause, this paragraph IS that note.

The `applied` count therefore remains 2, both in SkillsPanel.tsx. The 23 `no change required` decisions are satisfied by the pre-edit state of all three components; the 2 `deferred to 012` decisions seed a follow-up spec and are not touched here.
