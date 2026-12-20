# Contract: UI Accessibility Behavior (Batch 1)

**Date**: 2026-12-20 · This is the behavioral contract the four fixes must
satisfy, expressed as observable UI behavior (the app has no external API;
the "interface" is what keyboard/screen-reader users and axe-core observe).
Each clause maps to a spec FR/SC and to the audit evidence baseline it flips.
Probes in [quickstart.md](../quickstart.md) verify every clause.

## C1. Tab-order contract (F-01 → FR-001, SC-002)

1. With the settings overlay **closed**, a Tab walk from the page body
   (25 stops, as audited) focuses **zero** elements inside
   `.settings-overlay` (`ui-size-option__input`, `settings-menu__item` ×4+,
   `settings-menu__close`). Baseline: 6 `::HIDDEN-OVERLAY` stops
   (`audit-b.json → evidence.tabOrder`).
2. The closed overlay contributes nothing to the accessibility tree
   (`aria-hidden` + `visibility: hidden` agree).
3. Tooltips on **visible** controls keep keyboard `:focus-visible` reveal
   (opacity 1 on focus) — baseline `evidence.tooltipKeyboard.opacity = "1"`
   must not change (FR-007 keep-as-is).

## C2. Modal keyboard contract (F-02 → FR-002, FR-003, SC-003)

Let *L* be the topmost open layer (dialog over settings overlay when both
open; settings overlay alone otherwise).

1. **Escape closes L only.** With only the overlay open → Escape closes it
   (baseline `evidence.escapeClosesSettings.closed = false` must flip to
   `true`). With a dialog stacked → Escape closes the dialog; the overlay
   beneath stays open. With nothing open → Escape is a no-op.
2. **Focus enters L on open.** After the overlay opens, `document.activeElement`
   is a control inside the overlay (not the gear button). After a dialog
   opens, focus is inside the dialog (export/import: the textarea; confirm:
   the Cancel button).
3. **Tab containment.** From inside L, Tab/Shift+Tab cycling never focuses
   background content. Baseline: 4 × `::OUTSIDE-DIALOG` over 4 Tabs
   (`evidence.focusTrap`) must become 0 over the same walk.
4. **Focus restore on close.** Closing the overlay (Escape or Close button)
   returns focus to the gear button. Closing a stacked dialog returns focus
   to the settings-menu control that was focused before the dialog opened;
   the overlay stays open.
5. **Backdrop-click close keeps working** (baseline
   `evidence.backdropClickCloses = true`; FR-007).
6. **Reduced motion** (`prefers-reduced-motion: reduce`): the closed overlay
   is still non-tabbable (hidden state must not wait on any animation), and
   transition durations stay ~0 (baseline: global 0.001ms rule, FR-006).

## C3. Contrast contract (F-03 → FR-004, SC-004)

1. Every node whose text color resolves to `--mut2` measures **≥ 4.5:1**
   against its resolved background, on all backgrounds the token appears on:
   panel `#181c25` (4.92:1), raised panel `#1e232e` (4.54:1), settings menu
   `#10131a` (5.37:1), page bg `#0b0d12` (5.61:1).
2. Sampled selectors must all pass: `.wallet-chip__label`, `.eyebrow`,
   `.eq-ladder-card__meta`, `.vein-channel__sub`, header labels — including
   rarity-tinted card contexts (uncommon/rare/epic/legendary/mythic ladder
   cards) without touching rarity colors.
3. axe-core `color-contrast` Serious violations = **0** on all 7 screens
   (baseline 57: mine ×16, equipment ×15, research ×9, market ×6, furnace ×6,
   shop ×3, inventory ×2 — `axeResults` in `audit-b.json`).
4. Hierarchy: `--mut` (`#8b93a4`) stays lighter than `--mut2`
   (`#828a9c`) on every background; palette family unchanged (FR-007).

## C4. Accessible-name contract (F-04 → FR-005, SC-001)

1. Each undiscovered-ore tile exposes the accessible name "Undiscovered ore"
   through a mechanism axe accepts: `role="img"` + existing `aria-label`.
2. axe-core `aria-prohibited-attr` Serious violations on Inventory = **0**
   (baseline ×49).
3. Tile visuals unchanged; discovered tiles and the strip behavior when all
   49 ores are discovered are unchanged (regression guard).

## C5. Global regression guards (FR-007, SC-005, SC-006)

Unchanged after the batch, verified programmatically:

- Keep-as-is behaviors: backdrop-click close, tooltip keyboard reveal,
  reduced-motion durations ~0, export select-on-focus, UI-size presets
  (functional behavior; the radio border shade follows the token one step
  lighter — C3.4 family rule), focus-visible outlines, pill nav, admin panel.
- Console: 0 errors, 0 new warnings; page errors 0; network 5xx/404: 0.
- Performance thresholds: LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
  (baseline 0.30s / 0.0005 / 32ms).
- Hard-gate verdict flip (SC-007): axe Serious app-wide = 0 nodes;
  hidden-overlay tab stops = 0.