# Feature Specification: Mine Screen Overhaul & Hit-Based Mining

**Feature Branch**: `020-mine-screen-refactor`

**Created**: 2026-06-25

**Status**: Draft

**Input**: User description: "I wanna refactor the mine screen, I don't like how button mine looks like you design skill to refactor it. Second part let's rethink the mine system. I don't like that by click I'm getting the ore instantly I think, it more logical to mine like to break the ore first and it requires more hits, and depends on the density of ore it will require more or less hits, also pickaxe should have a default hit kind of."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Hit-Based Ore Breaking (Priority: P1)

The player swings their pickaxe at a visible ore block. Instead of receiving ore on the first click, each swing chips away at the block. When enough hits accumulate to break the block, the ore drops into inventory. Dense ores require more hits to break; stronger pickaxes deliver more hits per swing. This makes the act of mining feel physical and deliberate — the player earns each drop.

**Why this priority**: This is the foundational gameplay change. All UI work in P2 depends on this mechanic being defined; the mine screen must surface hit progress somewhere on-screen.

**Independent Test**: Can be fully tested by mining copper (low density) vs a higher-density ore and confirming that (a) no ore appears in inventory until a block breaks, and (b) the denser ore takes more swings to break.

**Acceptance Scenarios**:

1. **Given** a fresh ore block is active, **When** the player clicks Mine, **Then** the block's hit progress increases by the pickaxe's hit power but no ore is added to inventory.
2. **Given** a block is one hit away from breaking, **When** the player clicks Mine, **Then** the block breaks, ore is immediately added to inventory, and a new block begins (or the vein depletes if exhausted).
3. **Given** a low-density ore block, **When** the player mines with the Rusty pickaxe, **Then** the block breaks in fewer total swings than a high-density ore block mined with the same pickaxe.
4. **Given** a high-density ore block, **When** the player mines with a high-tier pickaxe (higher hits per swing), **Then** the block breaks in fewer swings than when mined with the Rusty pickaxe.
5. **Given** the vein is fully depleted, **When** the player clicks Mine, **Then** the behavior is unchanged from today — auto-regen triggers and a new vein spawns (no regression on the depleted-vein path).

---

### User Story 2 — Mine Screen Visual Redesign (Priority: P2)

The mine screen is redesigned so the "Mine" button feels like a physical swinging action, not a generic UI button. The layout clearly communicates the new hit-based mechanic at a glance: how far along the current block is, what pickaxe is active, and the state of the vein. A player unfamiliar with the game should be able to understand "I need to keep hitting this block" without reading any tutorial.

**Why this priority**: The current button design was designed for instant-yield gameplay. Once P1 ships, a button that gives no feedback between ore drops creates confusion. The redesign brings the visual language in line with the new mechanic.

**Independent Test**: Can be tested independently of P1 by mocking a fixed hit-progress state and verifying that the progress indicator, active pickaxe label, and mine action button all render correctly and intuitively.

**Acceptance Scenarios**:

1. **Given** an in-progress ore block (some hits landed, not yet broken), **When** the player views the mine screen, **Then** the block's hit progress is clearly visible — they can see how close the block is to breaking.
2. **Given** the player has not yet swung this session, **When** they view the mine area, **Then** the mine action area looks and feels like striking rock — not like a generic "submit" button.
3. **Given** the mine screen is open, **When** the player glances at it, **Then** they can immediately identify which pickaxe tier they are currently using.
4. **Given** a block just broke and ore dropped, **When** the player views the screen, **Then** the hit-progress indicator resets visibly and a new block begins — there is clear feedback that a break event occurred.
5. **Given** the design is produced via the frontend-design skill gate (Principle XII), **When** implementation begins, **Then** all visual decisions are locked in the design output before any code is written.

---

### Edge Cases

- What happens when the pickaxe's hit power would overshoot the remaining block HP in a single swing? The block still breaks and yields ore normally — partial-hit overshoot is discarded (no carry-over to the next block).
- What happens when a vein regenerates mid-block? The in-progress block is replaced by the new vein's first block; any accumulated hits are lost.
- What if a player upgrades their pickaxe while a block is in progress? The new hit power applies from the next swing; accumulated progress is preserved.

---

## Requirements *(mandatory)*

### Functional Requirements

**Hit-based extraction:**

- **FR-001**: Each ore type MUST have a declared hit threshold (total hits required to break one block), driven by its density tier. Higher density = more hits required.
- **FR-002**: Each pickaxe tier MUST have a declared hits-per-swing value. The Rusty pickaxe MUST have a hits-per-swing of 1 (one hit per click, the current baseline). Higher tiers MUST have a value ≥ 1.
- **FR-003**: One swing MUST advance the current block's hit progress by exactly the active pickaxe's hits-per-swing value. No ore is added to inventory until the block's hit progress reaches its threshold.
- **FR-004**: When a block's hit progress reaches or exceeds its threshold, the block MUST break: ore is added to inventory (yield drawn from pickaxe's existing yieldMin/yieldMax range), hit progress resets to 0, and the next block begins.
- **FR-005**: Hit progress and the current block's threshold MUST be part of the serialized save state. Saving mid-block and reloading MUST restore the player to the same progress on the same block.
- **FR-006**: The new hit-threshold fields in ore types and pickaxe tiers are content data; adding or tuning them MUST require no engine code changes.

**Mine screen redesign:**

- **FR-007**: The mine screen MUST surface the current block's hit progress in a way that is readable at a glance (e.g., a bar, a counter, or a visual state on the block graphic).
- **FR-008**: The mine action area MUST be redesigned via the frontend-design skill gate before any implementation begins (Principle XII). The output of that gate is binding.
- **FR-009**: The active pickaxe tier name MUST be visible on the mine screen without navigating away.
- **FR-010**: The ore yield float-pop ("+N ORE") MUST still appear when the block breaks and ore drops, unchanged in behavior from today.

### Key Entities

- **OreBlock**: The current in-progress breakable unit within a vein. Attributes: ore type, hit threshold (derived from density), current hit progress.
- **PickaxeTier** (extended): gains `hitsPerSwing` — how many hits each click delivers.
- **OreType** (extended): gains `blockHitThreshold` (or derives it from existing `densityTier`) — total hits to break one block of this ore.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player swinging the Rusty pickaxe at a low-density ore (Copper) completes a block in 2–4 swings; a high-density ore (Iron Ore) takes 6–10 swings with the same pickaxe. (Exact thresholds set during planning/content authoring.)
- **SC-002**: Upgrading from Rusty to the next pickaxe tier reduces the swing count per block by at least 30% on every ore type that tier can mine.
- **SC-003**: A first-time player with no tutorial, viewing the mine screen, can correctly identify "this block needs more hits" within 10 seconds — validated by a tester observation.
- **SC-004**: The hit-progress state survives a save/reload cycle with zero loss — player's block progress is exactly the same before and after.
- **SC-005**: All existing tests (75 green) remain green after the change; new unit tests cover the hit-progress advancement and block-break trigger logic.

---

## Assumptions

- The existing yield model (yieldMin/yieldMax per pickaxe) still governs how much ore drops per block break — it is not replaced, just moved from "per swing" to "per block break."
- The vein's `remaining` counter decrements per block break (not per swing), preserving the existing depletion model's rough equivalence in total ore per vein.
- Mobile and small-viewport handling is out of scope; the game targets 1280×720 fixed viewport.
- Auto-swing / automation features (not yet shipped) are out of scope; this spec only covers manual click mining.
- The frontend-design skill gate (Principle XII) is invoked during the planning phase, not during specification. The spec does not prescribe visual choices.
- `densityTier` already exists on `OreType` in the content schema; the hit threshold can be derived from it via a content-level formula, requiring no schema rename.
