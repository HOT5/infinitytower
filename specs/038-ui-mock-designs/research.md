# Research: 038 UI Mock Redesign, Three Independent Design Directions

All unknowns from the Technical Context are resolved here. Decision format: Decision / Rationale / Alternatives considered.

## R1. How the three directions stay mutually independent

**Decision**: Build each direction from a written token plan first (frontend-design skill process): 4-6 named hex colours, type roles (display, body, utility), a one-sentence layout concept with ASCII wireframe, and one signature element. Compare the three plans side by side and rework any plan that echoes another before building any HTML.

**Rationale**: FR-001 makes independence the core requirement. Convergence is easiest to prevent at the token level, where a shared palette family or typeface role shows up before any pixels do. The frontend-design skill mandates exactly this two-pass process (plan, self-critique against generic defaults, then build).

**Alternatives considered**: Freeform building with a side-by-side review at the end (rejected: rework after build is expensive); assigning fixed palettes upfront (rejected: the owner asked for divergent directions chosen by design reasoning, not a pre-made swatch list).

## R2. Known AI-design defaults to avoid or justify

**Decision**: The frontend-design calibration list applies: (1) cream background near #F4F1EA with high-contrast serif and terracotta accent, (2) near-black background with a single acid-green or vermilion accent, (3) broadsheet hairline layout. None direction may land on these without a brief-specific justification recorded in its token plan. A fourth default applies here: the current app theme (Charcoal Forge: dark charcoal panels, gold/ember accents) is the baseline the mocks must diverge from per SC-004 for branding.

**Rationale**: The owner rejected templated designs; these clusters are what current AI design converges on.

**Alternatives considered**: Banning all three outright (rejected: the skill allows them when the brief genuinely calls for them; the rule is "choice, not default").

## R3. Mock file layout and navigation

**Decision**: One static HTML page per direction under `docs/mocks/038/<direction-slug>/index.html`, carrying every in-scope surface (7 player screens plus top bar, settings overlay, dialogs, admin screen) as sections switched by a minimal hash-navigation script (a few lines of vanilla JS, no framework, no build). A `docs/mocks/038/index.html` entry page links the three directions. Brand assets live beside each direction as `brand/*.svg`; PNG renders under `<direction>/renders/*.png`.

**Rationale**: Ponytail minimalism (Principle X): fewest files that work, zero new dependencies, opens in any browser with no build step (FR-005). Hash navigation keeps one file per direction reviewable while covering the full app (FR-004).

**Alternatives considered**: One file per screen (rejected: ~33 files, hard to compare directions); a single page for all three directions (rejected: directions must not bleed into each other visually); React/Vite preview harness (rejected: adds a build step, violates FR-005).

## R4. PNG renders

**Decision**: Render each direction's surfaces to PNG with the already-installed Playwright (`npx playwright screenshot` from the repo root against the local file path, or a throwaway node script using the playwright API if the CLI form needs a served URL). Renders are side deliverables for quick review (FR-005), committed under each direction's `renders/`.

**Rationale**: Playwright ^1.61.1 is already a devDependency; no new dependency (ponytail rung 5). No local test rules are touched: renders are deliverable build steps, not tests.

**Alternatives considered**: Hand screenshots via the app dev server (rejected: mocks are not the app, and the dev server rules are strict); omitting renders (rejected: the owner asked for them as the confirmed default).

## R5. Logo concept per direction

**Decision**: One logo concept per direction with the logo-design skill in fast-track mode: state assumptions, build one symbol (SVG, `viewBox="0 0 256 256"`, solid black first) plus a horizontal wordmark lockup, test at true 16/32 px and in one colour with the skill's audit/preview scripts (`python`, not `python3`, on Windows), then colour it to the direction's palette. The skill's interactive concept checkpoint (show concepts, then wait for the owner before building the kit) is adapted to this repo's review loop: the owner reviews the committed mocks and the coordinator relays feedback.

**Rationale**: FR-006 and SC-004 require legible, distinct marks. Fast track fits a deliverable-only feature where the owner answers once, after review.

**Alternatives considered**: Full logo kit (rejected: explicitly out of scope); no per-direction branding (rejected: owner confirmed the default); one shared mark (rejected: violates the independence requirement).

## R6. Effects/juice treatment (pixelfx)

**Decision**: Each direction carries a short effects note (FR-007): which key moments (swing hit, smelt completion, sale payoff, mine level-up) get what treatment in that direction's visual language, plus optional light CSS keyframe motion where it fits the direction (a tick on the swing button, a glow pulse on smelt progress). Pixelfx informs the treatment vocabulary (hard ramp steps, one focal point, fast-in/slow-out, no `Math.random` in motion) and, for any pixel-art direction, its palette/dither look; full pixelfx sprite integration or engine changes are out of scope (FR-010).

**Rationale**: The owner asked for pixelfx to inform the design work; the spec scopes it as considerations plus light motion, not a VFX implementation.

**Alternatives considered**: Cloning the pixelfx repo and embedding effects into mocks (rejected: heavy, needs a build/render step, violates the no-build-step rule); skipping effects notes entirely (rejected: FR-007 requires them).

## R7. Copy discipline

**Decision**: All user-facing strings in mocks (labels, headings, empty states, tooltips, button text) are written and then scanned against the unslop rule list; zero violations before commit (FR-008, SC-005). Sentence case, straight quotes, no em dashes, no AI vocabulary, active voice, plain verbs.

**Rationale**: Explicit owner requirement; the rules are mechanically checkable.

**Alternatives considered**: Writing first and cleaning at review time (rejected: the scan is cheap to run per direction and cheaper than rework).

## R8. Fonts and offline behaviour

**Decision**: Display and utility faces load from Google Fonts via `<link>` with a full system-font fallback stack in CSS, so a direction degrades gracefully offline. Body face per direction from its token plan.

**Rationale**: Mocks are review artifacts opened in a normal browser; CDN fonts give real typographic personality with zero build step, and fallbacks keep them usable offline.

**Alternatives considered**: Bundled font files (rejected: binary assets, licensing questions, more files); system fonts only (rejected: weakens the "different typography per direction" requirement).

## R9. Presentation viewport

**Decision**: Each direction presents on a 1280×720 landscape stage that scales to fit the window (the same production constraint the real app uses), so every direction is proven feasible inside the shipping viewport. Internal layout freedom is unlimited inside that stage.

**Rationale**: The spec assumption allows free desktop-landscape presentation; matching the production stage keeps a future pick implementable without re-proving fit. PNG renders use the 1280×720 viewport.

**Alternatives considered**: Free-form canvas sizes (rejected: a chosen direction would fail the real app's fixed stage); mobile-first mocks (rejected: out of scope per spec).

## R10. Candidate direction seeds

**Decision**: The implement phase writes three token plans from scratch per R1/R2. Candidate seeds to steer divergence (not binding): a pixel-craft mining rig direction (bitmap type, mineral palette, pixelfx-aligned juice), an industrial machine-room direction (steel/gauge/ledger motifs, engineering typography), and a bright cosmic-survey direction (light theme, orbital instrument motifs). Each seed must pass the anti-default critique before building; the plan is revised or replaced if a seed lands on a known AI default.

**Rationale**: Seeds give the build a starting spread across dark/pixel, dark/industrial, and light themes, maximising divergence on the palette axis while typography and layout stay open for the token plans.

**Alternatives considered**: Fully open brainstorming with no seeds (rejected: risks three shades of one idea, the exact failure the owner forbade); owner-chosen directions (rejected: the owner asked for designer-driven divergence).