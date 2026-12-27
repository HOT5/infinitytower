# Phase 0 Research: Excalifont for ALL Game Text

All unknowns were resolved empirically during specification and re-verified against the
working tree on branch `HOT5/165-excalifont-font` before planning. No
NEEDS CLARIFICATION markers remain.

## R1. `--sans` treatment: delete and repoint usages to `--excali`

- **Decision**: Delete the `--sans` variable (`styles.css:43`) and replace its 8 usage
  sites with `var(--excali)`. One font variable remains: `--excali`.
- **Rationale**: `--sans` points at "Space Grotesk", which has no `@font-face`, no CDN
  link, and no bundle anywhere — it silently resolves to system Segoe UI. After the
  change, a single grep of `font-family` declarations shows only `var(--excali)` (plus
  `@font-face`), making the SC-002 static audit trivial.
- **Alternatives considered**:
  - Alias `--sans: var(--excali)` (1-line diff) — rejected: a variable named "sans"
    resolving to a hand-drawn font is misleading dead weight; FR-003 prefers deletion.
  - Repoint `--sans` to the literal Excalifont stack — rejected: duplicates the stack
    definition already in `--excali`.

## R2. `--mono` treatment: delete and repoint usages to `--excali`

- **Decision**: Delete `--mono: Consolas, monospace` from the `.steam-screen` scope
  (`styles.css:1001`) and replace its 10 usage sites with `var(--excali)`.
- **Verified fact correction**: the spec assumed quest-book headings "silently inherit
  the system font" because `--mono` is defined in an unrelated scope. Actual DOM:
  `QuestBook` renders **inside** the `.steam-screen` root div
  (`SteamMvpScreen.tsx:1583` opens it, `:1681` renders `<QuestBook>` inside it), and CSS
  custom properties inherit through the DOM regardless of fixed positioning — so
  `--mono` **does resolve** there and those headings render in Consolas (a system font)
  on Windows. The leak is real either way; the fix is identical.
- **Alternatives considered**: repoint `--mono` to `var(--excali)` inside `.steam-screen`
  (1-line diff) — rejected for the same naming/dead-weight reasons as R1.

## R3. Numeric alignment: `tabular-nums` is a no-op on Excalifont — dropped as a mechanism, kept as declarations

- **Decision**: Excalifont everywhere; numeric alignment via `tabular-nums` is **dropped
  as a mechanism**. Existing `font-variant-numeric` declarations and `--num-features`
  (`styles.css:45`, used at 307, 523, 703, 786; explicit `tabular-nums` at 1102, 1106,
  1143, 1337) are left untouched.
- **Evidence**: fontTools audit of `public/fonts/excalifont.woff2` — GSUB FeatureList
  contains only `liga`, `locl`, `ordn`, `zero`. There is **no `tnum` feature**, so
  `font-variant-numeric: tabular-nums` cannot apply to the primary font.
- **Why declarations stay**: they are a no-op on Excalifont but still apply when a
  fallback font renders (woff2 load failure edge case, spec Edge Cases). Removing them
  would only change fallback-path rendering; keeping them is zero-edit and zero-risk.
- **Alignment fallback**: numeric surfaces that need column alignment already use
  `text-align: right` (`.steam-screen .ledger`, `.kv`), which preserves alignment with
  proportional digits.

## R4. `.save-code-area` monospace: removed (inherits Excalifont)

- **Decision**: Delete the `font-family: ui-monospace, SFMono-Regular, monospace` line
  (`styles.css:435`); the textarea inherits the body Excalifont stack. `font-size: 11px`
  and all other properties stay.
- **Rationale**: owner decision is ALL game text in Excalifont; Story 1 explicitly lists
  save panels; the SC-001 computed-style sweep samples every text element including this
  textarea. Trade-off accepted: base64 save strings lose monospace letter-spacing (they
  are copied, not visually aligned).

## R5. Canvas text audit (FR-004): nothing to migrate — recorded

- **Result**: `grep -rn "ctx.font\|fillText\|strokeText\|measureText" src/` returns
  **zero hits**. All scene/screen text is DOM-rendered. Audit confirmed, not assumed;
  the result is recorded here and in the Feature Ledger row so future reviewers do not
  re-run it blindly.

## R6. Verification approach: Playwright computed-style sweep, program-first

- **Decision**: Static grep audit + a one-off Playwright (chromium) script against the
  dev server. No new permanent e2e infrastructure, no screenshots (owner rule).
- **Evidence**: `playwright@1.61.1` is already a dependency and chromium builds are
  installed under `%LOCALAPPDATA%/ms-playwright`; the repo has no `playwright.config`
  and no e2e precedent. Vitest runs in **jsdom**, which does not resolve CSS custom
  properties — computed-style font checks require a real browser, so they cannot live in
  the vitest suite without new infra (ponytail rung 1: not needed as committed code).
- **SC-005**: `index.html` contains no font references; the only font URL in the codebase
  is the same-origin `/fonts/excalifont.woff2`. The Playwright script additionally
  asserts zero font requests to external origins at runtime.

## R7. OFL license vendoring (FR-007)

- **Decision**: Vendor the SIL Open Font License 1.1 text as `public/fonts/OFL.txt`
  alongside `excalifont.woff2` and update the status block in `public/fonts/README.md`
  (which currently records vendoring as outstanding). Excalifont becomes the sole game
  font, so the license obligation is load-bearing.