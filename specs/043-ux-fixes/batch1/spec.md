# Feature Specification: UX Fixes Batch 1 — Accessibility Hard Gates

**Feature Branch**: `HOT5/043-ux-fixes`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "043 UX fixes batch 1 — fix the accessibility hard-gate findings from the 042 UX audit: F-01 (closed settings overlay is fully tabbable), F-02 (no Escape-to-close, no focus trap, no autofocus in overlay/dialogs), F-03 (muted text token fails contrast on every screen), F-04 (undiscovered-ore tiles carry aria-label on role-less spans). Real src/ code fixes, minimal contained diffs; keep-as-is design elements untouched. Master grouping in fix-plan.md; batches 2–4 get their own SDD cycles."

## Problem Statement

The 042 UX audit (`docs/ux-audit/report.md`) returned a **Fail** verdict from its hard gates, with no Critical findings — the fail comes entirely from the accessibility layer this batch fixes:

1. **Phantom tab stops (F-01)**: with the settings overlay closed, 6 of 25 Tab stops land on invisible overlay controls (size-preset radios, menu buttons, close button). Keyboard users tab into a void; the `aria-hidden` container still receives focus.
2. **Broken modal keyboard contract (F-02)**: `role="dialog" aria-modal="true"` overlays ignore Escape, leak focus to background content after 4 Tabs, and never move focus inside on open.
3. **App-wide contrast failure (F-03)**: the muted text token `--mut2: #6b7385` measures 3.59:1 on panel backgrounds — below the 4.5:1 WCAG AA requirement for 10px labels — producing 57 axe Serious nodes across all 7 screens (wallet chip labels, panel eyebrows, card meta, header labels).
4. **Screen-reader-invisible tiles (F-04)**: 49 undiscovered-ore tiles carry `aria-label` on generic spans, where most assistive technology ignores it (axe Serious `aria-prohibited-attr` ×49).

All four are contained, low-effort fixes. The owner likes the current design — every keep-as-is element listed in the audit report MUST NOT be touched; fixes are minimal diffs in the same visual language.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read every label in dim light (Priority: P1)

As a player idling the mining loop in a dim room, I want all secondary text (wallet labels, panel eyebrows, card meta lines) to be readable, so I never squint at near-invisible 10px labels.

**Why this priority**: One token change clears all 57 axe Serious contrast violations app-wide — the highest impact/effort ratio in the audit, and the primary cause of the hard-gate Fail.

**Independent Test**: Run the audit's contrast probe (axe-core color-contrast) on any screen; delivering just this story already clears every contrast violation and makes every label legible.

**Acceptance Scenarios**:

1. **Given** any screen renders, **When** the muted/secondary text color is measured against its panel and page backgrounds, **Then** the contrast ratio is at least 4.5:1 (WCAG AA) on every node the audit flagged (wallet chip labels, eyebrows, card meta, header labels, vein sub-labels).
2. **Given** the fix is applied, **When** axe-core runs on all 7 screens, **Then** zero `color-contrast` Serious violations remain (audit baseline: mine ×16, equipment ×15, research ×9, market ×6, furnace ×6, shop ×3, inventory ×2).
3. **Given** the muted token is lightened, **When** both muted text levels are compared side by side, **Then** the visual hierarchy between the two levels is preserved (the lighter token stays below the existing secondary token in lightness) and the palette family is unchanged — same grey family, one step lighter, no restyle.

---

### User Story 2 - Keyboard access without a void (Priority: P1)

As a keyboard-only player, I want Tab to visit only visible, live controls, and the settings overlay/dialogs to behave like real modals (focus moves in, Escape closes, Tab stays inside), so I never tab into hidden content or get trapped behind a fake dialog.

**Why this priority**: The audit's focus-trap and hidden-overlay probes are the other half of the hard-gate Fail; the keyboard is the tool a power user reaches for first, and the current overlay breaks its most basic contract.

**Independent Test**: Replay the audit's 25-stop Tab walk and Escape/focus-trap probes against the live app; delivering just this story already removes all phantom tab stops and restores the modal keyboard contract.

**Acceptance Scenarios**:

1. **Given** the settings overlay is closed, **When** Tab is pressed repeatedly from the page body (25 stops, as audited), **Then** zero focused elements belong to the overlay (`ui-size-option__input`, `settings-menu__item` ×4, `settings-menu__close` — audit baseline: 6 `::HIDDEN-OVERLAY` stops).
2. **Given** the settings overlay is open, **When** Escape is pressed, **Then** the overlay closes (audit baseline: `closed=false`).
3. **Given** a dialog is stacked over the open settings overlay, **When** Escape is pressed, **Then** only the topmost layer closes; the layer beneath stays open.
4. **Given** the overlay or a dialog opens, **When** it renders, **Then** focus moves to a control inside it (not left on the gear button outside).
5. **Given** the overlay is open, **When** Tab is pressed 4+ times, **Then** focus never lands outside the open layer (audit baseline: 4 `::OUTSIDE-DIALOG` stops).
6. **Given** the overlay was opened and closed via Escape or the Close button, **When** it closes, **Then** focus returns to the gear button (the existing close-button idiom), and backdrop-click closing keeps working (audited positive).
7. **Given** the app runs with `prefers-reduced-motion`, **When** the overlay closes, **Then** the hidden state is still applied (no reliance on animation finishing) and the fade-out is not visually clipped.

---

### User Story 3 - Undiscovered ore tiles are announced (Priority: P2)

As a screen-reader user browsing Inventory, I want each undiscovered-ore tile to carry a name assistive technology actually reads, so the collection strip is not 49 silent placeholders.

**Why this priority**: Trivial one-attribute fix clearing 49 axe Serious nodes; lower blast radius than the shell-level stories, so it ships last within the batch.

**Independent Test**: Run axe-core on Inventory with fewer than 49 ore types discovered; delivering just this story already clears the `aria-prohibited-attr` violations.

**Acceptance Scenarios**:

1. **Given** a fresh inventory holds fewer than 49 ore types, **When** the undiscovered strip renders, **Then** axe-core reports zero `aria-prohibited-attr` Serious violations (audit baseline: ×49).
2. **Given** the same screen, **When** each undiscovered tile is inspected for its accessible name, **Then** the tile exposes the "Undiscovered ore" name to assistive technology through a permitted mechanism (the tile's visual appearance is unchanged).
3. **Given** all 49 ore types are discovered, **When** Inventory renders, **Then** the undiscovered strip behavior is unchanged (no regression to discovered tiles).

---

### Edge Cases

- **Reduced motion**: hidden-state must not depend on a transition completing; under `prefers-reduced-motion` the overlay is still non-tabbable when closed (audited positive: animations drop to ~0 under reduced motion — the fix must keep that property).
- **Stacked dialogs**: the app already supports a dialog over the open settings overlay (audited positive) — Escape/focus handling must close the topmost layer only, never both at once.
- **Focus restore**: the Close button already restores gear focus (audited idiom) — Escape-close and trap behavior must reuse it, not fork a second pattern.
- **Tooltip keyboard reveal**: tooltips appear on keyboard `:focus-visible` (audited positive) — the visibility/tab-stop changes must not alter tooltip reachability on visible controls.
- **Contrast on every background**: the muted token is used on panel (`#181c25`), raised-panel (`#1e232e`), and page backgrounds — the fix must clear 4.5:1 on all three, not just one.
- **Rarity-tinted contexts**: flagged contrast nodes include rarity-tinted card meta (uncommon/rare/epic/legendary/mythic ladder cards) — the token fix must clear those too, without touching rarity colors.
- **Open overlay mid-fix**: no persistence or save-schema surface is involved — settings/dialog state stays transient (audited as by-design).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The closed settings overlay MUST NOT contribute any focusable element to the keyboard tab order (zero phantom tab stops; audit baseline: 6 of 25).
- **FR-002**: Pressing Escape MUST close the topmost open layer — an open dialog closes first; with only the settings overlay open, it closes; with nothing open, Escape does nothing.
- **FR-003**: When the settings overlay or a dialog opens, focus MUST move inside the layer; while a layer is open, Tab cycling MUST NOT move focus to background content (focus containment), and closing the layer MUST return focus to the gear button using the existing close-button idiom.
- **FR-004**: The muted secondary text token MUST meet WCAG AA (≥ 4.5:1) against the panel, raised-panel, and page backgrounds it is used on, clearing all 57 flagged `color-contrast` nodes; the token stays in the same grey family (one step lighter) and the hierarchy vs. the existing secondary token is preserved.
- **FR-005**: Undiscovered-ore tiles MUST expose their "Undiscovered ore" accessible name through a mechanism axe-core accepts (zero `aria-prohibited-attr` violations); tile visuals are unchanged.
- **FR-006**: The overlay close behavior under `prefers-reduced-motion` MUST remain correct: closed state applies without waiting for any animation, and the fade-out is not clipped.
- **FR-007**: Keep-as-is elements MUST NOT be touched (audit report §Keep-as-is): visual identity/palette family, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled-state copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, focus-visible outlines, reduced-motion support, admin panel, performance profile.
- **FR-008**: The changes are presentation/behavior-only: no engine, economy, save-schema, or gameplay-value changes; no new screens, dialogs, or dependencies.
- **FR-009**: The implementation MUST pass the `/frontend-design` skill gate (Constitution Principle XII) before UI code is written, since it touches CSS/components, and MUST follow the ponytail minimalism ladder (Principle X) — each finding has a documented smallest patch in the audit report.

### Verification Approach *(owner-mandated: programmatic, no screenshots)*

Each acceptance scenario is verified against the live dev server (`http://localhost:5173/`, WMI-detached `npm run dev`) with Playwright probes that mirror the audit's own evidence (`docs/ux-audit/evidence/audit-b.json`):

- **axe-core** (CDN v4.10.2, as audited) on all 7 screens + both dialogs → expect 0 Serious violations (baseline: 57 contrast + 49 aria-prohibited nodes).
- **Keyboard walk**: 25 Tab stops from page body → expect 0 `::HIDDEN-OVERLAY` entries; focus-trap probe (4 Tabs inside open overlay) → expect 0 `::OUTSIDE-DIALOG` entries.
- **Escape probe**: open overlay → Escape → expect closed; stacked dialog → Escape → expect only topmost closed.
- **Focus probe**: after open, expect focus inside the layer; after close, expect gear button focused.
- **Computed-style contrast probe**: sample flagged nodes (`.wallet-chip__label`, `.eyebrow`, `.eq-ladder-card__meta`, `.vein-channel__sub`, header labels) → expect ratio ≥ 4.5:1 against resolved backgrounds.
- **Reduced-motion probe**: `prefers-reduced-motion` emulation → closed overlay still non-tabbable, animations still ~0.
- Screenshots are last resort only: max two, via sub-agent, text verdict (owner rule). No local test runs (CI only); these probes are the verification.

### Key Entities

- **Muted text token (`--mut2`)**: the design-system color for secondary 10px labels; used in ~19 rules across all screens; the single point of change for FR-004.
- **Settings overlay**: the gear-triggered panel (`role`-less container with size presets and menu items) whose closed state must drop out of the tab order.
- **Dialogs**: export/import/reset confirm layers that can stack over the overlay; they share the Escape/focus contract.
- **Undiscovered-ore tile**: a generic placeholder in the Inventory collection strip, one per undiscovered ore type (up to 49).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: axe-core on all 7 screens reports **0 Serious violations** (baseline 106 nodes: 57 contrast + 49 aria-prohibited); Critical stays 0.
- **SC-002**: The 25-stop keyboard walk reports **0 hidden-overlay tab stops** (baseline 6).
- **SC-003**: Escape closes the settings overlay (baseline: does not) and the focus-trap probe reports **0 outside-dialog stops** over 4 Tabs (baseline 4); focus enters the layer on open and returns to the gear on close.
- **SC-004**: Computed contrast of every previously-flagged muted-text node measures **≥ 4.5:1** on panel, raised-panel, and page backgrounds.
- **SC-005**: Regression guard — keep-as-is behaviors verified unchanged programmatically: backdrop-click close, tooltip keyboard reveal (opacity=1 on focus), reduced-motion animation duration ~0, export select-on-focus, UI-size scale presets.
- **SC-006**: No console errors or new warnings introduced; performance thresholds stay green (LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms — audit baseline 0.30s / 0.0005 / 32ms).
- **SC-007**: The audit's hard-gate verdict for this batch flips from Fail to pass: 0 axe Serious nodes app-wide and no focusable hidden-overlay controls.

## Assumptions

- **Smallest-patch guidance is authoritative**: the audit report documents a smallest patch per finding (token value `#828a9c` verified at 4.92:1/4.54:1/5.61:1; `visibility: hidden` + transition on the overlay; one `useEffect` for Escape/trap/autofocus; one `role` attribute on tiles). The plan step may refine mechanics, but the outcomes in FR-001…FR-006 are fixed.
- **Focus containment depth**: a simple in-layer Tab cycle (wrap within the open layer) satisfies FR-003; a full focus-management library is out of scope (ponytail ladder: native `inert`/`visibility` + one effect covers it).
- **Autofocus target**: "first control inside the layer" — for the settings overlay this may be the Close button or first menu item; exact choice is a plan-step decision within the existing idiom.
- **Tile naming mechanism**: `role="img"` on the existing span (audit's smallest patch) or equivalent permitted mechanism — either satisfies FR-005; visuals unchanged.
- **Token-only contrast fix**: no per-rule color overrides; the single `--mut2` value change is the intended blast radius (audit verified it clears every violation and preserves hierarchy).
- **Environment**: fixes verified against the dev server with Playwright; npm only; no local test runs (CI only); no PR without owner approval.
- **Scope boundary**: findings F-05…F-11, F-13, F-14, F-15 are NOT in this batch — they belong to batches 2–4 per `fix-plan.md` and get their own SDD cycles.