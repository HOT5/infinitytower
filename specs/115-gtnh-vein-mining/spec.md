# Feature Specification: GTNH Vein Mining Rewrite

**Feature Branch**: `HOT5/115-gtnh-vein-mining`

**Created**: 2026-12-26

**Status**: Draft — specify step complete; pending owner review of the two worker decisions below

**Input**: Owner requirements 2026-12-26 (item 128): (1) Forest screen gets a FLINT gathering button — forest tree-felling and crafting are the only working features today; (2) Crafting gets PICKAXES BY TIER — MVP = tiers 1–3 of the 9-tier GTNH ladder: Flint pickaxe (level 01-Copper) → Copper pickaxe (02-Iron) → Iron pickaxe (03-Tin); tiers 4–9 (bronze/steel/obsidian/ardite/cobalt/manyullyn) out of scope; (3) Mining rewrite — GTNH-style ore vein generation on a 15×8 = 120-cell mine grid, one cell = one vein, the 21 GTNH Overworld mixes (~60 materials), minimum 2 instances of every vein type guaranteed with the rest distributed by GTNH weights, ~4-layer vein structure with per-layer material roles (primary/secondary/in-between/sporadic) and internal weights, and vein identification requires mining 10 blocks first; (4) everything except forest felling and crafting is mock and will be rebuilt — the spec may replace or remove mock screens and must NOT preserve the steam economy; (5) graphics are drawn in code (SVG/canvas/pixel sheets), no external image assets for veins.

## Resolution of the two open questions (worker decisions — owner may reject)

The specify worker asked the coordinator both questions; the coordinator stopped without answering and instructed the worker to decide and report the choice. Both decisions are recorded here so the owner can reject either at review; rejecting one re-opens the spec section it touches.

- **D1 — The rewrite unifies on the Steam-style tab shell.** The Mine grid replaces the Mine tab content of the tabbed shell that already hosts the working Forest (Cut wood) and crafting (Workshop) features; the Power/Tower tabs, the boiler/processor steam economy, and the coal control-room systems (village, generators, drills, labs, research, power split) are removed from the playable game; every profile — fresh or migrated — enters the unified shell on one save envelope. Rationale: the owner's three requirements form a single loop (forest flint → craft pickaxe → mine veins) that only lives in one cohort today (the working features are steam-cohort); requirement 4 explicitly permits replacing/removing mock screens and dropping the steam economy; the designer's overall mock (`steam-idle-overview-sol.html`) is the Steam UI with a Mine tab. The rejected alternative (rebuild the coal MineScreen as the grid screen) would split the loop across two screens with separate inventories — a flint pickaxe crafted in one could not be used in the other.
- **D2 — Free cell navigation with a walking miner presence.** The player selects any cell (click/tap, arrow keys — the designer prototype's interaction idiom); the miner character walks to the selected cell; mining acts on the cell the character occupies; there is no adjacency or ordered-path restriction. The owner's "walks top-left → bottom-right in a staircase pattern to discover which ore is where" is recorded as the natural exploration sweep players follow, not a hard movement rule. Rationale: the owner's own identification rule makes discovery mining-based (10 blocks mined in a vein), not walk-based; a strict staircase constraint would be an invented rule with a frustration cost the owner never stated. If the owner wants the constraint, it is a one-line behavior change to re-spec.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Gather flint in the Forest (Priority: P1)

The Forest screen — today the working tree-felling scene with its Cut wood button — gains a flint gathering button next to it. Pressing it adds flint to the player's stockpile, the same way Cut wood adds wood. Flint is the entry material of the whole pickaxe ladder: in GTNH it is the Stone Age's designated first tool material, gathered without any smelting.

**Why this priority**: Without flint the player can never craft the first pickaxe, so nothing else in the rewrite is reachable. It is also the smallest possible change to a working screen.

**Independent Test**: Open the Forest tab on a fresh profile, press the flint button repeatedly, and watch the flint stock grow — deliverable and testable with no mine, no pickaxe, and no crafting changes present.

**Acceptance Scenarios**:

1. **Given** a fresh profile on the Forest tab, **When** the player presses the gather-flint button, **Then** the flint stockpile increases by the authored amount and the button gives the same immediate, always-available feedback as Cut wood.
2. **Given** any profile state, **When** the player gathers flint, **Then** no gate, tool, or requirement blocks the action (hand gathering, like wood).
3. **Given** the Forest scene animation running, **When** flint is gathered, **Then** the scene keeps working unchanged (wood felling unaffected); reduced-motion profiles still gather.

---

### User Story 2 — Craft the tiered pickaxes (Priority: P1)

Crafting gains the three-MVP-tier pickaxe ladder: a **Flint pickaxe** (GTNH mining level 01-Copper), a **Copper pickaxe** (02-Iron), and an **Iron pickaxe** (03-Tin). Each is a one-time craft at the workbench from gathered/mined materials plus a wood handle; owning a tier gates the next (the ladder order is the progression). Once crafted, a pickaxe is owned permanently and the equipped tool is the highest owned tier — a higher mining level never hurts in GTNH, so there is nothing to lose by auto-equipping.

**Why this priority**: The pickaxe tiers are what make the vein universe playable — each tier unlocks the next band of ore materials (GTNH level gating), and the owner's requirement 2 names them as the MVP spine.

**Independent Test**: Craft each of the three pickaxes in order from authored inputs and verify ownership, the visible equipped-tool state, and that each craft is one-time; testable with fixed inventory grants and no mine changes present.

**Acceptance Scenarios**:

1. **Given** enough flint and wood, **When** the player crafts the Flint pickaxe at the workbench, **Then** the inputs are consumed exactly once, the pickaxe is owned permanently, and the Mine screen's tool state shows the equipped pickaxe (replacing the bare-hands/stone-pick state).
2. **Given** the Flint pickaxe owned, **When** the player gathers copper and crafts the Copper pickaxe, **Then** the same one-time craft idiom applies and the Copper pickaxe becomes equipped (highest owned).
3. **Given** the Copper pickaxe owned but the Iron pickaxe not yet crafted, **When** the player tries to craft the Iron pickaxe without its inputs, **Then** the action is visibly blocked with the missing-material reason (existing denial idiom), and nothing is consumed.
4. **Given** all three pickaxes crafted, **When** the player views crafting, **Then** completed tiers show as crafted (no re-crafting, no refund) and tiers 4–9 are absent — they are out of scope for this feature.

---

### User Story 3 — Discover and mine GTNH veins on the 15×8 grid (Priority: P1)

The Mine tab becomes the owner-approved rock field: a 400×250 canvas with a 15×8 grid of 25×25-pixel cells (the designer's "Split stone" art idiom, drawn in code), one vein per cell, at most 120 veins visible at once. The player's miner character walks to the selected cell; each mining action on that cell breaks one block. A vein is **unknown** until the player has successfully mined **10 blocks** in it — then its GTNH mix name and material composition are revealed. Inside a vein, ore comes from **4 layers** (the owner's compression of GTNH's 9), each layer carrying its own materials by role (primary / in-between / secondary / sporadic) with internal weights; the current layer's blocks are exhausted before the next layer opens. Which materials actually yield depends on the equipped pickaxe tier: GTNH's zero-progress rule applies — a material above the tool's mining level yields nothing and says so visibly.

**Why this priority**: This is the rewrite's core loop and the owner's requirement 3 in full — grid, veins, layers, identification, tier gating.

**Independent Test**: With a fixed seed and a crafted Flint pickaxe, mine cells until a vein is identified at 10 blocks, verify yielded materials match the vein's composition and tier, verify a too-high-level material yields nothing with a visible reason, and reload to verify identification progress persisted.

**Acceptance Scenarios**:

1. **Given** a fresh field, **When** the player views the Mine tab, **Then** the grid renders 15×8 = 120 cells in the Split-stone code-drawn idiom, each cell showing rock with its vein ore texture, and no cell name/material is revealed yet.
2. **Given** an unknown vein, **When** the player mines its 10th successful block, **Then** the vein becomes identified: its GTNH mix name (e.g. "Copper", "Magnetite") and contained materials are shown for that cell.
3. **Given** an identified vein, **When** the player mines blocks, **Then** each successful block adds one unit of one of the vein's materials to the stockpile, drawn by the current layer's role weights; the identification counter never decreases.
4. **Given** a vein whose materials are all above the equipped pickaxe's mining level (e.g. a Magnetite vein with a Flint pick), **When** the player mines it, **Then** nothing is yielded, the identification counter does not advance, and a visible reason states the tool is too weak for the ore.
5. **Given** the character walking to a selected cell, **When** a mining action fires, **Then** it applies to the selected cell only — no other cell is affected.
6. **Given** a depleted vein, **When** the player mines the barren cell, **Then** nothing yields and the cell visibly reads as exhausted until a new vein respawns there.
7. **Given** keyboard-only use, **When** the player moves with arrow keys and presses Enter/Space, **Then** selection moves and mining triggers exactly like click/tap (the prototype's idiom), with visible focus.

---

### User Story 4 — The vein universe: generation, weights, determinism (Priority: P2)

The world's veins come from the GTNH 2.9.3 Overworld universe: exactly the **21 overworld mixes** (~60 materials) authored as declarative content data with GTNH's lottery weights. The initial field guarantees **at least 2 cells of every one of the 21 mixes** (42 cells); the remaining 78 cells are drawn by the weighted lottery over the GTNH weights (total weight 1520). Every draw — field generation, respawn, per-block material yields — threads the save's seeded RNG: the same seed replays the same field and the same yields, forever (no `Math.random` in the engine). When a vein depletes, its cell goes barren and a new vein respawns there by the same weighted lottery, keeping the field alive with at most 120 active veins.

**Why this priority**: The generation rules are the owner's requirement 3 data spine; they are testable without the full UI (pure engine over a seed).

**Independent Test**: Generate fields from many seeds and assert: ≥2 of every mix in the initial field, all 120 cells filled, identical seed → identical field and identical yield sequence, depleted-cell respawn keeps ≤120 active veins.

**Acceptance Scenarios**:

1. **Given** any fresh save seed, **When** the initial field is generated, **Then** all 21 mix types appear at least twice and every one of the 120 cells holds exactly one vein.
2. **Given** the same seed twice (two fresh profiles), **When** both fields generate, **Then** cell-by-cell mix assignment and every subsequent yield draw are identical.
3. **Given** a vein depleted to its last block, **When** it is mined out, **Then** the cell becomes barren and a respawn draw eventually places a new vein there by the GTNH weight lottery (common mixes like Magnetite/Gold/Coal resurface more often than rare ones like Mica/Diamond).
4. **Given** the authored content table, **When** the game loads, **Then** the validator confirms the mix table matches the contract exactly (21 mixes, weights, densities, role materials, material mining levels) — a wrong or missing entry fails the build, not the play session.

---

### User Story 5 — One game for everyone: unified shell and save migration (Priority: P2)

After the rewrite there is one game: every profile — a brand-new visitor, an old coal-cohort player, or an old steam-cohort player — lands on the unified tab shell (Forest / Mine / Workshop), and old saves load forward without ever crashing the UI. Surviving resources carry over 1:1 into the new stockpile (coal, iron, copper, gold, tin, wood keep their ids); resources and systems the rewrite removes (loose stone, charcoal, water, bronze, machines, facts, power/village/drill state) are dropped with a console warning. The saved RNG seed survives, so a migrated player's vein field regenerates deterministically from it.

**Why this priority**: Constitution V/IX — player progress is sacred and `loadGame()` never throws to the UI; but it cannot ship before the new state model exists, so it is P2 after the loop stories.

**Independent Test**: Feed the loader each historical save shape (coal v21 envelope, steam v22 envelope, migrated-legacy variant, malformed garbage) and assert: no UI error, the game is playable within one interaction, surviving stockpile amounts match the old save, and dropped systems log a warning.

**Acceptance Scenarios**:

1. **Given** an old coal-cohort save (v21: inventory + power slice), **When** loaded after the rewrite, **Then** coal/iron/copper/gold stockpiles carry over, the power/village/research state is dropped with a warning, and the player lands on the unified Mine tab with a deterministic field from the saved seed.
2. **Given** an old steam-cohort save (v22: inventory, machines, facts, counters), **When** loaded, **Then** wood/copper/tin/iron/coal/gold stockpiles carry over, the steam-economy state (machines, boiler/processor, goals, facts, batches) is dropped with a warning, and the player continues on the unified shell.
3. **Given** a malformed, truncated, or unknown-version save, **When** loaded, **Then** the game starts fresh with a console warning and never throws to the UI (existing invariant).
4. **Given** a fresh profile with no saves at all, **When** the game boots, **Then** it lands directly on the unified shell — no cohort routing split, no mock control room.

---

### Edge Cases

- **Every material of a vein is above the player's tier**: the cell is inert — mining yields nothing, identification cannot advance, and the visible reason names the tool gap. The cell stays until the player tiers up (GTNH-faithful: no partial progress).
- **An unknown vein depletes before identification** (possible only if its minable material runs out under the 10-block threshold): the cell respawns as a new vein; the identification progress of the old vein does not leak into the new one. Content tuning must keep every fresh vein's minable-at-tier block budget ≥ 10 for its level band (validator-checked).
- **The ≥2-per-mix guarantee vs respawn**: the guarantee applies to the initial field generation only; respawn draws are pure weighted lottery (a depleted rare-mix cell may respawn a common mix). Documented so the owner can reject.
- **Tier gating vs identification threshold**: identification counts only *successful* blocks (material yielded), never blocked attempts — mining a too-weak vein 100 times never identifies it.
- **All 120 cells depleted/barren simultaneously**: respawn lottery refills cells one by one; the field never shows more than 120 active veins and never leaves a cell without a documented state (active vein / barren awaiting respawn).
- **Pickaxe inputs exhausted after crafting** (one-time crafts): re-crafting is impossible; the crafted tier shows as owned; no refund, no downgrade path.
- **Migration with resources that have no new counterpart** (stone, charcoal, water, bronze): dropped with a warning — nothing silently vanishes and nothing throws.
- **Reduced-motion profiles**: the grid stays fully playable — walking/mining feedback degrades to state changes without animation; identification and yields are unaffected.
- **Narrow/mobile layout**: the 400×250 field scales inside the fixed-viewport fit-to-window shell; the grid remains keyboard- and touch-operable at small sizes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine tab MUST render a 15×8 grid of 120 cells on a 400×250 field with 25×25-logical-pixel cells (the designer's approved "Split stone" layout region: cells at columns 0–14 × rows 1–8), drawn entirely in code (canvas/SVG/pixel-sheet style per the palette data) — no external image assets for veins.
- **FR-002**: The vein universe MUST be exactly the 21 GTNH 2.9.3 Overworld mixes with their authored weights, densities, sizes, and 4 role-materials per mix, and the ~60 materials with their GTNH mining levels, all declared as content data validated at load time against `contracts/content-tables.md`; adding a mix or material is one data entry, never an engine edit (Constitution II).
- **FR-003**: Initial field generation MUST place at least 2 cells of every one of the 21 mixes and fill all 120 cells, distributing the remaining 78 by the GTNH weighted lottery over the authored weights (total 1520); every draw MUST thread the seeded RNG in save state — the engine stays deterministic (`Math.random()`/`Date.now()` banned under `src/engine/`, Constitution IV).
- **FR-004**: Every vein MUST consist of 4 layers (owner decision; GTNH's 9-layer role map compressed preserving vertical order): top layer primary-led, middle layers in-between-led, bottom layer secondary-led, sporadic present in all layers at its GTNH ×1/7 rarity weight; mining exhausts the current layer's blocks before descending, and each block's material is drawn by the layer's internal role weights.
- **FR-005**: A mining action MUST apply only to the cell the miner character occupies; the character walks to the player-selected cell (free navigation — click/tap/arrow-key selection, no adjacency constraint, per decision D2).
- **FR-006**: Vein identification MUST follow the owner's rule: the vein is unknown until 10 successful blocks (blocks that yielded a material) have been mined in that cell; after the 10th, the cell shows its GTNH mix name and material composition; blocked attempts (FR-008) never count; progress persists in the save.
- **FR-007**: A depleted vein MUST leave its cell barren, and barren cells MUST respawn a new vein by the same weighted lottery so at most 120 veins are active at once; the ≥2-per-mix guarantee applies to the initial field only (decision recorded in Edge Cases).
- **FR-008**: Material yields MUST be gated by GTNH mining levels: a material yields only when its level ≤ the equipped pickaxe's level (Flint = 1, Copper = 2, Iron = 3); above-level materials yield nothing, advance no identification counter, and surface a visible tool-gap reason (the existing blocked-action idiom — no silent failures, no combat-like HP/damage semantics anywhere, Constitution VI).
- **FR-009**: The Forest screen MUST gain a gather-flint action beside Cut wood: always available, gate-free, adding the authored flint amount per press, with the same immediate feedback idiom as wood gathering; the forest scene and wood felling stay unchanged.
- **FR-010**: Crafting MUST offer exactly the three MVP pickaxe recipes — Flint pickaxe (tier 1, GTNH level 01-Copper), Copper pickaxe (tier 2, 02-Iron), Iron pickaxe (tier 3, 03-Tin) — as one-time workbench crafts consuming authored raw inputs (flint/copper/iron material + wood handle; first-guess quantities in `contracts/content-tables.md`, tunable at plan); each recipe requires the previous tier owned (ladder order); tiers 4–9 MUST NOT exist in this feature.
- **FR-011**: Owned pickaxes MUST be permanent; the equipped pickaxe MUST be the highest owned tier (auto-equip); the Mine screen MUST show the current tool state (equipped pickaxe or bare hands) where the steam mock's "Bare hands / Stone pick" state was.
- **FR-012**: Fresh profiles MUST start with no pickaxe and nothing mineable — bare hands mine no ore (mining requires an equipped pickaxe); the intended first loop is Forest (wood + flint) → craft the Flint pickaxe → Mine.
- **FR-013**: The economy MUST keep the standing no-selling/stockpile policy (owner decision 2026-12-25): no market, no selling action, no dynamic prices anywhere; mined materials and gathered flint/wood stockpile toward the improvement sinks of this feature (pickaxe recipes); coal is a stockpiled mined material and its fuel role is deferred to the future power-era rebuild — no fuel consumer exists in this rewrite.
- **FR-014**: The playable game MUST be the unified tab shell (decision D1): Forest / Mine / Workshop tabs for every profile; the Power/Tower tabs, boiler/processor machines, steam utilities, goals/win state of the steam economy, and the coal control-room systems (village, generators, drills, labs, coal research, power split, tap-target mining) are removed from the playable game; whether their code is deleted or left unreachable is a plan decision under ponytail minimalism (deletion preferred).
- **FR-015**: Persistence MUST bump the save version and ship a forward-only migration from both legacy envelopes (coal v21 `SAVE_KEY`, steam v22 `STEAM_SAVE_KEY`) onto one unified envelope: surviving resource ids (coal, iron, copper, gold, tin, wood) carry over 1:1 as Decimals; removed resources (stone, charcoal, water, bronze, and any other id without a new counterpart) are dropped with a console warning; mock-system state (power, village, machines, facts, counters, batches, proofs) is dropped; the RNG seed/counter survives so the field regenerates deterministically; `loadGame()` never throws to the UI — malformed/unknown saves start fresh with a warning (Constitution V/IX). The unified save key naming is a plan decision.
- **FR-016**: All unbounded gameplay quantities (stockpiles, recipe inputs, vein block budgets, yields) MUST be Decimal via `src/lib/decimal.ts` (Constitution III); bounded counters (identification progress 0–10, cell counts, tier numbers) may be native numbers per the existing pattern.
- **FR-017**: Vein mining MUST integrate through the existing pure-engine seams: generation, layer composition, and yield draws are pure functions of (seeded rng, authored content) folded through the resolver/action-stage registry — new mechanics are data plus at most one small pure stage handler, the resolver is never forked (Constitution XI).
- **FR-018**: The grid MUST be keyboard-operable (arrow keys move the selection, Enter/Space mine — the designer prototype's idiom), expose visible focus and accessible names for cells/controls, honor `prefers-reduced-motion` (gathering/mining/identification work without animation), and scale inside the fixed 1280×720 fit-to-window viewport.
- **FR-019**: The `/frontend-design` skill gate (Constitution XII) MUST be cleared before any UI edit in the implement step; this feature touches the visual/interactive surface heavily (grid art, character walking, tool-state display, flint button, crafting rows).
- **FR-020**: The feature MUST NOT introduce any combat semantics (no HP, attack, defence, enemy AI) and the combat-regex smoke gate MUST stay green (Constitution VI).

### Key Entities

- **Vein Mix** (21, authored): GTNH overworld mix — id, display name, lottery weight, density, size, reference Y-range, and its 4 role materials (primary/secondary/in-between/sporadic). Source of truth: the vault 2.9.3 Overworld table via `contracts/content-tables.md`.
- **Material** (~60, authored): a GTNH ore material — id, display name, GTNH mining level (0–4 within this universe), code-drawn palette (designer palette data keyed by material id). Materials are inventory resources.
- **Vein Cell** (120): one grid cell — assigned mix, 4-layer block composition with per-layer remainders, identification state (unknown → progress 0–10 → identified with revealed composition), or barren awaiting respawn. Derived from the seed where possible; progress state persisted.
- **Pickaxe Tier** (3, authored): tier number, name (Flint/Copper/Iron), GTNH level name (01-Copper/02-Iron/03-Tin) and numeric level (1/2/3), head material id, one-time recipe inputs, prerequisite tier.
- **Stockpile**: resource id → Decimal amount (materials + wood + flint); the only economy surface (no selling, no currency conversion).
- **Tool State**: owned tiers + equipped tier (highest owned); drives FR-008 gating and the Mine screen tool display.
- **Save Envelope**: unified versioned state — rng seed/counter, field/vein state, identification progress, stockpile, pickaxe ownership, lastTick; migrated forward from both legacy envelopes (FR-015).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh player reaches their first identified vein in one sitting: Forest flint + wood → Flint pickaxe craft → 10 blocks mined → vein identified, with zero dead ends and no reading required beyond on-screen labels.
- **SC-002**: Across 100 generated seeds, 100% of initial fields contain ≥2 cells of each of the 21 mixes and exactly 120 filled cells.
- **SC-003**: Replaying any seed (regeneration, reload, or second profile with the same seed) produces an identical field and an identical yield sequence — zero divergence over a 1 000-block mining session.
- **SC-004**: Each pickaxe tier yields exactly its contract material set (all materials with level ≤ tier minable; all materials above the tier yield nothing with a visible reason) — verified per tier against the contract table.
- **SC-005**: Identification is hidden before the 10th successful block and revealed immediately after; blocked attempts never advance it; progress survives reload 100% of the time.
- **SC-006**: Every legacy save shape (coal v21, steam v22, migrated legacy, malformed) loads with zero UI errors; surviving stockpiles match the old save exactly; the game is playable within one interaction.
- **SC-007**: At no moment does the Mine tab show more than 120 active veins; a depleted cell reads barren and respawns; identification and yields remain correct after 1 000 mining actions.
- **SC-008**: All five owner requirements are demonstrable in one play session: the flint button works on the Forest screen; the three pickaxes craft in ladder order; the 15×8 grid mines, identifies, depletes, and respawns veins from the 21-mix universe.
- **SC-009**: All quality gates green before merge: typecheck, lint, CI test suite, combat-regex smoke gate, Feature Ledger row added, `ponytail:` debt cleared, and the `/frontend-design` gate cleared before UI edits (recorded in the implement step).

## Assumptions

- **D1/D2 are worker decisions** (coordinator stopped without answering; see Resolution section) — flagged for owner review; rejecting either re-opens the affected sections.
- GTNH truth = the questbook vault 2.9.3 tables (`GT Vein Tables.md`, `Ore Mining Levels.md`, `Pickaxe Tiers.md`); the designer's 79-mix catalog is 2.8.4-era art browsing only and does not define game data (task brief rule).
- The 21-mix universe excludes Bauxite (no `OW` dim in the vault table); "~60 materials" = the 60 unique role materials across those 21 mixes (enumerated in `contracts/content-tables.md`).
- Vein Y-ranges are reference flavor only — the grid has no depth axis; the 4 layers replace GTNH's vertical placement.
- Recipe input quantities, per-layer block budgets, flint-per-press, and yield amounts are first-guess authored tuning (contract values), adjusted at plan/implement — the GTNH-faithful structure is fixed, the numbers are not.
- No pickaxe durability/repair in this feature (owner brief is silent; GTNH durability adds a repair economy that deserves its own spec).
- Raw mined materials feed pickaxe recipes directly — no smelting step (the furnace/charcoal/bronze chain belonged to the removed steam economy; smelting returns when a furnace is rebuilt).
- The Overview tab's fate (kept as a status panel vs removed) is a frontend-design/plan decision inside the unified shell; Forest/Mine/Workshop are the load-bearing tabs.
- The Forest scene, Cut wood button, and the working crafting/recipe system stay as-is (the only working features per the owner brief); the rewrite adds to them, it does not rework them.
- Tests run in CI only (owner policy); local gates are typecheck/lint; the feature ships with new engine + migration + UI tests counted by CI.
- No code comments anywhere (owner rule); the implement step reads tests, not code.