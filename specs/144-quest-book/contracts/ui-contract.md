# UI Contract: Quest Book

Module seams this feature adds or changes, the DOM contract of the new surfaces, and the frozen contracts it must preserve. DOM-only verification throughout (FR-013): every guarantee below is checkable via DOM queries, CSS text, and state reads — no screenshots, no image reads.

## New seams

### `src/content/quest-book.ts` (authored content)

- Exports the chapter list, per-goal copy record, glyph masks, glyph palette, and status-stamp data (shapes in [data-model.md](../data-model.md)). Constants transcribed verbatim from `designs/quest-book.html` (read-only source). No imports from `ui/`; plain data + types only.

### `selectQuestBook(state, content): readonly QuestBookEntry[]` (`src/state/steam-selectors.ts`)

- Pure; returns entries for **all 12 goals** including locked ones (differs from `view.goals`, which hides prerequisite-unmet goals and stays unchanged).
- Reuses the module's existing private helpers (`requirementMet`, `eventProgress`, `eventTarget`, `GOAL_TITLES`); no new engine or state reads.
- Proof event expands to the batches/ticks/ingots triple (research D4).

### `QuestBook.tsx` (`src/ui/components/`)

- Props: none beyond what `SteamMvpScreen` passes for close/focus-restore wiring (or self-contained with a callback — implement-step decision under the frontend-design gate; the DOM contract below is fixed either way).
- Renders glyph/stamp canvases (16×12 and 9×9 backing stores, CSS-scaled, `image-rendering: pixelated`, `aria-hidden`) — same painting idiom as `PixelIcon`/`OreSprite`; null-`getContext` guards for jsdom parity.
- Session-local selection state only; never dispatches game actions.

## DOM contract — quest book overlay

Structure mirrors `designs/quest-book.html` (the reference standard); ids/classes the tests and a11y tree depend on:

| Element | Identity requirement |
|---|---|
| Overlay root | `role="dialog"`, `aria-modal="true"`, labelled by the book title ("Quest Book"); mounted only while open (closed state contributes zero nodes) |
| Masthead | eyebrow "Infiniti Tower · Steam Age" + `h1` "Quest Book"; book glyph canvas |
| Chapter nav | list of chapter buttons — "All chapters" + Handwork / Metallurgy / Steam Power — each with a completion count `n/4` and an accessible label "n of 4 completed"; selected chapter uses the mock's pressed semantics (`aria-pressed`) |
| Quest ledger | one button per quest in the visible chapter(s): glyph canvas + quest name + status stamp; selected quest uses `aria-current`; stamp text is exactly "Completed" / "Available" / "Locked" |
| Detail page | hero (chapter label, title, status stamp, icon plate), description paragraph, "Requires …" line only when locked (incomplete prerequisite titles, lowercased, "and"-joined, per mock), Objectives list (label, `current / target`, progress track; met styling when `met`), Rewards paragraph, "Back to quests" control |
| Close control | visible close button + Escape closes; focus moves into the book on open and returns to `#open-quest-book` on close; Tab trapped while open |
| Ids | every `id` in the document stays globally unique (smoke-test invariant); quest rows/chapter buttons are reachable by accessible name (role + text) so tests need not depend on internal ids |

Wording contract: all quest text (titles, descriptions, objective labels, rewards, chapter names, status words) matches the mock verbatim; live numbers replace the mock's demo placeholders.

## DOM contract — top bar

- The four `#bar-wood` / `#bar-flint` / `#bar-copper-ingot` / `#bar-iron-ingot` tokens and the `.wallet` container are **gone**; in their place one button, id `open-quest-book`, accessible name "Open quest book", min 44px touch target at every reference width.
- Preserved unchanged: pixel mark, brand "Infinity Miner", `#era` era text, Settings chip (`#settings-toggle`, `#settings-popover`) top-right on every tab, six-tab rail order.
- Resource counts remain visible in the Inventory tab ledger rows (`#ledger`) — removal is top-bar only (FR-003).

## DOM contract — side column (removal)

- After the change, `aside.summary > .side-ledger` contains the scene caption and scene surface plus their existing companions — and **no** quest panel, goals list, pin controls, or jump buttons.
- Removed identities (must return zero DOM matches on every tab): `#quest-title`, `#quest-total`, `#pin-name`, `#pin-progress`, `#pin-meter`, `#pin-jump`, `#pin-help`, `#stock-jump`, `#goal-details`, `#quest-goals`, `#goal-*` rows, `.quest-row`, and the old `.quest` panel section.
- Note: the new book's quest-row class may reuse mock naming (`.quest`) **inside the overlay only**; with the book closed the count is 0 (smoke-test re-base, research D8).

## Changed seam (signature change)

### `selectSteamView(state, content, tab)` — pin parameter removed

- 4th parameter `pinnedGoalId` deleted; `pinnedGoal` / `pinnedHelpBlocker` outputs deleted from the view type. All other outputs (`goals`, `goalCount`, stock rows, actions, blockers…) unchanged. Call sites: `SteamMvpScreen` (3) and `tests/unit/ui/SteamMvpScreen.test.tsx:175` (1) — swept in the same change.

## Preserved frozen contracts (FR-011)

| Contract | Guarantee |
|---|---|
| 116 — mine field art frozen | Zero diff under vein/field art modules; feature-143 seams (`veinAtlas.ts`, `OreSprite.tsx`, extraction script) untouched. |
| 118 — shell contracts | Six-tab Forest-first rail, desktop 65/35 split, persistent right scene column, Settings chip on every tab, ≥44px touch targets, responsive bar rules: preserved. The side column keeps its scene caption + scene surface; only the quest panels leave it. |
| 136 — square scene surface | Scene surface geometry untouched. |
| 137 — square canvas fill + geometry | Scene canvases (500×500 Forest/Mine) and their CSS untouched. |
| 138 — forest trees | Forest scene untouched. |
| 140 — river flow | Riverbank art/flow untouched. |

## Scope guards (diff-level, verified at review)

- Zero diff under `designs/`, `src/engine/`, `src/lib/`, `src/content/steam.ts`, `src/content/mining.ts`.
- Save schema untouched (steam v22 / coal v21); no migration; pre-feature saves load with progress intact (SC-007).
- No resolver, tick, economy, or dispatch change — the book never dispatches; `MineScreen` subtree unmounted dead code untouched.
- Smoke combat-regex gate: transcribed copy adds no banned words; gate stays green.
- Zero code comments introduced (owner rule); npm only; tests run in CI only.
- Verification: headless Playwright DOM checks on a non-5173 temporary port; dev server killed after; text-only verdicts (no screenshots/image reads).