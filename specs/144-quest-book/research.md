# Phase 0 Research: Quest Book

All unknowns resolved from live source on `HOT5/144-quest-book` (base 3be07a2), from the spec's frozen inventory, and from a direct probe of the `designs/quest-book.pxo` container. No NEEDS CLARIFICATION remains.

## D1 — Art integration: transcribed code-drawn masks + CSS surfaces, NOT the feature-143 atlas pipeline

**Decision**: the quest book's runtime art is (a) **CSS** for the book surface, panels, selection states, and meters — transcribed from the mock's own stylesheet values — and (b) **small canvas-painted pixel masks** for the 8 quest glyphs (16×12 string masks), the book icon, and the 3 status-stamp patterns (9×9), transcribed 1:1 (masks, palette `{s:#48535a, l:#829098, c:#b48163, h:#edbd95}`, stamp pixel lists) from `designs/quest-book.html` into declarative data. No extraction script, no PNG asset, no cells JSON, no lazy image loader, no new dependency.

**Rationale**:

- **The PXO is not a sprite sheet.** Probe of `designs/quest-book.pxo` (unzipped to a temp dir, `data.json` parsed): 1 frame, 10 full-canvas composited layers — *Frame and book surface, Chapter tabs, Quest rows and selection, Detail panels and meters, Authored pixel illustrations, Quest status stamps,* plus **four rasterized lettering layers** (*Book and chapter / Quest list / Detail / Status lettering*). It is a static desktop composition of the mock, exactly as `designs/README.md` frames it ("Open quest-book.pxo in Pixelorama to edit the desktop composition. Text is rasterized on separate layers"). There are no per-glyph cells to extract; layer rasters are whole-layout images.
- **The book is live UI.** Statuses (Completed/Available/Locked), progress counters, chapter counts, and selection all change at runtime. A rasterized book surface cannot show any of it; extracting the composition would produce a picture of one frozen demo state — useless behind a live overlay.
- **The designer already shipped the runtime art as data.** `designs/quest-book.html` is registered in `designs/README.md` as a "Review and **runtime** source": its `glyphs` map is 16×12 character masks, `statusPixels` are 9×9 pixel lists, `palette` is 4 colors, and `paintIcons` draws them with `fillRect` on tiny canvases (`image-rendering: pixelated`). Transcribing these constants verbatim is parity by construction — zero invented art (FR-009/SC-004 art audit passes trivially) and `designs/` stays read-only.
- **The repo already has the pattern** (ponytail rung 2): `PixelIcon.tsx` paints string-mask canvases with a palette map; `OreSprite.tsx` shows the per-icon canvas component shape. The quest glyphs differ from `PixelIcon` masks (16×12 grid, its own palette), so they live as their own data + a small painter inside the new component rather than extending `PixelIcon`'s alias/shade machinery.
- **Feature 143's atlas pipeline fits only pre-drawn sheets.** `mine-veins.pxo` was a genuine 400×425 cell sheet (25px pitch, CSV-indexed) — extraction made sense there. Re-running that pipeline shape here would add an extraction script, a vendored PNG, and a loader for art that the runtime source already provides as ~120 lines of constants.

**Alternatives considered**:

- *Extract glyphs from the PXO's "Authored pixel illustrations" layer into an atlas (feature-143 pattern)*: the layer is a full-canvas raster of the composed layout, not a cell grid; locating per-glyph cells would require manual slicing of a static mock whose masks the HTML already publishes precisely. More machinery, same pixels, worse fidelity path. Rejected.
- *CSS-only (borders/gradients for glyphs)*: CSS cannot faithfully render the pixel masks without inventing shapes — violates FR-009. CSS for **surfaces** is kept (that is precisely what the mock does). Rejected as a total approach.
- *Canvas-render the whole book*: loses DOM semantics (buttons, lists, `aria-current`, keyboard order) the spec requires (FR-015) and fights the app's React shell. Rejected.
- *Ship the PXO layer PNGs as background images*: static, text-rasterized, cannot reflect live state; also introduces asset files the ponytail ladder refuses when constants suffice. Rejected.

## D2 — Quest copy location: new content module `src/content/quest-book.ts`

**Decision**: FR-008 copy — chapter names (Handwork / Metallurgy / Steam Power), per-quest descriptions, objective labels, and reward texts — is authored as declarative data in a new `src/content/quest-book.ts`, transcribed verbatim from the mock's `chapters` array. Shape: an ordered chapter list (`name` + goal ids) plus a per-goal copy record (`description`, `objectiveLabels` aligned to the goal's event order, `reward`, glyph key). Goal **ids and titles are reused** (`steam.ts` `GoalDef`, `GOAL_TITLES` in `steam-selectors.ts`) — never duplicated.

**Rationale**: Constitution II — display copy is content, not component strings; the spec forbids ad-hoc strings in components (FR-008). `steam.ts` stays frozen (goal mechanics data); the book's presentation copy is a separate concern with its own module, so neither file grows bespoke branches. The mock's per-objective `current` values are demo placeholders and are **not** transcribed (spec assumption: live counters replace them); only labels/targets come from the mock, and targets already exist in `GoalDef.events` — the module carries labels only, so there is no second source of truth for targets.

**Validation**: ids in the module must cover exactly the 12 `steamContent.goals` ids, and each `objectiveLabels` length must equal the goal's expanded objective count (events, with the proof event expanding to 3 — D4). One CI unit test asserts both (plus glyph-key coverage); no load-time validator extension (ponytail: the content is static transcription, a test is the smallest check that fails when it drifts).

**Alternatives considered**: extending `GOAL_TITLES`-style records inside `steam-selectors.ts` — mixes authored copy into the state layer and bloats a selector module; copy is `content/`, selectors are `state/`. Embedding strings in `QuestBook.tsx` — explicitly forbidden by FR-008. Rejected.

## D3 — Live quest data: new pure selector `selectQuestBook(state, content)` in `steam-selectors.ts`

**Decision**: a new exported pure function returns, for **all 12 goals** (including prerequisite-unmet ones the existing `view.goals` hides): `status` ("completed" when `state.facts[id] === true`; "locked" when `requirementMet(state, goal.prerequisite)` is false; "available" otherwise), per-objective `{current, target, met}` via the existing private `eventProgress`/`eventTarget`, and the incomplete prerequisite quest titles (from `GoalDef.prerequisite` fact terms + `GOAL_TITLES`) for the mock's "Requires …" line. The component joins selector output with D2 copy by goal id; chapter grouping is authored data, not derived.

**Rationale**: Constitution IV — UI never computes gameplay; status/progress derivation is pure state logic and belongs beside the existing goal helpers (`requirementMet`, `eventProgress`, `goalProgress`), which it reuses rather than reimplements. FR-007 demands derivation from game data, never hardcoded. Keeping `view.goals`/`goalCount` in `selectSteamView` unchanged preserves the existing selector API and its unit-test coverage (`SteamMvpScreen.test.tsx:191`).

**Alternatives considered**: computing status in the component — violates IV. Reusing `view.goals` — hides locked goals, contradicting FR-005 ("all 12 including Locked"). Adding a parallel state-store action — none needed; the book is a pure read. Rejected.

## D4 — Proof quest objectives: expand the proof event to its batches/ticks/output triple

**Decision**: `q-steam-proven`'s single `proof` event surfaces as **three** objective rows matching the mock: batches (`state.proof.batches` / 6), supplied ticks (`state.proof.ticks` / 30), copper ingots (`state.proof.output["copper-ingot"]` / 12). The selector expands proof events to three `{current, target, met}` entries in that order; D2's `objectiveLabels` for the goal carry three matching labels. Targets come from the event's authored `batches`/`ticks`/`output` fields; the ingot target uses the event's own `output` amount (UI-only `toNumber()` formatting per Principle III).

**Rationale**: the mock's detail page defines exactly these three rows (spec Edge Cases pins the labels), and `state.proof` (engine `src/engine/steam.ts:54`) already tracks all three. The old pinned panel showed only batches; the book shows the full proof per the mock. Completion status still derives from the goal **fact** (FR-007), so a proof-counter reset after completion does not flip the stamp.

**Alternatives considered**: one aggregate row ("repeat batches" like the old panel) — fails the mock-parity requirement (SC-004 field-by-field). Rejected.

## D5 — Removal scope: panels, pin plumbing, and dead selector outputs

**Decision**: remove from `SteamMvpScreen.tsx`: the `questPanel` JSX (lines ~1407–1454: heading, `#pin-name`, `#pin-progress`/`#pin-meter`, `#pin-jump`, `#stock-jump`, `#pin-help`), the `goalsPanel` JSX (~1522–1546), the `pin` state (~240) and its auto-advance/announcement effects (~286–294, ~320–340), `handleGoalClick`, `handleStockJump`, `pinWon`/`pinJumpTarget`/`pinJumpHidden`/`pinJumpText`/`pinHelp` derivations (~543–557), and the `{questPanel}{goalsPanel}` slots in the side ledger (~1873–1874). Remove from `steam-selectors.ts`: the `pinnedGoalId` parameter of `selectSteamView` and its `pinnedGoal`/`pinnedHelpBlocker` outputs (~140–141, 750, 863–868, 922–923) — dead once the UI is gone. Keep: `jumpTo` (still used by boiler/fuel/processor/offline/pickaxe jumps), `view.goals`/`goalCount`, `goalJump`, all other panels. Remove the supporting CSS (`.steam-screen .quest*`, `.quest-row`, `.quest-list`, `.quest-links`, `#pin-*`, `#quest-*` rules incl. responsive variants at ~1083–1178, 1247, and wallet/token rules ~1020–1023, 1127–1135, 1269, 1281–1285). **Do not touch** the unmounted `MineScreen` subtree.

**Rationale**: FR-001 enumerates exactly these sites; the spec's exhaustive scan found no others. Deletion over addition (ponytail): leaving the pin parameter as an ignored argument would keep dead selector outputs and a misleading signature. The side column keeps its scene caption + scene surface (contract 118/FR-011).

**Alternatives considered**: keeping the selector pin outputs and passing `null` — dead code with a lie in the signature; a follow-up spec would just delete it. Rejected.

## D6 — Top-bar swap: one button in the wallet's slot

**Decision**: replace the `.wallet` `<div>` (four `#bar-*` tokens, `SteamMvpScreen.tsx:1748–1785`) with a single `<button id="open-quest-book">Open quest book</button>` occupying the same bar position (`.wallet`'s `margin-left: auto` placement carries over so brand/era stay left, Settings chip stays top-right). Brand, era text, Settings chip, and the six-tab rail are untouched. Resource counts remain in the Inventory ledger (`stockPanel` — not touched). The button meets the ≥44px touch-target contract at all reference widths; at ≤688/≤470/≤365 the bar rules keep it reachable without horizontal overflow (FR-002/FR-015, US1 scenario 4).

**Rationale**: FR-002 pins the replacement to the same position; the owner's words are "instead of displaying … it should say 'open quest book'". A button (not a link/route) matches the overlay assumption (spec Assumptions: no new route or tab).

**Alternatives considered**: keeping a compact counter next to the button — the owner asked for the counts to be replaced, and FR-002/SC-001 require zero resource tokens in the bar. Rejected.

## D7 — Overlay mechanics: conditional mount, focus move/restore, Escape

**Decision**: `QuestBook` mounts conditionally inside `SteamMvpScreen` when `bookOpen` (local `useState`, session-only — same persistence class as the old pin). Open: focus moves into the book (first chapter control); close (close control **or** Escape): unmount + focus returns to `#open-quest-book`. The book traps Tab within itself while open. The game keeps ticking behind it (no pause — spec Edge Cases); progress re-reads live state on every render, so closing shows updated counts. The existing Escape handler for the Settings popover (~355–371) is unaffected; when both are open, Escape closes the book first (book is topmost).

**Rationale**: FR-004/FR-015 and the spec's accessibility edge case ("traps/restores focus around open/close"). Conditional mount gives the closed-state DOM its zero-cost guarantee and makes the smoke-test `.quest` count deterministic (D8). The repo already has the Escape-listener pattern in this file.

**Alternatives considered**: a portal/route — spec assumes an in-shell overlay; a portal adds nothing inside the single scaled stage. Persistent mount + `hidden` — keeps 12 quest rows in the DOM always, complicates the `.quest` count contract and a11y tree. Rejected.

## D8 — Test sweep scope (FR-012)

**Decision**:

- `tests/smoke/steam-mvp.test.tsx:106` — `expect(container.querySelectorAll(".quest")).toHaveLength(1)` is stale: the book is closed by default, so `.quest` count is **0**. Update to assert 0 (closed) and add coverage: click `#open-quest-book` → book visible with 12 quest rows; Escape → closed, focus back on the button. The adjacent global id-uniqueness assertion (~line 108) must stay green — new book ids follow the same unique-id discipline.
- `tests/unit/ui/SteamMvpScreen.test.tsx:175` — `selectSteamView(state, steamContent, "tower", "q-wood")` drops the 4th argument (D5 signature change). Line 191's `view.goals` assertion is untouched (selector output kept).
- **New** `tests/unit/steam/quest-book.test.ts` — selector: fresh profile → 4 Available at 0 progress, 8 Locked with correct Requires titles; after the wood gather fact → Handwork count 1/4, `q-wood` completed; proof expansion targets (6/30/12). Content module: 12-id coverage, objective-label counts, glyph-key coverage (D2 validation).
- Re-verified sweep (tasks step repeats the greps): `#bar-wood|#bar-flint|#bar-copper-ingot|#bar-iron-ingot`, `#pin-*`, `#quest-title|#quest-total|#quest-goals|#goal-details|#goal-*`, `stock-jump`, `.quest-row|.quest-list|.quest-links`, `handleStockJump|handleGoalClick`, `pinnedGoal|pinnedHelpBlocker` across `tests/` — current tree matches only the two files above (spec's exhaustive grep confirmed; plan-step grep re-confirms).
- The smoke combat-regex gate stays green: transcribed quest copy contains no banned words.

**Rationale**: the spec pins one known stale site; the D5 signature change adds a second, found here. Mapping tests replace the old appearance assertion; DOM-only verification per FR-013.

**Alternatives considered**: keeping `.quest` at 1 by mounting the book hidden — rejected by D7 (persistent mount) and would encode the old expectation anyway.

## D9 — frontend-design gate placement and verification constraints

**Decision**: `/frontend-design` runs as the **first implement-step task**, before any UI code (Principle XII). Its input is binding-design-free by construction: the designer mock IS the design standard (US4), so the gate's job is structural adaptation review — overlay placement inside the fixed 1280×720 stage, media-query mapping (mock's 950/720 breakpoints vs the game's window-driven ≤688/≤470/≤365 rules), touch-target and stacking conformance, and the token/button bar swap — reviewed via **DOM/CSS/state checks only**: no screenshots, no image reads anywhere (owner removed vision; FR-013). Post-implement verification is headless Playwright against a dev server on a **non-5173 temporary port**, text-only verdicts, server killed after.

**Rationale**: the task brief places the gate "before/within implement"; feature 143's D9 precedent runs it at implement-step start. The mock's verified 320–1200px behavior is the acceptance reference, so the gate reviews adaptation, not invention.

**Alternatives considered**: running the gate at plan step — would freeze adaptation verdicts (media queries, focus order) before any code exists to review; the implement-step gate reviews real DOM. Rejected.