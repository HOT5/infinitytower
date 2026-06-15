# Feature Specification: Whiteboard UI Theme (Excalidraw-Style)

**Feature Branch**: `002-whiteboard-ui-theme`

**Created**: 2026-06-15

**Status**: Draft — design directions selected (Light paper · sketched poster · sketched tower button)

**Input**: User description: "I wanna make UX/UI decision, I wanna it be like on the
whiteboard in the style that excalidraw provides. Provide me with an option and mock
design decision that we can discuss and select to implement"

## Overview

Reskin the entire Infinity Tower interface into a hand-drawn **whiteboard** aesthetic
inspired by Excalidraw: a paper-like canvas, rough/sketchy outlines, hand-drawn
typography, and marker-style accent colors. The goal is a playful, tactile look that
feels like the game was sketched on a whiteboard — while **every existing interaction**
(click to earn Essence, buy Floors, unlock Skills, export/import/reset, and live
big-number formatting) keeps working exactly as it does today.

This is a **presentation-only** change. It touches only the UI layer. Per the project
constitution, the UI renders state and dispatches intents and never computes economy —
so this feature introduces **no** changes to the engine, economy, content definitions,
or save schema/version. A save created before the reskin must load afterward with no
migration.

The user reviewed options and **selected a direction**: a light paper canvas, a sketched
single-column poster layout, and a simple hand-drawn tower icon button. The three design
decisions are recorded in the Open Design Decisions section and applied to the
requirements below.

### Selected design mock (Light paper · sketched poster · sketched tower button)

```text
 ╔═══════════════════════════════════╗   ← rough hand-drawn frame (paper)
 ║        ~ I N F I N I T Y ~         ║
 ║            T O W E R               ║   (hand-drawn heading)
 ║                                   ║
 ║              12.4K                 ║   ← big "marker" number
 ║            · essence ·             ║
 ║              + 84 / s              ║   (green marker accent)
 ║                                   ║
 ║           ┌───────────┐            ║
 ║           │   ╱▆▆╲    │            ║   hand-drawn tower icon
 ║           │   ▆▆▆▆▆   │            ║   inside a rough button
 ║           │ « channel essence »     ║
 ║           └───────────┘            ║   ← simple sketched button
 ║                                   ║
 ║  ┌ TOWER FLOORS ────────────────┐  ║
 ║  │ ▢ Spark Coil    own 3 · 6/s  │  ║   ← sticky-note cards,
 ║  │                    [ buy 50 ]│  ║      sketchy borders
 ║  │ ▢ Aether Vault  own 1 · 40/s │  ║
 ║  │                    [ buy 220]│  ║
 ║  └──────────────────────────────┘  ║
 ║  ┌ SKILLS ──────────────────────┐  ║
 ║  │ ✶ Focus        ✓ unlocked    │  ║
 ║  │ ✶ Overflow        [unlock 1K]│  ║
 ║  └──────────────────────────────┘  ║
 ║      ( export )( import )( reset )  ║   ← ghost sketch buttons
 ╚═══════════════════════════════════╝
```

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Whiteboard look for the core loop (Priority: P1) 🎯 MVP

The player opens the game and the **core surfaces** — the title, the Essence counter,
and the clickable Tower — render in a hand-drawn whiteboard style: a paper-textured
canvas, rough sketched outlines, and a hand-drawn typeface. Clicking the Tower still
channels Essence and the counter updates immediately with readable big-number
formatting.

**Why this priority**: It delivers the new aesthetic on the irreducible core loop
(click → see Essence grow). It is shippable and demonstrable before the Floors/Skills
panels are restyled, and it establishes the shared visual language (canvas, font,
sketch borders) that the rest of the UI reuses.

**Independent Test**: Load the game with zero state; confirm the background renders as a
whiteboard/paper surface, the title and Essence counter use the hand-drawn typeface, and
the Tower is a sketch-styled control; click N times and verify Essence equals
N × clickValue and the number is correctly formatted within the sketch styling.

**Acceptance Scenarios**:

1. **Given** a new game, **When** the app loads, **Then** the background renders as a
   whiteboard/paper surface and the title + Essence counter use the hand-drawn typeface.
2. **Given** the Tower control, **When** the player hovers and presses it, **Then** it
   shows a hand-drawn outline with subtle sketch-style press feedback, and a click still
   increases Essence by the current click value.
3. **Given** a very large Essence value (e.g., 1.00e12), **When** displayed, **Then** it
   remains readable in compact notation within the sketch styling — never clipped,
   overflowing, `NaN`, or `Infinity`.
4. **Given** the player prefers reduced motion, **When** sketch animations would play,
   **Then** motion is minimized or disabled while the static sketch look is preserved.

---

### User Story 2 - Hand-drawn Floors & Skills panels (Priority: P2)

The **Tower Floors** and **Skills** panels render as sketched "cards" / sticky-notes with
hand-drawn buttons. Owned counts, per-second output, affordability, and locked vs
unlocked states are all clearly expressed in the sketch visual language.

**Why this priority**: It extends the new look to the progression surfaces where players
spend most of their time. It depends on the shared styling from US1 but is independently
demonstrable (the panels look hand-drawn and remain fully interactive).

**Independent Test**: With Essence granted, view the Floors and Skills panels; confirm
each item is a sketched card, the Buy/Unlock buttons are hand-drawn, affordable vs
unaffordable and unlocked vs locked states are visually distinct, and buying/unlocking
still works.

**Acceptance Scenarios**:

1. **Given** the Floors panel, **When** rendered, **Then** each generator appears as a
   sketched card showing name, owned count, per-second output, and a hand-drawn Buy
   button with its cost.
2. **Given** Essence below an item's cost, **When** the card is shown, **Then** the
   hand-drawn Buy/Unlock button reads as visually disabled and the purchase is rejected.
3. **Given** a skill that is already unlocked, **When** the Skills panel renders,
   **Then** it shows a hand-drawn "unlocked" mark distinct from purchasable skills.
4. **Given** a long generator or skill name, **When** rendered in a sketched card,
   **Then** the text wraps and the card layout does not break or clip numbers.

---

### User Story 3 - Sketch feedback & polish (Priority: P3)

Micro-interactions reinforce the whiteboard feel: a hand-drawn "+N" Essence float on
click, a subtle wobble on hover/press, sketch-style iconography, and the footer
(Export / Import / Reset) restyled as hand-drawn ghost buttons. All motion respects the
reduced-motion preference.

**Why this priority**: It is delight/polish layered on a fully functional, already
restyled UI. Valuable but the least critical slice; the game is complete and on-theme
without it.

**Independent Test**: Click the Tower and observe a hand-drawn "+N" floating feedback;
hover controls to see subtle sketch motion; confirm footer buttons are hand-drawn ghost
buttons; enable reduced-motion and confirm the floats/wobble are suppressed.

**Acceptance Scenarios**:

1. **Given** a click on the Tower, **When** Essence is gained, **Then** a hand-drawn
   "+N" indicator briefly floats and fades near the Tower.
2. **Given** any interactive control, **When** hovered or pressed, **Then** a subtle
   sketch-style motion plays (suppressed under reduced-motion).
3. **Given** the footer, **When** rendered, **Then** Export/Import/Reset appear as
   hand-drawn ghost buttons and continue to perform their existing actions.

---

### Edge Cases

- **Very large numbers**: counter and card costs stay readable and aligned (tabular)
  without breaking sketch card layout or causing horizontal scroll.
- **Long content names**: generator/skill names wrap gracefully inside sketched cards.
- **Font load failure**: if the hand-drawn typeface fails to load, text falls back to a
  readable system font without layout breakage.
- **Small / mobile widths**: the whiteboard composition stays usable down to ~360px with
  no clipped numbers or horizontal scrolling.
- **Accessibility**: text and controls keep WCAG AA contrast on the chosen canvas; focus
  outlines remain visible; ARIA labels and the Essence live region are preserved.
- **Reduced motion / high contrast**: sketch animations are suppressed; the static look
  remains legible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The interface MUST present a hand-drawn, whiteboard-style aesthetic —
  sketchy/rough outlines, hand-drawn typography, and a paper-like canvas inspired by
  Excalidraw — applied consistently across all existing surfaces (title, Essence counter,
  Tower, Floors, Skills, footer).
- **FR-002**: All existing functionality MUST be preserved with no behavioral change:
  click-to-earn, buy Floors, unlock Skills, export/import/reset, and live Essence +
  per-second display.
- **FR-003**: The change MUST be presentation-only — no changes to the engine, economy,
  content definitions, or save schema/version. Pre-reskin saves MUST load without
  migration.
- **FR-004**: Interactive controls (Tower, Buy, Unlock, footer buttons) MUST have clearly
  distinguishable default, hover, active/pressed, focused, and disabled states expressed
  in the sketch language.
- **FR-005**: Meaningful state distinctions MUST remain obvious in the sketch language:
  affordable vs unaffordable purchases, owned counts and per-second output, and unlocked
  vs locked skills.
- **FR-006**: Numbers MUST remain readable at all magnitudes within the sketch styling —
  compact notation, consistent alignment, no overflow or clipping.
- **FR-007**: Text MUST remain legible and meet WCAG AA contrast against the chosen
  canvas; the hand-drawn typeface MUST degrade gracefully to a readable fallback font if
  it fails to load.
- **FR-008**: The UI MUST remain keyboard-accessible with visible focus indicators and
  preserved ARIA labels and live regions.
- **FR-009**: Sketch motion/animations MUST respect the user's reduced-motion preference.
- **FR-010**: The design MUST remain responsive and usable at small (mobile) widths.
- **FR-011**: The whiteboard canvas MUST use a **light paper theme** (classic
  Excalidraw): an off-white/cream canvas with dark ink strokes and a small set of marker
  accent colors.
- **FR-012**: The overall layout MUST be a **sketched single-column poster** — the
  existing stacked composition (max ~420px), rendered hand-drawn; no pan/zoom canvas.
- **FR-013**: The clickable Tower MUST be a **simple sketched icon button** — a
  hand-drawn tower icon inside a rough-bordered button (replacing the 🗼 emoji), with the
  "Channel Essence" label preserved.

### Key Entities

No data model change. The visual treatment maps onto the existing UI surfaces only:
Title, Essence Counter (value / label / per-second rate), Tower control, Floor cards,
Skill cards, and Footer actions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of existing UI surfaces (title, counter, tower, floors, skills,
  footer) render in the whiteboard style.
- **SC-002**: All current interactions work with zero regressions — the existing test
  suite and UI smoke test pass unchanged.
- **SC-003**: Body text and interactive labels meet WCAG AA contrast (≥ 4.5:1) against
  the selected canvas.
- **SC-004**: A first-time viewer identifies the look as "hand-drawn / whiteboard /
  sketch" within 5 seconds (informal validation with ≥ 3 people).
- **SC-005**: No engine/economy/save changes — the save version is unchanged and a save
  produced before the reskin loads afterward without migration or data loss.
- **SC-006**: The interface stays usable down to 360px width with no horizontal scroll
  and no clipped numbers.

## Open Design Decisions *(select before `/speckit.plan`)*

These three choices shaped scope and look. **Selected: 1A · 2A · 3B.** The selections
have been applied to FR-011 / FR-012 / FR-013 and recorded in Assumptions; the original
options are retained below for traceability.

### Decision 1 — Canvas color theme (resolves FR-011)

- **A. Light paper (classic Excalidraw)** ✅ **SELECTED** *(recommended)* — off-white/cream
  canvas, dark ink strokes, a few marker accent colors. Most instantly recognizable as
  Excalidraw; brightest, cleanest. Changes the current dark mood.
- **B. Dark whiteboard / chalkboard** — dark slate canvas with light "chalk" strokes.
  Keeps the current dark, low-glare mood and reuses the existing violet/green accents in
  a sketch idiom.
- **C. Tinted / blueprint paper** — warm cream or blueprint-blue paper with a single
  accent. Distinctive, but reads less like Excalidraw.

### Decision 2 — Layout metaphor (resolves FR-012)

- **A. Sketched poster** ✅ **SELECTED** *(recommended for MVP)* — keep today's
  single-column stacked composition, fully hand-drawn. Lowest risk, preserves current
  structure and mobile behavior.
- **B. Infinite pannable canvas** — a zoom/pan whiteboard with positioned note cards
  (counter, tower, floors, skills) joined by hand-drawn arrows; optionally draggable.
  Most "Excalidraw," but the largest effort and trickiest on mobile.
- **C. Fixed connected diagram** — one screen composed like a hand-drawn diagram with
  arrows linking Tower → Floors → Skills, without pan/zoom. A middle ground: the designed
  whiteboard look without canvas-navigation complexity.

### Decision 3 — Tower visualization (resolves FR-013)

- **A. Growing sketch tower** *(recommended signature element)* — a hand-drawn stack of
  floor blocks that visibly gains blocks as Floors are purchased; this is the clickable
  control. Highest delight; ties visuals to progression.
- **B. Simple sketched icon button** ✅ **SELECTED** — replace the 🗼 emoji with a
  hand-drawn tower icon inside a rough-bordered button. Minimal scope. (Recommended was A;
  user chose B.)
- **C. Keep emoji in a sketch frame** — least effort, but a flat emoji clashes with the
  hand-drawn style.

## Assumptions

- **Presentation-only**: the engine, economy, content data, and save format are
  untouched (Constitution Principles II–V); only the `ui/` layer changes.
- The existing single-column composition (max ~420px) is retained unless Design
  Decision 2 selects an alternative layout metaphor.
- The aesthetic reference is Excalidraw's hand-drawn look. Exact fonts, assets, and any
  drawing tooling are implementation details to be resolved in `/speckit.plan`.
- The game remains single-player, offline, and network-free; no tracking is introduced
  (Constitution Principle VII).
- The three Open Design Decisions have been resolved: **1A light paper · 2A sketched
  poster · 3B simple sketched tower icon button**. These are reflected in FR-011/012/013.
