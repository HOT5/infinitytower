# Product

## Register

product

## Users

Idle/incremental game players on web (desktop and Telegram Mini App, fixed
1280×720 fit-to-window stage). They play in short, repeated sessions: swing to
mine ore, sell for credits, buy upgrades, unlock deeper shafts, then let
automation run. Their state of mind is low-pressure optimization — they want to
*read progress at a glance* and make the next purchase decision quickly, not to
be challenged or rushed. No account or network is required to play.

## Product Purpose

Infinity Miner is an idle game about **mining, not fighting** (there is no combat
anywhere). The player starts broke — a rusty pickaxe and a nearly depleted vein —
and grows through tools, automation, and research toward an eventual galactic
mining empire. The product succeeds when a player can always see *what they have*,
*what a purchase will change*, and *what to do next*, and when new content
(tools, ores, stats, upgrades) can be added as data without a UI rewrite. This
feature (022) rebuilds mining ability into **player base stats + stacking upgrade
bonuses**, so the interface must make `base + bonuses = effective` legible and
honest.

## Brand Personality

Hand-drawn, approachable, honest. Three words: **sketchy, tactile, transparent**.
The visual voice is an Excalidraw-style whiteboard — paper ground, ink strokes,
rough-edged cards and buttons, a hand-drawn display font — signalling "a
work-in-progress you're tinkering with," not a slick corporate dashboard. Numbers
are shown truthfully (no inflated or fake figures); feedback is immediate and
physical (a swing wobbles, ore floats up).

## Anti-references

- **Slick SaaS dashboards** — gradient hero-metric cards, glassmorphism, tidy
  drop-shadowed rectangles. The whiteboard theme is the deliberate opposite.
- **Dark-pattern idle games** — fake urgency, timers that pressure spending,
  obscured costs, "number goes up" without honest breakdowns. Constitution VII
  forbids this.
- **Combat/RPG framing** — no health bars, damage numbers, attack/defence
  stats, or enemy imagery. Stats are mining attributes only.
- **Flat/color-only state** — never signal enabled/disabled or locked/unlocked by
  hue alone; the theme already encodes state with outline + opacity so it stays
  colorblind-safe.

## Design Principles

1. **Honest numbers, always** — every effective value shows its origin
   (`base + bonus = effective`); a purchase always previews its effect before the
   player commits. No hidden math.
2. **Read progress at a glance** — the primary screen answers "what's happening
   and what's next" without drilling in. Hierarchy serves the next decision.
3. **Data-driven UI** — components render authored content generically; adding a
   stat, tool, or upgrade is a data entry, never a bespoke panel.
4. **Consistent sketch language** — reuse the shared `sketch-card` / `sketch-btn`
   utilities and marker accents; new surfaces extend the whiteboard vocabulary
   rather than introducing a new visual system.
5. **Feedback is physical** — actions get immediate, tactile response (wobble,
   float, offset shadow), respecting reduced-motion.

## Accessibility & Inclusion

Target WCAG AA. Body text ≥ 4.5:1 against paper (`--ink` / `--ink-soft` are
AA-verified; marker accents are AA on paper). State is never color-only — outline
style and opacity carry enabled/disabled/locked/active. All interactive controls
are real buttons with `aria-label`s and visible focus. Every animation has a
`prefers-reduced-motion: reduce` fallback. The stage scales to fit the window; a
UI-size preset control exists for readability.
