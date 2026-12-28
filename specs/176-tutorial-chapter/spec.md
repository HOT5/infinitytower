# Feature Specification: Tutorial Chapter Before Stone Age

**Feature Branch**: `HOT5/tutorial-before-stone-age`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Add a tutorial chapter before Stone Age, containing only the main quests of GTNH's intro chapter 'And So, It Begins' (7 quests), adapted/mocked where the game lacks the mechanic."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - New player completes the tutorial chapter (Priority: P1)

A new player opens the quest book and sees **Tutorial** as the first chapter, before Stone Age. The chapter contains exactly 7 quests mirroring GTNH's "And So, It Begins" main quests, chained in GTNH depth order: flint → crafting table → tools → stone → hunt → wool → fire. Each quest is completable using only mechanics that exist in the game (gathering, workbench crafting, station install) or clearly-marked mocks (field scavenging for hunt/wool stand-ins).

**Why this priority**: This is the entire feature — the tutorial must exist, be first, and be completable end-to-end.

**Independent Test**: Start a fresh game, open the quest book, complete all 7 tutorial quests using in-game actions; every quest completes and the chapter counter reaches 7/7.

**Acceptance Scenarios**:

1. **Given** a fresh game, **When** the quest book opens, **Then** the sidebar lists Tutorial first, then Stone Age, then Steam Power, and the initially selected quest is the tutorial's first quest ("Where's the Flint?").
2. **Given** a fresh game, **When** the player gathers flint ×2 in the Forest, **Then** "Where's the Flint?" completes and "Crafting Time" becomes Available.
3. **Given** "Crafting Time" complete, **When** the player builds the workbench, **Then** it completes and "Tools" unlocks.
4. **Given** "Tools" complete, **When** the player crafts a wooden pickaxe and a wooden axe at the workbench, **Then** "Tools" completes and "Get That Stone" unlocks.
5. **Given** "Get That Stone" complete (stone ×32 gathered in the Mine), **When** the player scavenges leather ×3 in the field, **Then** "Rest in Pieces" completes and "Fluffy and Red" unlocks.
6. **Given** "Fluffy and Red" complete (wool ×3 scavenged), **When** the player installs the furnace, **Then** "Fire, Fire, Grandpa!" completes and the Tutorial chapter shows 7/7.

---

### User Story 2 - Stone Age chains from tutorial completion (Priority: P1)

The two Stone Age root quests ("Sand: The Gathering", "Clay: The Gathering") currently have empty prerequisites. They are re-pointed to the tutorial's final quest, so the tutorial is a genuine onboarding gate: Stone Age quests stay Locked until the tutorial chapter's last quest completes.

**Why this priority**: Without re-pointing, the tutorial is skippable and does not function as an introduction; this is the second half of the owner's directive 1.

**Independent Test**: Fresh game — verify both Stone Age root quests show Locked while the tutorial's final quest is incomplete, and Available after it completes.

**Acceptance Scenarios**:

1. **Given** a fresh game with the tutorial incomplete, **When** the player views Stone Age, **Then** "Sand: The Gathering" and "Clay: The Gathering" both show Locked with the tutorial's final quest named as the gate.
2. **Given** the tutorial's final quest completed, **When** the player views Stone Age, **Then** both root quests show Available.
3. **Given** an existing save mid-Stone-Age (tutorial quests never existed), **When** the save loads, **Then** no progress is lost, Stone Age/Steam completion state is unchanged, and the tutorial quests appear incomplete (retroactive onboarding).

---

### User Story 3 - Sidebar shows three chapters with correct counts (Priority: P2)

The quest book chapter sidebar lists three chapters (Tutorial, Stone Age, Steam Power) plus "All chapters", each with its completed/total count. The visual result stays faithful to the approved design (`designs/quest-book.html`).

**Why this priority**: The sidebar already renders N chapters generically; the risk is only layout fidelity with a third chapter and the shifted default selection.

**Independent Test**: Open the quest book at 1280×720 and compare the sidebar against the mockup; verify counts, selection states, and scroll behavior with three chapters.

**Acceptance Scenarios**:

1. **Given** the quest book open, **When** the sidebar renders, **Then** it shows "All chapters", Tutorial (0/7), Stone Age (0/24) and Steam Power (0/4) with completion counts.
2. **Given** the player clicks Tutorial, **When** the quest list renders, **Then** only the 7 tutorial quests appear, styled identically to Stone Age quests.
3. **Given** any visual delta from the approved mockup, **When** implementation is reviewed, **Then** the frontend-design gate has been run and the delta is justified or fixed.

---

### Edge Cases

- **Existing saves load without migration**: tutorial quest facts are new; on load they default to incomplete while all existing facts, inventory and machine state are preserved. No save version bump.
- **Player builds the workbench or furnace outside the tutorial**: quest objectives track the underlying install events; early installs still count toward the tutorial quests when they are Available, and no Stone Age gate breaks (the coke-oven/charcoal chain keeps its own fact gates).
- **The furnace recipe's old gate**: "Fire, Fire, Grandpa!" requires installing a furnace, but the existing furnace-build recipe is gated behind the Stone Age coke-oven quest. The gate is relaxed so the tutorial can complete; downstream recipes (charcoal, smelting) remain gated by their own prerequisites, so Stone Age ordering is unaffected.
- **Mock quests never claim combat**: no mob, hunt, sheep or fire mechanic exists (and combat is constitutionally banned); "Rest in Pieces" and "Fluffy and Red" are adapted to field-scavenging mocks with placeholder wording, following the Cotton quest precedent.
- **Mid-chapter save**: a save where some tutorial quests are done reloads with exactly those facts true; re-pointed Stone Age roots unlock only when the final tutorial fact is true.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The quest registry MUST gain a "Tutorial" chapter containing exactly 7 quests — the main quests of GTNH's "And So, It Begins" chapter — and it MUST be listed before Stone Age in the chapter order. No optional/tutorial-side GTNH quests (Permanent Offhand, In-game Guide, Goals, mob-side quests) are included.
- **FR-002**: The 7 tutorial quests MUST be, in prerequisite order:
  1. **Where's the Flint?** — gather flint ×2 in the Forest (GTNH: craft flint ×3 → adapted to the existing Forest flint gathering source; count halved per owner rule).
  2. **Crafting Time** — build the workbench (GTNH: craft crafting table ×1 → mapped to the existing workbench install; objective tracks the workbench install).
  3. **Tools** — craft a wooden pickaxe and a wooden axe at the workbench (GTNH: pickaxe/shovel/axe/hoe ×1 each → adapted: shovel and hoe dropped, the game has no farming or shovel mechanic; requires two new hand-tool recipe entries and their workbench allowance).
  4. **Get That Stone** — gather stone ×32 in the Mine (GTNH: have cobblestone ×64 → mapped to the existing Mine stone source; count halved).
  5. **Rest in Pieces** — scavenge leather ×3 in the field (GTNH: hunt 5 pigs → **mock**: no combat exists per Constitution; adapted to the existing field-scavenge source which yields leather; count halved from 5).
  6. **Fluffy and Red** — scavenge wool ×3 in the field (GTNH: have wool ×6 → **mock**: no sheep exist; the field-scavenge source gains a wool yield alongside its existing cotton/leather/string yields — Cotton-quest precedent; count halved).
  7. **Fire, Fire, Grandpa!** — install the furnace (GTNH: craft furnace ×1 → mapped to the existing furnace build; the build recipe's prerequisite gate is relaxed from the coke-oven fact to none so the tutorial can complete).
- **FR-003**: Quest prerequisites within the tutorial MUST chain linearly in GTNH depth order: flint → crafting → tools → stone → hunt → wool → fire; the first quest has no prerequisite.
- **FR-004**: "Sand: The Gathering" and "Clay: The Gathering" MUST have their empty prerequisites re-pointed to the tutorial's final quest ("Fire, Fire, Grandpa!"), making tutorial completion the gate for Stone Age. *(Proposal per owner directive 1 — re-point chosen over "keep independent" because an ungated tutorial is skippable and cannot onboard; the independent alternative would leave both roots Available on a fresh game.)*
- **FR-005**: All tutorial item counts MUST be at half GTNH scale where applicable (flint 3→2, cobblestone 64→32, hunt 5→3, wool 6→3); count-1 crafts stay 1.
- **FR-006**: Every tutorial quest objective MUST reuse an existing goal-event kind (gather / install / recipe); no new event kinds are introduced. Mock quests MUST use wording that marks them as placeholder scavenging, matching the Cotton quest's tone.
- **FR-007**: Adding the chapter MUST NOT require a save migration. Steam quest facts are seeded from current content on load and merged over saved facts, so new tutorial facts default to incomplete in old saves while Stone Age quest ids and all other progress are untouched. The steam save version stays unchanged.
- **FR-008**: The quest book sidebar MUST render three chapters (plus "All chapters") with per-chapter completion counts, and the default selected quest MUST be the first tutorial quest. No layout redesign: the existing generic chapter rendering is reused.
- **FR-009**: Any visual/interactive surface change (sidebar with a third chapter, shifted default selection) MUST pass the `/frontend-design` gate and be checked for fidelity against `designs/quest-book.html` before merge.
- **FR-010**: Quest titles, descriptions and rewards MUST NOT reference Tinkers content, mobs as living enemies, or any combat framing. No code comments in the implementation (owner rule).
- **FR-011**: The content validators (quest registry + steam content validation) MUST pass with the tutorial quests included: unique ids, known glyphs, known sources/recipes/stations in events, and prerequisite facts resolving to real quest ids.

### Key Entities

- **Tutorial quest entries**: 7 declarative quest definitions (id, title, description, reward, glyph, chapter "Tutorial", prerequisite chain, objectives) reusing the existing quest data shape.
- **Chapter "Tutorial"**: derived chapter grouping the 7 quests; positioned first by registry order.
- **Field-scavenge source**: existing Forest scavenging spot; gains a wool yield (mock fiber/meat channel) used by two tutorial quests.
- **Wooden tool recipes**: two new workbench recipes (wooden pickaxe, wooden axe) enabling the "Tools" quest; shovel/hoe intentionally absent.
- **Furnace build recipe**: existing recipe whose prerequisite gate is relaxed so the tutorial's fire quest is reachable.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh game reaches the first Stone Age quest's Available state after completing exactly 7 tutorial quests and nothing else — 0 tutorial quests are uncompletable, and no objective references a mechanic absent from the game.
- **SC-002**: The quest book sidebar shows exactly 4 entries ("All chapters" + 3 chapters) with counts Tutorial 0/7, Stone Age 0/24, Steam Power 0/4 on a fresh game.
- **SC-003**: 100% of pre-existing saves (any Stone Age / Steam progress state) load without error, without migration, and with all previously completed quests still completed.
- **SC-004**: A new player can complete the whole tutorial chapter (7 quests) within 10 minutes of active play using only visible, reachable objectives.
- **SC-005**: All quality gates (typecheck, lint, test) pass with the tutorial content included, and the sidebar matches the approved mockup (or deltas are explicitly justified via the frontend-design gate).

## Assumptions

- Chapter name is "Tutorial" (owner's word for the feature); the GTNH flavor name "And So, It Begins" is not required in the sidebar.
- Re-pointing (not keeping independent) is the proposed answer to owner directive 1's open choice; it is stated as FR-004 with rationale so the owner can veto at review.
- GTNH "craft flint from gravel" and "craft crafting table from flint+wood" recipes do not exist here; both are adapted to existing mechanics (Forest flint gather; workbench install from wood) rather than adding GTNH-faithful recipes.
- Wooden shovel and hoe are dropped from "Tools" — no mechanic in the game uses them; pickaxe + axe suffice as the tool milestone.
- The furnace gate relaxation does not disturb Stone Age ordering: charcoal, smelting and alloying recipes keep their own fact/station prerequisites.
- Tests are CI-only per owner policy; no local test-count expectations beyond the gates.