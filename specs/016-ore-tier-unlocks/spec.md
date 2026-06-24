# Feature Specification: Ore Tier Unlocks & Mine Restock Economy

**Feature Branch**: `016-ore-tier-unlocks`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "Let's add more ore types and requirement to unlock them. For instance, a rusty pickaxe can mine only coal/tin ores that are softer in real world; design the rest similarly. Add up to 15 real raw ores, and pickaxes with required density/hardness thresholds to mine them. Mine 1 can contain different resources, but only pickaxes with allowed density can mine them. Refine the economy so players need to spend meaningful time to get the next pickaxe. Economy change #3: Mine 1 can only have resources for pickaxe tiers 1 and 2 and can be restocked for free infinitely. Starting from Mine 2, restock should cost 25-30% of that mine's total resource value. If player does not have enough money, refresh is blocked. Refresh should behave as buying the same mine again (same mine level/type, newly stocked)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unlock stronger pickaxes for tougher ores (Priority: P1)

As a player, I want ore access to be gated by realistic hardness/density thresholds so I must upgrade pickaxes before mining higher-value ores.

**Why this priority**: This is the core progression rule and directly affects earning pace and player decisions.

**Independent Test**: Using each pickaxe tier, attempt mining across all ore thresholds and verify only eligible ores can be extracted.

**Acceptance Scenarios**:

1. **Given** I have Rusty Pickaxe equipped, **When** I attempt to mine coal or tin, **Then** mining succeeds.
2. **Given** I have Rusty Pickaxe equipped, **When** I attempt to mine iron, **Then** mining is blocked with a clear requirement message.
3. **Given** I unlock and equip the next pickaxe tier, **When** I mine ores at its threshold, **Then** newly eligible ores become mineable.

---

### User Story 2 - Progress through mines with tier-constrained resources (Priority: P1)

As a player, I want each mine to expose resource bands intended for specific pickaxe tiers so progression remains structured and understandable.

**Why this priority**: Mine resource composition controls pacing and prevents players from skipping intended progression.

**Independent Test**: Inspect Mine 1 and deeper mines, verify Mine 1 only contains ores for pickaxe tiers 1-2, and verify deeper mines introduce higher-threshold ores.

**Acceptance Scenarios**:

1. **Given** I view Mine 1 resource list, **When** I check ore requirements, **Then** every listed ore is mineable by tier 1 or tier 2 pickaxes only.
2. **Given** I enter Mine 2 or deeper, **When** I inspect available ores, **Then** at least one ore requires tier 3+ capability.
3. **Given** a mine contains mixed-threshold ores, **When** I mine with an underpowered pickaxe, **Then** only eligible ores can be mined and the rest are blocked.

---

### User Story 3 - Manage restock economy and refresh gating (Priority: P2)

As a player, I want restock costs and blocking rules to be predictable so I can plan earnings and upgrades without confusion.

**Why this priority**: Restock economics are the main lever that enforces meaningful time-to-upgrade across pickaxe tiers.

**Independent Test**: Deplete Mine 1 and Mine 2+, execute refresh attempts with sufficient and insufficient funds, and confirm free/infinite vs paid/blocked behavior.

**Acceptance Scenarios**:

1. **Given** Mine 1 is depleted, **When** I refresh it, **Then** refresh succeeds at zero cost with no usage limit.
2. **Given** Mine 2+ is depleted and I have enough currency, **When** I refresh it, **Then** I pay a cost between 25% and 30% of that mine's total stocked value and receive newly stocked resources for the same mine.
3. **Given** Mine 2+ is depleted and I do not have enough currency, **When** I attempt refresh, **Then** refresh is blocked and no state changes occur.

---

### Edge Cases

- Player has enough currency for a pickaxe upgrade but not for Mine 2+ refresh: each action is independently allowed/blocked by its own cost gate.
- Player switches from a higher-tier pickaxe to a lower-tier one: previously mineable high-threshold ores become blocked until a qualifying pickaxe is equipped again.
- Player attempts to refresh a mine that is not depleted: action is rejected to avoid accidental duplicate purchases.
- Mine contains both currently mineable and non-mineable ores: only eligible ores are extractable; blocked ores remain visible with requirements.
- Player repeatedly refreshes Mine 1: all attempts succeed without cost or cooldown.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST define exactly 15 real-world raw ore types for this feature release.
- **FR-002**: Each ore type MUST include both a required hardness tier and a required density tier.
- **FR-003**: Each pickaxe tier MUST declare a maximum mineable hardness tier and maximum mineable density tier.
- **FR-004**: An ore MUST be mineable only when the equipped pickaxe meets or exceeds both required ore thresholds.
- **FR-005**: Rusty Pickaxe (Tier 1) MUST mine only coal and tin from the defined ore catalog.
- **FR-006**: Blocked mining attempts MUST provide player-facing feedback naming the missing requirement tier(s).
- **FR-007**: Mine 1 MUST contain only ores mapped to pickaxe tiers 1 and 2.
- **FR-008**: Mine 1 refresh MUST be free and unlimited.
- **FR-009**: Starting at Mine 2, mine refresh cost MUST be calculated from 25% to 30% of that mine's total currently defined stocked resource value.
- **FR-010**: Mine 2+ refresh MUST be blocked when player currency is below required refresh cost.
- **FR-011**: A successful refresh MUST restock the same mine level/type (equivalent to buying that same mine again), not reroll into another mine.
- **FR-012**: Economy tuning MUST produce meaningful progression time between pickaxe tiers, rather than immediate unlock from a single short mining cycle.
- **FR-013**: Mine resource composition and pickaxe thresholds MUST be visible before players commit to purchase/refresh decisions.
- **FR-014**: Refresh pricing and mining eligibility outcomes MUST remain deterministic for identical game state inputs.
- **FR-015**: Save/load MUST preserve ore unlock progression, owned pickaxes, equipped pickaxe, mine depletion state, and refresh affordability state.

### Progression Catalog (Normative, balance-tunable)

#### Ore Catalog (15 Real Raw Ores)

| Ore | Hardness Tier | Density Tier | Earliest Intended Pickaxe Tier |
| --- | --- | --- | --- |
| Coal | 1 | 1 | 1 |
| Tin | 1 | 2 | 1 |
| Copper | 2 | 2 | 2 |
| Zinc | 2 | 3 | 2 |
| Iron | 3 | 3 | 3 |
| Nickel | 3 | 4 | 3 |
| Lead | 3 | 4 | 3 |
| Silver | 4 | 4 | 4 |
| Gold | 4 | 5 | 4 |
| Cobalt | 5 | 5 | 5 |
| Platinum | 5 | 6 | 5 |
| Titanium | 6 | 6 | 6 |
| Tungsten | 7 | 7 | 6 |
| Uranium | 7 | 7 | 6 |
| Osmium | 8 | 8 | 7 |

#### Pickaxe Thresholds

| Pickaxe Tier | Pickaxe Name | Max Hardness Tier | Max Density Tier |
| --- | --- | --- | --- |
| 1 | Rusty Pickaxe | 1 | 2 |
| 2 | Bronze Pickaxe | 2 | 3 |
| 3 | Iron Pickaxe | 3 | 4 |
| 4 | Steel Pickaxe | 4 | 5 |
| 5 | Cobalt Pickaxe | 5 | 6 |
| 6 | Titanium Pickaxe | 7 | 7 |
| 7 | Tungsten Pickaxe | 8 | 8 |

#### Mine Tier Resource Constraints & Refresh Rules

| Mine Tier | Allowed Pickaxe Bands | Allowed Ore Threshold Bands | Refresh Rule |
| --- | --- | --- | --- |
| Mine 1 | Tier 1-2 | Hardness 1-2, Density 1-3 | Free, infinite |
| Mine 2 | Tier 2-4 | Hardness 2-4, Density 2-5 | 25-30% of mine value |
| Mine 3 | Tier 3-5 | Hardness 3-5, Density 3-6 | 25-30% of mine value |
| Mine 4+ | Tier 5+ | Hardness 5-8, Density 5-8 | 25-30% of mine value |

#### Balancing Parameters (Defaults, adjustable in tuning passes)

- **BP-001**: Target active playtime to next pickaxe unlock: **12-20 minutes** (Tier 1→2), **18-30 minutes** (Tier 2→3), **25-45 minutes** (Tier 3+).
- **BP-002**: Suggested refresh-rate within allowed range: **Mine 2: 25%**, **Mine 3: 27%**, **Mine 4+: 30%**.
- **BP-003**: A mine's stocked value SHOULD support at least **3-6 minutes** of continuous mining before depletion to make refresh decisions meaningful.
- **BP-004**: Higher-tier ore value growth SHOULD outpace lower-tier ores enough that upgrading pickaxes remains the dominant long-term strategy.

### Key Entities *(include if feature involves data)*

- **Ore Definition**: A mineable resource with real-world identity plus required hardness/density tiers and value profile.
- **Pickaxe Definition**: A tool tier with purchase cost and max hardness/density thresholds.
- **Mine Definition**: A mine tier with allowed resource bands, depletion state, and refresh pricing policy.
- **Refresh Transaction**: A player action that attempts to repurchase current mine stock under cost and affordability rules.
- **Player Progression State**: Player currency, owned/equipped pickaxe, unlocked mines, and current depletion status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In balancing playtests, at least 90% of players unlock Pickaxe Tier 2 within 20 minutes of active play and Tier 3 within 50 minutes.
- **SC-002**: 100% of tested mining attempts enforce hardness/density eligibility correctly (allowed succeeds, blocked fails with requirement feedback).
- **SC-003**: Mine 1 refresh succeeds at zero cost in 100% of repeated test attempts.
- **SC-004**: Mine 2+ refresh cost always falls within the 25-30% rule and 0% of insufficient-funds attempts result in accidental refresh.
- **SC-005**: At least 85% of surveyed players can correctly predict whether a target ore is mineable with their current pickaxe before attempting.
- **SC-006**: At least 85% of players report progression pace to next pickaxe as "fair" or better in tuning sessions.

## Assumptions

- Ore thresholds are gameplay abstractions inspired by real-world hardness/density; exact scientific values are not required if progression remains believable.
- Mine value is already defined by total stock and per-ore values, and this existing valuation model is reused for refresh cost calculations.
- Existing UX surfaces can display ore and pickaxe requirement tiers without introducing a new game mode.
- "Meaningful time" means multiple mining loops and at least one explicit spending decision before each next pickaxe unlock.
- This scope excludes new mine mechanics beyond ore gating, restock pricing, and progression tuning rules described here.
