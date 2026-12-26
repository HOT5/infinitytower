# Feature Specification: Vein Loop Tuning

**Feature Branch**: `HOT5/117-vein-loop-tuning`

**Created**: 2026-12-26

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner feedback on the shipped mining loop (115 + 116, merged to `main`), three binding points: (1) **BUG** — "почему-то больше чем две vein я получить не могу": the owner cannot get more than two veins; the root cause in the discover/extraction flow must be investigated before the fix is specified; (2) each vein's fill — layers, blocks per layer, vein size — must match **GTNH quantities**, authored from the vault tables (`C:/Users/danii/orca/questbook-vault/ores/GT Vein Tables.md`, 21 overworld mixes); 115 shipped a placeholder `blocksPerLayerBase = 3` budget and left vein size unauthored; the existing 21-mix weights stay; (3) distribute veins across the 15×8 (120-cell) grid "красивее равными долями, рассчитай по формуле" — more beautifully, equal shares, by formula. 116's UI/visual contract (Forest-sized screen, designer art) is **frozen**: this feature changes engine/content/placement only, no visual redesign.

## Background — what shipped, what is broken, and the frozen contract

**What shipped.** Feature 115 built the GTNH vein engine (`src/engine/vein.ts`): a 120-cell (15×8) field of 21 GTNH overworld mixes, a discover-walk flow (`nextUnknownCell` scan → `characterCell` move), 4-layer banded veins with GTNH role weights (primary/secondary/in-between weight 1, sporadic ×1/7), a 10-block identification threshold, a min-2-per-mix respawn floor with a weighted lottery, and a v1 save envelope (`infinity-tower/vein-save`). Feature 116 froze the Mine tab's visual contract: the Forest display contract (full panel width, pixelated) and the designer's exact sprites (slate backdrop, per-mix ore sprites, Split stone chalcopyrite, pickaxe + `#FFE3A2` focus ring), rendered in code with no code comments.

**What is broken (root cause, investigated).** Targeted engine simulations (research notes R1) prove there is **no hard cap** in the shipped engine: unlimited veins can be identified in principle. The owner's "stuck at 2" is a discover/identify **dead-end compound** of three components: (C1) `discover` silently no-ops whenever the scan target equals the cell the miner already stands on — the normal state after every walk and on the very first click — while the UI announces "You walk toward an unknown cell." unconditionally (`SteamMvpScreen.tsx:984`, the engine's `blockReason` is discarded), so the button reads as dead; (C2) identification has **zero visible feedback** — no X/10 progress anywhere, unknown cells look identical at progress 0–9, and a tool-gap click still announces "You break a block." (`SteamMvpScreen.tsx:993`), so 115's promised "mine 10 blocks" promise is invisible; (C3) the discover scan's reachability rule (any-role minable at the current layer) walks the miner to **sporadic-only cells** — e.g. a Redstone cell at tier 1 offers redstone (level 4) + cinnabar (level 1, ×1/7) = 1/8 minable draws — measured at **97–143 Mine-block clicks per identification** (Redstone 97/87 gaps, seed 1000; 143/133, seed 2000; Diamond 110–143), versus the ~10 clicks the Coal/Iron/Copper-type mixes need. The owner clicks ~10× per the spec's promise, sees no row, hits the dead discover button, and concludes "I can't get more than 2."

**The fix direction (engine/content/placement only).** C3 is removed by a **primary-role reachability rule**: the discover scan walks only to cells whose primary (identity) ore is minable at the equipped tier (and whose current layer still offers at least one minable draw) — GTNH-faithful ("you mine the veins your pickaxe's level cuts"). C1 is removed by making `discover` **always move** the miner to a *different* walkable unknown cell (never a silent no-op), which also makes the UI's existing announcement truthful without touching the UI. C2's grind disappears with C3 (rows arrive within ~10–17 clicks, so the row appearing *is* the feedback); the residual UI-honesty items (exhausted/tier-0 announcement text, tool-gap text, an optional progress readout) are documented follow-ups for a future UI spec — 116's frozen contract and the task scope (engine/content/placement only) keep them out of this feature.

**Frozen.** 116's visual contract (screen size, sprites, palette, focus ring, walk interpolation, counter/rows/controls behavior), the 10-block identification threshold, the 120-cell cap, the min-2 respawn floor, the 4-layer compression of GTNH's 9-layer band structure (115 owner decision), the 21-mix weights/densities/roles, and the steam/coal save envelopes are unchanged.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — The discover loop reaches many veins (Priority: P1)

The player clicks "Discover a new vein"; the miner always walks to a different cell that holds a vein workable at their pickaxe tier, and every cell walked to identifies within a small number of Mine-block clicks. Vein rows accumulate steadily toward the cap instead of stalling after two.

**Why this priority**: This is the owner's bug report and the first binding point; without it the mine loop is unusable regardless of fill or distribution.

**Independent Test**: With a tier-1 pickaxe on a fresh field, run repeated discover → Mine-block cycles; every cycle must end in a new discovered-vein row within ≤ 25 clicks, and the Discover button must never be silent.

**Acceptance Scenarios**:

1. **Given** a fresh field and a tier-1 pickaxe, **When** the player repeats discover → mine cycles, **Then** each cycle adds a discovered-vein row within ≤ 25 Mine-block clicks, until every walkable cell is identified.
2. **Given** the miner standing on a walkable unknown cell, **When** the player clicks Discover, **Then** the miner walks to a *different* walkable unknown cell — there is no silent no-op state.
3. **Given** no pickaxe (tier 0), **When** the player clicks Discover, **Then** nothing moves and the engine reports exhaustion honestly (no walkable cell exists at tier 0).
4. **Given** a tier-2 pickaxe, **When** the player discovers, **Then** the Magnetite, Gold, Diamond, Kaolinite Zeolite and Mica cells join the walkable set (primary level 2), and no tier-1 scan ever walks to a sporadic-only 1/8-grind cell.

---

### User Story 2 — Vein fill matches GTNH quantities (Priority: P1)

Each vein holds a block quantity derived from its GTNH table row: Lignite Coal veins are the largest (44 blocks), Diamond the smallest (12); every vein can be fully identified before it depletes, at any tier that can walk to it.

**Why this priority**: The owner's second binding point; the fill is what the player experiences as "vein size" — the 115 placeholder (`3 + density`) left size unauthored.

**Independent Test**: Content validation plus a full-field simulation: every mix's per-layer budget equals `ceil(size/8) + density`, totals run 12–44 in GTNH order, and no vein depletes before its 10th successful block.

**Acceptance Scenarios**:

1. **Given** the content table, **Then** every mix's per-layer budget is `ceil(size/8) + density` (uniform across the 4 layers) and its total is ≥ 12, with the GTNH Size values (16/24/32) authored per mix.
2. **Given** any mix fully mined at any walkable tier, **When** the 10th successful block lands, **Then** the vein is identified before any depletion can occur (identification can never coincide with the final block of the last layer).
3. **Given** the 21-mix table, **Then** weights, densities and role materials match the GTNH overworld table verbatim (the respawn lottery is unchanged).
4. **Given** the fill formula, **Then** vein totals are monotone in both GTNH parameters (size and density): Lignite Coal (44) is the largest, Diamond (12) the smallest.

---

### User Story 3 — Even grid distribution by formula (Priority: P2)

The 120 grid cells are dealt to the 21 mixes in equal shares by a deterministic formula — the GTNH EQUAL_SPACING idea adapted to the grid: 15 mixes own 6 cells, 6 mixes own 5 cells, same-mix cells never clump or touch, and every fresh profile gets the identical, learnable layout.

**Why this priority**: The owner's third binding point; it builds on the engine and content changes but is independently verifiable from the field layout alone.

**Independent Test**: Generate a fresh field and count: every mix owns exactly 5 or 6 cells; no two same-mix cells share a grid edge; two fresh profiles (any seeds) produce identical layouts.

**Acceptance Scenarios**:

1. **Given** a fresh field, **Then** the mix at content index m owns the cells whose index ≡ m (mod 21) — 6 cells for indexes 0–14, 5 for 15–20 — and every one of the 120 indices is owned exactly once.
2. **Given** a fresh field, **Then** no two cells of the same mix are edge-adjacent on the 15×8 grid (the lattice step of 21 drifts +1 row / +6 columns per cell).
3. **Given** any two fresh profiles with different seeds, **Then** the cell layout is identical (placement consumes no randomness).
4. **Given** depleted veins, **Then** the min-2-per-mix respawn floor and the weighted respawn lottery still hold exactly as shipped (they re-randomize the layout over heavy play — documented drift, initial distribution unchanged).

---

### Edge Cases

- **Redstone is never walkable in the MVP**: its primary ore (redstone, level 4) exceeds the max pickaxe tier (3), so its 5–6 lattice cells stay inert and cinnabar/ruby are unreachable through discover. GTNH-faithful (redstone ore is tier-4 content); the consequence is flagged for the owner, who may reject it.
- **Tier-1 stall parking**: Manganese and Soapstone veins at tier 1 reach 8 of 10 successful blocks, then their level-3/4 layers offer no minable draw; progress persists on the cell, the scan skips the stalled cell (no wasted walk), and tier 2 resumes and completes it. GTNH-faithful ("the vein waits for a better pickaxe").
- **Exhausted scan**: when every walkable unknown cell is identified (or tier 0), the engine reports exhaustion with no movement; the UI's unconditional announcement text is a frozen-contract residual — a follow-up UI spec owns the honest text (Principle XII gate).
- **10th success coinciding with a layer end**: the descend branch keeps the identified flag, and the loss edge (10th success being the *final* block of layer 4, which would respawn over the identification) requires a per-layer budget of 2.5 — impossible for integer budgets (research R2.4).
- **Identified vein depletion → respawn**: preserved 115 behavior — the cell respawns as a fresh unknown vein (min-2 floor / lottery), so its row disappears; the lattice governs only the initial field.
- **Save migration**: a v1 vein save regenerates its field under the new lattice + budgets; earned stock and pickaxes carry over losslessly; old per-cell progress is discarded because the layout changed underneath it (contracts/save-migration.md).
- **Content validation**: the new `size` field and the rewritten budget invariant must pass load-time validation; the old "unmineable at every tier" rule stays (Redstone passes it via cinnabar).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The discover action MUST always move the miner to a *different* walkable unknown cell, or report exhaustion with no movement; a silent no-op (move to the cell already stood on) is forbidden.
- **FR-002**: A cell is walkable by the discover scan iff the equipped pickaxe tier ≥ 1 **and** the mix's primary-role material level ≤ the equipped tier **and** the cell's current layer offers at least one minable draw (any role ≤ tier). Extraction gating (`cellMinable`, the row mine buttons) keeps the shipped any-role semantics unchanged.
- **FR-003**: Field generation MUST be a deterministic equal-share lattice by formula: the mix at content index m owns the cell indices ≡ m (mod 21); placement consumes no randomness; the extraction draws and the respawn lottery keep the seeded RNG (Constitution IV).
- **FR-004**: Every mix MUST author its GTNH vein **size** (the Size column: 16/24/32); the per-layer block budget is `ceil(size/8) + density`, uniform across the 4 layers, replacing the `blocksPerLayerBase = 3` placeholder (the tuning field is removed or repurposed — a plan decision).
- **FR-005**: The 21-mix table (weights, densities, role materials) stays verbatim GTNH overworld values; the respawn lottery keeps using the weights.
- **FR-006**: No vein MUST deplete before it can be identified at any tier that can walk to it: every mix's total block budget ≥ identification threshold + 2 (i.e. ≥ 12), and content validation enforces per-layer budget ≥ 3.
- **FR-007**: The identification threshold (10), the grid geometry (15×8 = 120 cells, cap 120) and the min-2-per-mix respawn floor are preserved unchanged.
- **FR-008**: The vein save envelope bumps to **v2** with a forward migration v1→v2 (field regenerated from the lattice + new budgets; stock, pickaxes and the RNG state carried over; `characterCell` reset to 0); the lenient-load invariant is preserved (never throws to the UI; unknown/malformed versions start fresh with one console warning).
- **FR-009**: 116's visual contract is frozen — no art, layout, or interaction-pattern changes; 117 touches engine/content/placement only. The residual UI-honesty items (exhausted/tier-0 and tool-gap announcement text, an optional identification-progress readout) are recorded as follow-ups for a future UI spec that runs the `/frontend-design` gate (Principle XII).
- **FR-010**: The fill stays data-driven (Constitution II): size is a content field, the budget formula is generic; adding a mix or changing a size is a data entry, never an engine edit.

### Key Entities

- **Vein cell** (shape unchanged): mix id, layer index, 4 per-layer remainders, discovery progress (0–10), identified flag — the render and mine inputs.
- **Vein mix** (extended): id, displayName, weight, density, roles + a new authored **size** (GTNH Size column).
- **Lattice formula**: index → mix mapping (residue classes mod 21 over the 120 cells) — the initial-field distribution.
- **Fill formula**: per-layer budget `ceil(size/8) + density` — the vein size the owner experiences.
- **Vein save envelope v2**: version bump + migrated state (contracts/save-migration.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At any tier, every cell the discover scan can walk to is identified within ≤ 25 Mine-block clicks (verified by simulation across seeds × all walkable mixes); the shipped worst case was 97–143 clicks.
- **SC-002**: On a fresh field every mix owns exactly 5 or 6 cells, no two same-mix cells are edge-adjacent, and every fresh profile (any seed) yields the identical layout.
- **SC-003**: Vein totals are GTNH-ordered and monotone in size and density: Lignite Coal 44 > Coal 36 > {Cassiterite, Oil Sand, Dolomite} 28 > … > Soapstone/Apatite/Manganese/Mica 16 > Diamond 12; every total ≥ 12.
- **SC-004**: No vein depletes before identification at any walkable tier: the 10th successful block always precedes the final block (full-field simulation, all seeds).
- **SC-005**: A real-shaped v1 vein save loads into v2: stock and pickaxes identical, field regenerated from the lattice with the new budgets, `characterCell` 0, RNG carried, no thrown error, playable within one interaction; a v2 re-save round-trips losslessly.
- **SC-006**: The owner, replaying the mine loop, discovers more than two veins in one sitting without hitting a dead Discover button (the verbatim complaint resolved).

## Assumptions

- The GTNH vault (`GT Vein Tables.md`, extracted from the GTNH 2.9.3 server pack, GregTech 5.09.54.279) is the quantity authority for sizes, densities and weights; the 21 overworld mixes map 1:1 to the shipped content.
- The 4-layer compression of GTNH's 9-layer band structure stays (115 owner decision); the GTNH Y ranges stay reference-only — the grid has no depth axis, so size enters the game through the fill formula, not through authored y-range data.
- 116's visual contract and the task scope (engine/content/placement only) keep all UI text/feedback changes out; the residual honesty items are follow-up specs, not silent drops.
- The Redstone consequence (never walkable at tiers 1–3) is accepted as GTNH-faithful and is flagged for the owner; the Manganese/Soapstone tier-1 stall parking is accepted as GTNH-faithful (progress persists, tier 2 completes it).
- Per the reachability rule, "many veins up to the cap" means: 80 walkable cells at tier 1 (14 mixes), 19 mixes at tier 2, 20 mixes at tier 3 — the 120 cap stays the hard ceiling; Redstone's cells stay inert.
- Owner rules: no code comments anywhere (spec, contracts included); tests run in CI only (targeted engine sims were used for this research); npm only, never pnpm.
- Constitution XII does not gate this feature (no UI surface change); the follow-up UI spec that adds honest announcement/progress text must run the gate.