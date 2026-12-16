# Specification Quality Checklist: ITRTG-Style UI Redesign

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-16
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details in spec.md (palette/hex/CSS live in design-notes.md, the gate output)
- [x] Focused on user value: density, loot-grid feel, feedback, coherence
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed (scenarios, requirements, success criteria, assumptions)

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable: screenshot pairs, tooltip interaction checks, line-count and `!important` diff checks, reduced-motion emulation
- [x] Success criteria are measurable
- [x] All acceptance scenarios defined (7 user stories, 22 scenarios)
- [x] Edge cases identified (max tier, zero miners, all discovered, long numbers, small windows, reduced motion, keyboard)
- [x] Scope clearly bounded: `src/ui/` only; engine/state/content/save/public props untouched (FR-013)
- [x] Dependencies and assumptions identified (CI-only tests, fixed 1280×720, shipped content counts)

## Feature Readiness

- [x] FRs map to user stories and success criteria
- [x] Test-contract preservation is an explicit requirement (FR-012) with the contract enumerated in contracts/ui-theme.md
- [x] Frontend-design gate (Principle XII) satisfied by design-notes.md before implementation
- [x] No combat-era vocabulary in planned copy (smoke regex gate)

## Notes

- The spec deliberately does not pick the rarity colours or layout metrics — those are design-notes.md's job (gate output), keeping the spec technology-agnostic.
- CI-only test policy means FR-012/contract preservation carries the regression weight that local test runs normally would; the contract file lists every asserted selector verbatim.
- Screenshot evidence is part of the deliverable (SC-001): before-captures are taken on the clean tree before any edit.
## Revision R1 — ore iconography (owner feedback, PR #28)

- [x] Every ore type in `src/content/mining.ts` has a recognisable per-material motif (rocks chunk + characteristic-colour metal veins/nuggets/crystals/glow), specified in design-notes.md §9
- [x] Inline SVG only, Charcoal Forge palette, no external assets, no copied third-party art
- [x] Applied to all ore surfaces via the single `OreIcon` swap: Inventory cards, undiscovered silhouettes, Market rows, Mine vein channels, Haul rail, topbar wallet chips
- [x] `OreIcon` public API and all CI test contracts unchanged; typecheck/lint/build green; after-screenshots re-captured

## Revision R3 — owner variant C «Глубина» (PR #28)

- [x] Ore icons float without tile containers on Inventory, Market, Mine channels, Haul rail, wallet chips; `ORE_BG` dead code removed
- [x] Icon sizes raised (56/46/40/36/26/20px per surface) within the fixed 1280×720 stage
- [x] Darkened depth surfaces with radial top light, vignette, soft shadow per owner recipe; rarity bars/tooltips/aria contracts untouched
- [x] `drop-shadow` under every ore icon; reduced-motion unaffected (static filter)
- [x] typecheck/lint/build green; after-screenshots re-captured

## Revision R4 — background rollback (PR #28)

- [x] All §10 depth-surface changes reverted; backgrounds/panels/cards identical to pre-variant-C branch state (diff-verified: only icon-treatment hunks remain in styles.css)
- [x] Variant C kept only as icon treatment: bigger floating icons with drop-shadow, no containers
- [x] After-screenshots re-captured against restored backgrounds; gates green

## Revision R5 — composite float receipt (PR #28)

- [x] Float receipt shows ore illustration + accent-coloured +N + name; multiple ores fan out without overlapping
- [x] Existing float-pop animation and prefers-reduced-motion hide retained; CI text contract preserved
- [x] typecheck/lint/build green; mine screenshot re-captured

## Revision R6 — float pill «Крупнее и с воздухом» (PR #28)

- [x] Icon 30px, +N and name 22px; pill backdrop rgba(10,14,12,.85) + rgba(255,255,255,.1) border, fully rounded
- [x] Float starts clear of the MINE button edge with flight headroom (screenshot-verified, not touching)
- [x] Fan offsets, reduced-motion hide and CI +N NAME contract preserved; gates green; mine screenshot re-captured

## Revision R7 — faster float (PR #28)

- [x] --motion-float 0.45s; keyframes hold opacity to 55% then collapse (flight stays readable)
- [x] Fast-click burst verified: one float set at a time, fully faded well under 800ms
- [x] Gates typecheck/lint/build green; CI watched on the pushed commit

## Revision R8 — Equipment tooltip fixes (PR #28)

- [x] Locked-card tip opaque (group opacity moved to non-tip children)
- [x] Row-1 tips flip below card; no tip box outside the 1280×720 scene (measured y ≥ 0)
- [x] Hovered/focused row z-index 40 so the tip paints above sibling rows
- [x] Single tip: hover suppresses focus-revealed tips on other rows (shared :has guard)
- [x] Before/after Equipment hover screenshots captured; gates typecheck/lint/build green

## Revision R9 — tooltip not stuck after click (PR #28)

- [x] Tip reveal bound to :hover + :focus-visible only; mouse click/focus does not reveal
- [x] Click then mouse-away → tip opacity 0 (probe-verified; old CSS reproduced stick at 1)
- [x] Keyboard Tab still reveals tip with focus ring (accessibility intact)
- [x] Before/after screenshots (before-eq-click / after-eq-click / after-eq-keyboard); gates green
