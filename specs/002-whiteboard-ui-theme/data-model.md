# Phase 1 Data Model: Whiteboard UI Theme (Excalidraw-Style)

**Feature**: 002-whiteboard-ui-theme | **Date**: 2026-06-15

## No persistent data-model change

This feature is **presentation-only**. It introduces **no** new persistent entities, fields,
or relationships, and **no** change to `GameState`, the `SaveEnvelope`, the save `version`,
or any content definition. A save produced before the reskin loads afterward with **no
migration** (FR-003, SC-005).

> The engine remains the source of all values. The UI continues to receive `GameState` and
> derived numbers (via existing economy selectors) and render them through `formatDecimal()`;
> it never computes or stores economy data (Constitution III–IV).

What follows is therefore a **visual model**: the existing UI surfaces, the read-only data
each one already displays, and the visual **states** the whiteboard theme must express. These
map 1:1 onto today's components — no surface is added or removed.

---

## Visual surfaces (presentational "entities")

### 1. Whiteboard canvas / page frame

- **Source**: layout container in `App.tsx` (`.app`) + `body`.
- **Displays**: the light-paper background, faint paper texture, and a rough hand-drawn outer
  frame around the single-column poster (max ~420px, centered).
- **States**: static. Responsive down to 360px (no horizontal scroll).

### 2. Title

- **Source**: `App.tsx` `<h1>` — text **"Infinity Tower"** (unchanged).
- **Displays**: hand-drawn heading in the ink font.
- **States**: static. Must wrap rather than clip at narrow widths.

### 3. Essence counter

- **Source**: `EssenceCounter.tsx`; props `essence: Decimal`, `perSecond: Decimal`.
- **Displays**: big "marker" value `formatDecimal(essence)`, the label **"Essence"**, and the
  green rate `formatDecimal(perSecond)/s`. Wrapped in `aria-live="polite"`.
- **States**:
  - *normal* — value + rate shown in sketch styling.
  - *large magnitude* — compact notation, `font-variant-numeric: tabular-nums`, never
    clipped/overflowing, never `NaN`/`Infinity` (FR-006, edge case "very large numbers").
- **Invariants**: the literal text `Essence` and the live region are preserved (FR-008,
  SC-002).

### 4. Tower control (clickable)

- **Source**: `ClickTower.tsx`; prop `onClick: () => void`.
- **Displays**: an inline hand-drawn **tower SVG** (replacing `🗼`) inside a rough-bordered
  button, with the visible label **"Channel Essence"** and `aria-label="Channel Essence"`.
- **States**: `default` · `hover` · `active/pressed` (subtle sketch press feedback) · `focus`
  (visible outline) — per FR-004.
- **Invariants**: clicking still dispatches `click` and increases Essence by the current click
  value; the accessible name `Channel Essence` is preserved (smoke test anchor).

### 5. Floor card (repeated per generator)

- **Source**: `FloorList.tsx`; iterates `content.generators`; per item derives `cost`, `owned`,
  `perSec`, `affordable` from existing economy selectors.
- **Displays**: a sticky-note / sketched card with name, `Owned {n} · {perSec}/s`, description,
  and a hand-drawn **Buy** button showing `formatDecimal(cost)`.
- **States**:
  - *affordable* — Buy button reads as enabled/active.
  - *unaffordable* — Buy button reads as visually disabled (opacity + dashed outline, not color
    alone); purchase rejected (`disabled`).
  - *long name* — name wraps; layout/numbers do not break or clip (edge case).
- **Invariants**: props, the `onBuy(id)` dispatch, and `disabled` affordability gating are
  unchanged.

### 6. Skill card (repeated per skill)

- **Source**: `SkillList.tsx`; iterates `content.skills`; derives `unlocked`, `affordable`.
- **Displays**: a sketched card with name + description; either a hand-drawn **Unlock** button
  with `formatDecimal(skill.cost)` **or** an "✓ unlocked" hand-drawn mark.
- **States**:
  - *locked + affordable* — Unlock button active.
  - *locked + unaffordable* — Unlock button visually disabled; rejected.
  - *unlocked* — distinct hand-drawn "unlocked" mark (uses the `--accent-green` token), visibly
    different from purchasable skills (FR-005).
- **Invariants**: the `list__item--unlocked` distinction and `onUnlock(id)` dispatch are
  preserved.

### 7. Footer actions

- **Source**: `App.tsx` footer; buttons **Export**, **Import**, **Reset** (`ghost-btn`,
  `ghost-btn--danger`).
- **Displays**: hand-drawn **ghost** buttons; Reset uses the danger accent.
- **States**: `default` · `hover` · `active` · `focus`; Reset visually distinct as destructive.
- **Invariants**: each still performs its existing action (export/import/reset confirm flow).

### 8. Click feedback "+N" float (US3, P3 — transient)

- **Source**: new presentational element spawned in the Tower/`App` UI on click; **not**
  persisted, **not** in `GameState`.
- **Displays**: a hand-drawn `+N` (N = Essence gained) that briefly floats up and fades near
  the Tower.
- **States**: *animating* (motion on) · *suppressed* (under `prefers-reduced-motion`).

---

## Cross-cutting validation rules (visual)

- **Contrast**: all text/labels meet WCAG AA ≥ 4.5:1 on `--paper` (SC-003); state is never
  encoded by color alone (also use outline/opacity/marks).
- **Numbers**: always rendered via `formatDecimal()`; tabular alignment; compact at large
  magnitudes; no clip/overflow/`NaN`/`Infinity` (FR-006).
- **Text wrapping**: long generator/skill names wrap inside cards without breaking layout.
- **Responsive**: usable to 360px with no horizontal scroll or clipped numbers (SC-006).
- **Accessibility**: keyboard-focusable controls with visible focus; ARIA labels and the
  Essence live region preserved (FR-008).
- **Motion**: all non-essential motion suppressed under reduced-motion (FR-009).
- **Font fallback**: hand-drawn font degrades to a readable system font with no layout break
  (FR-007).

## State source of truth (unchanged)

```text
content/ (data)  →  engine/ (pure economy + tick)  →  state/ (store + intents)  →  ui/ (render only)
```

The whiteboard theme operates entirely in the rightmost box. No arrow direction, type, or
persisted shape changes.
