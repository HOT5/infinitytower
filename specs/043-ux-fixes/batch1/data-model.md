# Phase 1 Data Model: UX Fixes Batch 1 — Accessibility Hard Gates

**Date**: 2026-12-20 · This batch touches **no persisted state**: no engine,
store, save-schema, or content changes (FR-008). The "entities" below are the
UI-side constructs the fixes operate on, their fields, and their (transient)
state transitions.

## E1. Settings overlay layer

Existing transient state in `App.tsx` — unchanged shape, new keyboard
behavior attached.

| Field | Type | Where | Notes |
|-------|------|-------|-------|
| `settingsOpen` | `boolean` | `App.tsx:46` (`useState`) | Transient; not persisted (audited by-design). Drives `--open` class + `aria-hidden`. |
| `gearRef` | `React.RefObject<HTMLButtonElement>` | `App.tsx:57` | Focus-restore target when the settings layer closes (existing idiom, `App.tsx:291`). |
| overlay element | `.settings-overlay` div | `App.tsx:244-251` | `role="dialog"`, `aria-modal="true"`, `aria-label="Settings"`, `aria-hidden={!settingsOpen}`. Gains a ref (F-02) — ref is the only new JSX surface. |

**State transitions (F-01/F-02)** — no new states; the existing open/closed
toggle gains keyboard contract:

```
closed ──gear click / Enter──▶ open          (focus moves inside layer)
open   ──Escape / Close btn / backdrop click──▶ closed   (focus returns to gear)
closed: no focusable descendants contribute to tab order (F-01: visibility:hidden)
open:   Tab wraps within layer (F-02); Escape closes (F-02)
```

## E2. Dialog layer (stackable over E1)

| Field | Type | Where | Notes |
|-------|------|-------|-------|
| `dialog` | `GameDialog` (`confirm` \| `export` \| `import` \| `null`) | `App.tsx:53` | Existing union — unchanged. |
| `importRef` | `React.RefObject<HTMLTextAreaElement>` | `App.tsx:58` | Import paste target; untouched. |
| dialog element | second `.settings-overlay.settings-overlay--open` div | `App.tsx:294-328` | Always-open variant; sibling of E1's element. Gains a ref (F-02). |

**Stacking rule (F-02)**: when both E1 and E2 are open, E2 is topmost —
Escape closes E2 only; Tab wraps within E2 only. On E2 close, focus returns
to the element that was focused before E2 opened (a settings-menu control);
E1 stays open. On E1 close (after E2 already closed), focus returns to gear.

## E3. Focusable-control contract (F-02, internal to the effect)

Not a stored entity — the effect computes it per keypress:

| Concept | Definition |
|---------|------------|
| Focusable set | Within the topmost open layer: `button:not([disabled]), input:not([disabled]), textarea, select` in DOM order. |
| Topmost layer | `dialog ? E2 element : settingsOpen ? E1 element : none`. |
| `prev` (focus-restore target) | `document.activeElement` captured at effect run, when any layer is open. |
| Autofocus target | First focusable of the layer — except the `confirm` dialog, whose target is its Cancel button (`.settings-menu__close`); skipped entirely when `prev` is already inside the layer. |

## E4. Muted text token (F-03)

| Field | Value | Where |
|-------|-------|-------|
| `--mut2` (before) | `#6b7385` — 3.59:1 panel / 3.31:1 raised panel | `styles.css:26` |
| `--mut2` (after) | `#828a9c` — 4.92:1 / 4.54:1 / 5.37:1 menu / 5.61:1 page bg | `styles.css:26` |
| `--mut` (unchanged ref) | `#8b93a4` — lighter than `--mut2` on every background (hierarchy preserved) | `styles.css:25` |

Consumers: ~19 rules across all screens (text) + 1 non-text border
(UI-size radio circle, `styles.css:636`). Single definition site —
`grep 6b7385` hits only `styles.css:26`. Validation rule: every consumer's
resolved contrast ≥ 4.5:1 (WCAG AA, normal text).

## E5. Undiscovered-ore tile (F-04)

| Field | Value | Where |
|-------|-------|-------|
| Element | `<span class="inv-card inv-card--undiscovered">` wrapping an `OreIcon` | `Inventory.tsx:232` |
| `aria-label` | `"Undiscovered ore"` (existing, kept) | `Inventory.tsx:232` |
| `role` (new) | `"img"` — the only change; makes `aria-label` a permitted attribute (axe `aria-prohibited-attr` cleared) | `Inventory.tsx:232` |
| Render count | one per undiscovered ore type (up to 49 on a fresh save) | `Inventory.tsx:231` |

Validation rules: visuals unchanged (role does not affect rendering);
discovered tiles and the strip's section-level `aria-label`
("Undiscovered ores", `Inventory.tsx:225`) untouched.

## Relationships

```
E1 (settings overlay) ──stacks──▶ E2 (dialog)        [E2 topmost when both open]
E1, E2 ──contain──▶ E3 (focusable wrap + Escape + autofocus + restore)
E4 (--mut2 token) ──colors──▶ all screens' muted text [independent of E1-E3, E5]
E5 (tile role) ──independent── [Inventory strip only]
```

No cross-entity writes; no persistence; no engine/store surface.