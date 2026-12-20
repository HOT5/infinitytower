# Phase 0 Research: UX Fixes Batch 1 — Accessibility Hard Gates

**Date**: 2026-12-20 · **Spec**: [spec.md](./spec.md) · All NEEDS CLARIFICATION
from the Technical Context resolved below. Every decision cites the audit
finding's smallest patch (`docs/ux-audit/report.md`) and was re-verified
against the current source and evidence (`docs/ux-audit/evidence/audit-b.json`).

## R1. F-01 — How do we drop the closed overlay out of the tab order?

**Decision**: CSS `visibility` — add `visibility: hidden` to `.settings-overlay`
(`styles.css:360-372`) and `visibility: visible` to `.settings-overlay--open`
(`:374-377`), and extend the existing transition to
`transition: opacity 0.2s ease, visibility 0.2s ease`.

**Rationale**:
- `visibility: hidden` removes an element **and its subtree** from the tab
  order and the accessibility tree natively (ladder rung 4 — platform feature,
  zero JS). It is the audit's documented smallest patch (report F-01).
- `visibility` is animatable as a discrete property with a special rule: if
  either endpoint is `visible`, the interpolated value is `visible` for the
  whole transition. Net effect: on open the overlay is immediately visible
  (opacity fades in); on close it stays visible during the 0.2s opacity
  fade-out and snaps to hidden at the end — the fade is not clipped
  (spec FR-006 / reduced-motion edge case).
- Reduced motion: the global rule (`styles.css:91-99`) forces
  `transition-duration: 0.001ms !important`, so the hidden state applies
  immediately — no reliance on animation finishing. FR-006 holds by
  construction.
- The closed overlay already carries `aria-hidden={!settingsOpen}`
  (`App.tsx:249`); `visibility: hidden` makes that honest (focus can no
  longer land inside an aria-hidden container — the audit's exact complaint).
- Blast radius check: no child rule re-declares `visibility`, and the dialog
  block renders its own `.settings-overlay.settings-overlay--open` element
  (`App.tsx:296`) which is always open — dialogs are unaffected.

**Alternatives considered**:
- `inert` attribute on the closed overlay (React 18 needs
  `inert=""`/ref workaround; JS-side state coupling for a pure-CSS problem —
  rung 4 beats rung 6). Also `inert` alone would not fix the aria-hidden +
  focus interaction as cleanly as visibility.
- `display: none` — kills the opacity fade entirely (transition doesn't run
  from `display: none` without `@starting-style`/`transition-behavior`, both
  newer-platform features; unnecessary complexity vs. a two-line CSS change).
- `tabindex="-1"` on every overlay control — 6 attributes across JSX, and it
  does not remove the elements from the a11y tree; worse on every axis.

**Verification mapping**: audit's 25-stop Tab walk (`audit-b.json →
evidence.tabOrder`, 6 `::HIDDEN-OVERLAY` stops) re-run post-fix → expect 0.

## R2. F-02 — Escape-to-close + focus trap + autofocus: mechanism and shape

**Decision**: one `useEffect` in `App.tsx` keyed on `[settingsOpen, dialog]`,
attaching a `keydown` listener to `document` while any layer is open. The
effect picks the **topmost** layer (dialog if open, else settings overlay) via
two new refs and implements:

1. **Escape → close topmost only**: `if (dialog) setDialog(null); else
   setSettingsOpen(false)`. Satisfies FR-002 and spec scenario 3 (stacked
   dialogs close one layer).
2. **Tab containment (wrap)**: collect enabled focusables inside the topmost
   layer (`button:not([disabled]), input:not([disabled]), textarea, select`);
   on Tab at the last element wrap to the first, on Shift+Tab at the first
   wrap to the last, `preventDefault()` only at the wrap points — natural
   order otherwise. Satisfies FR-003 containment and the audit's
   `::OUTSIDE-DIALOG` baseline (4 stops).
3. **Autofocus on open**: capture `document.activeElement` as `prev`, then
   focus the layer's first focusable — **but only if `prev` is outside the
   layer** (`!layerEl.contains(document.activeElement)` guard). The guard is
   what makes stacked-dialog close graceful: when the dialog closes, cleanup
   restores `prev` (a settings-menu button, inside the settings layer), the
   effect re-runs for the still-open settings layer, sees focus already
   inside, and does not steal it back to the first radio.
4. **Focus restore on close**: effect cleanup calls `prev?.focus?.()` when
   `prev` is still connected. For the settings layer `prev` is the gear
   button (opened by gear click) — this reproduces the existing Close-button
   idiom (`App.tsx:291`: `gearRef.current?.focus()`) for Escape-close without
   forking a second pattern (spec edge case "Focus restore"). Line 291 stays
   untouched — minimal diff, same result.

**Autofocus target per layer** (spec Assumption: "first control inside the
layer … exact choice is a plan-step decision within the existing idiom"):
- Settings overlay → first focusable = the first UI-size radio. Natural walk
  order into the menu; the radio group is the first control in DOM order.
- Export / Import dialogs → first focusable = the `textarea`. For export this
  also fires the audited select-on-focus positive (code selected, ready to
  copy); for import it is the paste target.
- Confirm dialog → **Cancel** button (`.settings-menu__close`), NOT the first
  focusable ("Yes, reset"). Rationale: autofocus on a destructive action
  invites accidental Enter activation; the confirm dialog is the one layer
  where "first control" is unsafe. One conditional in the effect.

**Listener placement**: `document`, not per-layer elements. The dialog renders
as a **sibling** of the settings overlay (`App.tsx:294-328`), so a
per-layer listener would miss events depending on where focus sits; a single
document-level listener with topmost-first logic is fewer lines and makes the
"Escape closes topmost only" rule explicit. No stopPropagation needed — one
listener, one decision per keypress.

**Ponytail ladder check**: rung 4 (native DOM `keydown`, native focus, React's
existing `useEffect`/`useRef` — all already imported in `App.tsx:1`). No
focus-trap library (rung 5 would be "already-installed dep" — none exists, and
adding one for ~25 lines violates the ladder). Estimated diff: ~25 lines,
single file.

**Alternatives considered**:
- `<dialog>` element + `showModal()` — native Escape/trap/inert-background for
  free, BUT requires restructuring both overlay blocks, `::backdrop` replaces
  the custom `rgba(6,8,12,0.82)` background and the flex-end positioning
  (`.settings-overlay` CSS) — a restyle of a keep-as-is visual element.
  Rejected: FR-007 outranks the native-feature win.
- `inert` on `.app-shell` while a layer is open + manual Escape — covers
  containment but not autofocus/wrap; still needs the same effect, plus
  React 18 attribute quirks. More code, same outcome.
- Per-layer refs with listeners on the overlay elements — see above; sibling
  DOM structure makes document-level simpler.

**Interaction with F-01**: the two fixes compose. F-01 makes the closed
overlay non-tabbable (CSS); F-02 makes the open overlay/modal behave correctly
(JS). Neither depends on the other's implementation; both are needed for
SC-002/SC-003.

**Verification mapping**: `audit-b.json → evidence.escapeClosesSettings`
(baseline `closed=false`) → expect `closed=true`; `evidence.focusTrap`
(4 × `::OUTSIDE-DIALOG`) → expect 0; `evidence.backdropClickCloses` (true)
and `evidence.stackedDialogs` (true) are keep-as-is regression guards
(SC-005).

## R3. F-03 — Verify the `--mut2` candidate and blast radius

**Decision**: `--mut2: #6b7385 → #828a9c` (`styles.css:26`). The audit's
candidate, re-verified here with an independent WCAG 2.x relative-luminance
computation (node script, sRGB linearization + (L1+0.05)/(L2+0.05)):

| Background | Token | Current `#6b7385` | Candidate `#828a9c` | `--mut #8b93a4` (ref) |
|------------|-------|-------------------|---------------------|------------------------|
| Panel `#181c25` | `.panel-face` etc. | 3.59:1 ✗ | **4.92:1 ✓** | 5.53:1 |
| Raised panel `#1e232e` | `.panel-face--raised` etc. | 3.31:1 ✗ | **4.54:1 ✓** | 5.10:1 |
| Settings menu `#10131a` | overlay menu text | 3.91:1 ✗ | **5.37:1 ✓** | 6.02:1 |
| Page bg `#0b0d12` | top-bar / chips | — | **5.61:1 ✓** | 6.30:1 |

- All four backgrounds clear 4.5:1 (WCAG AA for normal text; the flagged
  nodes are 10px labels = normal text, no large-text exemption needed).
- **Hierarchy preserved** (FR-004 / spec US1 scenario 3): `--mut` is lighter
  than `--mut2` on every background (checked programmatically: true for all
  four). Same grey family, one step lighter — no restyle.
- **Single point of change**: `grep -rn 6b7385 src/ tests/` hits only
  `styles.css:26` — no hardcoded copies anywhere (tests included).
- **Non-text use noted**: `--mut2` also colors one border — the UI-size radio
  circle (`styles.css:636`, `border: 2px solid var(--mut2)`). Border color is
  not an axe text-contrast rule; the change keeps the same family, so the
  visual delta is one step lighter grey on a 16px circle. Acceptable within
  "token-only fix" (spec Assumption); the UI-size presets stay keep-as-is
  functionally (FR-007 lists the presets' behavior, not their border shade).
- Rarity-tinted contexts (spec edge case): flagged nodes include
  rarity-tinted card meta (`.eq-ladder-card__meta` etc.); those cards tint
  *borders/accents*, their meta text still resolves to `--mut2` on panel
  backgrounds — the token fix covers them without touching rarity colors.

**Alternatives considered**:
- Per-rule overrides instead of the token — 19+ rules touched, drift risk,
  violates "token-only blast radius" assumption. Rejected.
- A different hue (e.g. warmer grey) — spec requires the same grey family;
  `#828a9c` is the audit-verified in-family candidate. No reason to explore.
- Darker-on-light inversion — not applicable; app is dark-only.

**Verification mapping**: axe-core rerun on all 7 screens → 0
`color-contrast` Serious (baseline 57: mine ×16, equipment ×15, research ×9,
market ×6, furnace ×6, shop ×3, inventory ×2); computed-style probe on
`.wallet-chip__label`, `.eyebrow`, `.eq-ladder-card__meta`, `.vein-channel__sub`,
header labels → ratio ≥ 4.5:1 against resolved backgrounds (SC-004).

## R4. F-04 — Which mechanism makes the tile name AT-readable?

**Decision**: add `role="img"` to the undiscovered-tile span
(`Inventory.tsx:232`), keeping its existing `aria-label="Undiscovered ore"`.

**Rationale**:
- axe's `aria-prohibited-attr` fires because `aria-label` on a generic
  (`role-less`) span is ignored by most AT. `role="img"` makes the label a
  permitted attribute — the tile is announced as "Undiscovered ore, image".
- One attribute; `role` does not affect rendering (visuals unchanged —
  FR-005 / spec US3 scenario 2).
- The section already carries `aria-label="Undiscovered ores"`
  (`Inventory.tsx:225`) and a visible hint line naming the count — the tile
  role completes the picture without new copy.
- Discovered tiles are untouched (spec US3 scenario 3 regression guard): the
  change is inside the `undiscovered.length > 0` strip only.

**Alternatives considered**:
- Visually-hidden text per tile — more DOM, same result; the audit lists it
  as the fallback, `role="img"` as the smallest patch. Rejected (longer diff).
- `role="listitem"`/`role="button"` — wrong semantics (tiles are non-interactive
  placeholders, not list structure or controls) and `button` would add tab
  stops, fighting F-01's goal.
- Dropping `aria-label` entirely — removes the name instead of fixing it;
  spec requires the name to be exposed.

**Verification mapping**: axe-core on Inventory (fresh save, <49 ore types) →
0 `aria-prohibited-attr` Serious (baseline ×49); accessible-name probe on one
tile → "Undiscovered ore" exposed.

## R5. Verification tooling — how do the probes run?

**Decision**: Playwright scripts against the WMI-detached dev server
(`cmd /c npm run dev`, cwd = workspace, log `%TEMP%\it-dev.log`,
`http://localhost:5173/`), mirroring the audit's own Script B probes;
axe-core loaded from CDN v4.10.2 exactly as audited. No repo dependency added
(probe scripts live outside `src/`, run once during the implement step; the
audit itself was the precedent).

**Rationale**: owner rules — programmatic checks first, no screenshots
(last resort: max two, sub-agent, text verdict); no local test runs (CI
only); dev server only WMI-detached. The audit evidence JSONs give exact
baselines (tabOrder array, escapeClosesSettings, focusTrap, axeResults per
screen) so each probe is a before/after flip of a recorded value.

**Alternatives considered**: adding Playwright/axe to devDependencies — rung 5
of the ladder says no new dep for what the audit's CDN approach already
proves works. Unit-testing the effect with Vitest — the effect is DOM-event
glue, not pure logic; the constitution's test mandate covers engine/economy,
and owner policy is CI-only with Playwright probes as the verification for UI
work. Rejected both.

## R6. Open questions resolved

- **Autofocus target** (spec Assumption left it open): resolved in R2 —
  first focusable per layer, Cancel button for the confirm dialog.
- **Tile mechanism** (spec Assumption: `role="img"` "or equivalent"):
  resolved in R4 — `role="img"`, the audit's smallest patch.
- **Token value** (spec Assumption: `#828a9c`): re-verified independently in
  R3 — confirmed, including the two backgrounds the audit did not tabulate
  (settings menu `#10131a` = 5.37:1 ✓, page bg `#0b0d12` = 5.61:1 ✓).
- **Focus containment depth** (spec Assumption): simple in-layer wrap chosen
  in R2; no library.

No NEEDS CLARIFICATION remains.