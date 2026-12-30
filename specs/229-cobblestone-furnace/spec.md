# Feature Specification: Cobblestone Item & GTNH Furnace Recipe

**Feature Branch**: `HOT5/237-specify`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Add a cobblestone item and switch the furnace to the GTNH recipe. Owner's exact decision: 'both stone drops cobblestone and change recipe.'"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mining stone yields cobblestone (Priority: P1)

The player swings a Flint pickaxe at the mine's stone face. In line with GTNH, the face yields **cobblestone** — a distinct item with its own name and pixel icon — instead of straight stone. The Mine tab, its dig button, and the gather announcement all speak about cobblestone, while the deposit itself is still described as the loose-stone face.

**Why this priority**: This is the owner's decision ("stone drops cobblestone") and the entry point of the whole loop — every other change depends on cobblestone existing and being obtainable.

**Independent Test**: With a Flint pickaxe equipped, dig the mine and observe the gained item, the Mine row label, and the announcement text; deliverable value: the player now has a cobblestone stockpile.

**Acceptance Scenarios**:

1. **Given** a fresh profile with a Flint pickaxe (tier 1), **When** the player digs the mine source, **Then** they gain 1 Cobblestone (not Stone), and the Mine row shows "Cobblestone" with "+1 Cobblestone per dig".
2. **Given** the player digs without a tier-1 pickaxe, **Then** the dig remains blocked with "Requires Flint pickaxe." (requirement unchanged).
3. **Given** a dig succeeds, **Then** the gather announcement names cobblestone ("Dug N cobblestone."), and the Inventory tab lists Cobblestone with its own pixel icon once held.
4. **Given** the Admin cheat panel is open, **Then** Cobblestone appears in the Resources category (derived from the content resource list) and can be granted.

---

### User Story 2 - The furnace is built the GTNH way (Priority: P1)

The player builds their first furnace. Instead of the old 8-stone cost, the furnace now costs **3 flint + 6 cobblestone** — the GTNH 2.9.3 shaped recipe, verified via the GTNH Recipe Browser API. If the player lacks either input, the furnace row states exactly what is missing.

**Why this priority**: The owner's second decision ("change recipe"); it is the reason cobblestone and flint both matter at furnace time and closes the GTNH-faithfulness goal of Item 237.

**Independent Test**: Gather 3 flint (3 gravel → 1 flint each at the workbench, recipe unchanged) and 6 cobblestone from the mine, then build the furnace; deliverable value: the first fire of the valley is lit with the GTNH cost.

**Acceptance Scenarios**:

1. **Given** the player holds at least 3 flint and 6 cobblestone, **When** they build the furnace, **Then** it installs and those exact amounts are consumed.
2. **Given** the player holds 6 cobblestone but only 2 flint, **Then** the furnace row is blocked with a "Missing …" message naming the flint shortfall (and vice versa for cobblestone).
3. **Given** the player holds 7 stone and nothing else relevant, **Then** the furnace can no longer be built — stone alone is not a furnace input anymore.

---

### User Story 3 - Cobblestone smelts back into stone (Priority: P1)

Stone is still consumed by existing recipes (mortar 8 stone, coke oven 8 brick + 4 stone, boiler 2 bronze + 2 stone, steam processor 2 bronze + 2 stone, lathe 4 wood + 4 stone). Because the mine now drops cobblestone, the player needs a way to get stone: the furnace smelts **1 cobblestone → 1 stone**, the GTNH behaviour. The cobblestone row appears in the furnace's "Load from inventory" list automatically, next to the ores.

**Why this priority**: Without this, stone becomes unobtainable and the five recipes above (plus the mortar quest) break. This is the coordinator's adopted default — see Assumptions; the owner can reject it.

**Independent Test**: Load cobblestone into a fired furnace, collect the output, and craft a mortar / build a coke oven with the resulting stone; deliverable value: every existing stone consumer keeps working.

**Acceptance Scenarios**:

1. **Given** a furnace is installed and the player holds cobblestone, **Then** "Cobblestone" appears in the load-from-inventory list with the hint "makes stone", and smelting it yields 1 Stone per unit at the normal furnace heat/fuel cost.
2. **Given** the player has smelted cobblestone into stone, **Then** all five stone-consuming recipes (mortar, coke oven, boiler, steam processor, lathe) accept the stone as inputs exactly as before.
3. **Given** no cobblestone is held, **Then** no cobblestone row appears in the furnace load list (rows are held-item filtered, as today).

---

### User Story 4 - The quest book tells the truth (Priority: P2)

Tutorial and Stone Age quests that point at the mine output are reworded so the player is never told to "gather stone" from a face that now yields cobblestone: "Get That Stone" (×32), "Basic Processing" (×12), "Upgrade 2.0" (×128), and the furnace quest "Fire, Fire, Grandpa!" (whose description should mention the flint-and-cobblestone hearth). Quest targets, source ids, and completion mechanics do not change — gather progress is counted per mine source, so existing in-progress quest counters keep filling.

**Why this priority**: Text-only consistency; the game remains fully playable without it, but misleading objectives violate the "objectives are always visible and truthful" spirit of the Constitution.

**Independent Test**: Walk the tutorial chapter and read every quest objective/reward that mentions the mine output; deliverable value: no quest text promises stone from the mine.

**Acceptance Scenarios**:

1. **Given** the tutorial is in progress, **Then** "Get That Stone" reads "Gather cobblestone ×32 in the Mine" with matching description/reward text, and digging the mine still completes it (target and source unchanged).
2. **Given** the furnace quest is shown, **Then** its description no longer implies a stone-only hearth (it references flint and cobblestone).
3. **Given** a save with partial progress on any reworded quest, **Then** the counter value carries over unchanged and the quest completes at the same target.

---

### User Story 5 - Existing saves survive untouched (Priority: P2)

A player mid-game on an existing steam save (stone stockpiled, furnace possibly already built, quests partially complete) loads the game after this change with no error, no lost progress, and no save-version bump. Cobblestone simply starts at 0 for them; they mine it fresh or smelt it later.

**Why this priority**: Constitution IX — player progress is sacred; this story is the guarantee that the change is safe for in-progress saves.

**Independent Test**: Load a v29 save created before the change, verify inventory, machines, quest facts and counters are intact; deliverable value: zero-risk rollout.

**Acceptance Scenarios**:

1. **Given** a v29 steam save whose inventory contains stone (and no cobblestone key), **When** the game loads it, **Then** the save resumes normally, stone is kept as-is, and cobblestone reads as 0.
2. **Given** a save with facts/counters for the reworded quests, **Then** all facts and counters load unchanged (quest ids and source ids are untouched).
3. **Given** a save where the furnace was already built under the old 8-stone cost, **Then** nothing is re-charged or reverted — the built furnace stays built.

---

### Edge Cases

- **Old furnace cost mid-flight**: build recipes are instantaneous (no partial-build state exists), so no save can be "mid-build" on the furnace — the cost change cannot orphan progress.
- **Cobblestone loaded in a furnace from an old save**: impossible — stone was never a valid loaded furnace ore (the load list only ever contained ores and firing inputs like clay), so no saved furnace work references cobblestone-or-stone loading.
- **Stone sources after the change**: the mine was the only stone source; after this change stone is obtainable *only* by smelting cobblestone (1:1, furnace fuel cost applies). Legacy/carry-over paths and admin grants are unaffected.
- **Flint competition in the tutorial**: the Flint pickaxe already consumes 5 flint (15 gravel); the furnace now additionally needs 3 flint (9 gravel). Gathering is uncapped and the furnace row's "Missing …" blocker names the shortfall, so the player is guided without a new quest gate. The flint recipe itself (3 gravel → 1 flint, workbench) is already GTNH-faithful and stays as the flint source.
- **Smelt yield rounding**: 1 cobblestone → 1 stone exactly; no fractional outputs, no batch-size interaction (the per-unit furnace path handles it like other firing items such as fire-brick).
- **Search/filter**: the Inventory tab name filter (#153/#228) and the furnace load-list must find "Cobblestone" by name once the display name is registered.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST define a new item `cobblestone` with display name "Cobblestone", registered in the steam content resource list so the content validator, inventory, and admin catalog pick it up automatically.
- **FR-002**: The mine gather source `mine-stone` MUST yield `cobblestone` (1 per dig) instead of `stone`; its source id, tab, and tier-1 pickaxe requirement MUST NOT change (save compatibility: quest counters are keyed by source id).
- **FR-003**: The furnace build recipe `build-furnace` MUST cost exactly 3 flint + 6 cobblestone (GTNH 2.9.3 shaped recipe), replacing 8 stone.
- **FR-004**: The furnace MUST support smelting 1 cobblestone → 1 stone, added as declarative furnace-station content so it flows through the existing single smelt path (furnace load list, heat/fuel accounting, output to inventory) with no new engine seam.
- **FR-005**: All player-facing text about the mine output MUST say cobblestone where it names the gained item: Mine row name and per-dig hint, dig button label (SOURCE_LABELS entry for `mine-stone`, following the existing verb+output pattern such as "Cut wood"/"Dig clay"), gather announcement, and the reworded quest texts (FR-008). The mine deposit heading may keep describing the loose-stone face.
- **FR-006**: Cobblestone MUST have a distinct pixel icon (cobblestone texture in the stock-pixel art set) used by the resource icon wherever the item appears (mine row, inventory, furnace load list, furnace output row).
- **FR-007**: The five stone-consuming recipes (craft-mortar 8 stone + 1 flint; build-coke-oven 8 brick + 4 stone; build-boiler 2 bronze-ingot + 2 stone; build-processor 2 bronze-ingot + 2 stone; build-lathe 4 wood + 4 stone) MUST keep their stone inputs unchanged — stone stays a real item obtained by smelting cobblestone.
- **FR-008**: Quest texts touching the mine output MUST be reworded to cobblestone without changing ids, targets, or event mechanics: `q-tut-stone` (label/description/reward), `q-t0-basic-processing` (label/description/reward), `q-t0-upgrade` (label/description/reward — same mine-source pattern, included for consistency), and `q-tut-fire` (description mentions the flint-and-cobblestone hearth). Quests that consume stone (mortar, boiler, processor descriptions) stay as they are — they remain accurate.
- **FR-009**: No save migration and no save-version bump: the steam save MUST stay at v29 and load v29 saves written before this change without error, preserving inventory, machines, facts, counters, and furnace work. The change is purely additive content (a new resource key) plus content-data edits.
- **FR-010**: Stale tests encoding the old behaviour MUST be updated in the same change (see Key Entities → tests), and new coverage MUST exist for: mine drop yields cobblestone; build-furnace consumes exactly 3 flint + 6 cobblestone and blocks on partial inputs; cobblestone smelts 1:1 into stone; a v29 save without cobblestone loads cleanly.
- **FR-011**: The implement step MUST add no code comments (owner rule — the owner never reads code), MUST NOT run tests locally (owner rule — tests run in CI only), and MUST invoke the frontend-design gate before touching the mine-row/label surface (Constitution XII; no mockup is required for this content change, but the label/verb change is interactive-surface text).

### Key Entities *(include if feature involves data)*

- **Cobblestone** (new item): a mineable resource; obtained only from the mine source; consumed by the furnace recipe and by cobblestone→stone smelting; never spawned by any other recipe.
- **Stone** (existing item): stays a recipe input; its only in-game source becomes cobblestone smelting (1:1).
- **Flint** (existing item): source unchanged (3 gravel → 1 flint at the workbench, already GTNH-faithful); now also a furnace-build input.
- **Contracts touched**:
  - *content-schema* — `src/content/steam.ts`: resources list (+cobblestone), `mine-stone` gain, `build-furnace` inputs, new furnace smelt recipe; `src/content/validate.ts` requires no change (validates generically against the resource list); quest texts in `src/content/quest-book.ts`.
  - *save-schema* — no version change (`STEAM_SAVE_VERSION` stays 29); steam inventory is a lenient string→decimal map, missing keys read as zero; loaded-furnace-ore validation is against the smeltables table, which never contained stone or cobblestone before.
  - *economy/mining-content* — mine drop identity, furnace cost, smelt chain, quest wording.
  - *UI surface (text/icons only)* — `src/state/steam-selectors.ts` (RESOURCE_NAMES +cobblestone, SOURCE_LABELS "mine-stone"), `src/ui/screens/steam/MinePanel.tsx` (hardcoded "stone" strings: heading context, row name, per-dig hint, announcement, gain lookup), `src/ui/components/stockPixels.ts` (cobblestone icon). Furnace and inventory rows derive automatically from content.
- **Stale tests to update** (verified against current code):
  - `tests/unit/steam/manual.test.ts` — `toFurnace()` gathers 12 mine-stone then builds the furnace on 8 stone; the mine-stone gather assertions expect stone stock.
  - `tests/unit/steam/fixtures.ts` — `steamWalkthrough` builds the furnace at t=140000 before any flint is crafted (craft-flint batches start at 251000); ordering/inputs must change.
  - `tests/unit/steam/persistence.test.ts` — gather-mine-stone expects `stone` = 1; the v23 migration fixture seeds `stone: "8"` specifically to build the furnace and asserts stone drops to 0.
  - `tests/unit/content/steam-content.test.ts` — exact recipe-id list assertions (a new furnace recipe id appears); source-id list stays valid (id unchanged).
  - `tests/unit/ui/SteamMvpScreen.test.tsx` — "+1 Stone per dig" hint text, mine-dig gain assertions, dig-button aria label.
  - `tests/unit/steam/quest-book.test.ts` — encodes quest events by source id/target (expected to stay valid; verify labels if asserted).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A tier-1-pickaxe player gains Cobblestone (never Stone) from every mine dig, and 100% of player-facing strings that name the mine's output say "cobblestone" (Mine row, hint, button label, announcement, quest texts).
- **SC-002**: The furnace builds with exactly 3 flint + 6 cobblestone consumed; with either input short by 1, the build is blocked and the blocker names the missing input.
- **SC-003**: 1 cobblestone smelts to 1 stone, and all 5 stone-consuming recipes remain buildable/craftable from smelted stone (mortar quest reachable end-to-end in the tutorial flow).
- **SC-004**: A v29 save written before the change loads with zero console errors and byte-identical inventory/machine/quest state (cobblestone reading 0), with no save-version bump.
- **SC-005**: All quality gates pass in CI on the pushed branch (typecheck, lint, full test suite) — per owner rule, CI is the verification authority.

## Assumptions

- **Cobblestone → stone smelting is the adopted default** (coordinator decision, flagged here for the owner to reject): it is what keeps the five existing stone recipes working after the mine switch. If the owner rejects it, the alternative would be re-pointing those recipes at cobblestone or another stone source — out of scope for this spec.
- The mine source keeps its internal id `mine-stone` and the quest ids/targets are untouched; only display text changes. Renaming ids would break in-progress save counters for no player benefit.
- The dig button label follows the existing verb+output pattern ("Cut wood", "Dig clay", "Collect gravel") → "Dig cobblestone"; the owner may prefer keeping "Dig stone" (the face is stone) — flagged as wording, trivially adjustable.
- The Mine deposit heading "Loose stone" describes the face, not the drop, and may stay; the row itself says Cobblestone.
- GTNH facts are taken as given from the Recipe Browser API trace (dataset 2.9.3): furnace = 3 flint + 6 cobblestone; flint = 3 gravel → 1 flint (hand/workbench craft, already in game); cobblestone = mined stone form; cobblestone smelts to stone.
- The new furnace smelt recipe follows the existing firing-recipe pattern (like fire-brick / fire-clay-bucket): single input → single output at the furnace station, duration ticks required by the validator but heat-based smelting is per-unit.
- No UI mockup is required (content/economy change); the frontend-design gate still applies to the mine-row label surface per Constitution XII.
- Tests are verified in CI only (owner rule); this spec does not ask for local test runs.