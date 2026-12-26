# Feature Specification: GTNH Vein Mining Rewrite

**Feature Branch**: `HOT5/115-gtnh-vein-mining`

**Created**: 2026-12-26

**Status**: Draft — revised per the owner's binding answers (2026-12-26); specify step complete, ready for the plan step

**Input**: Owner requirements 2026-12-26 (item 128): (1) Forest screen gets a FLINT gathering button — forest tree-felling and crafting are the only working features today; (2) Crafting gets PICKAXES BY TIER — MVP = tiers 1–3 of the 9-tier GTNH ladder: Flint pickaxe (level 01-Copper) → Copper pickaxe (02-Iron) → Iron pickaxe (03-Tin); tiers 4–9 (bronze/steel/obsidian/ardite/cobalt/manyullyn) out of scope; (3) Mining rewrite — GTNH-style ore vein generation on a 15×8 = 120-cell mine grid, one cell = one vein, the 21 GTNH Overworld mixes (~60 materials), minimum 2 instances of every vein type guaranteed with the rest distributed by GTNH weights, ~4-layer vein structure with per-layer material roles (primary/secondary/in-between/sporadic) and internal weights, and vein identification requires mining 10 blocks first; (4) everything except forest felling and crafting is mock and will be rebuilt — the spec may replace or remove mock screens and must NOT preserve the steam economy; (5) graphics are drawn in code (SVG/canvas/pixel sheets), no external image assets for veins.

**Owner answers**: 2026-12-26 — binding answers to the two open questions and the seven defaults (recorded below; they supersede the specify worker's interim decisions D1/D2 and the interim economy defaults).

## Owner's binding answers (2026-12-26)

The owner answered both open questions and all seven defaults. These answers are binding and supersede the interim worker decisions; the revision below implements them.

- **Q1 — Shell (Option A, modified)**: Unify on the Steam-style tab shell — the grid goes to the Mine tab, the flint button to Forest, pickaxes to Workshop/crafting. BUT do NOT delete the other screens: the Power/Tower tabs, boilers/processors and the coal control-room systems stay as they are (mock screens remain untouched). Only the mining loop moves into the Steam shell. Save reconciliation: the unified envelope covers the mining loop; the kept mock screens keep their existing state — worker's call recorded: they stay **independent mocks** (the steam economy state remains in the v22 envelope, the coal control-room state remains in the v21 envelope; both untouched by the mining loop).
- **Q2 — Operational flow (explicit; supersedes free navigation)**: The mining screen shows a counter **"discovered veins: X of max (120)"**. There is a **"discover a new vein"** action: the character walks (top-left to bottom-right staircase pattern) to the next unknown vein; the player must mine 10 blocks in that region to identify what the vein is. Once identified, the vein appears as a new row in the discovered list (e.g. "Copper vein") with a "mine" button next to it; every new discovery appends a row. Extraction proceeds from those rows. Discovery is a player-triggered walk-to-next-unknown action; the discovered list with mine buttons drives extraction.
- **Default 1 (accepted)**: Coal loses its fuel role in this rewrite; coal becomes a stockpiled level-1 material.
- **Default 2 (accepted)**: No selling/market anywhere.
- **Default 3 (modified)**: Ores must be processed — pickaxes craft from SMELTED (processed) materials, not raw, EXCEPT ores whose name contains "coal" or that can be used as fuel, which may be used directly. GTNH 2.9.3 investigation recorded in the contracts: the direct-use exemption list is **coal and lignite** (fuel-capable per the questbook — "Lignite and regular coal are the fuel sources you'll definitely need"; GTNH's display name for lignite is "Lignite Coal"; graphite is not a fuel; oilsands only as processed oil). The interim "raw-ore recipes gated by previous-tier ownership" default is superseded — recipes now consume smelted ingots; the prerequisite-ownership chain is KEPT as a worker decision (material-only gating would allow a tier-1 → tier-3 skip via the level-1 limonite/mineral-sand iron sources) — flagged for owner review.
- **Default 4 (accepted)**: Fresh start = Forest wood + flint, craft the Flint pickaxe, then Mine; bare hands mine nothing.
- **Default 5 (modified)**: Depleted cells respawn, BUT the world must ALWAYS contain at least 2 instances of each of the 21 overworld vein types: if the vein being mined is down to its last 2 instances in the whole world, it respawns again (the min-2 floor is persistent); otherwise new veins respawn randomly by the GTNH weight lottery, capped at 120 visible.
- **Default 6 (accepted)**: The pickaxe does not break (durability out of MVP scope).
- **Default 7 (clarified)**: The equipped pickaxe is the highest owned tier; tiers 4–9 remain out of scope for now.

### Worker decisions made inside the owner's answers (each flagged; rejecting one re-opens the section it touches)

1. **Prerequisite chain kept** (see default 3): tier N+1 craft requires tier N owned — the owner's ladder is explicitly ordered, and material-only gating would let a tier-1 player skip to the Iron pickaxe via level-1 brown limonite / mineral sands (both smelt to iron ingots in GTNH chains).
2. **Depleted-vein row lifecycle**: when a vein depletes, its discovered-list row is removed (counter decrements); the cell respawns (floor or lottery mix) and returns to **unknown** state — re-discoverable, appending a new row. The counter counts living identified veins, so X ≤ 120 always holds.
3. **Walk targeting**: "next unknown" = the first unknown cell in row-major staircase scan order (always from the top-left); if the character stands on an unknown cell whose mining is fully tier-blocked, the action skips to the next unknown cell; skipped cells are revisited after a tier-up (the scan restarts from the top-left), so no cell is ever stranded.
4. **Smelting placement**: smelt rows render in the Workshop as mining-loop processing rows, 1 raw ore → 1 ingot (the MVP collapses GTNH's multi-step crushing/washing chains into one smelt step); station/build-gating details are a plan decision (ponytail: reuse the existing station idiom rather than invent a new build chain).
5. **Forest feeding**: Forest gathering (Cut wood + the new flint button) feeds the mining-loop stockpile; the steam envelope's frozen inventory is no longer refilled — the kept Power/Tower mock build actions consume their existing stock and stall once it is exhausted (documented consequence of Q1 reconciliation).
6. **Routing**: every profile (fresh or migrated) enters the Steam shell — the mining loop is the game; the coal control-room screen is kept in the codebase untouched but is not routed (dormant mock).
7. **Dual-envelope carry**: when both legacy envelopes exist, surviving ids carry by summing across both (nothing is lost; the kept mocks retain their frozen copies — a harmless duplication, documented).

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Gather flint in the Forest (Priority: P1)

The Forest screen — today the working tree-felling scene with its Cut wood button — gains a flint gathering button next to it. Pressing it adds flint to the mining-loop stockpile, the same way Cut wood adds wood (Cut wood now feeds the mining-loop stockpile too — worker decision 5). Flint is the entry material of the whole pickaxe ladder: in GTNH it is the Stone Age's designated first tool material, gathered and used directly without any smelting.

**Why this priority**: Without flint the player can never craft the first pickaxe, so nothing else in the rewrite is reachable. It is also the smallest possible change to a working screen.

**Independent Test**: Open the Forest tab on a fresh profile, press the flint button repeatedly, and watch the flint stock grow — deliverable and testable with no mine, no pickaxe, and no crafting changes present.

**Acceptance Scenarios**:

1. **Given** a fresh profile on the Forest tab, **When** the player presses the gather-flint button, **Then** the flint stockpile increases by the authored amount and the button gives the same immediate, always-available feedback as Cut wood.
2. **Given** any profile state, **When** the player gathers flint, **Then** no gate, tool, or requirement blocks the action (hand gathering, like wood).
3. **Given** the Forest scene animation running, **When** flint is gathered, **Then** the scene keeps working unchanged (wood felling unaffected); reduced-motion profiles still gather.

---

### User Story 2 — Smelt ores and craft the tiered pickaxes (Priority: P1)

Crafting (Workshop) gains the mining-loop recipe set. First, **smelting**: raw ores convert to ingots — a copper ingot from smelting copper, chalcopyrite, or malachite ore; an iron ingot from magnetite, brown/yellow limonite, banded iron, or granitic/basaltic mineral sand (GTNH 2.9.3 chains, questbook-verified; 1 ore → 1 ingot). Then the **three-tier pickaxe ladder**: a **Flint pickaxe** (GTNH mining level 01-Copper) from flint ×5 + wood ×2 (flint is gathered, used directly); a **Copper pickaxe** (02-Iron) from copper ingot ×5 + wood ×2; an **Iron pickaxe** (03-Tin) from iron ingot ×8 + wood ×2. Ores must be smelted before pickaxe use — except the coal-named/fuel-capable ores (coal, lignite), which may be used directly (no MVP tier consumes them today; the list is recorded for future tiers). Owning a tier gates the next (ladder order — worker decision 1, flagged); a pickaxe is owned permanently once crafted and the equipped tool is the highest owned tier — a higher mining level never hurts in GTNH, so there is nothing to lose by auto-equipping.

**Why this priority**: The pickaxe tiers are what make the vein universe playable — each tier unlocks the next band of ore materials (GTNH level gating) — and the owner's requirement 2 names them as the MVP spine.

**Independent Test**: Smelt each ingot from its contract ore sources, craft each of the three pickaxes in order from the smelted inputs, and verify ownership, the visible equipped-tool state, prerequisite denials, and one-time crafts — testable with fixed inventory grants and no mine changes present.

**Acceptance Scenarios**:

1. **Given** a copper-family ore (copper, chalcopyrite, or malachite), **When** the player smelts it, **Then** one copper ingot is produced; smelting an ore outside the contract source list for that ingot is visibly blocked with a reason (no silent failures).
2. **Given** enough flint and wood, **When** the player crafts the Flint pickaxe, **Then** the inputs are consumed exactly once, the pickaxe is owned permanently, and the mine screen's tool state shows the equipped pickaxe (replacing the bare-hands state).
3. **Given** the Flint pickaxe owned and enough copper ingots + wood, **When** the player crafts the Copper pickaxe, **Then** the same one-time craft idiom applies and the Copper pickaxe becomes equipped (highest owned).
4. **Given** the inputs but the prerequisite tier not owned (or missing inputs), **When** the player tries to craft, **Then** the action is visibly blocked with the reason (existing denial idiom), and nothing is consumed.
5. **Given** all three pickaxes crafted, **When** the player views crafting, **Then** completed tiers show as crafted (no re-crafting, no refund) and tiers 4–9 are absent — they are out of scope for this feature.

---

### User Story 3 — Discover veins by walking, then extract from the discovered list (Priority: P1)

The Mine tab becomes the owner-approved rock field: a 400×250 canvas with a 15×8 grid of 25×25-pixel cells (the designer's "Split stone" art idiom, drawn in code), one vein per cell — at most 120 veins in the world. Above the grid, a counter reads **"discovered veins: X of max (120)"**. The **"discover a new vein"** action sends the miner character walking — top-left to bottom-right staircase pattern — to the next unknown vein; on arrival the player mines **10 successful blocks** in that region to identify what the vein is (blocked attempts never count). Once identified, the vein appears as a new row in the **discovered list** (e.g. "Copper vein") with a **"mine"** button next to it; every new discovery appends a row. **Extraction proceeds from those rows**: each mine press breaks one block of that vein, drawing the material by the current layer's role weights, gated by the equipped pickaxe tier — GTNH's zero-progress rule applies (a material above the tool's mining level yields nothing and says so visibly). Veins deplete layer by layer (4 layers — the owner's compression of GTNH's 9); when a vein is mined out its row is removed, the cell respawns per the floor/lottery rule (US4), and it returns to unknown state.

**Why this priority**: This is the rewrite's core loop and the owner's requirement 3 in full — grid, veins, layers, the discover-walk-identify flow, and list-driven extraction.

**Independent Test**: With a fixed seed and a crafted Flint pickaxe, press discover, walk-arrive at the unknown cell, mine 10 blocks, verify the row appears with the correct mix name, mine via the row button and verify yields match the vein's composition and tier, and reload to verify state persisted.

**Acceptance Scenarios**:

1. **Given** a fresh field, **When** the player opens the Mine tab, **Then** the grid renders 15×8 = 120 cells in the Split-stone code-drawn idiom (unknown cells read as plain rock — identity hidden), the counter reads "discovered veins: 0 of max (120)", and the discover action is available.
2. **Given** the discover action pressed, **When** the character walks, **Then** it follows the top-left → bottom-right staircase pattern to the next unknown cell (reduced-motion profiles place instantly); mining applies to the cell the character occupies.
3. **Given** the character arrived at an unknown vein, **When** the player mines its 10th successful block, **Then** the vein is identified and a new row "… vein" (mix display name) with a mine button is appended to the discovered list; the counter increments.
4. **Given** a discovered row, **When** the player presses its mine button, **Then** one block is extracted from that vein regardless of the character's position, adding one unit of one of the vein's materials (current-layer role weights) to the stockpile.
5. **Given** a vein (unknown or discovered) whose current-layer materials are all above the equipped pickaxe's mining level (e.g. a Magnetite vein with a Flint pick), **When** the player mines it, **Then** nothing is yielded, no progress advances, and a visible reason states the tool is too weak for the ore.
6. **Given** a discovered vein mined out to depletion, **When** its last block is broken, **Then** its row is removed (counter decrements), the cell respawns per the floor/lottery rule, and it returns to unknown state (re-discoverable).
7. **Given** no unknown cells remain (X = 120), **When** the player presses discover, **Then** the action is visibly blocked with a reason until a depletion returns a cell to unknown.

---

### User Story 4 — The vein universe: generation, the persistent min-2 floor, determinism (Priority: P2)

The world's veins come from the GTNH 2.9.3 Overworld universe: exactly the **21 overworld mixes** (~60 materials) authored as declarative content data with GTNH's lottery weights. The initial field guarantees **at least 2 cells of every one of the 21 mixes** (42 cells); the remaining 78 cells are drawn by the weighted lottery over the GTNH weights (total weight 1520). Every draw — field generation, respawn, per-block material yields — threads the save's seeded RNG: the same seed replays the same field and the same yields, forever (no `Math.random` in the engine). **Respawn keeps the world alive with a persistent min-2 floor**: when a vein is mined out, if its mix was down to its last 2 instances in the whole world, that mix respawns again (the floor holds forever); otherwise a new vein respawns by the GTNH weight lottery. Respawn lands in the same cell — the depleted cell is never left empty — so the world always holds exactly 120 vein instances, which is the "120 visible" cap.

**Why this priority**: The generation and floor rules are the owner's requirement 3 data spine plus modified default 5; they are testable without the full UI (pure engine over a seed).

**Independent Test**: Generate fields from many seeds and assert: ≥2 of every mix in the initial field, all 120 cells filled, identical seed → identical field and identical yield sequence; deplete a floor-protected mix's last instances and assert the same mix respawns; deplete a non-floor mix and assert a lottery draw respawns.

**Acceptance Scenarios**:

1. **Given** any fresh save seed, **When** the initial field is generated, **Then** all 21 mix types appear at least twice and every one of the 120 cells holds exactly one vein.
2. **Given** the same seed twice (two fresh profiles), **When** both fields generate, **Then** cell-by-cell mix assignment and every subsequent yield draw are identical.
3. **Given** a vein whose mix has only 2 living instances in the whole world, **When** it is mined out, **Then** a vein of that same mix respawns in its cell (the floor persists); **Given** a vein whose mix has more than 2 living instances, **When** it is mined out, **Then** a lottery draw (GTNH weights) picks the respawn mix — common mixes resurface more often than rare ones.
4. **Given** the authored content table, **When** the game loads, **Then** the validator confirms the mix table, smelt source lists, and exemption list match the contract exactly — a wrong or missing entry fails the build, not the play session.

---

### User Story 5 — One playable game, kept mocks: the mining loop in the Steam shell and save migration (Priority: P2)

After the rewrite there is one playable game — the **mining loop** — living in the Steam-style shell: Forest (wood + flint gathering), Mine (discover/extraction grid), Workshop (smelting + pickaxes). Every profile — a brand-new visitor, an old coal-cohort player, or an old steam-cohort player — enters this shell; old saves load forward without ever crashing the UI. The mining loop's state lives in a **new unified envelope**; the kept mock screens **keep their existing state as independent mocks**: the steam economy state (stock, machines, boiler/processor, goals, facts) stays in the v22 steam envelope untouched, and the coal control-room systems (village, generators, drills, labs, research, power) stay in the v21 coal envelope untouched — code unchanged, screen kept but not routed (worker decision 6). Surviving resources carry over 1:1 into the mining-loop stockpile (coal/iron/copper/gold from v21; wood/copper/tin/iron/coal/gold from v22; summed when both exist — worker decision 7); carrying does not deplete the frozen mock copies (documented harmless duplication). The mining-loop envelope seeds its own fresh RNG — the vein field is new for every profile, migrated or not.

**Why this priority**: Constitution V/IX — player progress is sacred and `loadGame()` never throws to the UI; but it cannot ship before the new state model exists, so it is P2 after the loop stories.

**Independent Test**: Feed the loader each historical save shape (coal v21 envelope, steam v22 envelope, both at once, malformed garbage) and assert: no UI error, the game is playable within one interaction, carried stockpile amounts match the old saves, legacy envelopes are untouched, and the kept mocks still read their own state.

**Acceptance Scenarios**:

1. **Given** an old coal-cohort save (v21: inventory + power slice), **When** loaded after the rewrite, **Then** coal/iron/copper/gold carry into the mining-loop stockpile, the v21 envelope is untouched (the dormant control room keeps its state), and the player lands on the Steam shell's Mine tab with a freshly seeded field.
2. **Given** an old steam-cohort save (v22: inventory, machines, facts, counters), **When** loaded, **Then** wood/copper/tin/iron/coal/gold carry into the mining-loop stockpile, the steam state is untouched (Power/Tower mocks still read it), and the player continues on the shell.
3. **Given** a malformed, truncated, or unknown-version save, **When** loaded, **Then** the game starts fresh with a console warning and never throws to the UI (existing invariant).
4. **Given** both legacy envelopes present, **When** loaded, **Then** surviving ids carry by summing across both and nothing is lost.
5. **Given** a fresh profile with no saves at all, **When** the game boots, **Then** it lands directly on the Steam shell's mining loop.

---

### Edge Cases

- **Every material of an unknown cell's current layer is above the player's tier**: discovery mining yields zero progress (visible tool-gap reason); pressing discover again walks to the next unknown cell, skipping the blocked one; after a tier-up the top-left scan revisits skipped cells — no cell is ever stranded (worker decision 3).
- **A discovered vein becomes fully unmineable at the current tier** (its remaining layers are all above the pickaxe level): its row's mine button is visibly blocked with the tool-gap reason until a tier-up; the vein does not deplete while blocked.
- **Depletion vs the persistent min-2 floor**: the floor holds forever — a mix never drops below 2 living instances in the world; floor respawns are same-mix, all others are lottery draws; the depleted row is removed and the cell returns to unknown (re-discovery appends a new row — worker decision 2).
- **Identification threshold**: only *successful* blocks (material yielded) count, never blocked attempts; the content validator keeps every fresh vein's minable-block budget ≥ 10 at its lowest reachable tier, so no vein depletes before it can be identified.
- **All 120 cells identified (X = 120)**: the discover action is visibly blocked ("no unknown veins") until a depletion returns a cell to unknown.
- **One-time crafts**: no re-crafting, no refund, no downgrade path; a prerequisite denial shows the missing-tier reason (existing denial idiom).
- **Smelt sources**: only contract-listed ores smelt into a given ingot; smelting any other ore toward that ingot is visibly blocked with a reason (no silent failures).
- **Migration with both legacy envelopes**: surviving ids sum across both; the kept mocks retain frozen copies — nothing silently vanishes and nothing throws.
- **Reduced-motion profiles**: walking/depletion feedback degrades to state changes without animation; identification and extraction are unaffected.
- **Narrow/mobile layout**: the 400×250 field scales inside the fixed-viewport fit-to-window shell; the discover action, discovered-list rows, and grid states remain keyboard- and touch-operable at small sizes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine tab MUST render a 15×8 grid of 120 cells on a 400×250 field with 25×25-logical-pixel cells (the designer's approved "Split stone" layout region: cells at columns 0–14 × rows 1–8), drawn entirely in code (canvas/SVG/pixel-sheet style per the palette data) — no external image assets for veins. Cell states MUST be visually distinct: unknown (plain rock, identity hidden), the character's current cell, and identified veins (ore texture per the mix/material palette data).
- **FR-002**: The vein universe MUST be exactly the 21 GTNH 2.9.3 Overworld mixes with their authored weights, densities, sizes, and 4 role-materials per mix, and the ~60 materials with their GTNH mining levels, all declared as content data validated at load time against `contracts/content-tables.md`; adding a mix or material is one data entry, never an engine edit (Constitution II).
- **FR-003**: Initial field generation MUST place at least 2 cells of every one of the 21 mixes and fill all 120 cells, distributing the remaining 78 by the GTNH weighted lottery over the authored weights (total 1520); every draw MUST thread the seeded RNG in save state — the engine stays deterministic (`Math.random()`/`Date.now()` banned under `src/engine/`, Constitution IV).
- **FR-004**: Every vein MUST consist of 4 layers (owner decision; GTNH's 9-layer role map compressed preserving vertical order): top layer primary-led, middle layers in-between-led, bottom layer secondary-led, sporadic present in all layers at its GTNH ×1/7 rarity weight; mining exhausts the current layer's blocks before descending, and each block's material is drawn by the layer's internal role weights.
- **FR-005**: The Mine screen MUST present the owner's operational flow: the counter **"discovered veins: X of max (120)"** and the **"discover a new vein"** action, which walks the miner character (top-left → bottom-right staircase pattern) to the next unknown cell — the first unknown cell in row-major staircase scan order; if the character stands on an unknown cell whose mining is fully tier-blocked, the action skips to the next unknown cell (worker decision 3); mining applies only to the cell the character occupies — there is no free cell navigation (supersedes the interim D2); the walk animates unless `prefers-reduced-motion`.
- **FR-006**: Vein identification MUST follow the owner's rule: the vein is unknown until **10 successful blocks** (blocks that yielded a material) have been mined in that region; blocked attempts never count; progress persists in the save. Once identified, the vein MUST appear as a new row in the discovered list (row label = the mix display name + " vein", e.g. "Copper vein") with a "mine" button; every new discovery appends a row; the counter X counts living identified veins. **Extraction proceeds from those rows**: each mine press on a row breaks one block of that vein (material by current-layer role weights, tier-gated per FR-008) regardless of the character's position.
- **FR-007**: When a vein is mined out (all layer blocks exhausted), its discovered-list row MUST be removed (counter decrements) and its cell MUST return to unknown state (re-discoverable — worker decision 2).
- **FR-008**: Material yields MUST be gated by GTNH mining levels: a material yields only when its level ≤ the equipped pickaxe's level (Flint = 1, Copper = 2, Iron = 3); above-level materials yield nothing, advance no progress, and surface a visible tool-gap reason (the existing blocked-action idiom — no silent failures, no combat-like HP/damage semantics anywhere, Constitution VI).
- **FR-009**: The Forest screen MUST gain a gather-flint action beside Cut wood: always available, gate-free, adding the authored flint amount per press, with the same immediate feedback idiom as wood gathering; the forest scene and wood felling stay unchanged. Forest gathering (wood + flint) feeds the mining-loop stockpile (worker decision 5).
- **FR-010**: Crafting MUST offer the mining-loop recipe set: **smelting rows** converting contract-listed raw ores to ingots 1:1 (copper ingot ← copper/chalcopyrite/malachite; iron ingot ← magnetite/brown-limonite/yellow-limonite/banded-iron/granitic-mineral-sand/basaltic-mineral-sand — GTNH 2.9.3 questbook chains, recorded in `contracts/content-tables.md` §4), and **exactly the three MVP pickaxe recipes** — Flint pickaxe (tier 1, GTNH level 01-Copper) flint ×5 + wood ×2; Copper pickaxe (tier 2, 02-Iron) copper ingot ×5 + wood ×2; Iron pickaxe (tier 3, 03-Tin) iron ingot ×8 + wood ×2 (first-guess quantities, tunable at plan). Pickaxes craft from SMELTED materials, not raw; the direct-use exemption list (coal, lignite — coal-named or fuel-capable per GTNH 2.9.3) bypasses smelting where a recipe calls for them (no MVP tier consumes them today). Each pickaxe recipe requires the previous tier owned (worker decision 1, flagged); tiers 4–9 MUST NOT exist in this feature. The Workshop tab renders the mining-loop rows; the legacy steam-economy recipe rows do not render (their state stays frozen in the v22 envelope — FR-014).
- **FR-011**: Owned pickaxes MUST be permanent; the equipped pickaxe MUST be the highest owned tier (auto-equip — owner default 7); the mine screen MUST show the current tool state (equipped pickaxe or bare hands).
- **FR-012**: Fresh profiles MUST start with no pickaxe and nothing mineable — bare hands mine no ore (owner default 4: mining requires an equipped pickaxe); the intended first loop is Forest (wood + flint) → craft the Flint pickaxe → Mine (discover → identify → extract).
- **FR-013**: The economy MUST keep the standing no-selling/stockpile policy (owner decision 2026-12-25; default 2 accepted): no market, no selling action, no dynamic prices anywhere; mined materials, gathered flint/wood, and smelted ingots stockpile toward the improvement sinks of this feature. Coal is a stockpiled level-1 material with no fuel role in this rewrite (default 1 accepted); the coal-named/fuel-capable exemption list (coal, lignite) is recorded in the contracts for direct use where recipes call for ores.
- **FR-014**: The kept mock screens MUST remain untouched (owner Q1): the Power/Tower tabs, the boiler/processor machines, the steam utilities/goals, and the coal control-room systems (village, generators, drills, labs, coal research, power split) stay exactly as they are — independent mocks keeping their existing state in their own envelopes (worker reconciliation recorded in `contracts/save-migration.md`). The mining loop moves into the Steam shell (Forest / Mine / Workshop tabs); every profile routes to the Steam shell (worker decision 6 — the coal screen is kept in code but not routed); the Overview tab stays as-is (frozen mock display).
- **FR-015**: Persistence MUST ship a **new mining-loop save envelope** (new key + version — naming is a plan decision) carrying: the mining-loop RNG (seeded fresh — the field is new for every profile), per-cell vein field state, the discovered list, the stockpile, and the pickaxe state; there is no passive/offline production in the mining loop (every action is player-triggered). Legacy envelopes are **untouched** by the migration: coal v21 (`SAVE_KEY`) and steam v22 (`STEAM_SAVE_KEY`) keep their state for the kept mocks (owner Q1 reconciliation). Surviving resource ids carry 1:1 into the mining-loop stockpile — coal/iron/copper/gold from v21, wood/copper/tin/iron/coal/gold from v22, summed when both exist (worker decision 7); carrying does not deplete the frozen legacy copies (documented harmless duplication). `loadGame()` never throws to the UI — malformed/unknown saves start fresh with a warning (Constitution V/IX).
- **FR-016**: All unbounded gameplay quantities (stockpiles, recipe inputs, vein block budgets, yields, ingot amounts) MUST be Decimal via `src/lib/decimal.ts` (Constitution III); bounded counters (identification progress 0–10, discovered-count, cell counts, tier numbers) may be native numbers per the existing pattern.
- **FR-017**: Vein mining MUST integrate through the existing pure-engine seams: generation, layer composition, yield draws, respawn-floor selection, walk targeting, and smelting are pure functions of (seeded rng, authored content) folded through the resolver/action-stage registry — new mechanics are data plus at most one small pure stage handler, the resolver is never forked (Constitution XI).
- **FR-018**: The mine screen MUST be keyboard-operable (the discover action, discovered-list mine buttons, and grid states expose visible focus and accessible names; no free cell selection — navigation is the discover walk), honor `prefers-reduced-motion` (walking/mining/identification work without animation), and scale inside the fixed 1280×720 fit-to-window viewport.
- **FR-019**: The `/frontend-design` skill gate (Constitution XII) MUST be cleared before any UI edit in the implement step; this feature touches the visual/interactive surface heavily (grid art, character walking, counter, discovered list, tool-state display, flint button, Workshop rows).
- **FR-020**: The feature MUST NOT introduce any combat semantics (no HP, attack, defence, enemy AI) and the combat-regex smoke gate MUST stay green (Constitution VI).

### Key Entities

- **Vein Mix** (21, authored): GTNH overworld mix — id, display name, lottery weight, density, size, reference Y-range, and its 4 role materials (primary/secondary/in-between/sporadic). Source of truth: the vault 2.9.3 Overworld table via `contracts/content-tables.md`.
- **Material** (~60, authored): a GTNH ore material — id, display name, GTNH mining level (0–4 within this universe), code-drawn palette (designer palette data keyed by material id). Materials are stockpile resources; smelted forms (**copper ingot**, **iron ingot**) are processed resources per contract §4.
- **Vein Cell** (120): one grid cell — assigned mix, 4-layer block composition with per-layer remainders, and state: unknown (discovery progress 0–10), identified (a living vein), or respawned-after-depletion (returns to unknown). Derived from the seed where possible; progress state persisted.
- **Discovered List**: the living identified veins — one row per vein (mix display name + " vein", mine button); the counter X = row count (≤ 120); derived from cell state and persisted; rows are appended on identification and removed on depletion.
- **Pickaxe Tier** (3, authored): tier number, name (Flint/Copper/Iron), GTNH level name (01-Copper/02-Iron/03-Tin) and numeric level (1/2/3), head input (flint — gathered, direct; copper ingot / iron ingot — smelted), one-time recipe inputs, prerequisite tier.
- **Stockpile**: resource id → Decimal amount (materials + wood + flint + ingots); the only economy surface (no selling, no currency conversion).
- **Tool State**: owned tiers + equipped tier (highest owned); drives FR-008 gating and the mine screen tool display.
- **Save Envelope**: the mining-loop envelope — mining-loop RNG, vein field/cell state, discovered list, stockpile, pickaxe state; the legacy coal v21 / steam v22 envelopes stay independent and untouched (FR-015).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh player reaches their first identified vein in one sitting: Forest flint + wood → Flint pickaxe craft → discover walk → 10 blocks mined → the "… vein" row appears, with zero dead ends and no reading required beyond on-screen labels.
- **SC-002**: Across 100 generated seeds, 100% of initial fields contain ≥2 cells of each of the 21 mixes and exactly 120 filled cells.
- **SC-003**: Replaying any seed (regeneration, reload, or second profile with the same seed) produces an identical field and an identical yield sequence — zero divergence over a 1 000-block session (discovery mining and row extraction).
- **SC-004**: Each pickaxe tier yields exactly its contract material set (all materials with level ≤ tier minable; all above the tier yield nothing with a visible reason); smelting produces each ingot only from its contract ore sources; the exemption list (coal, lignite) is usable directly; all three pickaxes craft from smelted inputs.
- **SC-005**: Identification is hidden before the 10th successful block; the row is appended immediately after; the counter is exact; blocked attempts never advance progress; state survives reload 100% of the time.
- **SC-006**: Every legacy save shape (coal v21, steam v22, both at once, malformed) loads with zero UI errors; carried stockpile amounts match the old saves exactly; legacy envelopes are untouched; the game is playable within one interaction.
- **SC-007**: The persistent min-2 floor holds: over a 1 000-mining-action session the world never drops below 2 living instances of any mix and never exceeds 120 vein instances; depleted rows are removed and their cells respawn to unknown correctly.
- **SC-008**: All owner requirements are demonstrable in one play session: the flint button works on the Forest screen; the smelted pickaxe ladder crafts in order; the discover → 10 blocks → row → mine-button loop runs on the 21-mix universe.
- **SC-009**: All quality gates green before merge: typecheck, lint, CI test suite, combat-regex smoke gate, Feature Ledger row added, `ponytail:` debt cleared, and the `/frontend-design` gate cleared before UI edits (recorded in the implement step).

## Assumptions

- The owner answered both open questions and all seven defaults on 2026-12-26 (binding; recorded in the "Owner's binding answers" section) — the interim D1/D2 worker decisions are superseded and this revision implements the answers. The seven worker decisions made *inside* the owner's answers (listed in that section) are flagged for owner review; rejecting any one re-opens the section it touches.
- GTNH truth = the questbook vault 2.9.3 tables (`GT Vein Tables.md`, `Ore Mining Levels.md`, `Pickaxe Tiers.md`) plus the processing/fuel quests (`Copper.md`, `Getting Iron.md`, `Another Fuel Source.md`); the designer's 79-mix catalog is 2.8.4-era art browsing only and does not define game data (task brief rule).
- The 21-mix universe excludes Bauxite (no `OW` dim in the vault table); "~60 materials" = the 60 unique role materials across those 21 mixes (enumerated in `contracts/content-tables.md`).
- Vein Y-ranges are reference flavor only — the grid has no depth axis; the 4 layers replace GTNH's vertical placement.
- Recipe input quantities, per-layer block budgets, flint-per-press, yield amounts, and the 1:1 smelt step are first-guess authored tuning (contract values), adjusted at plan/implement — the GTNH-faithful structure is fixed, the numbers are not.
- No pickaxe durability/repair in this feature (owner default 6 accepted; durability adds a repair economy that deserves its own spec).
- No passive/offline production in the mining loop — every action (gathering, the discover walk, mining, smelting, crafting) is player-triggered; the mining-loop envelope needs no tick/offline settlement.
- Smelting's station/build-gating details are a plan decision (ponytail: reuse the existing station idiom rather than invent a new build chain).
- The Forest scene, Cut wood button, and the working crafting/recipe system stay as-is, except that Forest gathering now feeds the mining-loop stockpile (worker decision 5); the rewrite adds to them, it does not rework them.
- Tests run in CI only (owner policy); local gates are typecheck/lint; the feature ships with new engine + migration + UI tests counted by CI.
- No code comments anywhere (owner rule); the implement step reads tests, not code.