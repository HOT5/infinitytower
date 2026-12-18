# Feature Specification: Research tree — research points, nodes, and effects

**Feature Branch**: `030-research-tree`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "M-013 Research tree (unlocks tools, recipes, hazards mitigations) — Declarative research nodes; effects fold through the extraction pipeline." (Feature Ledger row `.specify/memory/roadmap.md`; the hazards-mitigations part is deferred per owner decision below.)

## Owner decisions (2026-12-18, item 29)

1. **Dedicated research resource** — research nodes are bought with a new persistent **research points** balance, separate from credits and from ore channels.
2. **Earned by conversion** — research points are converted from credits at an authored fixed rate; research spending competes with upgrade spending.
3. **Additive unlocks only** — research nodes unlock new tools, recipes, and effects; existing crafting (M-004.1) and smelting (M-012) flows stay exactly as they are. Research never gates, removes, or modifies existing content.
4. **No hazard mitigations** — the "hazards mitigations" part of the roadmap row is deferred until the hazards feature (M-015). This feature ships no hazard-related nodes, effects, or content.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Convert credits into research points (Priority: P1)

The player exchanges credits for research points at a fixed authored rate. The current research-point balance is visible next to the credits. Conversion is player-driven — research points never accrue on their own while the player is away.

**Why this priority**: Without a way to earn research points no node can be bought; this is the entry point to the whole feature.

**Independent Test**: Convert credits; credits drop by the conversion amount and research points rise by the authored rate. With too few credits, nothing happens.

**Acceptance Scenarios**:

1. **Given** the player holds at least the conversion amount in credits, **When** they convert, **Then** credits drop by the conversion amount and research points rise by the authored rate.
2. **Given** the player holds fewer credits than the conversion amount, **When** they attempt to convert, **Then** nothing is consumed and the conversion is visibly unavailable.
3. **Given** the player is away (idle/offline), **When** time passes, **Then** research points do not increase — conversion is player-driven only.

---

### User Story 2 - Buy a research node and its effect takes hold (Priority: P1)

The player browses research nodes. An available node (all prerequisites researched, cost affordable) can be bought: research points are spent, the node becomes researched, and its effect takes hold immediately. The first content set includes extraction bonuses that fold through the mining result (e.g. a yield improvement applied to extraction outcomes).

**Why this priority**: Buying plus a visible effect is the core of research; with Story 1 it is the viable MVP.

**Independent Test**: Buy an affordable node with no prerequisites; research points drop by the cost; the node shows as researched; its effect is observably applied to subsequent mining.

**Acceptance Scenarios**:

1. **Given** a node whose prerequisites are all researched and whose cost is affordable, **When** the player buys it, **Then** research points drop by the cost, the node becomes researched, and its effect applies.
2. **Given** a node with unmet prerequisites, **When** the player tries to buy it, **Then** the purchase is rejected and nothing is consumed.
3. **Given** a node the player cannot afford, **When** the player tries to buy it, **Then** the purchase is rejected and nothing is consumed.
4. **Given** an already-researched node, **When** the player tries to buy it again, **Then** the purchase is rejected — each node is bought at most once.
5. **Given** a researched extraction-bonus node, **When** the player mines, **Then** the bonus applies to the mining outcome deterministically (same state plus same seed yields the same result).

---

### User Story 3 - Research unlocks new tools and recipes (Priority: P2)

Some research nodes unlock additional content: a new craftable tool tier (following the existing craft pattern — prerequisite tier plus mined materials) and a new smelting recipe (an extra bar type). Unlocked content appears in the existing screens (tool crafting list / furnace recipe list) as if it had always been there; nothing about current tools or recipes changes.

**Why this priority**: Tool and recipe unlocks are the roadmap row's headline purpose, but the feature is fully playable with Stories 1–2 alone.

**Independent Test**: Research a node that unlocks a tool tier; the tier appears as craftable in the tool flow. Research a node that unlocks a recipe; it appears among the smelting recipes. Existing tiers and recipes are unchanged.

**Acceptance Scenarios**:

1. **Given** a tool-tier-unlocking node is researched, **When** the player opens the tool crafting flow, **Then** the new tier is listed with its materials cost and craftable under the existing rules.
2. **Given** a recipe-unlocking node is researched, **When** the player opens the furnace, **Then** the new recipe is listed and queueable under the existing rules.
3. **Given** research unlocks, **When** the player views existing tools and recipes, **Then** none of them are locked, removed, or modified.

---

### User Story 4 - Navigate the research tree (Priority: P2)

The player sees the whole tree at a glance: each node shows its name, cost, effect description, and state — researched, available (prerequisites met), or locked (showing what is missing). Progression reads as a tree: branches depend on earlier nodes.

**Why this priority**: Visibility drives planning and desire; the feature functions without it (a flat list would work), but the tree is the point of a "research tree".

**Independent Test**: With a mixed set of researched/unresearched nodes, the screen shows the correct state per node and which prerequisites are unmet.

**Acceptance Scenarios**:

1. **Given** a node whose prerequisites are all researched, **When** the player views it, **Then** it shows as available (or researched, if bought) with its cost and effect.
2. **Given** a node with unmet prerequisites, **When** the player views it, **Then** it shows as locked and names the missing prerequisites.
3. **Given** a researched node, **When** the player views it, **Then** it shows as researched and no longer offers a buy action.

---

### Edge Cases

- Convert with too few credits → rejected, nothing consumed, reason visible.
- Buy with unmet prerequisites / unaffordable cost / already researched → rejected, nothing consumed, reason visible.
- Save from an older version (no research state) → loads without crashing; research points seed to zero and no nodes are researched (forward migration, no progress lost).
- Corrupt/malformed research data inside a save → degrades gracefully (defaults seeded, never throws).
- Very large research-point balances → arbitrary-precision numbers; no overflow to infinity/NaN in normal play.
- Offline/idle: no passive research accrual; furnace, market, and automation continue independently of research state.
- Content referencing a prerequisite node that does not exist, or a prerequisite cycle → rejected at content load with a clear error; invalid content never loads silently.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST maintain a persistent research-points balance, separate from credits and from ore channels, using arbitrary-precision numbers.
- **FR-002**: The system MUST convert credits into research points at an authored fixed rate; a conversion the player cannot afford consumes nothing.
- **FR-003**: Research nodes MUST be declarative content (data entries: id, name, description, cost, prerequisites, effect) consumed by a generic engine — adding a node MUST NOT require core engine changes.
- **FR-004**: The system MUST reject a node purchase unless every prerequisite node is researched and the cost is affordable; a rejected purchase consumes nothing.
- **FR-005**: Each node MUST be purchasable at most once per playthrough.
- **FR-006**: On purchase, the node's effect MUST take hold immediately. Effect kinds in this feature: extraction modifiers (folded through the extraction pipeline), tool-tier unlocks (added to the existing craftable set), and recipe unlocks (added to the existing smelting set).
- **FR-007**: Extraction-modifier effects MUST be deterministic: given the same state and seed, mining outcomes are identical whether or not the bonus is researched — research introduces no hidden randomness.
- **FR-008**: Research state (balance plus researched node ids) MUST be persisted in the versioned save with a forward migration; loading an older save seeds the empty state without crashing or losing progress.
- **FR-009**: This feature MUST NOT gate, remove, or modify existing tools, recipes, shafts, or market behavior — all unlocks are additive.
- **FR-010**: The research interface MUST show each node's state (researched / available / locked with missing prerequisites named), its cost, and its effect description, and MUST expose the credit-to-research conversion and the current balance.
- **FR-011**: This feature MUST NOT include hazard-mitigation nodes, effects, or content (deferred to the hazards feature, M-015).
- **FR-012**: Content loading MUST validate research content: every prerequisite reference resolves to a declared node, the prerequisite graph is acyclic, and costs are positive; invalid content fails loudly at load, never silently.

### Key Entities

- **Research point**: a persistent balance (arbitrary-precision), earned only by credit conversion, spent only on node purchases.
- **Research node**: declarative content entry — id, name, description, cost (research points), prerequisite node ids, effect.
- **Node effect**: what a researched node grants — an extraction modifier folded through the extraction pipeline, a new craftable tool tier, or a new smelting recipe.
- **Research state**: the per-save record of balance plus researched node ids; part of the serializable game state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player holding enough credits completes a credit-to-research conversion and their first node purchase in at most three interactions (convert, select node, buy).
- **SC-002**: 100% of researched nodes and the research balance survive save-and-load round trips with no loss and no duplication.
- **SC-003**: Replaying identical ticks from the same state and seed produces identical mining outcomes with researched extraction bonuses active (determinism preserved).
- **SC-004**: Adding a new research node is a content-data-only change — zero edits to the simulation core for a well-formed node.
- **SC-005**: A player can tell which nodes are available versus locked at a glance — state and missing prerequisites are visible without extra clicks.
- **SC-006**: Loading any save version predating this feature completes without errors and with research state seeded empty.

## Assumptions

- The fixed conversion rate and the initial node set (which tools, recipes, and effects; how many nodes) are tuning decided in the plan; the spec fixes the mechanics only.
- The research interface follows existing screen idioms; the visual design decision is made under the project's frontend-design gate during implementation (Constitution Principle XII).
- Hazard mitigations (M-015) and alloys/refinery content (M-024) are out of scope.
- Tests run in CI per project policy; no local test execution.