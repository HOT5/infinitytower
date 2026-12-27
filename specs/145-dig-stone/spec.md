# Feature Specification: Mine — Always-Available Dig Stone

**Feature Branch**: `HOT5/145-dig-stone`

**Created**: 2026-12-27

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner request (Orca item 147), verbatim Russian: "Добавь что в mine, всегда есть клавиша чтоб копать просто stone, потому что походу нет возможности сейчас получить это" — add to the Mine screen an always-available key/button to dig just plain stone, because right now there seems to be no way to obtain it.

## Background — what exists today (frozen inventory)

### The Mine screen the owner sees

- `App.tsx` renders only `SteamMvpScreen`; the whole `MineScreen` subtree is unmounted dead code (same finding as specs 143/118/144 — out of scope here).
- The **Mine tab** (`section#mine` in `SteamMvpScreen.tsx:1492-1535`) contains exactly today:
  - heading + tool-state line (`#tool-state`: "Bare hands" or "<pickaxe> · equipped");
  - intro copy "Walk the rock field to find veins and break blocks to identify them. Prospected veins can be mined from anywhere.";
  - `#vein-counter` ("prospected veins: N of max (120)") + optional `#identifying-progress`;
  - `#mine-controls`: `#discover-vein` ("Prospect a new vein") and `#mine-block` ("Mine block") — **both pickaxe-gated** (`equippedTier > 0`; reason lines "Craft a pickaxe first in the Workshop." / "Bare hands move no rock. Craft a pickaxe in the Workshop.");
  - `#vein-list`: discovered vein rows (`mine-vein-<index>`) — GTNH-style ore veins mined through the vein engine, also pickaxe-gated ("Too hard for your pickaxe.").
- Scene column on the Mine tab: the `VeinField` canvas (`canvas.vein-field`) — display-only under the frozen 116 contract; it has no pulse/animation API.

### Stone: where it exists and why the owner cannot reach it

- `stone` is a **Steam resource** (`steamContent.resources`). Total demand across the Handwork→Steam chain: stone pick recipe (2 wood + 2 stone → emits `q-pick`), furnace (8 stone), boiler (2 stone), processor (2 stone) — **14 stone**.
- Exactly **one** gather source exists: `mine-stone` (`src/content/steam.ts:119`) — tab "Mine", requirement **EMPTY (always available)**, gain `{ stone: 1 }`, label "Collect loose stone", verb "Collect". The engine's `applyGather` (`src/engine/steam.ts:367-379`) adds +1 stone to the Steam inventory and bumps the goal counter for `q-stone` (event: gather `mine-stone` ×2; quest copy: "Pick up loose stone in the Mine").
- **The gap**: the Mine tab renders **no Steam source rows at all**. `selectSteamView(..., "mine")` produces the `gather-mine-stone` row, but `section#mine` renders only its vein controls and vein rows; the `rows` list is rendered only on the Power and Tower sections. The single surface where "Collect loose stone" appears as a button today is the **Inventory tab's gather lane** (`#inventory-gather` → `gatherRows`, asserted by `tests/unit/ui/SteamMvpScreen.test.tsx:115`). The quest text says "in the Mine", the Mine tab itself has no stone button — the owner's "no way to get stone" is true of the Mine tab.
- The **vein world** (`dispatchVein`) has no stone at all: `veins.ts` materials are GTNH ores/rocks and its gather sources are only `forest-wood` and `forest-flint`. The stone the quest chain needs is the **Steam inventory** resource.

### The established button-triggered dig pattern (Forest, 141/142)

- `#forest-actions` renders visible labeled `VeinRow` entries through `renderVeinRow`: icon + noun/detail + inputs/outputs text + labeled `<button>` + reason line.
- The riverbank rows (Dig clay / Dig gravel / Dig dirt / Fill up bucket) dispatch **Steam gather commands** (the same commands the Power/Inventory rows dispatch) through `onRiverbankPress`: inventory diff around the dispatch → announcement "Dug 1 clay." / "Collected 1 gravel." in the `#feedback` live region + a scene pulse via `ForestScene.pulse()`.
- Forest wood/flint rows dispatch vein-world gathers; both kinds coexist on one tab — the Mine tab may likewise mix vein controls with a Steam-gather row.
- Scene canvases are **display-only**: zero interactive elements inside the scene surface; canvas clicks never change stock (tested). `VeinField` has no pulse API and its render is frozen by 116 — feedback for a Mine button is the announcement.
- `PixelIcon` already ships a `stone` icon mask (`PixelIcon.tsx:23`); 143's designer atlas covers ore/vein sprites — no new art is needed.

### Tests encoding the Mine tab (sweep targets — recurring CI-breakage class)

- `tests/unit/ui/SteamMvpScreen.test.tsx:42-53` — arrow-key routing onto the Mine tab + intro-copy assertion.
- `tests/unit/ui/SteamMvpScreen.test.tsx:219-228` — scene swap per tab (Mine → `canvas.vein-field`).
- `tests/unit/ui/SteamMvpScreen.test.tsx:335-369` — prospect bare-hand lock, reason text, 0/10 identification readout.
- `tests/unit/ui/SteamMvpScreen.test.tsx:101-120` — Inventory gather lane: `#gather-mine-stone` must stay non-null.
- `tests/smoke/steam-mvp.test.tsx:55-79` — Mine flow: `#vein-counter` text, `#discover-vein`, `#mine-block`, `mine-vein-<n>` row button.
- Verified by grep: **no test today asserts the Mine tab's button/row counts** (all Mine assertions address elements by id). The tasks step must re-verify the full sweep exhaustively and add coverage for the new button.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dig plain stone from the Mine tab, always (Priority: P1)

The player on a fresh profile, bare hands, no quests done, opens the Mine tab and finds a visible labeled "Dig stone" button that works immediately. Each press digs one plain stone into the Steam inventory — the same ledger the quest book tracks — so the "Collect loose stone in the Mine" quest becomes literally true and the stone-pick / furnace / boiler / processor costs become reachable from the Mine tab itself.

**Why this priority**: This is the owner's ask verbatim — "всегда есть" (always there). Without the always-available button on the Mine tab, nothing else in this feature matters.

**Independent Test**: Load a fresh profile; go to the Mine tab; the Dig stone button is present and enabled with bare hands; press it twice; Steam inventory stone reads 2 and quest `q-stone` reads 2/2. Fully DOM-testable, zero gameplay prerequisites.

**Acceptance Scenarios**:

1. **Given** a fresh profile (bare hands, before `q-pick`), **When** the Mine tab renders, **Then** a labeled "Dig stone" button is present inside the Mine panel and is enabled (no `aria-disabled`, no reason line) — no pickaxe, quest, or era is required.
2. **Given** the Mine tab, **When** the player presses "Dig stone", **Then** exactly +1 stone is added to the Steam inventory, the button stays immediately pressable, and the feedback live region announces the dig.
3. **Given** 0 stone, **When** the player presses "Dig stone" twice, **Then** the quest book's "Collect loose stone in the Mine" quest shows 2/2 and flips to Completed (its gather event tracks this source).
4. **Given** any profile state — bare hands, pickaxe equipped, vein field exhausted, or Steam Age complete — **When** the Mine tab renders, **Then** the Dig stone button is present and enabled; it is never gated, never hidden, and never replaced by a reason line.
5. **Given** a save from before this feature, **When** the game loads, **Then** all progress is intact and the Dig stone button works with the existing stone balance (no save change).

---

### User Story 2 - Press-to-response feedback consistent with the Forest riverbank (Priority: P1)

Pressing "Dig stone" answers the press the way the Forest riverbank buttons do: an announcement in the feedback live region carrying the dig verb and the gained amount, while the Mine scene canvas stays a pure display — no new canvas animation, no interactive elements inside the scene surface.

**Why this priority**: The owner's pattern standard is the 141/142 riverbank feel (visible labeled row, press triggers the response); feedback that diverges would read as a different system. It rides on US1 but is separately testable.

**Independent Test**: Press the button once on a fresh profile; the `#feedback` live region contains the dig announcement with the gained amount; the scene column (canvas attributes, element count, absence of interactive children) is identical before and after; reduced-motion and normal motion behave identically (the response is text).

**Acceptance Scenarios**:

1. **Given** the Mine tab, **When** "Dig stone" is pressed successfully, **Then** the announcement in `#feedback` follows the riverbank wording pattern — proposed: "Dug 1 stone." (dig verb + gained amount).
2. **Given** the Mine scene, **When** any number of digs happen, **Then** the `VeinField` canvas is untouched: same attributes, zero interactive elements inside the scene surface, no animation state changes (display-only contract holds).
3. **Given** reduced motion enabled, **When** "Dig stone" is pressed, **Then** the grant and announcement still occur unchanged (the response is text, so reduced motion has nothing to suppress).

---

### User Story 3 - Nothing else moves: contracts, neighbors, and the test suite stay green (Priority: P2)

The new Mine row is purely additive. The Forest tab's six action buttons and their announcements, the Inventory gather lane's "Collect loose stone" row, the vein prospect/mine flow, the quest book, and every frozen contract (116/118/136/137/138/140/142/143/144) keep their exact current behavior; tests encoding the Mine tab are swept or extended in the same change instead of left broken.

**Why this priority**: Contract-preservation and the test sweep are the quality half of the feature; US1/US2 deliver the value on their own.

**Independent Test**: DOM-diff the Forest tab (six buttons, ids, announcement wording), the Inventory gather lane (`#gather-mine-stone` present), and the Mine vein flow (existing Mine-tab assertions pass unchanged or are intentionally updated by the sweep); run the quality gates and the CI suite.

**Acceptance Scenarios**:

1. **Given** the Forest tab, **When** it renders after this feature, **Then** `#forest-actions` still contains exactly its six buttons (`#vein-gather-wood`, `#vein-gather-flint`, `#forest-water`, `#forest-clay`, `#forest-gravel`, `#forest-dirt`) with unchanged labels and announcements (142 contract).
2. **Given** the Inventory tab, **When** it renders, **Then** the "Collect loose stone" row (`#gather-mine-stone`) is still present and behaves as today (label, enablement, dispatch).
3. **Given** the Mine tab's vein flow, **When** prospect/mine-block/vein-row actions run, **Then** their gating, reason texts, counters, and dispatches are unchanged (116 frozen behavior).
4. **Given** the shell, **When** measured, **Then** the six-tab rail, 65/35 split, persistent scene column, square scene surfaces, and ≥44px touch targets are unchanged (118/136/137), with no horizontal overflow at 365px on the Mine tab.
5. **Given** the change, **When** the quality gates run, **Then** typecheck, lint, and build are green, the swept/added test files pass in CI, and zero code comments are introduced.

---

### Edge Cases

- **Legacy save** (`state.legacy` defined): the extra mine-gold source logic is untouched; Dig stone behaves identically (it was never legacy-gated).
- **Vein field exhausted** (all 120 cells prospected) or **Steam Age complete**: Dig stone stays present and enabled — it has no dependency on vein or quest state.
- **Rapid repeated presses**: each press grants exactly +1 (no cooldown, no debounce introduced — matching existing gather behavior); the announcement reflects the latest press.
- **Stone already at high amounts**: no cap, no diminishing returns — the source has no requirement and the engine clamps nothing here.
- **Narrow viewport (365px)**: the new row renders inside the Mine panel with no horizontal overflow and a ≥44px touch target (118 responsive rules apply to the new button).
- **Quest book open over the Mine tab**: the book is an overlay; closing it reveals the row — no interaction between the two surfaces is introduced.
- **Reduced motion**: the response is a text announcement by design; no animation exists to suppress.
- **Keyboard/touch**: the button is a standard labeled `<button>` — Enter/Space activation and focus ring come with the existing row/button styling.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine tab MUST present an always-available, labeled "Dig stone" action: present and enabled on every profile from first load — no pickaxe requirement, no quest unlock, no era gating, no hidden or collapsed state (owner: "всегда есть").
- **FR-002**: Each activation MUST grant exactly +1 stone through the **existing** `mine-stone` gather source (declarative data already authored in `src/content/steam.ts` — no new content entry, no engine change, no yield rebalance).
- **FR-003**: The stone MUST land in the **Steam inventory** (the ledger the Inventory tab shows and the `q-stone` quest event tracks); the vein-world stock MUST NOT be touched by this action.
- **FR-004**: Press feedback MUST follow the Forest riverbank pattern: the press dispatches the gather and announces the result in the `#feedback` live region (proposed wording "Dug 1 stone."); the Mine scene canvas (`VeinField`) MUST stay display-only — zero interactive elements added to the scene surface, no new canvas animation, no render-contract change (116 frozen).
- **FR-005**: Placement and wording (one coherent proposal; owner tweaks come after the MVP is live — do not stall on routine scope questions): a dedicated `#mine-actions` row list inside `section#mine`, above `#mine-controls`, rendered through the existing `renderVeinRow` pattern — noun "Stone", detail "Loose stone at the pit face" (proposed), inputs "by hand", outputs "+1 Stone", button label "Dig stone", primary styling, existing `stone` PixelIcon. Exact DOM id and markup are a plan-step decision; the row MUST carry a reason-line slot that stays empty (never gated).
- **FR-006**: The Inventory tab's existing "Collect loose stone" row (`#gather-mine-stone`) MUST remain unchanged — the new Mine button is additive, not a replacement (duplication precedent: Forest wood has a Forest row and an Inventory-lane row today).
- **FR-007**: NO economy rebalancing beyond the new action: no recipe/cost/yield/quest-target changes, no vein-content changes, no save-schema change (steam v22 / coal v21 unchanged, no migration), no combat of any kind (smoke combat-regex gate stays green).
- **FR-008**: Frozen contracts MUST be preserved: 116 (vein-field art/geometry/render + counter/controls/rows behavior), 118 (six-tab Forest-first rail, 65/35 split, persistent scene column, ≥44px targets, responsive bar rules), 136/137 (square scene surfaces, canvas dimensions), 138 (forest trees), 140 (river flow), 142 (riverbank UI contract: six Forest buttons + announcement wording), 143 (icon set — reuse the existing `stone` icon/atlas entries; zero invented art), 144 (quest book untouched; the `q-stone` copy already says "in the Mine" — this feature makes it true).
- **FR-009**: Tests encoding the Mine tab MUST be swept or extended in the same change, not left broken (recurring CI-breakage class). Known sites are frozen in the Background list; new coverage MUST include: fresh-profile presence + always-enabled state (bare hands), +1 yield per press, `q-stone` progress at 2/2, announcement wording, scene-column immutability, and Forest/Inventory neighbor invariance. The tasks step re-verifies the sweep exhaustively.
- **FR-010**: Verification is DOM-only (owner removed vision capability): no screenshots and no image reads anywhere in the workflow; the playtest verdict is text-only (structure, text, state, measurements, console errors).
- **FR-011**: Owner rules apply: zero code comments; tests run in CI only (never locally; targeted typecheck/lint/build allowed); npm only (never pnpm); `designs/` is read-only; spec and brief in English.

### Key Entities

- **Dig stone action**: the Mine tab's always-available labeled button; one press = one dig = +1 stone through the existing source.
- **Stone**: Steam resource; demand side = stone pick (2), furnace (8), boiler (2), processor (2); quest side = `q-stone` (gather ×2).
- **`mine-stone` source**: the existing declarative gather source (tab "Mine", no requirement, +1 stone) — reused as-is.
- **VeinRow**: the established visible labeled action-row pattern (Forest riverbank precedent: noun/detail/inputs/outputs/button/reason).
- **`#feedback` live region**: the announcement surface every button-triggered action already writes to.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A DOM query on the Mine tab of a fresh profile finds exactly one "Dig stone" button, enabled (no `aria-disabled`, empty reason line); the same holds with a pickaxe equipped, the field exhausted, and after Steam Age completion — zero gating states exist for it.
- **SC-002**: N presses of the button grant exactly N stone in the Steam inventory (N=1 verified per press, N=2 flips `q-stone` to 2/2 Completed in the quest book); no other resource changes as a side effect.
- **SC-003**: Every successful press writes the dig announcement to the `#feedback` live region; the scene column before/after is identical (canvas attributes, zero interactive elements inside the scene surface); reduced motion changes nothing.
- **SC-004**: Neighbor invariance: Forest `#forest-actions` still holds exactly six buttons with unchanged labels/announcements; Inventory `#gather-mine-stone` still present and behaving as today; all pre-existing Mine-tab vein assertions pass unchanged (or are intentionally updated only where the sweep names them).
- **SC-005**: Contract measurements unchanged: six-tab rail order, 65/35 desktop split, persistent scene column, square scene surfaces at the reference viewports (1440/959/470/365), no horizontal overflow at 365 on the Mine tab, ≥44px touch target on the new button, zero console errors.
- **SC-006**: typecheck, lint, and build green; swept/added test files pass in CI; zero code comments introduced; saves load identically before and after (steam v22 / coal v21, no migration) and stone gained via the new button persists through reload via the existing autosave.

## Assumptions

- "Mine" means the **Mine tab of `SteamMvpScreen`** — the only rendered screen (`App.tsx`); the unmounted `MineScreen` subtree is dead code and out of scope (143/118/144 precedent).
- The owner's "no way to get stone" refers to the **Mine tab having no stone button**: the Inventory gather lane does expose `#gather-mine-stone` today, but the quest copy points at "the Mine" and the owner plays the Mine tab; the fix puts the button where the quest says it is, without touching the Inventory row.
- Yield stays at the authored **+1 per press** (no rebalance). 14 presses cover the chain's total stone demand — acceptable for an idle/clicker pace; the owner can tune copy/balance after the MVP is live.
- Button label "Dig stone" (owner's verb "копать" = dig; riverbank precedent "Dig clay"/"Dig dirt") and detail copy "Loose stone at the pit face" are proposals — routine wording tweaks land after the MVP, not as spec blockers.
- Announcement wording follows the riverbank diff pattern ("Dug 1 stone."); the alternative (reusing the Steam row's "…accepted." style) is a plan-step choice — the spec binds the pattern (verb + gained amount in `#feedback`), not the exact string.
- No canvas animation is added for the Mine scene: `VeinField` is display-only and render-frozen (116/137); the text announcement is the reduced-motion-safe feedback.
- Placement proposal: `#mine-actions` above `#mine-controls` inside `section#mine` (mirroring `#forest-actions`); exact markup/id is a plan decision.
- Row presentation copy follows the Forest riverbank precedent (VeinRow literals in the screen component); whether the plan lifts it into content data is a plan-step choice — the gather source itself is already declarative content and is not edited.
- No new quests, resources, recipes, or content entries are authored by this feature.