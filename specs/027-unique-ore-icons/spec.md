# Feature Specification: Unique Ore Icons — Every Ore Gets Its Own Silhouette

**Feature Branch**: `027-unique-ore-icons`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "Give every ore in the game a unique icon, in the established OreIcon style. Since feature 026 (merged, PR #37) widened the ore universe to 49 oreTypes, the icon component has hand-drawn motifs for only a few legacy ore ids; most current ids fall through to a generic default (single grey vein stroke) and the color map falls back to grey — icons became indistinguishable. Owner-approved design (preview v2, owner: 'Отлично'): every one of the 49 ores gets a unique icon — charcoal rock chunk + mineral motif in the ore's characteristic colours, same drawing language, viewBox 0 0 24 24; every silhouette DISTINCT (no two ores share a shape family — preview v1 was rejected because pyrite/rock-salt/andradite/ruby looked like the same square in different colours); copper and gold keep existing art as-is; iron reuses the legacy `iron-ore` art (id renamed in 026); coal gets a new near-black palette with sheen; the other 45 ores get a new motif + new palette entry. UI-only scope: `OreIcon.tsx` + `oreColors.ts`; no engine/save/market/content changes, no save migration, no new dependencies."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every Ore Gets Its Own Icon (Priority: P1)

The player's ore icons stop being one generic grey vein for most of the mine and become a recognisable set: **every one of the 49 ores renders its own icon** in the established style — a charcoal rock chunk carrying a mineral motif in that ore's characteristic colours (nuggets, veins, facets, crystal spikes, sheen…). No two ores look alike: every silhouette is distinct, no two ores share a shape family. The exact per-ore artwork and colours are the ones the owner already approved in preview v2 — the player sees precisely the icons they signed off on.

**Why this priority**: This is the feature's whole point. Since feature 026 widened the ore universe to 49 channels, 47 of them render an identical generic fallback with grey accents — the player cannot tell what they are mining. Coverage + distinctiveness ship together as one playable increment (an icon set where two ores share a silhouette fails the owner's approval bar just as much as a missing icon).

**Independent Test**: Enumerate the 49 ore ids of the current ore universe; render each one; verify every id produces a dedicated motif (never the generic fallback) with a curated palette (never the grey fallback), every silhouette is distinct from every other, and all 49 match the owner-approved design reference entry for that ore.

**Acceptance Scenarios**:

1. **Given** the 49-ore universe, **When** any ore's icon is rendered on any surface, **Then** it shows a dedicated rock-chunk + mineral motif in the ore's characteristic colours — never the generic single-vein fallback.
2. **Given** any of the 49 ores, **When** its icon colours are resolved, **Then** they are that ore's curated three-colour palette — never the grey fallback; coal renders near-black with a sheen (its current entry carries the grey fallback values).
3. **Given** any two different ores, **When** their icons are compared, **Then** the silhouettes differ — no two ores share a shape family, including same-root pairs (Rock Salt/Salt, Glauconite/Glauconite Sand, Cassiterite/Cassiterite Sand, Brown/Yellow Limonite, Basaltic/Granitic Mineral Sand).
4. **Given** the owner-approved design reference (`specs/027-unique-ore-icons/preview-v2.html`, committed on this branch), **When** a reviewer compares all 49 rendered icons against it, **Then** 49/49 match the approved motif and palette, each carrying its approved treatment (keep / reuse / new / redrawn).
5. **Given** copper or gold, **When** rendered, **Then** the icon is unchanged from the current approved art; **Given** iron (renamed from `iron-ore` in 026), **When** rendered, **Then** it shows the legacy `iron-ore` motif with its rust-family palette.

---

### User Story 2 - The New Icon Set Works Everywhere Ores Appear, and Changes Nothing Else (Priority: P2)

The new icons reach the player everywhere an ore is shown — shaft/vein card, mining swing feedback, inventory rows, market cards, ops column, admin list — at every size those surfaces use (16–56 px), legibly. Everything around the icons is untouched: the icon component keeps its contract (no consumer edits), the game's behaviour (mining, inventory, market, progression, saves) is unchanged, and the diff stays confined to the icon component, its palette map and tests.

**Why this priority**: The set only delivers value if it renders correctly across all surfaces and sizes, and the owner's scope bar is explicit: a presentation-only feature must not ripple into engine, save, market or content behaviour. It ships with US1 as the same increment.

**Independent Test**: Render every ore on every surface that shows ores, at that surface's size; verify the component's public contract is unchanged (no consumer edits); verify the change touches no engine/save/content/market file and no save migration exists; the existing CI test suite stays green.

**Acceptance Scenarios**:

1. **Given** any surface that renders ore icons (shaft/vein card, swing feedback, inventory, market, ops column, admin list), **When** ores are rendered, **Then** the icon renders correctly at that surface's size (16–56 px) and motifs stay legible at the smallest size.
2. **Given** the icon component's public contract (ore id + size props, SVG output), **When** any consumer renders icons, **Then** no consumer needs an edit — the contract is unchanged.
3. **Given** a player's existing save, **When** loaded after this feature, **Then** mining, inventory, market and progression behave exactly as before — no save migration ships, no engine/save/content/market change.
4. **Given** legacy ids no longer produced by content (`tin`, `silver`, `platinum`, `obsidian`, `titanium`, `uranium`, `palladium`, `iridium`, `osmium`, `mythril`, `adamantite`, `voidstone`, `iron-ore`), **When** their art cases are evaluated, **Then** they still resolve harmlessly (kept per owner decision — no removal in this feature); the dark-rock handling for the legacy obsidian/voidstone keys is unchanged.

---

### Edge Cases

- **Unknown or future ore ids** (anything outside the current 49, e.g. added by a later content feature) keep rendering the existing generic fallback gracefully — the fallback stays for unknown ids; the guarantee is only that no current ore ever reaches it.
- **Same-root name pairs** must not collapse into one shape: the v1 rejection (pyrite/rock-salt/andradite/ruby as "the same square in different colours") is the explicit failure mode this feature forbids; every pair in the universe gets its own silhouette family.
- **Coal keeps the standard charcoal rock body** — the near-black character comes from the motif fills and palette (per the approved preview), not from a new rock variant; the dark-rock variant stays tied to the legacy obsidian/voidstone keys only.
- **Smallest render size (16 px)**: motifs approved in the design reference must stay legible there; per-surface re-tuning of sizes is out of scope.
- **Legacy dead-key cases stay** (owner decision): they are not player-reachable but remain in the component; a future cleanup feature may remove them — this feature does not.
- **Palette entries that already exist and match the approved reference** (lignite, chalcopyrite, ruby, redstone) stay as-is — the reference is the source of truth, and for these ores it agrees with the current curated entry.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST render a dedicated icon for every one of the 49 oreTypes of the current ore universe: the established OreIcon style — charcoal rock chunk + mineral motif in the ore's characteristic colours, viewBox 0 0 24 24, the same drawing language as the existing cases. No current ore id MAY render the generic fallback motif.
- **FR-002**: Every one of the 49 ore ids MUST resolve to a curated three-colour mineral palette; the grey fallback palette MUST NOT apply to any current ore. Coal MUST receive a new near-black palette with sheen (its current entry carries the grey fallback values).
- **FR-003**: Every ore silhouette MUST be visually distinct from every other ore's — no two ores share a shape family (owner requirement; preview v1 was rejected precisely because ores looked like the same shape in different colours; preview v2 was approved).
- **FR-004**: The exact per-ore motif and palette MUST follow the owner-approved design reference `specs/027-unique-ore-icons/preview-v2.html` (committed on this branch; per-ore entries carry treatment tags keep/reuse/new/redrawn). Per-ore artwork and colours are not re-derived in later phases.
- **FR-005**: Copper and gold MUST keep their existing approved art unchanged; iron MUST render the legacy `iron-ore` art (ore id renamed in 026) with its existing rust-family palette.
- **FR-006**: Legacy dead-key art cases (`iron-ore`, `tin`, `silver`, `platinum`, `obsidian`, `titanium`, `uranium`, `palladium`, `iridium`, `osmium`, `mythril`, `adamantite`, `voidstone`) MUST stay in the icon component harmlessly (owner decision — no removal in this feature); no current ore id other than the iron reuse (FR-005) MAY depend on them.
- **FR-007**: The change MUST be UI-only and confined to the ore icon component (`src/ui/components/OreIcon.tsx`) and its palette map (`src/ui/components/oreColors.ts`), plus tests: no engine, save-schema, save-migration, market or content changes; no new dependencies (Constitution II/V untouched).
- **FR-008**: The icon component's public contract (ore id + size props, SVG output) MUST be unchanged, so every surface that renders ores (shaft/vein card, swing feedback, inventory rows, market cards, ops column, admin list; sizes 16–56) keeps working without edits.
- **FR-009**: The `/frontend-design` skill gate (Constitution XII) MUST run before any UI edit; the owner-approved `preview-v2.html` is the binding design input for this feature.

### Key Entities *(include if feature involves data)*

- **Ore type**: one of the 49 ids of the current ore universe (`miningContent.oreTypes`, feature 026) — the set that must have full coverage.
- **Icon motif**: the per-ore mineral drawing (nuggets, veins, facets, crystal spikes, sheen…) drawn on the shared charcoal rock chunk.
- **Ore palette entry**: the three mineral colours (light/mid/deep) keyed by ore id, consumed by the motif.
- **Design reference (preview v2)**: the owner-approved HTML holding the exact per-ore motif, palette and treatment tag (keep/reuse/new/redrawn) for all 49 ores — `specs/027-unique-ore-icons/preview-v2.html`.
- **Generic fallback**: the single-vein default motif + grey palette — retained only for ids outside the current 49.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 49/49 current ore ids render a dedicated motif; 0/49 render the generic fallback (reviewer enumerates the ore ids against the rendered icon set).
- **SC-002**: 49/49 current ore ids resolve to a curated palette; 0/49 use the grey fallback — coal included (near-black with sheen).
- **SC-003**: A reviewer compares all 49 rendered icons against the approved design reference — 49/49 match the approved motif and palette; no two icons share a silhouette family.
- **SC-004**: The copper, gold and iron icons are visually unchanged from their current approved art (copper/gold identical to today; iron = the legacy iron-ore motif).
- **SC-005**: The feature diff touches only the ore icon component, its palette map and tests — zero engine/save/content/market changes, no save migration; the existing CI test suite stays green.
- **SC-006**: A reviewer shown only the icons (at real game sizes, no names) identifies 5 randomly chosen ores from their display names — 5/5 correct (distinctiveness holds in practice, not just in the art file).

## Assumptions

- The ore universe is the current 49 `miningContent.oreTypes` (feature 026, merged 2026-12-17); this feature adds and removes no ores.
- The owner-approved preview v2 (2026-12-17) is the exact design source of truth: per-ore motifs and palettes come from the committed reference, not re-derived in planning. Where the reference palette equals an existing curated entry (lignite, chalcopyrite, ruby, redstone), that entry stays as-is.
- Tests are validated in CI only (owner policy — no local test runs in workers); acceptance scenarios map to CI tests.
- npm is the package manager (pnpm is not installed on the owner's machine).
- claude-mem is RETIRED (Constitution v3.0.0, Principle VIII) — this feature carries no memory-capture requirement.
- Single-player, offline: icons are pure presentation; no network or account dependency.
- Legacy dead-key cleanup is out of scope (a possible future feature); this feature keeps the dead keys per the owner's decision.