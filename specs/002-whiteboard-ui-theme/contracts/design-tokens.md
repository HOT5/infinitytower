# Contract: Whiteboard Design Tokens

**Feature**: 002-whiteboard-ui-theme | **Type**: CSS custom-property (theme) contract

This is the **interface** the reskinned UI depends on. All surfaces consume these tokens
rather than hard-coded values, so the whiteboard look is defined in one place
(`src/ui/styles.css`). Tokens are declared on `:root`. Names and meanings below are the
contract; exact values may be tuned during implementation **only if** the accessibility
guarantees (AA contrast) still hold.

## Color tokens

| Token | Value | Meaning | Guarantee |
|-------|-------|---------|-----------|
| `--paper` | `#f7f4ec` | canvas / card background | base surface |
| `--paper-edge` | `#ece7da` | frame tint / soft shadow | decorative |
| `--ink` | `#1e1e1e` | primary text + sketch stroke | ≥ 4.5:1 on `--paper` |
| `--ink-soft` | `#54514b` | secondary / meta text | ≥ 4.5:1 on `--paper` |
| `--accent-green` | `#2b8a3e` | per-second rate, "unlocked" | ≥ 4.5:1 on `--paper` |
| `--accent-violet` | `#6741d9` | headings, primary-action ink | ≥ 4.5:1 on `--paper` |
| `--accent-amber` | `#e8590c` | Buy-cost emphasis | ≥ 4.5:1 on `--paper` |
| `--accent-danger` | `#c92a2a` | Reset (destructive) | ≥ 4.5:1 on `--paper` |

**Rule**: any token used to carry **state meaning** (affordable, unlocked, disabled,
danger) MUST be paired with a non-color cue (outline style, opacity, mark/glyph).

## Typography tokens

| Token | Value | Meaning |
|-------|-------|---------|
| `--ink-font` | `"Excalifont", "Virgil", "Segoe Print", "Comic Sans MS", "Comic Neue", ui-rounded, system-ui, sans-serif` | hand-drawn family with graceful system fallback |
| `--num-features` | `tabular-nums` | applied via `font-variant-numeric` to all numeric displays |

```css
@font-face {
  font-family: "Excalifont";
  src: url("/fonts/excalifont.woff2") format("woff2");
  font-display: swap;          /* readable fallback while loading / on failure (FR-007) */
}
```

## Sketch / shape tokens

| Token | Example | Meaning |
|-------|---------|---------|
| `--sketch-radius` | `255px 15px 225px 15px / 15px 225px 15px 255px` | asymmetric "hand-drawn box" border-radius |
| `--sketch-radius-alt` | `15px 225px 15px 255px / 255px 15px 225px 15px` | mirrored variant for layered/second outline |
| `--sketch-stroke` | `2px` | nominal ink stroke width |
| `--sketch-filter` | `url(#roughen)` | optional SVG displacement filter for wavy edges |

### Roughen filter definition (rendered once in `App.tsx`)

A single hidden inline SVG provides the filter referenced by `--sketch-filter`:

```html
<svg width="0" height="0" aria-hidden="true" focusable="false">
  <filter id="roughen">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
  </filter>
</svg>
```

**Rule**: `--sketch-filter` is **progressive enhancement** — if removed/unsupported, surfaces
fall back to the CSS `--sketch-radius` blob border with no loss of function or legibility.

## Motion tokens

| Token | Value | Meaning |
|-------|-------|---------|
| `--motion-wobble` | `0.12s ease-in-out` | hover/press sketch micro-motion |
| `--motion-float` | `0.7s ease-out` | "+N" click float duration |

```css
@media (prefers-reduced-motion: reduce) {
  /* All --motion-* driven transitions/animations are disabled here (FR-009). */
}
```

## Consumption rules (contract for components)

1. Components MUST reference tokens, not literal colors/fonts/radii.
2. Numeric displays MUST set `font-variant-numeric: var(--num-features)`.
3. Interactive controls MUST define `:hover`, `:active`, `:focus-visible`, and `:disabled`
   appearances using the tokens above (FR-004).
4. No token value may reduce a text/`--paper` pairing below 4.5:1 (SC-003).
