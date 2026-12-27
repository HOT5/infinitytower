# Phase 1 Data Model: Excalifont for ALL Game Text

This feature has no runtime data — no state, no schema, no persistence. The "model" is
the static font plumbing in `src/ui/styles.css` and the asset folder. Entities below are
the audit surface for implementation and review.

## Entity: Font asset

| Field | Value |
|-------|-------|
| Path | `public/fonts/excalifont.woff2` (52 KB, unchanged) |
| Glyph coverage | 561–581 mapped glyphs: Basic Latin 95/95, Cyrillic core U+0400–U+045F, €, №, ™ |
| Missing glyphs | ² ¹ ⁵ ³, §, ¤, ¬, µ, ₽, few Latin Ext-A (informational — game text is English-only) |
| OpenType features | `liga`, `locl`, `ordn`, `zero` — **no `tnum`** (tabular-nums is a no-op; R3) |
| License | SIL OFL 1.1 — text to be vendored as `public/fonts/OFL.txt` (FR-007) |
| Loading | `@font-face` in styles.css:62–63, `font-display: swap`, same-origin only |

Validation rule: the file is never re-subsetted or replaced; missing glyphs fall through
the stack per-glyph (accepted, FR-002).

## Entity: Font variable (styles.css `:root` + `.steam-screen` scope)

| Variable | Before | After | Rule |
|----------|--------|-------|------|
| `--excali` (L42) | `"Excalifont", "Virgil", ui-rounded, system-ui, sans-serif` | unchanged | the single surviving font variable; Excalifont first, graceful fallbacks after |
| `--sans` (L43) | `"Space Grotesk", ui-sans-serif, system-ui, ...` (unbundled → system leak) | **deleted** | 8 usages repointed to `var(--excali)` |
| `--ink-font` (L44) | `var(--excali)` (never referenced) | **deleted** | dead weight |
| `--mono` (L1001, `.steam-screen`) | `Consolas, monospace` (system font) | **deleted** | 10 usages repointed to `var(--excali)` |
| `--num-features` (L45) | `tabular-nums` | unchanged | no-op on Excalifont, live on fallback fonts |

Validation rule (SC-002): after the change, zero declarations name "Space Grotesk",
"Consolas", or a bare `system-ui`/`monospace` primary for game text. `system-ui` may
appear only inside the `--excali` fallback stack (L42).

## Entity: Text surface (declaration site)

Every DOM text surface resolves its typeface through exactly one of:

1. `:root` / `body` default (L57, L77) → `var(--excali)`
2. Per-selector `font-family` / `font` shorthand (the 19 repointed/kept sites listed in
   plan.md) → `var(--excali)`
3. Inheritance (no declaration — e.g. `.save-code-area` after its monospace line is
   deleted)

Canvas surfaces: **none exist** (FR-004 audit: zero `ctx.font`/`fillText`/`strokeText`/
`measureText` under `src/`). If canvas text is ever added, it must load and use
Excalifont via the same asset.

State transitions: none — text surfaces have no lifecycle beyond React rendering.