# Feature Specification: GTNH Vein Rework — 17 Overworld Veins as Shafts, GTNH Material Ore Universe

**Feature Branch**: `026-gtnh-vein-rework`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "Full GTNH vein rework (roadmap M-017.2). Owner decisions, item 21/22, 2026-12-17: (1) the 17 GTNH base Overworld veins — each vein becomes its own shaft (17 shafts replace the current 4); (2) every material of the 17 veins' slot cells becomes a game ore with its GTNH name, each slot with its own chance (primary/secondary/in-between/sporadic); (3) FULL SWITCH: ore universe = GTNH materials only, pickaxe ladder/unlocks retuned, old saves migrate. Tool rework (M-004.1) is a separate future feature."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every GTNH Overworld Vein Is Its Own Shaft (Priority: P1)

The player's world stops being four generic shafts and becomes the GTNH Overworld itself: **17 shafts, one per base Overworld vein** (Coal, LigniteCoal, Magnetite, Gold, Iron, Salts, Redstone, Soapstone, OilSand, CopperTin, MineralSand, GarnetTin, KaoliniteZeolite, Mica, Dolomite, and the remaining base-set veins per the pinned reference). Each shaft IS a vein: it hosts that vein's GTNH 4-slot material mix — dominant (primary) body material always present, secondary / in-between materials in smaller shares, sporadic material appearing only at its rare chance. Shaft names read as GTNH vein names.

**Why this priority**: This is the owner's central requirement ("каждая вена это и есть своя шахта" — each vein is its own shaft). It replaces the current 4-shaft model outright.

**Independent Test**: List the authored shafts; verify 17 shafts exist, each maps 1:1 to a GTNH base Overworld vein, and each shaft's deposit composition follows its vein's slot semantics under the seeded RNG. No engine change is needed to verify — the vein model of feature 025 already generates deposits from authored vein sets.

**Acceptance Scenarios**:

1. **Given** the authored content after this feature, **When** a reviewer lists the shafts, **Then** there are 17 shafts, each named after and mapping 1:1 to a GTNH base Overworld vein from the pinned reference.
2. **Given** a shaft, **When** a deposit is generated, **Then** its composition comes from that shaft's single vein: primary material always present, secondary/in-between in smaller authored shares, sporadic only at its authored rare chance.
3. **Given** the same seed and state, **When** deposits are generated twice, **Then** compositions are identical (determinism preserved).
4. **Given** a depleted shaft, **When** it regenerates (free or paid per its refresh policy), **Then** the new deposit is drawn independently from the same vein model.

---

### User Story 2 - GTNH Material Ore Universe (Priority: P1)

Every material that appears in the 17 veins' slot cells becomes a **game ore channel named after its GTNH material** (Coal, Lignite, Magnetite, VanadiumMagnetite, BrownLimonite, RockSalt, Chalcopyrite, Oilsands, Kaolinite, …). The current 15 fantasy-flavored ore channels are **removed** (full switch, owner decision): the ore universe is GTNH materials only. Bulk GTNH materials finally get real channels — coal, lignite, rock salt, oil sand and the rest are all mineable, carried, and sold like any ore.

**Why this priority**: The ore universe is what the veins deposit; without the GTNH material set the 17 shafts have nothing to yield. It ships together with US1 as one playable increment.

**Independent Test**: Enumerate the distinct materials of the 17 veins' slot cells and verify each exists as an ore channel with a GTNH name, price band and tool thresholds; mine a shaft and verify its materials appear in inventory, count toward backpack capacity, and sell individually and via sell-all.

**Acceptance Scenarios**:

1. **Given** the authored ore set, **When** a reviewer compares it against the pinned reference's 17-vein slot cells, **Then** every distinct material appears as a channel (duplicates across veins — e.g. Coal in two veins — are one shared channel).
2. **Given** the old 15 fantasy ores, **When** the feature ships, **Then** none of them remain as channels unless the material name is a GTNH material of the 17-vein set (the universe is GTNH-only).
3. **Given** a mined bulk material (e.g. Coal), **When** the player opens inventory/market, **Then** it renders with the same idiom as any ore: per-ore sell button, sell-all inclusion, backpack volume count, robot fill contribution.
4. **Given** content validation, **When** it runs, **Then** every channel passes the same price/threshold invariants; the ore-count invariant covers the new universe.

---

### User Story 3 - Retuned Progression: Tool Gates Over the GTNH Universe (Priority: P2)

No role split is authored on veins: economy vs. progression emerges from the existing pickaxe-tier gates (hardness/density). The pickaxe ladder and the 17 shafts' unlock rules are **retuned** so each shaft's materials are gated by the tool tier appropriate to that vein's GTNH tier band (the tool-requirements data gives per-vein min pickaxe/hammer tiers). The starter shaft must stay minable with the starter pickaxe; deeper/rarer veins unlock as the ladder climbs.

**Why this priority**: Progression must survive the universe switch, but the exact ladder retuning is a content-authoring decision that rides on US1/US2 shipping first.

**Independent Test**: For each shaft, list its materials' hardness/density tiers against the pickaxe tier that shaft's unlock rule gates to; verify every shaft has at least one material minable at its unlock tier, and no shaft is permanently empty for any reachable tool tier.

**Acceptance Scenarios**:

1. **Given** the starter pickaxe, **When** the player mines the starter shaft, **Then** its primary materials are minable (no starter deposit is entirely above threshold).
2. **Given** a material above the equipped pickaxe's thresholds, **When** mined, **Then** it yields nothing — existing threshold rules unchanged.
3. **Given** each shaft's unlock rule, **When** it fires, **Then** the shaft contains at least one material minable by the pickaxe tier the rule provides.
4. **Given** the pickaxe ladder, **When** content validation runs, **Then** cost/yield invariants (monotone costs, ratio bounds, yield bands) still hold.

---

### User Story 4 - Old Saves Survive the Switch (Priority: P2)

A player with an existing save (schema v14) loads the reworked game: deposits re-seed from the new 17-vein model, carried ore is remapped to the nearest GTNH channel (or its credit value preserved when no counterpart exists), and credits, pickaxe ownership, upgrades, robot backpacks and lifetime progress survive 1:1. The migration never throws.

**Why this priority**: Constitution V — player progress is sacred; the universe switch is a breaking shape change and must ship a forward migration.

**Independent Test**: Load a pre-feature save (built inventory across old ore ids, credits, owned pickaxes, robots), run the migration, and verify progress preservation and immediate playability.

**Acceptance Scenarios**:

1. **Given** a v14 save, **When** loaded, **Then** it migrates to the new schema without errors and the player can mine immediately.
2. **Given** carried ore keyed by removed old ids, **When** migrated, **Then** amounts are remapped to the nearest GTNH channel or converted to their credit value — nothing silently vanishes.
3. **Given** credits, pickaxe tiers, backpack upgrades, robots and their inventories, **When** migrated, **Then** they survive 1:1 (robot inventories keyed by removed ids follow the same remap rule).

---

### Edge Cases

- The "17 veins" roster has a source discrepancy to reconcile during planning: the pinned reference §1 yields 18 rows whose dimension list includes the Overworld, while the tool-requirements CSV curates 17 (including Copper and Europa, excluding Manganese and Apatite). Planning picks the roster and records the reconciliation in adaptation notes — the spec's requirement is "the GTNH base Overworld set", not a hard-coded row count.
- A GTNH material appearing in multiple veins (Coal in Coal + LigniteCoal; Cassiterite in CopperTin + Mica; FullersEarth in MineralSand + KaoliniteZeolite) is ONE shared channel across those shafts.
- Slot cells of a vein that name the same material twice (e.g. pure Oilsands OilSand vein: all four slots one material) collapse to a single material entry — no duplicate slots for one channel.
- A save whose inventory keys no longer exist migrates via the remap/value rule (US4) — never dropped silently, never throws.
- A shaft whose every material is above every reachable tool tier is rejected by content validation (US3 scenario 3).
- Backpack capacity accounting is unchanged: new channels count toward used capacity like any ore; zero headroom blocks mining upstream of resolution (023 rules preserved).
- Vein identity is no longer hidden — shafts ARE the veins and are player-facing by name (this supersedes 025 FR-011 for this feature).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The shaft model MUST be reworked to **17 shafts, one per GTNH base Overworld vein**, replacing the current 4 shafts (owner decision 2026-12-17). Each shaft hosts its vein's material mix through the existing vein-definition shape (feature 025): the generation engine stays as-is; a one-vein shaft simply draws that vein.
- **FR-002**: Each shaft's vein MUST carry GTNH slot semantics with per-material chances (owner: "у каждого есть свой шанс"): primary (dominant body, always present), secondary / in-between (smaller authored shares, always present), sporadic (rare find gated by `rareFreq ≤ 25` unless an explicit adaptation note authors higher).
- **FR-003**: The ore universe MUST become **GTNH materials only** (full switch, owner decision): every distinct material appearing in the 17 veins' slot cells becomes an ore channel named after its GTNH material; the current 15 ore channels are removed. Duplicate materials across veins share one channel.
- **FR-004**: NO role split is authored on veins or shafts: economy vs. progression emerges solely from the existing pickaxe-tier hardness/density thresholds (owner decision 2026-12-17).
- **FR-005**: The pickaxe ladder and shaft unlock rules MUST be **retuned** for the new universe: each shaft's materials gated by the tool tier appropriate to its GTNH tier band; starter shaft minable with the starter pickaxe; every shaft contains at least one material minable at its unlock tier. Exact tier assignments are content decisions made in planning, traceable to the pinned reference / tool-requirements data.
- **FR-006**: The ore-count content invariant in the mining content module MUST be updated to cover the new universe (it currently rejects anything but exactly 15 ores); all other content invariants (price bounds, threshold tiers, unique ids, vein material resolution) apply unchanged.
- **FR-007**: The vein generation model, resolver pipeline and all existing mechanics stay unchanged (Constitution II/XI): adding 17 shafts and the new ore universe is a data edit plus migration — no new engine branches per ore, per shaft or per channel.
- **FR-008**: A forward save migration MUST ship (schema v14 → v15, owner: "old saves migrate"): deposits re-seed from the new model; carried ore keyed by removed ids is remapped to the nearest GTNH channel or preserved as credit value; credits, pickaxe ownership, backpack upgrades, robot instances/inventories and lifetime counters survive 1:1; malformed data degrades gracefully; the migration never throws (Constitution V).
- **FR-009**: Every authored value (weights, shares, rare frequencies, prices, thresholds, unlock tiers) MUST be traceable to the pinned GTNH reference document or carry an explicit adaptation note recording the divergence and its reason (025 FR-010 extended). The §1-vs-CSV roster reconciliation is recorded there.
- **FR-010**: Shaft display names become player-facing GTNH vein names (this supersedes 025 FR-011 "vein identity hidden" — each vein is now its own shaft); shaft summaries still describe dominant channels.
- **FR-011**: UI surfaces widen additively for 17 shafts and the new ore channels (shaft selector, ore rows, market cards, admin panel) using the existing Charcoal Forge idiom; the `/frontend-design` gate runs before any UI edit (Constitution XII).
- **FR-012**: Backpack capacity, auto-miner and robot paths consume the new channels through the existing keyed-channel paths unchanged (023/021/024 semantics preserved); no new capacity or fill rules.
- **FR-013**: Tool rework (starter wood pickaxe → crafting from mined materials → durability/speed/modifier) is a **separate future feature** (roadmap M-004.1), sequenced after this one. Out of scope here; nothing in this feature may pre-build or depend on it.

### Key Entities *(include if feature involves data)*

- **GTNH base Overworld vein**: one of the base veins GTNH 2.9.3 spawns in the Overworld (pinned reference §1, curated against the tool-requirements CSV) — source of the shaft's identity, slot cells and tier band.
- **Shaft (reworked)**: a player-facing mine container that IS one GTNH vein — named after the vein, hosting its material mix; replaces the current 4 shafts.
- **GTNH material ore channel**: an ore whose id/name is a GTNH vein material (Coal, Magnetite, Chalcopyrite, Kaolinite, …); minable, carried, sold — the whole universe.
- **Deposit**: unchanged from 025 — transient per-shaft composition re-seeded by the vein model; migration re-seeds it.
- **Slot semantics**: primary / secondary / in-between / sporadic with per-material chances (025 shape, unchanged).
- **Pinned GTNH reference document**: `docs/gtnh-2.9.3-ore-reference.md` + `docs/gtnh-ore-veins-tool-requirements.csv` — source of truth for every authored value; adaptation notes record divergences and the roster reconciliation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 17 shafts exist after this feature, each named after and mapping 1:1 to a GTNH base Overworld vein; the roster reconciliation (§1 vs CSV) is recorded in adaptation notes.
- **SC-002**: Every distinct material of the 17 veins' slot cells exists as exactly one ore channel; a reviewer spot-checks 10 materials against the pinned reference — 10/10 present and named.
- **SC-003**: A vein's primary materials appear in 100% of that shaft's deposits; sporadic materials appear in under 25% of them unless an explicit adaptation note authors higher (025 SC-002/SC-003 preserved).
- **SC-004**: Identical seed + identical state produce identical deposit compositions across two runs (025 determinism preserved).
- **SC-005**: Loading a pre-feature v14 save preserves credits, pickaxe ownership, upgrades and robots 1:1; carried ore is remapped or value-preserved (nothing silently lost); the player mines immediately with no errors.
- **SC-006**: No progression dead-end: the starter pickaxe mines the starter shaft's primary ores; every shaft has at least one material minable at its unlock tier; every shaft's unlock fires at an authored milestone.
- **SC-007**: A reviewer picks 5 authored values (weights, shares, rare frequencies, prices, unlock tiers) and traces each to the pinned reference or an adaptation note — 5/5 traceable.
- **SC-008**: New bulk channels behave like any ore end-to-end: mineable from their shaft, visible in inventory, counted in backpack capacity, sellable individually and via sell-all, contributing to robot fill and shaft stock value.

## Assumptions

- "The 17 base Overworld veins" = the GTNH base Overworld set as curated in `docs/gtnh-ore-veins-tool-requirements.csv` (17 rows), cross-checked against pinned reference §1; the §1 dimension filter yields 18 candidate rows, so planning reconciles the roster (including whether Copper/Europa join and Manganese/Apatite drop) and records the decision in adaptation notes (FR-009).
- Feature 025 is merged into `main` (verified 2026-12-17); this feature builds on its vein model and save v14, and supersedes its shaft content and FR-011 (hidden vein identity) where they conflict.
- Exact per-ore prices, hardness/density tiers, unlock rules, ladder costs and material bands are content-authoring decisions made in the plan phase from GTNH data (per-vein tier bands from the tool-requirements CSV; price bands following the current rarity ladder shape) — the spec fixes the shape and constraints, not the numbers.
- Tests are validated in CI only (owner policy — no local test runs); acceptance scenarios map to CI tests.
- Single-player, offline: generation never depends on network access.
- UI widening (17-shaft selector, new ore rows) follows the Charcoal Forge idiom; `/frontend-design` gate runs before any UI edit.