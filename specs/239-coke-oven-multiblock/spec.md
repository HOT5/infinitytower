# Feature Specification: 1:1 GT Coke Oven Multiblock

**Feature Branch**: `239-coke-oven-multiblock`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Replace the current abstracted coke-oven station with a 1:1 GT-faithful Coke Oven multiblock from GTNH 2.9.3 data — including every item in the dependency chain as a real in-game item (owner scope extension)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Craft the dreamcraft brick chain (Priority: P1)

The player gathers clay and sand in the Forest, crafts a Wooden Brick Form from paper and a knife, shapes three Unfired Coke Oven Bricks per craft, and fires them one-by-one in the furnace into Coke Oven Bricks — the GTNH 2.9.3 dreamcraft chain, item for item.

**Why this priority**: Every structure part (controller, casings, hatch) consumes fired Coke Oven Bricks; nothing in the feature exists without this chain. It is also the deepest new item chain, so it carries the most fidelity risk.

**Independent Test**: With test grants for paper/knife prerequisites (or after crafting them), the player can produce Unfired Coke Oven Bricks at the workbench and fire them in the furnace; yields and inputs match the GTNH dataset exactly.

**Acceptance Scenarios**:

1. **Given** clay and sand in inventory, **When** the player crafts a Wooden Brick Form, **Then** one Blank Pattern and one Knife are consumed per the shapeless GTNH recipe and the form appears in the inventory.
2. **Given** 3 clay, 5 sand and a Wooden Brick Form, **When** the player shapes the recipe, **Then** 3 Unfired Coke Oven Bricks are produced and the form is retained (tool-like ingredient, not consumed).
3. **Given** Unfired Coke Oven Bricks, **When** smelted in the furnace, **Then** each fires 1:1 into a Coke Oven Brick (fired).

---

### User Story 2 - Build the 3×3×3 Coke Oven multiblock (Priority: P1)

The player crafts the three structure parts — controller (8 bricks ringing a furnace), 24 coke-oven-brick casings (4 bricks each), and one hatch (6 bricks + hopper + chest + Bronze Fluid Pipe) — then assembles them into the Coke Oven multiblock, replacing the old abstracted build.

**Why this priority**: The multiblock is the feature's headline deliverable; the owner requires the 1:1 GTNH structure (id 7, tier 1) with all parts craftable in-game.

**Independent Test**: With parts granted/test-crafted, the assemble action consumes controller ×1 + casings ×24 + hatch ×1 and installs the coke-oven station; missing any part blocks assembly with a visible reason.

**Acceptance Scenarios**:

1. **Given** 8 fired Coke Oven Bricks and a furnace, **When** the player crafts the controller, **Then** the ring recipe yields exactly 1 Coke Oven controller block.
2. **Given** 4 fired Coke Oven Bricks, **When** crafted, **Then** 1 Coke Oven Bricks casing block is produced (24 required for assembly).
3. **Given** 6 bricks, a hopper, a chest and a Bronze Fluid Pipe, **When** crafted, **Then** 1 Coke Oven Hatch is produced.
4. **Given** all parts in inventory, **When** the player assembles the multiblock, **Then** the coke-oven station is installed and the old brick+stone build recipe no longer exists.
5. **Given** a missing part (e.g. no hatch), **When** assembly is attempted, **Then** it is refused and the UI shows what is missing (objectives always visible — no buried goals).

---

### User Story 3 - Run the oven for charcoal, coke and creosote (Priority: P2)

With the oven installed, the player carbonizes wood into charcoal and coal into coke, each run also yielding creosote as a byproduct — matching the GTNH 2.9.3 coke-oven recipe data — and completes the "Getting (Char)coal" quest.

**Why this priority**: The oven's purpose is fuel production; the quest that gates it is Tier 0 Stone Age content already in the game's quest book.

**Independent Test**: Install the oven (test state), run each recipe once, verify outputs/yields and that the quest objective advances.

**Acceptance Scenarios**:

1. **Given** the oven installed, **When** the player runs the wood recipe, **Then** charcoal and creosote are produced per the agreed yields (GTNH: 1 log → 1 charcoal + creosote byproduct).
2. **Given** the oven installed, **When** the player runs the coal recipe, **Then** coke and creosote are produced per the agreed yields (GTNH: 1 coal → 1 coal coke + creosote byproduct).
3. **Given** the quest prerequisites met, **When** the player assembles and installs the oven, **Then** the "Getting (Char)coal" quest objectives track the new chain and can be completed.

---

### User Story 4 - The full dependency chain is real in-game (Priority: P2)

Every item the 1:1 chain depends on becomes a real, craftable in-game item: Unfired/Fired Coke Oven Brick, Wooden Brick Form, Blank Pattern, Knife, Chest, Hopper, Iron Plate, Iron Gear, Bronze Fluid Pipe, casing/controller/hatch blocks — each with its GTNH 2.9.3 recipe data (owner scope extension).

**Why this priority**: The owner explicitly extended scope: no abstracted stand-ins; each dependency must exist as a real item with dataset-sourced recipes.

**Independent Test**: Each new item appears in the inventory/production surface, is obtainable through its recipe, and its recipe inputs/outputs match the GTNH dataset facts recorded in this spec.

**Acceptance Scenarios**:

1. **Given** iron ingots and a hammer, **When** the player crafts plates, **Then** Iron Plates are produced via the agreed GTNH plate route.
2. **Given** chest + Iron Plates + Iron Gear (+ tools), **When** the player crafts a hopper, **Then** the hopper recipe matches the GTNH dataset (chest ×1, iron plates ×5, iron gear ×1, hammer and file as non-consumed tools).
3. **Given** bronze plates, wrench and hammer, **When** the player crafts the fluid pipe, **Then** the hand-craft GTNH route applies (6 bronze plates + wrench + hammer → 2 Bronze Fluid Pipes).

---

### Edge Cases

- What happens when the player has an oven installed from a pre-feature save? The station keeps working; no progress is lost (Constitution IX — save compatibility).
- What happens to the old generic `brick` item? It stays — it is still consumed by fire-brick and the Primitive Blast Furnace build; only the coke-oven-specific brick flows are replaced.
- What happens when quest progress was tracked against the removed brick-crafting recipe? Old quest state must not corrupt the save; the plan decides migration (spec requirement: no crash, no data loss).
- What happens when the player lacks bronze/iron capacity at quest time? The quest stays visible; assembly is simply not yet possible — materials are the gate, never a hidden countdown.
- Does the paper economy change? Per the fidelity decision (keep wood-pulp paper), existing paper/pulp recipes and the lathe stay untouched.

## Requirements *(mandatory)*

### Functional Requirements

**Structure (GTNH 2.9.3 multiblock id 7, "Coke Oven", 3×3×3, tier 1)**

- **FR-001**: The system MUST replace the abstracted build-coke-oven recipe (8 generic bricks + 4 stone) with a multiblock assembly that consumes Coke Oven controller ×1, Coke Oven Bricks casing ×24 and Coke Oven Hatch ×1 and installs the coke-oven station.
- **FR-002**: The Coke Oven controller block MUST be craftable per GTNH data: shaped recipe of 8× dreamcraft CokeOvenBrick ringing 1× furnace → 1 controller (`gt.blockmachines:236`).
- **FR-003**: The Coke Oven Bricks casing block MUST be craftable per GTNH data: 4× CokeOvenBrick → 1 casing (`gt.blockcasings12:0`). The Primitive Brick Kiln variant and Extractor recycling variant are out of scope.
- **FR-004**: The Coke Oven Hatch MUST be craftable per GTNH data: shaped 3×3 of 6× CokeOvenBrick + hopper + chest + Bronze Fluid Pipe (`gt.blockmachines:5122`) → 1 hatch (`gt.blockmachines:237`).
- **FR-005**: Assembly MUST use a simplified build flow (single assemble action consuming the three parts). In-game structure validation of GT hatch/casing position variants is out of scope — the game has no 3D placement surface, and the variants only affect world placement in GTNH. *(Decision D3 — proposal, see Design Decisions.)*

**Brick chain (dreamcraft)**

- **FR-006**: The system MUST add Unfired Coke Oven Brick (`dreamcraft:UnfiredCokeOvenBrick`) craftable per GTNH data: shaped 3× clay_ball + 5× sand (oreDict `o:sand`) + WoodenBrickForm → 3 unfired bricks. *(Dataset correction: the sand count is 5, not 4 as in the pre-task trace.)*
- **FR-007**: The system MUST add Fired Coke Oven Brick (`dreamcraft:CokeOvenBrick`) obtainable by furnace-smelting 1 unfired brick → 1 fired brick, per GTNH data. The Alloy Smelter (clay+sand → 2 bricks) and Extractor (casing → 4 bricks) variants are out of scope.
- **FR-008**: The system MUST add Wooden Brick Form (`dreamcraft:WoodenBrickForm`) craftable per GTNH data: shapeless TConstruct Blank Pattern + knife (oreDict `craftingToolKnife`) → 1 form.
- **FR-009**: The system MUST add TConstruct Blank Pattern (`TConstruct:blankPattern`) craftable per GTNH data: shapeless 4× paper → 1 blank pattern.

**Hatch dependency chain**

- **FR-010**: The system MUST add Chest craftable per GTNH data: shaped flint ×1 + logs ×4 + planks ×4 → 1 chest. The game has no plank item; the agreed substitution is wood ×8 in place of logs+planks *(Decision D5 — proposal)*.
- **FR-011**: The system MUST add Hopper craftable per GTNH data: shaped chest ×1 + iron plates ×5 + iron gear ×1 + hard hammer + file → 1 hopper. Tools are non-consumed ingredients (GTNH crafting-tool semantics).
- **FR-012**: The system MUST add a plate mechanic producing Iron Plate (`gt.metaitem.01:17032`) via the GTNH hand-craft route: iron ingot ×2 + hard hammer → 1 plate. The Extruder and Forge Hammer routes are out of scope (no such machines in-game). Bronze Plate follows the same mechanic on bronze ingots (needed by FR-014).
- **FR-013**: The system MUST add Iron Gear (`gt.metaitem.02:31032`) via the GTNH Alloy Smelter route: 8× iron ingot → 1 gear, using the game's existing furnace alloy abstraction (the alloy-bronze recipe precedent). The Extruder (4 ingots) and hand-craft (4 Iron Rods + 4 plates + wrench) routes are out of scope. *(Decision D7 — proposal.)*
- **FR-014**: The system MUST add Bronze Fluid Pipe (`gt.blockmachines:5122`) craftable per the GTNH hand-craft route: 6× bronze plates + wrench + hard hammer → 2 pipes. The Extruder (3 bronze ingots) and Fluid Solidifier (432 L molten bronze) routes are out of scope (no such machines/fluid scale in-game).

**Tooling**

- **FR-015**: The system MUST add Knife as a craftable game tool following the existing tool pattern (iron ingot ×2 + wood ×2 at the workbench). GTNH's Knife (`gt.metatool.01:34`) and Pocket Multitool (`:186`) have zero crafting recipes in the 2.9.3 dataset (loot-sourced), so a craftable knife is a deliberate, marked deviation. *(Decision D4 — proposal.)*
- **FR-016**: Hand tools used as recipe ingredients (hammer, wrench, file, knife, brick form) MUST NOT be consumed by crafting, matching GTNH crafting-tool semantics. *(Engine behavior decision lands in the plan; the requirement is user-visible: tools persist.)*

**Oven behavior**

- **FR-017**: The coke-oven station recipes MUST match GTNH 2.9.3 data: wood/log → charcoal + creosote byproduct; coal → coal coke + creosote byproduct. Creosote stays 1 game unit per run (the game has no millibucket fluid scale). *(Decision D8 — proposal on exact yield alignment; see Design Decisions.)*
- **FR-018**: GTNH coke-oven recipes for Railcraft/miscutils inputs (sugar cane charcoal, cactus charcoal, coal blocks, agrichem items) and Shimmer transformations are out of scope.

**Quests**

- **FR-019**: The "Getting (Char)coal" quest (already in the game's Stone Age chapter as `q-t0-coke-oven`) MUST track the new chain: its objectives reference the new brick-crafting and assembly recipes instead of the removed `craft-coke-oven-brick` recipe. GTNH source facts: required — Coke Oven ×1 + Coke Oven Bricks ×25; optional — Unfired ×108, Fired ×108, Furnace ×1; rewards — Large Bacon Sandwich ×2, Coin "The Technician 1" ×10.
- **FR-020**: The gating tension MUST be resolved as follows *(Decision D1 — PROPOSAL, owner approval pending)*: keep the quest in the Stone Age chapter, visible early (prerequisite unchanged), with construction gated only by material availability — no artificial requirement gate, no hand-craft fallback (GTNH data itself provides the hand-craft pipe/plate routes, so no extruder is needed). To break the discovered circular dependency (oven → hatch → bronze/iron → copper-sky unlock → charcoal from oven), the copper/tin/coal vein unlock (`q-t0-copper-sky`) prerequisite MUST be re-wired off `q-t0-coke-fuel` to the sand/clay gathering quests, so metal chains unlock in parallel with the brick chain. Fallback if the owner rejects the re-wiring: move the coke-oven quest after bronze availability (deviates from GTNH's Tier 0 placement).
- **FR-021**: A GTNH-faithful companion quest for the hatch chain MAY be added mirroring "Automated Coke Oven" (Tier 0 Stone Age: needs Coke Oven Hatch ×2; optional bricks ×12, hopper ×2, chest ×2, Bronze Fluid Pipe ×2; gives hatch ×1, Steam Age loot bag). Optional — owner decides during plan.

**Paper source (fidelity decision)**

- **FR-022**: Paper MUST keep the existing wood-pulp route (lathe: wood → wood pulp; workbench: pulp → paper). GTNH 2.9.3 data confirms wood pulp is the real paper source (shaped: 8× wood pulp + water bucket → 2 paper); sugar-cane paper exists in GTNH only through Alchemic Chemistry / Chemical Bath / Bloody Hell Altar magic recipes, which are out of scope for this game's Tier 0. No sugar cane item is added. *(Decision D2 — see Design Decisions.)*

**Data & invariants**

- **FR-023**: All new quantities MUST use Decimal per Constitution III; all new content MUST be declarative data entries in `src/content/` per Constitution II (no engine edits to add items/recipes).
- **FR-024**: Existing saves MUST load without error: an installed coke-oven station keeps working; removal of the old brick-crafting recipe MUST NOT corrupt quest progress state (migration decision lands in the plan; Constitution V/IX).
- **FR-025**: New items and recipes MUST appear on the existing inventory/production surfaces. Any visual/interactive change invokes the `/frontend-design` gate before implementation (Constitution XII).

### Key Entities *(include if feature involves data)*

- **Coke Oven multiblock (GT id 7)**: 3×3×3, tier 1; components: controller `gt.blockmachines:236` ×1, casing `gt.blockcasings12:0` ×24, hatch `gt.blockmachines:237` ×1. GT allows hatch-or-casing at the 25 non-controller positions (variants); the game simplifies to controller + 24 casings + 1 hatch (FR-005).
- **Full assembly brick cost**: 38 fired bricks (controller 8 + casings 24 + hatch 6) + 1 furnace + hopper + chest + fluid pipe + tools — note the GTNH quest's required ×25 bricks is a quest-tracking amount, not the assembly cost.
- **Recipe chain (all GTNH 2.9.3 dataset-sourced)**: paper (existing) → Blank Pattern (4 paper) → + knife → Wooden Brick Form → shaped with 3 clay + 5 sand → 3 Unfired Brick → furnace → Fired Brick → controller/casings/hatch → assembly. Side chains: iron ingot + hammer → Iron Plate; 8 iron ingot (alloy) → Iron Gear; chest (flint + wood) + 5 plates + 1 gear + tools → Hopper; 6 bronze plates + wrench + hammer → 2 Bronze Fluid Pipes.
- **Station**: `coke-oven` (id preserved), manual behavior, recipes wood→charcoal+creosote and coal→coke+creosote.
- **Quests**: `q-t0-coke-oven` ("Getting (Char)coal"), `q-t0-coke-fuel`, `q-t0-copper-sky` (prerequisite re-wiring per FR-020).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the 13 owner-listed chain items (unfired brick, fired brick, form, blank pattern, knife, chest, hopper, iron plate, iron gear, bronze fluid pipe, casing, hatch, controller) exist as in-game items obtainable through their recipes; zero abstracted stand-ins remain for coke-oven bricks.
- **SC-002**: Every recipe input/output amount in the new chain matches the GTNH 2.9.3 dataset facts recorded in this spec (verified by a test that asserts recipe data against the recorded facts), with the three marked deviations (knife recipe, chest wood substitution, assembly simplification) the only exceptions.
- **SC-003**: A player starting from a fresh Stone Age save can complete the full chain — gather clay/sand, craft forms, fire bricks, craft all parts, assemble the oven, run charcoal and coke batches — without hitting a dead end or circular prerequisite (the FR-020 re-wiring verified end-to-end).
- **SC-004**: The "Getting (Char)coal" quest is completable and its objectives advance through the new chain; the quest remains visible from the Stone Age chapter start (no buried goals).
- **SC-005**: Saves from before the feature load cleanly: installed ovens keep working, no console errors beyond the sanctioned fresh-start warning path, zero player-reported progress loss.
- **SC-006**: All quality gates green: typecheck, lint, test suite, and the combat-regex UI gate.

## Assumptions

- The game's `wood` resource stands in for GTNH `o:logWood`; `hammer` stands in for GTNH hard hammer; the furnace station's alloy recipe stands in for the GTNH Alloy Smelter.
- Creosote remains a 1-unit game resource (no millibucket fluid scale is introduced).
- The oven station id `coke-oven` is preserved so existing installs survive; only the build recipe and brick economy change.
- GTNH facts are sourced from the committed gtnh-recipe-browser datasets (2.9.3, `public/store` + `public/quests`), queried via the local REST API which was stopped after fetching (owner data rule honored).
- UI surfaces for new items reuse existing inventory/production patterns; dedicated new screens are out of scope.

## Design Decisions — PROPOSALS (owner approval pending)

- **D1 (gating tension — the core proposal)**: The traced premise "hatch needs an LV Extruder" is **false** per the dataset: GTNH 2.9.3 offers a hand-craft Bronze Fluid Pipe route (6 bronze plates + wrench + hammer → 2 pipes), and plates/gears also have non-extruder routes. No re-gating behind extruders is needed. Recommended: **keep quest order and visibility, gate construction by materials only** — and re-wire `q-t0-copper-sky` off `q-t0-coke-fuel` (to the sand/clay gathering quests) because the strict 1:1 chain otherwise deadlocks: oven → hatch → bronze/iron → copper unlock → charcoal ← oven. Fallback: move the coke-oven quest after bronze (departs from GTNH Tier 0 placement).
- **D2 (paper)**: Keep wood-pulp paper. Dataset: GTNH paper = 8 wood pulp + water bucket → 2 paper; sugar-cane paper only via magic machines (out of scope, late-game). The existing lathe→pulp→paper route is the faithful family; adding sugar cane would import an unreachable source.
- **D3 (structure validation)**: Simplified assemble action (controller 1 + casings 24 + hatch 1 → station). GT's hatch-position variants affect world placement only; a 2D station game gains nothing from 3D validation, and it would be a large UI feature.
- **D4 (knife)**: GTNH knife/multitool have no crafting recipes in the dataset; the game adds a craftable knife via the existing tool pattern (iron 2 + wood 2) — deliberate marked deviation.
- **D5 (chest)**: GTNH chest = flint 1 + logs 4 + planks 4; the game has no planks — propose flint 1 + wood 8 substitution (wood covers logs+planks).
- **D6 (plates)**: Hammer hand-craft route (ingot 2 + hammer → plate 1), generalized data-driven per metal (iron, bronze); extruder/forge-hammer routes out of scope.
- **D7 (gear)**: Alloy Smelter route via the existing furnace-alloy abstraction (8 iron → 1 gear); extruder and rod-based hand-craft routes out of scope.
- **D8 (oven yields)**: Propose aligning to GTNH 1:1 (wood → 1 charcoal + creosote; coal → 1 coke + creosote), noting the balance ripple (current game yields 2 charcoal per wood; the `q-t0-coke-fuel` objective text and fuel economy tuning must follow). Alternative: keep current yields as a marked deviation.

## GTNH 2.9.3 Source Facts (dataset-verified 2026-12-30)

All facts below were verified against the committed gtnh-recipe-browser datasets (2.9.3-v7, `public/store` + `public/quests`) via the local REST API (started, queried, stopped; port 8787 clear).

| Fact | Dataset value |
|------|---------------|
| Multiblock 7 "Coke Oven" | 3×3×3, tier 1 (min 1/max 1); controller `gt.blockmachines:236` ×1, casing `gt.blockcasings12:0` ×24, hatch `gt.blockmachines:237` ×1; hatch-or-casing variants at the 25 non-controller positions |
| Controller recipe | Shaped: 8× `dreamcraft:CokeOvenBrick` + 1× `minecraft:furnace` (center) → 1× controller |
| Casing recipe | Shaped: 4× brick → 1× casing; also Primitive Brick Kiln variant (4 bricks, 10 s, LV 16 EU/t) |
| Hatch recipe | Shaped 3×3: brick, hopper, brick / brick, chest, brick / brick, `gt.blockmachines:5122`, brick → 1× hatch |
| Fired brick | Furnace: 1× Unfired → 1× Fired; variants: Alloy Smelter clay 1 + sand 1 → 2; Extractor casing → 4; Railcraft `machine.alpha:7` → 4 |
| Unfired brick | Shaped: 3× `minecraft:clay_ball` + 5× `o:sand` + 1× `dreamcraft:WoodenBrickForm` → 3× Unfired **(trace said sand ×4 — dataset says ×5)** |
| Wooden Brick Form | Shapeless: 1× `TConstruct:blankPattern` + `o:craftingToolKnife` (alts: `gt.metatool.01:34` Knife, `:186` Pocket Multitool) → 1× form |
| Blank Pattern | Shapeless: 4× `minecraft:paper` → 1× pattern |
| Paper | Shaped: 8× `gt.metaitem.01:2809` (Wood Pulp) + water bucket → 2× paper; Wood Pulp from Cutting Machine + planks/logs + water; `minecraft:reeds` → paper only via Alchemic Chemistry / Chemical Bath / Bloody Hell Altar |
| Bronze Fluid Pipe | Extruder: 3× `o:ingotAnyBronze` → 1 (1.2 s); Fluid Solidifier: 432 L molten bronze → 1 (4 s); **Shaped: 6× `o:plateAnyBronze` + wrench + hard hammer → 2** |
| Hopper | Shaped: chest ×1 + `o:plateAnyIron` ×5 + `o:gearAnyIron` ×1 + hard hammer + file → 1 |
| Chest | Shaped: flint ×1 + `o:logWood` ×4 + `o:plankWood` ×4 → 1 |
| Iron Plate (`gt.metaitem.01:17032`) | Extruder: 1 iron ingot → 1; Forge Hammer: 3 ingots → 2; **Shaped: 2× iron ingot + hard hammer → 1** |
| Iron Gear (`gt.metaitem.02:31032`) | Extruder: 4 ingots → 1; Alloy Smelter: 8 ingots → 1; Shaped: 4× Iron Rod (`gt.metaitem.01:23032`) + 4× plate + wrench → 1 |
| Knife / Pocket Multitool | **Zero crafting recipes** in the dataset (loot-sourced) |
| Coke oven machine recipes (`gt.recipe.cokeoven`, 8) | `o:logWood` ×1 → charcoal (`minecraft:coal:1`) ×1 + creosote 250 mB (90 s); coal ×1 → coal coke (`Railcraft:fuel.coke`) ×1 + creosote 500 mB (90 s); coal block → coal coke block + creosote 4500 mB (810 s); reeds/cactus/sugar-charcoal and agrichem variants (out of scope) |
| Quest "Getting (Char)coal" | Chapter Tier 0 - Stone Age; needs: Coke Oven ×1, Coke Oven Bricks ×25 (required); Unfired ×108, Fired ×108, Furnace ×1 (optional); gives: Large Bacon Sandwich ×2, Coin "The Technician 1" ×10 |
| Quest "Automated Coke Oven" | Chapter Tier 0 - Stone Age; needs: Coke Oven Hatch ×2 (required); bricks ×12, hopper ×2, chest ×2, Bronze Fluid Pipe ×2 (optional); gives: hatch ×1, LootBag (Steam Age) ×1, Coin ×10 |