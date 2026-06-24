# Feature Specification: Deeper Shafts, Ore Gating & Restock Economy

**Feature Branch**: `015-deeper-shafts`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "Add more ore types and unlock requirements for them (for example rusty pickaxe can mine only softer ores like coal/tin). Add up to 15 real raw ores, pickaxes with required density limits, mine tier resource constraints, and refine economy/restock rules."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unlock stronger pickaxes to mine harder ores (Priority: P1)

As a player, I want ore access to be gated by pickaxe capability, so progression feels earned and I cannot skip directly to high-value resources.

**Why this priority**: Tool-gated ore access is the core progression constraint for this feature.

**Independent Test**: On a fresh save, attempt to mine each density band with Rusty, then upgrade step-by-step and verify newly eligible ore types become mineable only at the required tier.

**Acceptance Scenarios**:

1. **Given** I have Rusty Pickaxe, **When** I attempt to mine a density-3 ore, **Then** extraction is blocked and I receive a clear requirement message.
2. **Given** I unlock Pickaxe Tier 2, **When** I mine in Mine 1, **Then** all Mine 1 ore types become mineable.
3. **Given** I unlock a higher-tier pickaxe, **When** I revisit earlier mines, **Then** previously mineable ores remain mineable.

---

### User Story 2 - Progress through mine tiers with constrained resource pools (Priority: P1)

As a player, I want each mine to expose only the ore and pickaxe bands intended for that depth, so mine progression is structured and readable.

**Why this priority**: Mine tier boundaries define scope, pacing, and where each resource enters the economy.

**Independent Test**: Compare Mine 1, Mine 2, and Mine 3 inventories and confirm Mine 1 only contains ores for pickaxe tiers 1-2, while deeper mines progressively add higher-density ores.

**Acceptance Scenarios**:

1. **Given** I open Mine 1 details, **When** I inspect available resources, **Then** only density bands mineable by pickaxe tiers 1-2 are listed.
2. **Given** I enter Mine 2, **When** I inspect resources, **Then** it includes at least one ore requiring pickaxe tier 3 or higher.
3. **Given** I have an underpowered pickaxe in a deeper mine, **When** I attempt unavailable ores, **Then** only eligible ores can be extracted.

---

### User Story 3 - Use restock rules to manage mining economy (Priority: P2)

As a player, I want restocking to have predictable costs that scale with mine value, so I must budget and spend time upgrading before accessing stronger mines repeatedly.

**Why this priority**: Restock pricing is the economy lever that enforces pacing between pickaxe upgrades.

**Independent Test**: Deplete Mine 1 and Mine 2, then restock both; verify Mine 1 is always free and infinite, while Mine 2+ requires 25-30% of the mine's resource value and fails when funds are insufficient.

**Acceptance Scenarios**:

1. **Given** Mine 1 is depleted, **When** I refresh it, **Then** refresh succeeds at zero cost with no usage limit.
2. **Given** Mine 2 is depleted and I have enough credits, **When** I refresh it, **Then** I pay 25-30% of its resource value and receive the same mine content reset.
3. **Given** Mine 2+ is depleted and I lack credits, **When** I try to refresh, **Then** refresh is denied and the mine remains depleted.

---

### Edge Cases

- Player has enough credits for a pickaxe upgrade but not enough for deeper mine restock: both actions remain independently gated by their own costs.
- Player switches to a lower-tier pickaxe after unlocking higher tiers: higher-density ores become unavailable until a qualifying pickaxe is equipped again.
- A mine contains mixed ore bands and only some are currently mineable with equipped pickaxe: mineable ores proceed; blocked ores remain visible with requirements.
- Restock is requested on a non-depleted mine: the action is rejected to prevent accidental duplicate purchase behavior.
- Multiple mine refresh attempts are made quickly: only one successful refresh transaction applies per depleted state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST define 15 real-world raw ore types for mining progression.
- **FR-002**: Each ore type MUST include a required density tier used for pickaxe eligibility checks.
- **FR-003**: The system MUST define at least 5 pickaxe tiers with explicit maximum mineable density.
- **FR-004**: Rusty Pickaxe MUST be limited to density tiers 1-2 only.
- **FR-005**: Players MUST only extract ores whose required density tier is less than or equal to their equipped pickaxe limit.
- **FR-006**: Blocked extraction attempts MUST provide a clear in-game reason naming required pickaxe tier or density.
- **FR-007**: Mine 1 MUST contain only ores eligible for pickaxe tiers 1-2.
- **FR-008**: Mine 1 refresh MUST be free and unlimited.
- **FR-009**: Starting from Mine 2, refresh cost MUST be between 25% and 30% of that mine's full resource value.
- **FR-010**: Refreshing a mine MUST reset that same mine's resource state (equivalent to purchasing the same mine again), not replace it with a different mine.
- **FR-011**: If the player lacks credits for Mine 2+ refresh cost, refresh MUST fail without partial refresh.
- **FR-012**: Pickaxe upgrade prices and resource yields MUST be tuned so players require meaningful playtime to unlock the next pickaxe tier.
- **FR-013**: Mine progression MUST introduce higher-density ore tiers in deeper mines while preserving access to earlier ores.
- **FR-014**: Mine and pickaxe unlock requirements MUST be visible before purchase/unlock decisions.
- **FR-015**: Resource and tool progression outcomes MUST remain deterministic under identical state and seed inputs.
- **FR-016**: Save/load cycles MUST preserve unlocked pickaxes, unlocked mines, active mine, and current depletion state.

### Progression Catalog (Normative)

#### Ore Density Tiers (15 Real Raw Ores)

| Ore Type | Density Tier |
|----------|--------------|
| Coal | 1 |
| Tin | 2 |
| Copper | 2 |
| Iron | 3 |
| Zinc | 3 |
| Nickel | 3 |
| Lead | 4 |
| Silver | 4 |
| Gold | 4 |
| Cobalt | 5 |
| Platinum | 5 |
| Tungsten | 6 |
| Titanium | 6 |
| Uranium | 6 |
| Osmium | 7 |

#### Pickaxe Density Gating

| Pickaxe Tier | Pickaxe Name | Max Mineable Density Tier |
|--------------|--------------|----------------------------|
| 1 | Rusty Pickaxe | 2 |
| 2 | Iron Pickaxe | 3 |
| 3 | Steel Pickaxe | 4 |
| 4 | Titanium Pickaxe | 5 |
| 5 | Tungsten Pickaxe | 7 |

#### Mine Resource Tier Constraints

| Mine Tier | Allowed Ore Density Tiers | Progression Intent | Refresh Rule |
|-----------|---------------------------|--------------------|--------------|
| Mine 1 | 1-3 | Supports pickaxe tiers 1-2 only | Free, unlimited |
| Mine 2 | 2-5 | Bridge into mid-tier pickaxes | 25-30% of mine value |
| Mine 3+ | 3-7 | High-tier progression and endgame ore access | 25-30% of mine value |

### Key Entities *(include if feature involves data)*

- **Ore Type**: A real-world raw resource with a density tier, value profile, and mine availability.
- **Pickaxe Tier**: A progression tool with unlock requirement, purchase cost, and max mineable density.
- **Mine Tier**: A mining location with a constrained ore pool, depletion state, and refresh pricing policy.
- **Refresh Transaction**: An economy action that repurchases the same mine's full resource state under defined cost rules.
- **Progression State**: Player-owned unlocks (pickaxes and mines), equipped pickaxe, credits, and mine depletion progress.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In playtests, at least 90% of new players unlock Pickaxe Tier 2 within 10 minutes and Pickaxe Tier 3 within 30 minutes of active play.
- **SC-002**: 100% of sampled extraction attempts enforce density gating correctly (allowed ores succeed, disallowed ores fail with requirement feedback).
- **SC-003**: Mine 1 refresh succeeds at zero cost in 100% of test attempts, including repeated consecutive refreshes.
- **SC-004**: Mine 2+ refresh charges a value within the 25-30% band in 100% of tested scenarios and never succeeds when credits are insufficient.
- **SC-005**: In usability checks, at least 90% of players can correctly identify which mine and pickaxe they need for a target ore before taking action.
- **SC-006**: In deterministic replay tests, repeated runs from identical save state and seed produce identical extraction, unlock, and refresh outcomes.

## Assumptions

- Density tiers are a gameplay balance abstraction inspired by real-world material hardness/density, not a strict scientific simulation.
- Existing ore economy values remain the base for calculating mine resource value and refresh percentage costs.
- "Meaningful playtime" for the next pickaxe means upgrades are not instantly affordable from a single short mining cycle.
- Mine 1 functions as the safety net for stalled players, so unlimited free restock is intentional and non-exploitable within planned progression.
- This feature extends current mining progression content and does not introduce new game modes or non-mining mechanics.
