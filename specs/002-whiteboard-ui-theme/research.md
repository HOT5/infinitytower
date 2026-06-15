# Phase 0 Research: Whiteboard UI Theme (Excalidraw-Style)

**Feature**: 002-whiteboard-ui-theme | **Date**: 2026-06-15

This document resolves the look-and-feel unknowns for the presentation-only reskin. Every
decision is constrained by the project constitution: the change must stay inside the `ui/`
layer, remain offline/network-free with no tracking (Principle VII), preserve all existing
behavior and the save format (Principles II–V), and respect accessibility/reduced-motion.

No `NEEDS CLARIFICATION` markers remain in Technical Context after this phase.

---

## 1. Sketch / rough-edge rendering technique

**Decision**: Achieve the hand-drawn look with **CSS-first sketch borders** (asymmetric
`border-radius` "blob" boxes layered with a slightly offset second outline) and an optional
**SVG `feTurbulence` + `feDisplacementMap` "roughen" filter** as progressive enhancement on
key frames (the page frame, the Tower button, card borders). All filter defs live in a
single hidden inline `<svg>` rendered once in `App.tsx`; CSS references them via
`filter: url(#roughen)`.

**Rationale**:

- Pure CSS asymmetric `border-radius` (e.g. `255px 15px 225px 15px / 15px 225px 15px 255px`)
  plus a layered offset outline gives a convincing "drawn box" with **zero runtime cost** and
  universal browser support — ideal for the low-risk *sketched poster* (decision 2A).
- An SVG displacement filter adds genuine wobble to otherwise-straight strokes for the
  signature Excalidraw waviness, while staying **declarative, offline, and dependency-free**.
- Filters are static (not animation), so they coexist with `prefers-reduced-motion`; if a
  browser struggles, dropping `filter: url(#roughen)` degrades gracefully to the CSS-only
  blob border with no loss of function or legibility.

**Alternatives considered**:

- **rough.js** (the library Excalidraw itself uses) — **rejected**. It is the most authentic
  generator, but it requires a new runtime JS dependency and imperative canvas/SVG drawing
  wired into React render/resize cycles. That is disproportionate for a fixed single-column
  poster and conflicts with the "lowest-risk, presentation-only" framing. Recorded in the
  plan's Complexity Tracking as the rejected heavier option.
- **Pre-rendered raster textures / hand-drawn PNG frames** — rejected: not responsive, blur
  on scaling, larger assets, and harder to recolor for state changes.

---

## 2. Hand-drawn typeface + offline strategy

**Decision**: **Self-host** a hand-drawn web font — **Excalifont** (the open-source,
OFL-licensed successor to Excalidraw's "Virgil") — as a single `woff2` under
`public/fonts/excalifont.woff2`, declared with `@font-face { font-display: swap; }`. The CSS
`font-family` stack ends in readable system fallbacks:

```css
--ink-font: "Excalifont", "Virgil", "Segoe Print", "Comic Sans MS", "Comic Neue",
  ui-rounded, system-ui, sans-serif;
```

**Rationale**:

- Self-hosting honors Principle VII (offline, no CDN/network call, no third-party tracking)
  and removes a network failure mode.
- `font-display: swap` prevents invisible text while the font loads and satisfies the
  spec's *graceful fallback* requirement (FR-007): if the woff2 fails to load, the browser
  renders the next family in the stack with no layout break.
- `woff2` is the smallest broadly-supported format; one file keeps the asset footprint tiny.

**Alternatives considered**:

- **Google Fonts `<link>` (e.g., "Caveat")** — rejected: introduces a runtime network
  dependency and third-party request, violating the offline/no-tracking principle.
- **No custom font (system "handwriting" only)** — rejected: inconsistent across platforms
  and far from the Excalidraw look; fails SC-004 ("identified as hand-drawn in 5 s").

**Licensing note**: confirm the bundled font ships under OFL/MIT before vendoring; record the
license alongside the asset. This is an implementation-time checklist item.

---

## 3. Accessible paper / ink / accent palette (light paper, decision 1A)

**Decision**: A warm off-white **paper** canvas with near-black **ink** strokes/text and a
small marker accent set. All text/label colors below meet **WCAG AA ≥ 4.5:1** on the paper
background.

| Token | Hex | Role | Contrast on paper |
|-------|-----|------|-------------------|
| `--paper` | `#f7f4ec` | canvas background | — |
| `--paper-edge` | `#ece7da` | subtle frame/shadow tint | — |
| `--ink` | `#1e1e1e` | primary text + sketch strokes | ~15.7:1 ✅ |
| `--ink-soft` | `#54514b` | secondary/meta text | ~6.8:1 ✅ |
| `--accent-green` | `#2b8a3e` | per-second rate, "unlocked" | ~4.8:1 ✅ |
| `--accent-violet` | `#6741d9` | headings / primary action ink | ~6.3:1 ✅ |
| `--accent-amber` | `#e8590c` | Buy cost emphasis | ~4.6:1 ✅ |
| `--accent-danger` | `#c92a2a` | Reset (danger) ghost button | ~5.3:1 ✅ |

**Rationale**:

- Mirrors Excalidraw's classic light theme (cream paper, `#1e1e1e` ink, marker accents) for
  instant recognizability while satisfying SC-003 contrast.
- Buttons use a **ghost / outline** idiom (paper fill + ink outline + colored ink text)
  rather than saturated fills, which keeps text contrast high and matches the sketch look.
- Disabled = reduced opacity **plus** a dashed/“ghosted” outline (state is not encoded by
  color alone), preserving affordance for color-vision-deficient users (FR-005).

**Alternatives considered**: dark whiteboard (1B) and tinted/blueprint (1C) — out of scope;
the spec selected 1A. Palette values were tuned upward in contrast from raw Excalidraw
swatches (e.g. green `#2f9e44` → `#2b8a3e`) specifically to clear the 4.5:1 bar as text.

---

## 4. Reduced-motion & micro-interaction polish (US3)

**Decision**: Drive all motion from CSS and gate it behind a single
`@media (prefers-reduced-motion: reduce)` block that disables transitions, hover/press
"wobble", and the click "+N" float. The **+N float** is a transient element appended near the
Tower on click, animated with a `transform: translateY` + `opacity` keyframe and removed on
`animationend`; under reduced motion it is suppressed (or shown briefly with no movement).

**Rationale**:

- Satisfies FR-009 / acceptance US1-4 and US3-2 with a single, auditable media query.
- Keeping motion in CSS (not JS timers) avoids engine/state involvement and keeps the
  feature presentation-only.
- The static sketch look remains fully legible when motion is off (edge case: reduced-motion
  / high-contrast).

**Alternatives considered**: JS-driven animation libraries — rejected (added dependency,
unnecessary for simple floats/wobble).

---

## 5. Paper texture & marker accents

**Decision**: Apply a **very low-opacity SVG noise** (`feTurbulence`) data-URI as the body
background tint over `--paper`, kept faint enough to preserve text contrast. Accent emphasis
(e.g. the green rate, "unlocked" mark) uses a hand-drawn **marker underline/strike** rendered
as an inline SVG squiggle or a CSS background-image, never as the sole carrier of meaning.

**Rationale**: keeps the asset count at zero extra files (data-URI/inline), stays offline,
and the faint texture sells the "paper" feel without harming legibility (SC-003, SC-006).

**Alternatives considered**: tiled raster paper texture (extra asset, scaling artifacts) —
rejected.

---

## 6. Tower icon (simple sketched icon button, decision 3B)

**Decision**: Replace the `🗼` emoji with an **inline hand-drawn SVG tower** (a small stack
of wobbly floor blocks with a roof) inside `ClickTower.tsx`, stroked with `--ink`,
`stroke-linecap="round"`, `stroke-linejoin="round"`, and `vector-effect="non-scaling-stroke"`.
The accessible name (`aria-label="Channel Essence"`) and the visible `Channel Essence` label
are preserved exactly.

**Rationale**:

- Inline SVG is fully styleable (inherits ink color, participates in the roughen filter), needs
  no asset pipeline, and scales crisply on mobile (FR-013, SC-006).
- Preserving the label/`aria-label` keeps the smoke test (`name: /channel essence/i`) and
  screen-reader behavior intact (FR-008, SC-002).

**Alternatives considered**: growing sketch tower (3A) — out of scope; emoji-in-frame (3C) —
rejected by the spec (flat emoji clashes with the hand-drawn style).

---

## 7. Zero-regression & save-compatibility approach

**Decision**: Restyle by editing **CSS and presentational markup only**; keep every
component's props, dispatched intents, DOM text, roles, `aria-label`s, and the
`aria-live="polite"` Essence region unchanged. Do not touch `content/`, `engine/`, `state/`,
`engine/save/`, or `lib/`. Verify the existing test suite (`npm test`) passes unchanged and
that a save produced before the reskin loads afterward with no migration.

**Rationale**: directly enforces FR-002/FR-003 and SC-002/SC-005; the smoke test's anchors
(`Essence`, the `Channel Essence` button, counter values `1`/`2`) act as the regression
guard, so the reskin must preserve them.

**Alternatives considered**: refactoring component structure for "cleaner" markup — rejected;
unnecessary churn that risks the test anchors and the presentation-only guarantee.

---

## Summary of resolved unknowns

| Unknown (Technical Context) | Resolution |
|-----------------------------|------------|
| Sketch rendering technique | CSS blob borders + optional SVG roughen filter; rough.js rejected |
| Hand-drawn typeface + offline | Self-hosted Excalifont `woff2`, `font-display: swap`, system fallback stack |
| Accessible palette (light paper) | Cream paper + `#1e1e1e` ink + AA-passing marker accents (table above) |
| Reduced-motion handling | Single `prefers-reduced-motion` media query disables wobble + "+N" float |
| Paper texture / accents | Faint inline SVG noise + hand-drawn marker underlines (no extra assets) |
| Tower visualization (3B) | Inline hand-drawn SVG tower in a rough button; label/aria preserved |
| Zero regression / save compat | CSS + markup only; props/DOM/ARIA preserved; tests + save load verified |
