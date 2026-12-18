# Feature Specification: Tool rework — wood starter pickaxe, crafted tiers, durability

**Feature Branch**: `028-tool-rework`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "M-004.1 Tool rework — start with a wood pickaxe for the 4 starter veins (Lignite / Coal / Copper / Copper-Tin, T1); next tiers crafted from mined materials, replacing credit purchase; tool stats durability / speed / modifier limit how many uses a tool gets. Modifiers deferred to a future feature."

## Owner decisions (2026-12-17, item 25 / HOT-10)

1. **Wood replaces rusty** — the wood pickaxe becomes the free Tier-1 starter; the rusty pickaxe leaves the ladder; existing saves migrate rusty → wood.
2. **Crafting replaces credit purchase** — credit purchase is removed entirely for tool tiers; every non-starter tier is crafted from mined materials.
3. **Durability: repairable + soft penalty** — tools wear down with use, can be repaired with materials, and low durability slows mining; mining is never hard-blocked by durability.
4. **Modifiers deferred** — this feature ships durability + speed only; modifiers are a future feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Wood starter pickaxe (Priority: P1)

A new player starts the game with a wood pickaxe and can immediately mine the four starter veins (Copper, Lignite Coal, Coal, Copper-Tin — the Tier-1 ore set). The rusty pickaxe no longer exists anywhere in the game. A returning player with an old save keeps their progress: the rusty tool they owned/equipped becomes the wood pickaxe.

**Why this priority**: The starter tool is the first thing every player touches; the replacement is the foundation the rest of the ladder hangs on, and the save migration protects existing players.

**Independent Test**: Start a fresh game — the equipped starter is the wood pickaxe and all four starter veins are minable with it. Load a v15 save with rusty owned/equipped — it loads, rusty is gone, wood is owned/equipped, nothing else changed.

**Acceptance Scenarios**:

1. **Given** a brand-new save, **When** the game starts, **Then** the wood pickaxe is the default starter tool and the player can mine every Tier-1 starter ore.
2. **Given** a save where the player owned or equipped the rusty pickaxe, **When** the save is loaded, **Then** the wood pickaxe is owned/equipped in its place and all other progress is unchanged.
3. **Given** any save, **When** the player inspects the tool ladder, **Then** the rusty pickaxe does not appear.

---

### User Story 2 - Craft tool tiers from mined materials (Priority: P1)

The player progresses through tool tiers by crafting: each non-starter tier has a recipe of mined materials (ore channels). The player gathers the materials, crafts the tool, and equips it. Credits can no longer buy tool tiers — the Buy-with-credits path is gone from the tool ladder. Higher tiers still gate harder veins (hardness/density capacities and yield/speed stats remain per-tier).

**Why this priority**: This is the core progression rework — mining output becomes the currency for tool progression, matching the GTNH-faithful direction of the roadmap.

**Independent Test**: With enough mined materials, craft each tier in ladder order and equip it; verify the crafted tool mines the veins its tier admits. Verify no credit-purchase control for tool tiers exists anywhere in the UI.

**Acceptance Scenarios**:

1. **Given** the player holds the prerequisite tool and enough materials for the next tier's recipe, **When** they craft it, **Then** the tool becomes owned, the materials are consumed, and it can be equipped.
2. **Given** the player lacks materials (or the prerequisite tool), **When** they view the craft option for that tier, **Then** it is visibly unavailable (not clickable / shows what is missing).
3. **Given** any save, **When** the player opens the tool screen, **Then** no tool tier offers a credit purchase.
4. **Given** a returning save that already owned higher tiers via the old credit purchase, **When** it loads, **Then** those tiers remain owned (no re-crafting required).

---

### User Story 3 - Durability: wear, soft penalty, repair (Priority: P2)

Every tool has durability that decreases as the player mines with it. As durability falls below an authored threshold, mining throughput measurably slows (fewer effective hits/yield per swing) but the player can always keep mining — nothing is ever blocked. The player can repair a worn tool by spending mined materials; repair restores durability up to the maximum. Durability and repair state are visible on the tool screen.

**Why this priority**: Durability gives tools a use-limit and a material sink that feeds the crafting economy, but the starter + crafting stories already deliver a viable game without it.

**Independent Test**: Mine repeatedly until durability is low — measure that throughput drops but swings still yield ore; repair with materials — durability returns to max; attempt repair without materials — nothing is consumed.

**Acceptance Scenarios**:

1. **Given** a tool at full durability, **When** the player mines with it, **Then** its durability decreases by the authored per-use amount.
2. **Given** a tool whose durability is below the penalty threshold, **When** the player mines, **Then** throughput is measurably lower than at full durability, and ore is still yielded (mining is not blocked).
3. **Given** a worn tool and enough materials, **When** the player repairs it, **Then** durability is restored (up to maximum) and materials are consumed.
4. **Given** a tool at full durability, **When** the player views the repair option, **Then** it is unavailable (nothing to repair).
5. **Given** a worn tool without enough materials, **When** the player attempts to repair, **Then** no materials are consumed and the tool is unchanged.

---

### Edge Cases

- A v15 save with rusty equipped AND owned: both references migrate to wood without duplication.
- A v15 save with high tiers owned (iron…quantum): ownership preserved; durability initialized at full for every owned tool.
- Durability exactly at or below 0: soft penalty stays active; mining continues at the penalized rate; the tool can still be repaired back up.
- Crafting a tier whose recipe references an ore channel that does not exist (content error): rejected at content load, not at runtime.
- Backpack full + low durability: the backpack-full stop (023) still governs; the durability penalty does not interact with or bypass it.
- Auto miners: their tool references stay valid after rusty removal (content retargets them); auto-miner mining does not consume player tool durability (see Assumptions).
- Repair cost at partial durability: only the missing durability is relevant; repairing a nearly-full tool costs proportionally less (or is authored as a flat cost — tuning decided in plan).
- Selling ore needed for a recipe: the player can always sell, but crafting/repair checks live stock at action time.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST provide a wood pickaxe as the default starter tool, capable of mining all Tier-1 starter ores (the four starter veins: Copper, Lignite Coal, Coal, Copper-Tin).
- **FR-002**: The rusty pickaxe tier MUST be removed from the tool ladder; no save, UI surface, or content definition may reference it after migration.
- **FR-003**: Every non-starter tool tier MUST be obtainable only by crafting with mined materials; the credit-purchase path for tool tiers MUST be removed from content, engine, and UI.
- **FR-004**: Crafting a tier MUST require ownership of the prerequisite tier and sufficient live materials; when either is missing, the craft action MUST be visibly unavailable and MUST NOT consume materials.
- **FR-005**: Each tool instance MUST carry a durability value that decreases by an authored per-use amount as the player mines with it.
- **FR-006**: When durability is below the authored penalty threshold, mining throughput MUST be measurably reduced (soft penalty); at ANY durability level (including 0) the player MUST still be able to mine and yield ore.
- **FR-007**: The player MUST be able to repair a tool by spending materials; repair MUST restore durability up to the maximum and MUST be unavailable when durability is full or materials are insufficient; a failed repair attempt MUST consume nothing.
- **FR-008**: The tool screen MUST show, for every owned tool: current durability (and maximum), and the availability of craft/repair actions consistent with material stock.
- **FR-009**: Per-tier tool stats (hardness/density capacity, yield range, hits per swing) MUST remain authored content; the "speed" progression of the feature is these existing per-tier stats plus the durability soft penalty. Modifiers are OUT OF SCOPE (owner decision 2026-12-17).
- **FR-010**: Auto miners MUST keep functioning after the rusty removal: their tool content references MUST point to existing tiers, and auto-miner mining MUST NOT consume or degrade player tool durability.
- **FR-011**: Save migration (v15 → v16) MUST preserve all existing progress — credits, inventory, veins/sites, owned tiers, backpack upgrades — remap rusty → wood, and initialize durability state for owned tools. A v15 save MUST load without error or progress loss.
- **FR-012**: Content load-time validation MUST reject: recipes or repair costs referencing unknown ore channels; a starter tier with a recipe or cost; a non-starter tier without a recipe; durability/penalty values outside authored bounds.
- **FR-013**: All new tool data (recipes, repair costs, durability numbers, penalty threshold) MUST be declarative content definitions, addable/retunable without engine rewrites (Constitution II/III); numeric gameplay quantities use the project's Decimal type where existing tool stats do.

### Key Entities

- **Tool tier definition**: ladder rung identity — tier number, hardness/density capacity, yield range, hits per swing (speed), craft recipe (materials → quantities), prerequisite tier; starter tier has no recipe/cost.
- **Tool instance state** (per owned tool): durability remaining vs maximum; replaces the old "buy with credits" ownership semantics — ownership now arises from crafting.
- **Craft/repair recipe**: a set of ore-channel references with quantities, consumed at craft/repair time; validated against existing ore channels at content load.
- **Durability penalty rule**: threshold + throughput reduction rule (soft penalty), authored content; governs effective hits/yield per swing while worn.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh player can mine all four starter veins with the starter wood pickaxe within the first minute of play, with no purchase or craft step required.
- **SC-002**: 100% of non-starter tool tiers are obtainable only via crafting; 0 credit-purchase controls for tool tiers exist in the UI or content after this feature.
- **SC-003**: A player mining continuously into the worn band observes a measurable throughput reduction versus full durability, yet 100% of worn/zero-durability states remain minable (no blocked swings attributable to durability).
- **SC-004**: After a successful repair with sufficient materials, durability returns to 100%; a repair attempt without sufficient materials consumes 0 materials and changes 0 durability.
- **SC-005**: 100% of v15 saves load post-migration with rusty ownership/equipment preserved as wood and no other progress delta (credits, inventory, veins, owned tiers, backpack state byte-equivalent in value).
- **SC-006**: The tool screen shows durability for every owned tool, and craft/repair controls are enabled exactly when their prerequisites (prerequisite tier / material stock) are met — verifiable without external information.

## Assumptions

- The wood pickaxe is a **free starter** (not crafted): the game has no wood resource channel, and the roadmap says "start with a wood pickaxe".
- **Auto miners do not consume durability** — the owner's answer covered repairability and the soft penalty for tools but did not extend durability to robots; keeping auto-miner durability out preserves idle-income stability and minimizes scope. Their tool references retarget from rusty to wood (FR-010).
- Craft/repair recipes consume **raw mined ore channels only** — smelting (M-012 / HOT-11) is a later queue item; bars/plates do not exist yet, so recipes must not require them.
- Exact recipe quantities, durability numbers, penalty threshold, penalty shape, and repair cost formula are **authored tuning content**, decided in the plan/tasks steps and enforced by FR-012 validation.
- Tiers already owned in old saves **remain owned** without re-crafting (FR-011/US2 scenario 4).
- "Speed" is not a new system: it is the existing per-tier hits-per-swing/yield progression plus the durability soft penalty (FR-009).
- **Modifiers are out of scope** (owner decision): no enchantments, no craft-time random bonuses.
- Auto miner tier purchases (credits) are untouched — only the pickaxe ladder's credit purchase is removed.