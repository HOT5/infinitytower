# Feature Specification: GTNH-Style Ore Deposit Generation

**Feature Branch**: `025-gtnh-ore-deposits`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "Rework infinitytower's ore deposit generation to match how GregTech: New Horizons (GTNH 2.9.3) generates ore veins. Pin a versioned, editable GTNH reference document in the repo (stamped with the current version, correctable later). Adapt GTNH concepts to the game — do not clone Minecraft."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Deposits Generated as GTNH-Style Weighted Veins (Priority: P1)

When a player starts a new mine or re-surveys / regenerates a depleted shaft, the ore deposit they get is generated the way GTNH generates ore veins: a vein definition with a weighted material mix determines the deposit's composition — dominant (primary) materials form the deposit body, secondary materials appear in smaller authored shares, and rare (sporadic) materials show up only occasionally. Today every ore in a shaft rolls independently within flat min–max ranges, so deposits have no character: no dominant body, no trace secondary ores, no rare finds.

**Why this priority**: Deposit generation is the core of the mining loop — every swing consumes it. Matching the GTNH vein model here is the owner's central requirement and gives deposits the variety and rarity texture the current flat ranges lack.

**Independent Test**: Seed the game's RNG, generate / regenerate deposits repeatedly, and verify compositions follow the authored vein weights and slot semantics (primary always present; sporadic rare). Fully testable with no UI change.

**Acceptance Scenarios**:

1. **Given** a fresh game, **When** the starter shaft's deposit is generated, **Then** its composition comes from an authored vein definition's weighted mix, not from independent per-ore rolls.
2. **Given** a depleted starter shaft, **When** the vein regenerates (free-unlimited policy), **Then** a fresh deposit is drawn from the same vein model and the new composition does not depend on the previous deposit's contents.
3. **Given** the same seed and the same game state, **When** deposits are generated twice, **Then** both runs produce identical compositions (determinism).
4. **Given** a vein whose sporadic material is rolled, **When** the deposit is generated, **Then** that material appears only at the authored rare frequency — not in every deposit.

---

### User Story 2 - Pinned GTNH 2.9.3 Reference Document in the Repository (Priority: P1)

The team needs a durable, version-stamped reference for GTNH 2.9.3's full ore model — vein generation, smelting routes, alloys, and elements (owner decision 2026-12-17) — stored as plain Markdown + data tables in the repository and editable for future corrections. Every number the game authors for its veins must be traceable to this document (or to an explicit adaptation note).

**Why this priority**: Owner hard requirement — the doc must be pinned with the current version and stay correctable. It is the source of truth for the rework's data and must survive independently of any chat or research page.

**Independent Test**: The document exists in the repository, states the GTNH version (2.9.3) and the upstream source commit it was extracted from, and a reviewer can pick any authored game vein value and trace it to the document or an adaptation note.

**Acceptance Scenarios**:

1. **Given** the repository after this feature, **When** a reviewer opens the pinned document, **Then** it is plain Markdown with data tables (not an HTML dump), stamped with GTNH version 2.9.3 and the upstream source commit, and covering veins, small ores, smelting routes, alloys and elements.
2. **Given** the document, **When** the owner corrects a value later, **Then** it is edited as a normal repository file with no special tooling.
3. **Given** the game's authored vein content, **When** compared against the document, **Then** every weight / share / rare-frequency traces to the document or carries an explicit adaptation note.

---

### User Story 3 - Vein Variety Within Shafts (Priority: P2)

Each shaft hosts more than one vein type (GTNH: a dimension hosts many ore veins with spawn weights, sizes and densities). Surveying the same shaft repeatedly yields different deposits — sometimes an iron-dominated body, sometimes a copper-dominated one with rare traces — so the mine keeps feeling like a real geological zone rather than a single static recipe.

**Why this priority**: Adds the discovery texture that makes the GTNH model worth adapting, but US1 already delivers a shippable, playable increment without multi-vein shafts.

**Independent Test**: With a seeded RNG, generate many deposits of one shaft and verify each vein type's share matches its authored spawn weight; verify every shaft hosts at least two vein types.

**Acceptance Scenarios**:

1. **Given** a shaft with several vein types, **When** deposits are generated repeatedly with the seeded RNG, **Then** each vein type appears with a share consistent with its authored spawn weight.
2. **Given** a deeper shaft behind a paid Resurvey, **When** the player resurveys, **Then** the new deposit follows the same weighted vein model under the existing paid-refresh rules.
3. **Given** the player's equipped pickaxe cannot mine any material of the selected vein, **When** the deposit is generated, **Then** the existing threshold / eligibility rules still apply unchanged.

---

### Edge Cases

- A depleted shaft's regeneration selects a new vein independently of the previous one (no memory of the old composition).
- Every material of the selected vein is above the player's tool thresholds → no eligible channels; the existing "no eligible ore" behavior is unchanged (regen does not force mineable-but-empty channels).
- A save from a previous version loads → deposits re-seed, inventory / credits / upgrades / shaft unlocks are preserved, no errors.
- A vein definition with a zero-weight material, or a shaft with an empty vein set, is rejected by content validation at load time (dev builds fail loudly).
- A sporadic material that is also above tool thresholds is silently skipped (no yield), consistent with current threshold rules.
- Offline / auto-miner paths consume deposits through the same generation model — they never bypass it or hold stale compositions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Deposit generation MUST produce compositions from authored **vein definitions**: each vein definition authors a weighted material mix with GTNH-derived slot categories — primary (dominant body), secondary, in-between, sporadic (rare) — adapted to the game's ore set.
- **FR-002**: Slot semantics MUST be respected within a vein's mix: primary materials form the deposit's dominant body; secondary / in-between materials appear in smaller authored shares; sporadic materials appear only at the authored rare frequency.
- **FR-003**: Each shaft MUST host a set of vein types with authored spawn weights; deposit generation selects a vein by weight through the game's seeded RNG (no hidden entropy).
- **FR-004**: The game's authored vein content uses a **mechanics-only** derivation (owner decision 2026-12-17): veins are authored for the existing 4 shafts using the game's ore set, with spawn weights and material shares scaled from GTNH data — not a direct port of GTNH's 122 veins / 55 small ores.
- **FR-005**: Deposit generation MUST remain deterministic: the same seed plus the same game state yields identical compositions (the project's seeded-RNG, replayability requirement).
- **FR-006**: Existing progression MUST NOT regress: the current ore set, sell prices, pickaxe ladder, hardness/density thresholds and shaft unlock rules stay valid — the rework changes how deposits are composed, not what gates progression.
- **FR-007**: Existing shaft refresh semantics MUST be preserved: free-unlimited regeneration for the starter shaft, paid Resurvey (percent-of-value) for deeper shafts.
- **FR-008**: Loading a save created before this feature MUST migrate without losing inventory, credits, upgrades or shaft unlocks; deposit contents may be re-seeded (they are transient vein state).
- **FR-009**: The repository MUST contain a pinned GTNH reference document covering the **full research scope** (owner decision 2026-12-17): ore veins, small surface ores, smelting routes, alloy recipes, and element/isotope tables — plain Markdown + data tables, stamped with GTNH version 2.9.3 and the upstream source commit it was extracted from, and editable as a normal repository file. Amended 2026-12-17 (owner): the original research HTML pages are working source data and MAY live in the repository (`docs/gtnh-research/`) alongside the Markdown reference; the Markdown document stays the source of truth.
- **FR-010**: Every value the game authors for its veins (spawn weights, material shares, rare frequencies) MUST be traceable to the reference document or carry an explicit adaptation note recording the divergence and its reason.
- **FR-011**: Vein identity stays **hidden** (owner decision 2026-12-17): vein selection is internal; the player-facing UI is unchanged — no named veins, current shaft-level summaries and per-ore amounts remain the only discovery surface.

### Key Entities *(include if feature involves data)*

- **Vein definition**: an authored ore-body type — identity (id, name), host shaft/band, spawn weight, size/density parameters adapted from GTNH per-vein weight/density/size, and a weighted material mix.
- **Material mix slot**: one entry of a vein's mix — material, slot category (primary / secondary / in-between / sporadic), weight or share.
- **Deposit**: the live composition of a shaft's extractable — per-ore remaining amounts plus the generation-history counter; transient vein state, re-seeded on regeneration.
- **Shaft**: the player-facing mine container (role unchanged); now defined by its hosted vein set.
- **GTNH reference document**: version-stamped (2.9.3 + upstream commit) Markdown data tables — veins, small surface ores, smelting routes, alloy recipes, element/isotope tables — plus adaptation notes for game-specific values.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across 100+ seeded regenerations of one shaft, each vein type's observed share of generated deposits is within ±10 percentage points of its authored spawn-weight share.
- **SC-002**: A vein's primary materials appear in 100% of that vein's deposits; its sporadic materials appear in fewer than 25% of them (unless a higher frequency is explicitly authored).
- **SC-003**: Given an identical seed and game state, two independent generation runs produce identical deposit compositions — zero divergence.
- **SC-004**: Loading a save created before this feature preserves credits, inventory, upgrades and shaft unlocks 1:1; the player can mine again immediately (deposits re-seeded, no errors).
- **SC-005**: The pinned document states GTNH 2.9.3 and the upstream source commit; a reviewer picks 5 random authored game vein values and traces each to the document or an adaptation note — 5/5 traceable.
- **SC-006**: No current progression gate changes: the starter pickaxe still mines the starter shaft's primary ores, and each shaft's unlock rule fires at the same milestone as before.

## Assumptions

- The upstream GTNH source (GTNewHorizons/GT5-Unofficial, master identical to release 2.9.3 at commit 98f5fee) is the source of truth for the reference document; the research HTML page is a secondary summary.
- GTNH's Minecraft-specific parameters (Y coordinates, dimensions) map onto the game's shaft/depth model — the game's 4 shafts play the role of GTNH dimension/layer bands.
- The current ore set (15 ores), prices, pickaxe ladder and shaft unlocks are unchanged by this feature; a balance rework would be a separate future spec.
- Deposit contents are transient vein state: a save migration may re-seed them; player-owned progress is never touched.
- Tests are validated in CI only (owner policy — no local test runs); acceptance scenarios map to CI tests.
- Single-player, offline: generation never depends on network access.