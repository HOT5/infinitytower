# Feature Specification: Designer UI Mockup — Steam Shell Reproduction

**Feature Branch**: `HOT5/118-designer-ui`

**Created**: 2026-12-26

**Status**: Draft — specify step complete, ready for the plan step

**Input**: The UI designer bot handed off an agreed design for implementation in the game: reproduce the design's visual elements, layout and gameplay actions in the existing game, **keeping the current game logic**. This is a UI/layout/navigation feature — not a redesign of mechanics. Target layout from the handoff: six tabs, Forest FIRST, Inventory LAST (for stockpiles), settings top-right, desktop 65/35 split with the live scene on the right, phone adaptation.

**Design references (read-only inputs, never modified):**

- Full interactive HTML mockup: `C:/Users/danii/orca/workspaces/infinitytower/tripodfish/designs/infiniti-pixelorama-ui.html`
- Editable Pixelorama project: `C:/Users/danii/orca/workspaces/infinitytower/tripodfish/designs/infiniti-pixelorama-ui.pxo` (480×332 chrome sheet, 12 layers: backdrop/charcoal panels, live-Forest renderer context, panel borders and stepped corner pins, navigation tabs idle/selected, navigation and resource tool icons, primary buttons ready/hover/pressed, secondary buttons ready/focus, locked and completed button states, settings control and hardware, counters and segmented progress, inventory rows and stock indicators, screen labels and Forest guidance)
- Public handoff view: https://share.orca.dev/a/RxGjKtwLWUxM

## Background — the agreed design, the current shell, and the frozen contract

**What the design is.** The mockup is an interactive single-file prototype of the Steam Age shell in a finished pixel-forge visual language:

- **Header bar**: pick mark, "Infinity Miner" brand, era chip, resource wallet (pixel-icon tokens), and a **Settings dropdown at the top-right** of the bar (absolutely-positioned popover with export/import controls and storage status).
- **Six-tab rail** in design order: **Forest, Mine, Workshop, Power, Tower, Inventory**. The tab formerly called "Overview" is renamed **Inventory** and sits LAST; its content is the stockpile ledger only ("Every resource · available, reserved and net rate") — the mockup hides the old production-lane panels from that tab. Every gameplay action lives in its worksite tab.
- **Desktop ≥960px: 65/35 column split** — work area left (65fr), **live scene column right (35fr)**. The scene column is persistent across tabs: the Forest scene on the Forest tab, the Mine vein field on the Mine tab, and a code-drawn 192×192 outpost village map (terrain, roads, trees, buildings for installed equipment, smoke while Steam runs) on the other tabs, with a small live status caption (e.g. "● Hand gathering", "Steam running", "Steam Age complete").
- **Pixel-forge chrome**: dark teal palette (`--bg:#13191c`, `--panel:#1b2227`, `--tile:#242e33`, `--border:#414e54`, `--text:#efe8d8`, `--muted:#aebbc1`, accents amber `#e5b472`, green `#a4bc87`, blue `#b5d5df`; forged wood `#ae784b`/brass `#dcad68`), square-cornered panels with inset bevel highlights, **forged pixel-plate buttons** (timber primary / slate secondary variants, hover, pressed, locked, complete, selected, brass focus ring — drawn as 96×24 pixel plates in the mockup and applied as pixelated border images), **10×10 pixel icons** (mask-based: wood, stone, ore, pick, bench, forest, steam, ingot, tower, inventory/grid, quest, water, furnace) on the mark, wallet tokens, tab buttons, and action-row names, segmented amber progress bars, Excalifont display headings, row layout "icon + name/detail | inputs/outputs | button with tool stamp + reason + jump".
- **Phone adaptation**: ≤959px single column (work area first, scene column below it); ≤470px compact (tab buttons stack icon over label, smaller type, tighter wallet/rows); ≤365px minimal bar adjustments; ≥44px touch targets on controls.

**What the current shell is** (`main` @ be236af, after features 115/116/117): the same six worksites exist, but as **Overview-first** tabs (Overview, Forest, Mine, Workshop, Power, Tower); the Forest scene renders **inside** the Forest panel and the Mine vein field **inside** the Mine panel (left work column); the right aside holds Quest Book, Stockpile ledger, Quest goals and Save settings; a quick-stock stats strip sits above the work column; the mark and wallet use text glyphs (⚒ ◆ ◇ ⬢ ⬡); the palette is the earlier round-cornered set (`#10131a` base); Excalifont is already embedded. The game has also evolved past the mockup's stale content (flint resource, pickaxe tiers, the 117 discover/identify vein loop, GTNH mixes): **the mockup's authored content is not adopted — only its layout, chrome and navigation**; game content always wins where the two disagree.

**Frozen (unchanged by this feature):** the engine (vein loop 117, steam tick, smelting, forest gathering, offline summary), `src/content/`, save schema v21 (coal) / v22 (steam) and all migrations, the 115/116 scene art contract (exact sprites, per-mix palettes, Split stone chalcopyrite, pickaxe + focus ring, walk interpolation, pixelated rendering), announcements/feedback behavior, accessibility semantics (tablist/tab/tabpanel ARIA, `aria-disabled` + reason text, live regions), and reduced-motion handling. 118 changes **where** surfaces live and **how** they look — never what the simulation does.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — The player navigates the designer shell (Priority: P1)

The player opens the game and lands on the **Forest** tab (first). The tab rail reads Forest, Mine, Workshop, Power, Tower, **Inventory**; the selected tab is unmistakable (wood-tone forge plate, bright text). Clicking or arrow-keying through tabs moves between worksites; Home/End jump to Forest/Inventory. Save settings live in a **Settings** chip at the top-right of the header bar on every tab, opening a dropdown with export/import and storage status. The **Inventory** tab, last in the rail, shows the full stockpile ledger.

**Why this priority**: Navigation order, the Inventory-last stockpile home, and top-right settings are the handoff's headline layout requirements; without them the shell is not the agreed design.

**Independent Test**: At desktop width, load fresh: Forest is selected, the rail shows the six design-order tabs, Settings is top-right and opens/closes; switching through all six tabs shows each worksite's existing actions unchanged; the Inventory tab lists every resource with available/reserved/net values. Fully testable without any chrome reskin.

**Acceptance Scenarios**:

1. **Given** a fresh load, **When** the shell renders, **Then** the tab rail order is Forest, Mine, Workshop, Power, Tower, Inventory, with Forest selected, and the header shows brand, era chip, wallet and a top-right Settings control.
2. **Given** any tab, **When** the player opens Settings, **Then** the dropdown offers export save, import save, and storage status, and works on every tab including Mine.
3. **Given** keyboard focus on the tab rail, **When** the player presses ArrowRight/ArrowLeft/Home/End, **Then** selection moves per current behavior and lands on Forest (Home) / Inventory (End).
4. **Given** the Inventory tab selected, **When** the player views it, **Then** the stockpile ledger (every resource · available, reserved and net rate) is the tab's content, and no production-lane panels remain on it.
5. **Given** a stockpile jump control elsewhere in the UI, **When** activated, **Then** it switches to the Inventory tab and reveals the ledger.

---

### User Story 2 — The player works beside a persistent live scene (Priority: P1)

At desktop width the play area splits 65/35: the active worksite's panel on the left, and on the right a **live scene column** that is always present. On Forest it shows the existing Forest scene (tree-fall animation on gather, as today); on Mine it shows the existing vein field (miner walk, focus ring, mining sprites, as today); on Workshop/Power/Tower/Inventory it shows the design's code-drawn outpost map — village terrain with the equipment the player has installed rendered as buildings, lit and smoking while Steam runs. A small status caption above the map summarizes the live state ("Hand gathering" → "Stone pick ready" → "Steam running" → "Steam Age complete"). The scenes keep their frozen 115/116 art exactly; only their placement changes.

**Why this priority**: The 65/35 split with the scene on the right is the handoff's core layout element and what makes the shell feel like the design.

**Independent Test**: At desktop width, select each tab and confirm the right column shows the Forest scene / vein field / outpost map respectively, sized to the column and pixelated; gather wood and the forest scene animates; discover a vein and the field's miner walks; install the boiler and the outpost map shows it lit. All existing scene behavior preserved.

**Acceptance Scenarios**:

1. **Given** desktop width ≥960px, **When** the shell renders, **Then** the main grid is 65/35 with the work area left and the scene column right, on every tab.
2. **Given** the Forest tab, **When** the player cuts wood, **Then** the scene column shows the Forest scene and the tree-fall/particle response fires exactly as it does today.
3. **Given** the Mine tab, **When** the player discovers or mines, **Then** the scene column shows the vein field with the miner walk, focus ring and mining sprites exactly as today, at column width.
4. **Given** Workshop/Power/Tower/Inventory selected, **When** the scene column renders, **Then** it shows the code-drawn outpost map with buildings reflecting installed equipment and a smoke/light animation while Steam runs; with reduced motion or a hidden document, animation settles like existing scenes.
5. **Given** the player progresses (pick crafted, boiler running, Steam Age complete), **When** the state changes, **Then** the scene caption updates through the design's status ladder, derived read-only from existing game state.
6. **Given** narrow width <960px, **When** the shell renders, **Then** the scene column stacks below the work area (single column), and resizing across the breakpoint loses no tab selection or in-flight scene state.

---

### User Story 3 — The player sees the whole game in the pixel-forge language (Priority: P2)

Every surface — header, tab rail, panels, action rows, buttons, wallet, progress bars, notices — renders in the designer's final chrome: dark teal palette, square beveled panels, forged plate buttons (timber primary, slate secondary, hover/pressed/locked/complete/selected states, brass focus ring), pixel icons on the mark, wallet tokens, tabs and row names, tool-stamp icons inside action buttons, segmented amber progress, Excalifont display headings. All icons and plates are **code-drawn** (canvas/mask/CSS per project convention — no external image assets), consistent with the 115/116 precedent. Every existing action still works, keeps its reason text and jump behavior, and stays accessible (`aria-disabled`, labels, live regions). The quick-stock strip is retired — the wallet and the Inventory ledger carry the same numbers.

**Why this priority**: The chrome is the design's visual identity; layout (US1/US2) must be right first, then the reskin applies over it.

**Independent Test**: Screenshot-free structural check plus a playtest pass: at desktop and phone width, every button/tab/toggle from the current game is present, operable, and rendered with the design's plate/icon treatment; a fresh profile can run the full early loop (cut wood → gather flint → craft pickaxe → discover vein → mine → smelt → boiler → processor) with announcements unchanged.

**Acceptance Scenarios**:

1. **Given** the shipped chrome, **When** any action button renders, **Then** it uses the forged plate treatment for its state (ready/hover/pressed/locked/complete/selected/focus) with no layout shift between states.
2. **Given** an action row, **When** it renders, **Then** it shows the pixel icon + name + detail, inputs/outputs, and the action button with tool stamp, reason text and jump link — same information as today, design layout.
3. **Given** the wallet, **When** it renders, **Then** it shows the game's live resources (Wood, Flint, Cu ingot, Fe ingot) as pixel-icon tokens with tabular values — the mockup's stale token set is not adopted.
4. **Given** reduced motion, **When** the shell renders, **Then** transitions and scene animations are suppressed per current handling, and plates/focus rings remain visible.
5. **Given** any completed or locked action, **When** it renders, **Then** the locked/complete plate states apply and the existing reason text still explains why.

---

### User Story 4 — The player uses the game comfortably on a phone (Priority: P2)

At phone width the shell collapses to one column: work area first, scene column directly below it, goals surfaces stacked after. The tab rail compacts (icons over labels at ≤470px), the bar tightens at ≤365px, and every control keeps a ≥44px touch target. All navigation and every gameplay action remain reachable and operable at 390px-wide viewport.

**Why this priority**: Phone adaptation is an explicit handoff requirement, but desktop carries the primary play experience.

**Independent Test**: At ~390px width, run the early-loop playtest from US3's test: tabs switch, Settings opens, scene stacks below work, rows and controls are operable without overflow or clipped labels.

**Acceptance Scenarios**:

1. **Given** viewport ≤959px, **When** any tab is selected, **Then** the layout is single-column with work first and the scene below it; the quest/goals surfaces stack after the scene.
2. **Given** viewport ≤470px, **When** the rail renders, **Then** tab buttons stack icon over label at compact type sizes with no horizontal overflow.
3. **Given** viewport ≤365px, **When** the bar renders, **Then** brand, wallet and Settings fit without wrapping or clipping.
4. **Given** phone width, **When** the player performs any action from the current game, **Then** it succeeds exactly as at desktop width (same engine, same announcements).

---

### Edge Cases

- **Breakpoint resize**: crossing 960px rearranges columns without losing the selected tab, scene animation state, or focus; the scene canvases keep their frozen native resolution and rescale via CSS only.
- **Fresh profile**: lands on Forest (design entry point); no legacy "Overview" default remains.
- **Existing saves**: v21/v22 steam and coal saves load unchanged — no save version bump, no migration, no data loss; tab selection is session state (not persisted), so a save never carries a renamed tab id.
- **Mine tab focus mode**: the design's Mine-tab rule hides shared summaries beside the scene; goals surfaces stay visible per the constitution decision (D2), while the quick-stock strip stays retired on all tabs.
- **Exhausted field**: with every cell discovered, the Mine scene and Discover control show the existing exhausted state in new chrome.
- **Notices**: the offline ("While you were away") and save-recovery panels render in the new chrome and keep their actions.
- **Reduced motion / hidden document**: scene animation loops pause exactly as the current scenes do; the outpost map's smoke runs only while Steam is actually running.
- **Very long resource names / large numbers**: wallet tokens, ledger rows and row names wrap or abbreviate per current formatting — no overflow at 365px.
- **Combat-word gate**: the reskin must not introduce any combat vocabulary into rendered UI (the build's smoke-test regex gate stays green).

## Requirements *(mandatory)*

### Functional Requirements

**Navigation & layout**

- **FR-001**: The tab rail MUST present exactly six tabs in the order Forest, Mine, Workshop, Power, Tower, Inventory; the tab formerly labeled "Overview" MUST be renamed "Inventory" and positioned last, and a fresh session MUST default to the first tab (Forest).
- **FR-002**: The Inventory tab MUST host the stockpile ledger (every resource · available, reserved, net rate) as its content; the production-lane panels (gather/workshop/processing/steam-line lanes) MUST be removed from that tab, and every gameplay action MUST remain present and operable in its own worksite tab.
- **FR-003**: Settings (export save, import save, storage status) MUST be reachable from a top-right control in the header bar on every tab, opening as a dropdown popover; the existing export/import behavior is unchanged.
- **FR-004**: At viewport ≥960px the main area MUST use a 65/35 column split — work area left, scene column right; below 960px MUST collapse to a single column with the work area first and the scene column stacked below it.
- **FR-005**: The scene column MUST render the existing Forest scene on the Forest tab and the existing vein field on the Mine tab, sized to the column, pixelated, with the frozen 115/116 art, animations and interactions untouched; on the other tabs it MUST render a code-drawn outpost map (village terrain, trees, roads; buildings for installed equipment; light/smoke while Steam runs) at the design's 192×192 native size scaled to the column.
- **FR-006**: The scene column MUST show a small live status caption derived read-only from existing game state, following the design's ladder (hand gathering → stone pick ready → Steam running/waiting → Steam Age complete); no new game state may be introduced for it.
- **FR-007**: The quick-stock stats strip MUST be removed from the work column; the wallet and Inventory ledger MUST carry the same resource information.
- **FR-008**: The Quest Book and Quest goals surfaces MUST stay visible at all times (constitution: goals are always visible) — desktop: scene column beneath the scene; mobile: stacked after the scene; pinning, progress and jump behavior unchanged.
- **FR-009**: The header wallet MUST show the game's current live resources (Wood, Flint, Cu ingot, Fe ingot) as pixel-icon tokens with tabular values; the mockup's stale token set MUST NOT be adopted.
- **FR-010**: Keyboard and ARIA behavior of the tab rail MUST be preserved (roving focus, Arrow/Home/End navigation, tablist/tab/tabpanel semantics); the renamed Inventory tab keeps its panel association.

**Pixel-forge chrome**

- **FR-011**: The shell MUST adopt the design's final palette (dark teal base/panels/tiles/borders, warm off-white text, muted secondary text, amber/green/blue accents, wood and brass forge tones) and square-cornered panel chrome with inset bevel highlights, replacing the current round-cornered set.
- **FR-012**: Buttons MUST render as forged pixel plates in the design's variants and states — timber primary, slate secondary, hover, pressed (inset shift), locked (hatch + padlock mark), complete (muted), selected, and a brass focus ring — drawn in code (no external image assets); all button behavior, enable/disable semantics and labels are unchanged.
- **FR-013**: Pixel icons (design masks: wood, stone, ore, pick, bench, forest, steam, ingot, tower, inventory-grid, quest, water, furnace, plus the game's flint/iron needs mapped onto the nearest design mask) MUST be code-drawn and used for the header mark, wallet tokens, tab buttons (≈20px), and action-row names (≈26px); text glyphs (⚒ ◆ ◇ ⬢ ⬡) MUST be replaced.
- **FR-014**: Action rows MUST render in the design's row layout — pixel icon + bold name + detail line, inputs/outputs column, action button with tool-stamp icon, reason text and jump link — preserving today's row information, reason logic, jump behavior and completion labels.
- **FR-015**: Progress indicators (quest meter, manual batch, Steam batch, proof) MUST render as segmented amber pixel bars per the design; values and accessibility labels are unchanged.
- **FR-016**: Display typography (brand, panel headings, Inventory summary, Forest primary button) MUST use the already-embedded Excalifont; body type keeps the current stack. The Forest primary gather button keeps its large wooden-plate treatment.
- **FR-017**: Notices (offline summary, save recovery), jump links, shortage/muted text, and focus outlines MUST adopt the design's colors and square chrome without changing behavior.
- **FR-018**: `prefers-reduced-motion` MUST keep suppressing transitions and scene animations as today, and scene animation loops MUST keep pausing when the document is hidden.

**Phone adaptation**

- **FR-019**: At ≤470px the tab buttons MUST stack icon over label with compact type, and rows/wallet MUST compact per the design without horizontal overflow; at ≤365px the bar MUST fit brand, wallet and Settings without wrapping or clipping.
- **FR-020**: Interactive controls MUST keep ≥44px touch targets at phone widths (design control rules), and every navigation action and gameplay action MUST be operable at 390px viewport width.

**Preservation (binding)**

- **FR-021**: Game logic MUST be preserved exactly as shipped: engine (vein loop incl. 117 discover/identify behavior, steam tick, smelting, forest gathering), `src/content/`, offline summary, and save schema v21/v22 with existing migrations — no save version bump, no migration changes, no engine or content edits required by this feature.
- **FR-022**: Every current gameplay action (gather wood/flint, discover vein, mine block, smelt, craft pickaxe, build/install, boiler fuel and reserve controls, processor run/repeat/toggle/stop, all jump controls, export/import save, offline dismiss, new profile) MUST behave identically after the reskin, with unchanged announcements and reason text.
- **FR-023**: Shipped UI code MUST carry no code comments (owner rule); contracts written during planning follow the same rule.
- **FR-024**: Verification MUST check navigation and actions on desktop width AND mobile width using the web-game-playtest skill with a text-only verdict (owner rule); screenshots are a last resort — at most two, via a fresh subagent, asking the coordinator before more.

### Key Entities

- **Screen tab set**: the six worksite tabs (Forest, Mine, Workshop, Power, Tower, Inventory) with design order, labels, selection state and panel association.
- **Shell regions**: header bar (mark, brand, era chip, wallet, Settings dropdown), tab rail, work column (worksites panels + notices), scene column (status caption + scene canvas).
- **Scene column content**: Forest scene (frozen), vein field (frozen), outpost map (new code-drawn: terrain, roads, trees, equipment buildings, Steam-run smoke), selected per active tab.
- **Forged chrome assets**: button plate variants (timber/slate × ready/hover/pressed/locked/complete/selected + focus), pixel icon masks and palette, panel bevel treatment, segmented progress bar — all code-drawn, design-exact values.
- **Stockpile ledger**: the resource inventory surface (available, reserved, net rate) that moves from the aside into the Inventory tab.
- **Goals surfaces**: Quest Book (pinned goal + progress + jump) and Quest goals list — relocated, not removed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At desktop width, a fresh load shows Forest selected with the rail in design order (Forest → Inventory), Settings reachable top-right on all six tabs, and the 65/35 split with the scene column present on every tab — verified in a playtest pass with zero console errors.
- **SC-002**: The scene column shows the Forest scene on Forest, the vein field on Mine, and the outpost map on the remaining four tabs at both desktop and phone widths, with frozen scene behavior intact (tree fall on gather; miner walk and focus ring on discover/mine; smoke only while Steam runs).
- **SC-003**: A full early-loop playtest (cut wood → gather flint → craft pickaxe → discover vein → mine blocks → identify vein → smelt → build boiler/processor → run a Steam batch) completes at desktop width AND at ~390px mobile width with identical engine outcomes and unchanged announcements.
- **SC-004**: Side-by-side inspection against the agreed mockup (public handoff link) confirms the headline layout elements match at desktop and phone widths: tab order/labels, Inventory-as-stockpile, top-right Settings dropdown, 65/35 split, scene-right placement, forged plate/button/icon chrome, segmented progress, compact mobile rail.
- **SC-005**: The diff touches no engine, content, or save-schema file (UI/components/styles only), existing v21/v22 saves load without warning, and the save version stays unchanged.
- **SC-006**: Typecheck, lint and the CI test suite are green; the combat-word smoke gate passes; no `ponytail:` debt remains after implementation; the frontend-design gate (Constitution XII) was invoked before implementation began.

## Assumptions

- **Adopted decisions (no owner questions, per owner rule):**
  - **D1 — Layout follows the design; content follows the game.** The mockup's authored content (stone-pick recipe, wood/steam/ingot wallet, "Collect loose stone" mine copy) is stale relative to the shipped game (flint, pickaxe tiers, 117 vein loop). Only layout, chrome, navigation and action *placement* are reproduced; all game text and values stay as shipped.
  - **D2 — Goals stay visible.** The mockup's final CSS hides the Quest Book, Quest goals and the scene-side stats; the constitution ("goals are always visible") wins: Quest Book and Quest goals are kept — desktop right column beneath the scene, mobile stacked after it — while the quick-stock strip is retired (D3) and the scene-side stats/caption reduce to the single status line (FR-006).
  - **D3 — Quick-stock strip retired.** The design hides it on every tab and the wallet + Inventory ledger carry the same numbers; removing it declutters the work column.
  - **D4 — Settings chip labeled "Settings"** (design label, replacing "Save settings") and available on **every** tab, including Mine: the mockup's Mine-tab hiding rule was written when Settings sat in the aside and reads as collateral once Settings moves to the bar; the handoff says settings are top-right, unconditionally.
  - **D5 — Fresh default tab is Forest** (design entry point; tab selection is session-only state today and stays that way — no save change).
  - **D6 — Outpost map is ported code-drawn art.** The mockup's 192×192 village map (terrain/roads/trees/buildings/smoke) is reproduced in code per the 115/116 convention — canvas drawing, no external image assets; the Pixelorama sheet guides exact chrome values (plates, icons, colors), not shipped bitmaps.
  - **D7 — Scene components keep native resolutions.** Forest scene (400×250) and vein field keep their frozen canvases and scale to the column via CSS; the mockup's 192px canvas is its own prototype rendering, not a contract.
  - **D8 — Wallet keeps the game's four resources** (Wood, Flint, Cu ingot, Fe ingot) with design pixel icons; flint uses the nearest design mask (stone-family).
- The design references are read-only inputs; nothing under `tripodfish/designs/` is modified or copied wholesale into the repo — values are transcribed, art is re-drawn in code.
- The frontend-design skill gate (Constitution XII) is recorded for implement time: it runs before any visual code, per the SDD workflow.
- Tests run in CI only (owner policy); targeted local checks (typecheck, single-file vitest) are allowed during implementation. npm only — never pnpm.
- The Steam shell (`SteamMvpScreen`) is the only screen touched; the coal-era `MineScreen` and its village scene are out of scope.