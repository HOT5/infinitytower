# Contract: UI Mock Deliverable (038)

The contract a direction's deliverable must satisfy to be accepted. Reviewed per direction at implementation time and re-checked against the spec's acceptance scenarios.

## File contract

1. `docs/mocks/038/index.html` lists the three directions (name, one-line idea, link) and nothing else.
2. Each direction directory contains `index.html`, `brand/symbol.svg`, `brand/lockup.svg`, and `renders/*.png`.
3. Zero files outside `docs/mocks/038/` and `specs/038-ui-mock-designs/` change in this feature (`git diff --stat` proof, SC-006).

## Page contract (per direction `index.html`)

4. Opens from the filesystem (`file://`) with no server and no build step; works offline except font CDN links, which degrade to the fallback stack (R8).
5. Presents a 1280×720 landscape stage scaled to fit the window (R9).
6. Hash navigation reaches all 11 surfaces: `#mine`, `#inventory`, `#equipment`, `#shop`, `#market`, `#furnace`, `#research`, `#shell` (top bar treatment), `#settings`, `#dialogs`, `#admin`. Surface ids may differ per direction only if the entry page documents them.
7. Each surface renders without console errors and shows the surface's real game shape with compact-notation mock data (FR-011).
8. No combat content in any surface or string (FR-003): the combat-regex vocabulary (enemy, HP, attack, defence, combat, fight) does not appear as game content.
9. The game loop is walkable end to end inside one direction: mine ore, smelt bars, sell at market, spend on research/upgrades, see shafts and progression (US1 scenario 3).

## Brand contract (per direction)

10. `symbol.svg` uses `viewBox="0 0 256 256"`, path-constructed letterforms only (no live `<text>`), no embedded rasters or filters.
11. The mark stays legible at true 16 px and in one colour (SC-004); audited with the logo-design skill scripts.
12. The lockup embeds or inlines the symbol and the wordmark at locked relative sizes.

## Token-plan contract (per direction, pre-build)

13. A token plan (4-6 named hex colours, type roles, one-sentence layout concept, one signature element) exists and is recorded in the direction's effects/notes area of the entry page or a `brand/NOTES.md` beside it.
14. The plan was self-critiqued against the three known AI-design defaults and the current Charcoal Forge baseline before the HTML was written (R1/R2); the critique outcome is noted.
15. No two directions share a defining element: palette family, typeface role, layout skeleton, or brand (FR-001, SC-001).

## Copy contract

16. Every user-facing string passes the unslop rule list; a scan for the banned patterns (AI vocabulary, em/en dashes, chatbot phrases, decorative emoji) returns zero hits across all three directions (SC-005).

## Effects contract

17. Each direction carries an effects note naming the treatment for swing hit, smelt completion, sale payoff, and mine level-up in that direction's language (FR-007).
18. Motion, where present, is light CSS only; no engine code, no `Math.random()` in any motion, reduced-motion respected where practical.

## Render contract

19. Renders cover every surface of every direction at a 1280×720 viewport, committed under `<direction>/renders/` (FR-005, SC-002/SC-003 evidence).