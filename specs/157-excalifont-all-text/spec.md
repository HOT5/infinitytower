# Feature Specification: Excalifont for ALL Game Text

**Feature Branch**: `HOT5/165-excalifont-font`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Item 165 — Excalifont for ALL game text. Owner decision: ALL game text must render in Excalifont (the bundled hand-drawn font), replacing the system-font leakage from dead/unbundled font variables."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consistent hand-drawn typography everywhere (Priority: P1)

As a player, I open any screen of the game — main menu, Mine, Forest, Steam Age screen, quest book, save panels — and every piece of text is drawn in the same hand-drawn Excalifont typeface. Today the default font stack points at "Space Grotesk", which is not bundled anywhere in the app, so most text silently falls back to the system UI font (Segoe UI), and the Steam Age screen hardcodes a system font. The game's visual identity is inconsistent: some scattered headings use Excalifont while body text does not.

**Why this priority**: This is the owner's explicit decision — one font for all game text. It is the entire point of the item and delivers the visible fix on its own.

**Independent Test**: Launch the game, navigate through every routed screen, and verify that text in headers, buttons, labels, body copy, and panels all renders in Excalifont (programmatically via computed font-family checks — see FR-005).

**Acceptance Scenarios**:

1. **Given** the game is running on any screen, **When** the computed font family of any text element is inspected, **Then** its first font family is "Excalifont" (the bundled font), never a system UI font used as the primary choice.
2. **Given** the Steam Age screen (which currently hardcodes a system font on its root), **When** its text is inspected, **Then** it renders in Excalifont like every other screen.
3. **Given** any screen, **When** rendered, **Then** no layout, sizing, or fit-to-window behavior regresses versus before the change (text may re-metric but nothing overflows, clips, or breaks the 1280×720 stage).

---

### User Story 2 - No dead font variables leak a system font (Priority: P2)

As a maintainer, I can grep the stylesheet and find no font variable that points at a font the app does not bundle ("Space Grotesk") or at a system-only font ("Consolas" monospace) standing in for game text. Every font variable is either the Excalifont stack or removed, so no future screen can accidentally ship with system-font text.

**Why this priority**: Root-cause fix — repointing/removing the dead variables prevents the same bug reappearing in new components, but the player-visible outcome is already covered by Story 1.

**Independent Test**: Static audit of the stylesheet and all text-rendering code: zero selectors resolve to an unbundled or system-primary font for game text.

**Acceptance Scenarios**:

1. **Given** the stylesheet after the change, **When** every font-family declaration and font variable is reviewed, **Then** each one resolves to the Excalifont stack or is deleted; no reference to "Space Grotesk", "Consolas", or a bare `system-ui`/`monospace` primary remains for game text.
2. **Given** the canvas scene code, **When** searched for text drawing, **Then** the audit confirms the known state (see Assumptions): no canvas text drawing exists, so no canvas font migration is required; if any is ever added, it must use the bundled font.

---

### Edge Cases

- What happens when the font file fails to load or is absent? The existing graceful-fallback stack (`font-display: swap` plus system handwriting/rounded fallbacks) must keep working — text stays readable with no layout break.
- What happens when game text contains a glyph missing from the bundled font (e.g. superscript ² ³, §, ₽)? The per-glyph fallback in the font stack renders that character in the next available font; this is accepted and documented (see FR-002) rather than blocking the change.
- What happens with existing player saves? Nothing — this change touches no persisted state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every text surface in the game UI (all screens, panels, buttons, headings, labels, body copy, dialogs, and the Steam Age screen) MUST render in Excalifont as its primary font.
- **FR-002**: The glyph-coverage decision for `public/fonts/excalifont.woff2` is **bundle the current file as-is; accept documented per-glyph fallback**. Verified coverage (585 glyphs): Basic Latin 95/95, full Russian Cyrillic core (U+0400–U+045F), common punctuation, €, №, ™. Missing: superscripts (² ³ ¹ ⁵), §, ¤, ¬, µ, a few Latin Ext-A letters, ₽. Game text is English-only (no Cyrillic anywhere in shipped strings), so the bundled file covers all authored game text; no coverage-complete variant is vendored. This decision MUST be recorded in the spec/ledger so a future reviewer does not re-litigate it.
- **FR-003**: Dead or misleading font variables MUST be removed or repointed so no default system font leaks through: the `--sans` variable (points at "Space Grotesk", which is not bundled and has no `@font-face` or CDN link anywhere — it silently resolves to system Segoe UI) and the `--mono` variable (system Consolas/monospace used by Steam Age and quest-book headings) must not remain as primaries for game text. Any unused font variable (e.g. `--ink-font`) is deleted rather than kept as dead weight.
- **FR-004**: Canvas 2D text drawing MUST be audited as part of the change. Known state (verified during specification): there is no `ctx.font`, `fillText`, or `strokeText` usage anywhere under `src/` — all scene and screen text is DOM-rendered — so the audit is expected to confirm "nothing to migrate"; the audit result MUST be recorded, not assumed.
- **FR-005**: Verification MUST be program-first per the owner rule: automated DOM checks (headless browser computed-style assertions) that every text element on every routed screen resolves to Excalifont first. Screenshots are used only if a check is impossible to express programmatically.
- **FR-006**: This feature MUST NOT change any engine, simulation, save-schema, or gameplay logic — it is a styling/asset-only change.
- **FR-007**: The OFL license text MUST be vendored alongside `public/fonts/excalifont.woff2` (the folder README records this as still outstanding); Excalifont is now the sole game font, so its license obligation is now load-bearing.
- **FR-008**: No code comments in the implementation (owner rule).

### Key Entities

- **Font asset** (`public/fonts/excalifont.woff2`): the single bundled typeface; its verified glyph coverage bounds what may be displayed without fallback.
- **Font variables / declarations** (styles.css `:root` vars and per-selector font-family): the surfaces through which text picks its typeface; the leakage points are the variables and hardcoded stacks.
- **Text surfaces**: every screen and component that renders player-visible text (DOM), plus any canvas text (currently none).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of sampled text elements across all routed screens compute to "Excalifont" as the first family in their font stack (0 elements with a system UI font as primary).
- **SC-002**: Zero font-family declarations in the codebase name an unbundled font ("Space Grotesk") or a system font as the primary choice for game text; fallbacks inside the Excalifont stack are allowed.
- **SC-003**: No layout regression at the fixed 1280×720 stage on any screen: no new overflow, clipping, or fit-to-window breakage compared to before the change.
- **SC-004**: All quality gates pass: typecheck, lint, test suite green.
- **SC-005**: The app makes zero network font requests (font stays self-hosted and offline-capable).

## Assumptions

- All shipped game text is English (verified: no Cyrillic characters in `src/ui`, `src/content`, or `src/engine`), so the bundled font's Latin coverage suffices; the missing-glyph list in FR-002 is informational.
- Verification audit during specification confirmed the root causes: `--sans` ("Space Grotesk", unbundled) is the `:root`/body default and is used by ~8 selectors; the Steam Age root hardcodes `system-ui`; `--mono` (Consolas) heads Steam/quest-book sections but is defined only in one unrelated scope, so those headings silently inherit the system font; Excalifont appears only in ~9 scattered selectors; no canvas text drawing exists.
- Font metrics differ between Space Grotesk/Segoe UI and Excalifont; minor reflow of text is expected and acceptable as long as SC-003 holds.
- This is a small CSS/asset change; the spec is intentionally tight. Implementation, layout tuning, and per-selector cleanup belong to the plan/tasks steps.
- No code comments in implementation (owner rule); ponytail minimalism applies — prefer deletion of dead variables over parallel new ones.