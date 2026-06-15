# Feature Specification: RPG Tower Progression (Attributes, Combat & Content Restructure)

**Feature Branch**: `003-rpg-tower-progression`

**Created**: 2026-06-15

**Status**: Draft — clarified (economy · cadence · defeat · allocation · navigation); ready for planning

**Input**: User description: "I wanna slightly change the game concept, the idea is still
infinity tower, but the idea is lore that you are a dao/player who wants to climb the tower
and be the owner/ruler of it. The player should have hp/mp/attack/defence based on the
attributes str/agi/int. Start with base stats like 100 hp 10 mp, and str/agi/int that
correspond intelligently based on a good formula. Each level up should increase a stat that
eventually increases the player's main attributes. You start solo on the 0 floor with an
action to punch with bare hands. Each tower level has zones like 1–5, and each zone has
enemies stronger than the previous that drop exp, and the player increases stats by leveling.
The goal for this rework is to figure out a good math system for attributes, using different
examples. Restructure the project codebase to easily create new floors, zones, and enemies —
so a floor can have any number of zones, and a zone can have any number of enemies. Enemy exp
drop is based on the floor, zone, and enemy level."

## Overview

Infinity Tower is reframed from a passive Essence-clicker into a **character-driven tower
climb**. You play a lone **dao** (a cultivator/challenger) whose ambition is to ascend the
endless tower floor by floor and ultimately become its **owner and ruler**. Instead of
clicking to mint a currency, the central act becomes **combat**: you start on **Floor 0** with
nothing but your fists and **punch** your way through escalating enemies. Defeating enemies
grants **experience (XP)** and drops **Spirit Stones** (currency loot); XP raises your **Level**;
each Level makes you stronger by increasing your **primary attributes** (**STR / AGI / INT**),
which in turn drive your **derived combat stats** (**HP / MP / Attack / Defence**).

The heart of this rework is two things:

1. **A coherent, well-documented stat math system** — clear, example-backed formulas that map
   primary attributes to derived stats, define the leveling curve, and define how much XP an
   enemy drops based on its **floor, zone, and enemy level**.
2. **A content structure built for open-ended growth** — the tower is a hierarchy of
   **Floors → Zones → Enemies** with **arbitrary cardinality** (any floor can have any number
   of zones; any zone can have any number of enemies). New floors, zones, and enemies are added
   as **declarative data**, never as bespoke engine code (Constitution Principle II).

This feature preserves the project's architectural invariants: content is data, the engine is
a pure deterministic tick over large-number-safe quantities, the UI only renders state and
dispatches intents, and saves remain versioned with a forward migration so existing players
load without crashing (Constitution Principles II–V).

> **Scope note — this is a concept rework.** It introduces a new core loop (combat-driven
> climbing) and a new player model (attributes, derived stats, level, XP). Defeated enemies drop
> **Spirit Stones** (the renamed Essence currency) as loot; **spending** Spirit Stones (shops,
> generators, skills, goods) is explicitly **out of scope** for this feature and deferred to a
> later spec. The narrative goal ("become the tower's ruler") frames an effectively endless
> progression; no literal "final floor" is required for this feature.

## Clarifications

### Session 2026-06-15

- Q: What happens to the existing Essence currency and passive generator/skill economy under the combat-climb rework? → A: Retain it as combat **loot** — enemies drop the currency, **renamed from "Essence" to "Spirit Stones"** (a lore-fitting cultivation currency). Spirit Stones are earned, tracked, and saved now, but **spending** them (generators, skills, shops, goods) is **out of scope** for this spec and will be specified later; the legacy generators/Essence-skills are parked and retained only as migratable save data.
- Q: What is the combat cadence — active (click-to-punch), idle (auto-resolve), or both — and how does auto-attack fit? → A: **Active click-to-punch is the shipped cadence** for this feature: each Punch is a player-initiated exchange in which a surviving enemy immediately counterattacks. **Idle auto-attack** is the intended next step but is delivered as a **purchasable upgrade** bought with Spirit Stones; since the currency **spend** system is out of scope here (FR-028), auto-attack is **reserved/not shipped in this feature**. The engine MUST be architected so auto-attack can later drive the same deterministic combat resolution.
- Q: When the player is defeated (HP reaches 0), what is the consequence? → A: **No penalty to progression** — the player keeps all Level, attributes, XP, and Spirit Stones and is healed to full HP/MP — **but respawns at the first enemy of the current zone** (enemy index resets to 0; floor and zone are unchanged). Example: defeated on Floor 2 / Zone 5 / enemy 5, the player restarts at Floor 2 / Zone 5 / enemy 1.
- Q: How are attribute points applied on level-up — manual, automatic, or hybrid? → A: **Manual allocation with a one-tap auto/even-split option.** Each level grants **+5 attribute points** the player assigns among STR/AGI/INT to enable distinct builds (Bruiser/Duelist/Adept); a single "auto / even split" control allocates them evenly for players who don't want to choose. Unspent points persist (are saved) until allocated.
- Q: How do grinding and floor ascension navigation work? → A: **Respawn-in-place grinding + player-confirmed ascension + free selection among unlocked zones.** Enemies in the current zone respawn so the player can grind by repeating it; clearing a floor's last zone presents an explicit **"Ascend"** action the player triggers when ready (never auto-forced). The player may **freely select any unlocked zone** (on any unlocked floor) to farm or progress. **Unlocking is sequential**: a **zone** unlocks only once the **previous zone on its floor is cleared**, and a **floor** unlocks only once **all previous floors are cleared** (e.g., Floor 3 is unreachable until Floors 0–2 are fully cleared). The game tracks the set of cleared zones/floors (the unlock frontier) in addition to the current position.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Begin the Climb: Punch Enemies on Floor 0 to Earn XP (Priority: P1) 🎯 MVP

The player starts a new game as a fresh dao standing alone on **Floor 0, Zone 1**, with base
stats (≈100 HP, 10 MP, a starting Attack and Defence) and a single action: **Punch** (bare
hands). A weak enemy faces them. The player punches; their Attack is reduced by the enemy's
Defence into damage; the enemy's HP drops. The surviving enemy strikes back each exchange,
reducing the player's HP. When the enemy's HP reaches 0 it is defeated and **drops XP** (and
Spirit Stones). XP accumulates toward the next level. The next enemy in the zone appears,
slightly stronger.

**Why this priority**: This is the irreducible new core loop — *fight → earn XP → face the next
enemy*. With only this slice the rework is already playable and demonstrates the player model,
the combat/damage math, and the XP reward foundation everything else builds on.

**Independent Test**: Start a fresh game; confirm starting HP/MP/Attack/Defence match the base
formulas; punch the Floor 0 / Zone 1 enemy until defeated; verify damage dealt equals the
damage formula, the enemy's HP reaches 0, the awarded XP equals the enemy-XP formula for that
floor/zone/level, and the player's XP total increases by that amount.

**Acceptance Scenarios**:

1. **Given** a brand-new game, **When** the player views their character, **Then** their
   primary attributes are STR 10 / AGI 10 / INT 10 and their derived stats are HP 100 / MP 10 /
   Attack 20 / Defence 10 (per the Stat Model).
2. **Given** a Floor 0 / Zone 1 enemy with Defence `D`, **When** the player punches with Attack
   `A`, **Then** the enemy takes `max(1, round(A × 100 / (100 + D)))` damage and its HP
   decreases by exactly that amount.
3. **Given** the player punches an enemy that survives the hit, **When** the exchange resolves,
   **Then** the enemy counterattacks exactly once and the player's HP decreases by the Damage
   Model amount (enemy Attack vs. player Defence).
4. **Given** an enemy whose HP reaches 0 from a punch, **When** it is defeated, **Then** it
   awards XP equal to the enemy-XP formula for its floor/zone/level and the player's XP total
   increases by exactly that amount (and the dead enemy does not counterattack).
5. **Given** a defeated enemy, **When** the encounter resolves, **Then** the next enemy in the
   zone is presented and it is at least as strong (HP/Attack) as the one before it.
6. **Given** the player has earned XP and partially fought through a zone, **When** they reload
   the game, **Then** their level, XP, attributes, current floor/zone position, and current
   HP/MP are restored from the local save.
7. **Given** the player is on Floor 2 / Zone 5 / enemy 5 and their HP reaches 0, **When** they
   are defeated, **Then** they keep their Level, attributes, XP, and Spirit Stones, are healed to
   full HP/MP, and resume at Floor 2 / Zone 5 / enemy 1.

---

### User Story 2 - Level Up: Stronger Attributes from a Clear Math System (Priority: P1)

As XP accumulates, the player reaches the XP threshold for the next **Level**. On level-up they
gain **attribute points** that raise their primary attributes (STR / AGI / INT). Because derived
stats are computed from primary attributes, raising attributes immediately raises HP / MP /
Attack / Defence by amounts the player can predict from the documented formulas. The player can
see how a level-up changed each number.

**Why this priority**: This is the explicit goal of the rework — "figure out a good math system
for attributes." It is what makes fighting feel rewarding and gives the player meaningful growth
choices. It depends on US1's XP but is the progression engine that makes the climb worthwhile.

**Independent Test**: Grant enough XP to cross a level threshold; verify the level increments
exactly when cumulative XP meets `XPreq(L)`; verify the attribute-point award; allocate points
and verify each derived stat recomputes exactly per the formulas (e.g., +1 STR ⇒ +10 Max HP and
+2 Attack).

**Acceptance Scenarios**:

1. **Given** the player is Level `L` and earns XP, **When** their XP toward the next level meets
   or exceeds `XPreq(L) = round(100 × L^1.5)`, **Then** their Level increases by 1 and any
   surplus XP carries over toward the following level.
2. **Given** a level-up, **When** it resolves, **Then** the player receives the per-level
   attribute-point award and their Level is reflected everywhere it is shown.
3. **Given** the player allocates 1 point to STR, **When** the allocation applies, **Then**
   Max HP increases by exactly 10 and Attack increases by exactly 2 (per the derived-stat
   formulas), with no change to MP or Defence.
4. **Given** the player allocates 1 point to AGI (resp. INT), **When** it applies, **Then**
   Defence increases by exactly 1 (resp. Max MP increases by exactly 1), with no change to the
   other derived stats.
5. **Given** multiple level-ups, **When** the player inspects their character, **Then** the
   displayed primary attributes equal the starting attributes plus all points awarded and
   allocated, and the derived stats equal the formulas applied to those attributes.

---

### User Story 3 - Climb Floors and Zones with Scaling Enemies & XP (Priority: P2)

The tower is organized as **Floors**, each containing **Zones** (e.g., Zones 1–5), each
containing a sequence of **Enemies**. Enemies later in a zone are stronger than earlier ones;
deeper zones are stronger than shallower ones; higher floors are stronger than lower ones.
**XP rewards scale with depth** (floor, zone, and the enemy's own level). Clearing all enemies
in a zone **unlocks** the next zone; clearing all zones on a floor unlocks the next floor and
lets the player **ascend** when they choose. The player may **revisit any unlocked zone** to
grind, and zones/floors unlock **sequentially** (you cannot reach Floor 3 until Floors 0–2 are
cleared).

**Why this priority**: This delivers the "infinity tower" climb and the depth-based difficulty
and reward curve. It turns the single-fight loop of US1 into a structured journey and is where
the floor/zone/enemy-level XP formula proves out.

**Independent Test**: Place enemies across several floor/zone/level combinations; verify each
enemy's effective HP/Attack/Defence and XP reward match the scaling formulas for its position;
clear a zone and verify advancement to the next zone; clear a floor's last zone and verify
ascension to the next floor.

**Acceptance Scenarios**:

1. **Given** two enemies at the same floor and zone but enemy levels `L` and `L+1`, **When**
   each is defeated, **Then** the level `L+1` enemy awards strictly more XP than the level `L`
   enemy.
2. **Given** the same enemy archetype/level placed in Zone 1 vs Zone 5 of a floor, **When**
   each is defeated, **Then** the Zone 5 placement awards more XP and the Zone 5 enemy has
   higher effective HP/Attack than the Zone 1 placement (per the scaling formulas).
3. **Given** the player defeats the last enemy in a zone, **When** the zone is cleared, **Then**
   the next zone on that floor becomes **unlocked** and selectable.
4. **Given** the player clears the last zone of a floor, **When** the floor is cleared, **Then**
   the next floor becomes **unlocked** and an explicit **"Ascend"** action lets the player move to
   Zone 1 of that floor when they choose (ascension is never auto-forced).
5. **Given** an enemy at Floor `F`, Zone `Z`, level `L`, **When** it is defeated, **Then** its
   XP reward equals `round(5 × (1 + 0.5×F) × (1 + 0.3×(Z−1)) × L)`.
6. **Given** the player has cleared Floor 0 / Zone 1 and stands in Zone 2, **When** they choose to
   re-enter the cleared Zone 1, **Then** Zone 1 is selectable and its enemies respawn so they can
   grind there.
7. **Given** Floors 1 and 2 are not fully cleared, **When** the player attempts to select Floor 3,
   **Then** Floor 3 is **locked** and cannot be entered until Floors 0–2 are cleared.

---

### User Story 4 - Author New Content as Data (Floors, Zones, Enemies) (Priority: P2)

A content author can add a **new floor**, a **new zone** within a floor, or a **new enemy**
within a zone by writing a **declarative data entry** — without modifying the combat engine, the
stat math, or the progression rules. A floor may declare any number of zones; a zone may declare
any number of enemies. Each enemy entry specifies its identity, archetype/base stats, and level;
the engine derives the enemy's effective stats and XP reward from its position and level.

**Why this priority**: This is the "restructure to easily create new floors/zones/enemies"
requirement and the basis of the game's open-ended growth. It is what keeps every future content
addition cheap and safe (Constitution Principle II). It is independently verifiable via content
validation and by the scaling behavior in US3.

**Independent Test**: Add a new floor with a varying number of zones (e.g., one zone, then a
different floor with seven zones) and zones with varying enemy counts; load the game and verify
all entries appear in order, are reachable by climbing, and produce correct effective stats and
XP — with no engine code change required.

**Acceptance Scenarios**:

1. **Given** a new enemy data entry added to an existing zone, **When** the game loads, **Then**
   the enemy appears in that zone in its declared order with effective stats and XP derived from
   its floor/zone/level — and no engine logic was changed to support it.
2. **Given** a floor that declares 1 zone and another that declares 7 zones, **When** the game
   loads, **Then** both floors are valid and fully playable (no fixed "5 zones per floor"
   assumption exists anywhere).
3. **Given** a zone that declares 2 enemies and another that declares 30 enemies, **When** the
   game loads, **Then** both zones are valid and clearable.
4. **Given** content with a duplicate or missing identifier, **When** the content is validated,
   **Then** the problem is reported clearly rather than silently producing a broken climb.

---

### Edge Cases

- **Player defeated (HP reaches 0):** The player keeps **all** progression — Level, attributes,
  XP, and Spirit Stones are unchanged — is **healed to full HP/MP**, and **respawns at the first
  enemy of the current zone** (enemy index → 0; floor and zone unchanged). Example: defeated on
  Floor 2 / Zone 5 / enemy 5 ⇒ restart at Floor 2 / Zone 5 / enemy 1.
- **Insufficient strength to progress:** If the next enemy is too strong, the player must be
  able to **grind XP** by repeating the current zone (enemies respawn) or by selecting any
  earlier **unlocked** zone to re-fight, leveling up before advancing.
- **Locked content selection:** Selecting a zone whose previous zone is not cleared, or a floor
  whose earlier floors are not all cleared, MUST be prevented (the target stays locked) rather
  than entered.
- **Mid-encounter reload:** Reloading during a fight restores current HP/MP and the current
  enemy's remaining HP (or restarts the current encounter) without corrupting progress.
- **Very deep climb:** At high floors/zones/levels, derived stats, enemy stats, and XP can grow
  extremely large; all such quantities MUST remain large-number-safe and never display or
  compute as `Infinity`/`NaN` (Constitution Principle III).
- **Empty/edge content:** A zone with zero enemies, or a floor with zero zones, is treated as an
  authoring error and reported by content validation rather than crashing the climb.
- **Surplus XP on level-up:** A single defeat that grants more XP than needed for the next level
  carries the remainder forward (and may cross multiple levels at once).
- **MP with no consumers yet:** Until skills/abilities exist, MP is tracked and displayed but has
  no spender; it MUST still be derived and saved correctly.

## Requirements *(mandatory)*

### Functional Requirements

**Player model & starting state**

- **FR-001**: The player character MUST have three **primary attributes** — **STR** (Strength),
  **AGI** (Agility), and **INT** (Intelligence) — each starting at **10** for a new game.
- **FR-002**: The player MUST have four **derived combat stats** — **Max HP**, **Max MP**,
  **Attack**, and **Defence** — computed from the primary attributes via the Stat Model
  (FR-010), never stored independently of the attributes.
- **FR-003**: A new game MUST begin at **Level 1**, **Floor 0**, **Zone 1**, with full HP/MP and
  exactly one available action: **Punch** (bare-handed attack).
- **FR-004**: The player MUST start **solo** (no allies/party) for this feature.

**Combat & the Punch action**

- **FR-005**: The player MUST be able to perform a **Punch** against the current enemy, dealing
  damage equal to the Damage Model (FR-013) using the player's Attack and the enemy's Defence.
- **FR-006**: An enemy MUST be **defeated** when its current HP reaches 0 (or below), at which
  point it awards XP per the Enemy XP Model (FR-012), drops **Spirit Stones** per the Loot Model
  (FR-012a), and the next enemy is presented.
- **FR-007**: Combat in this feature is **active**: each **Punch** (FR-005) is a player-initiated
  exchange in which the player damages the enemy and, if the enemy survives, the enemy
  **immediately counterattacks exactly once**, reducing the player's HP via the Damage Model
  (enemy Attack vs. player Defence). A defeated (0-HP) enemy does **not** counterattack. **Idle
  auto-attack** (combat auto-resolving on the deterministic tick without clicks) is **reserved as
  a future purchasable upgrade** bought with Spirit Stones; because the currency **spend** system
  is out of scope this feature (FR-028), auto-attack is **not shipped here**. The combat engine
  MUST be architected so a future auto-attack can drive the **same** deterministic combat
  resolution without re-deriving the math.
- **FR-008**: The player's current HP MUST never drop below 0 and Max HP MUST never be exceeded;
  current MP MUST stay within `[0, Max MP]`.
- **FR-008a**: When the player's HP reaches 0 they are **defeated**. On defeat the player MUST
  retain **all** progression — Level, primary attributes, accumulated XP, and Spirit Stones are
  **unchanged** — MUST be **restored to full HP/MP**, and MUST **respawn at the first enemy
  (index 0) of the current zone**, with the current floor and zone unchanged. (Example: defeated
  at Floor 2 / Zone 5 / enemy 5 ⇒ resume at Floor 2 / Zone 5 / enemy 1.) Any in-zone progress
  toward clearing that zone is reset for the current attempt.

**Leveling & growth**

- **FR-009**: Defeating enemies MUST accumulate **XP**; when cumulative XP reaches the level
  threshold `XPreq(L)` (FR-011), the player's **Level** MUST increase by 1, carrying any surplus
  XP toward the next level (a single award MAY cross multiple levels).
- **FR-009a**: Each **level-up** MUST grant the player **+5 attribute points**. The player MUST be
  able to **manually allocate** points among STR/AGI/INT, and MUST also have a one-tap **"auto /
  even split"** control that distributes the available points evenly across the three attributes.
  **Unspent** points MUST persist (and be saved) until allocated. Allocating a point to a primary
  attribute MUST immediately and deterministically recompute the affected derived stats (FR-010).
- **FR-009b**: The player MUST be able to see, for the current state, their Level, current/Max
  HP and MP, Attack, Defence, each primary attribute, current XP, and XP required for the next
  level.

**Stat math system (the core deliverable)**

- **FR-010**: Derived stats MUST be computed from primary attributes by these formulas:
  - **Max HP = STR × 10**
  - **Max MP = INT × 1**
  - **Attack = STR × 2**
  - **Defence = AGI × 1**
  
  (At the starting spread 10/10/10 this yields HP 100 / MP 10 / Attack 20 / Defence 10,
  satisfying the "≈100 HP, 10 MP" baseline.)
- **FR-011**: The XP required to advance **from Level `L` to `L+1`** MUST be
  **`XPreq(L) = round(100 × L^1.5)`**.
- **FR-012**: The XP awarded for defeating an enemy MUST be
  **`enemyXP = round(5 × (1 + 0.5 × F) × (1 + 0.3 × (Z − 1)) × L)`**, where `F` is the 0-based
  floor index, `Z` is the 1-based zone index within the floor, and `L` is the enemy's own level.
- **FR-012a**: Defeating an enemy MUST drop **Spirit Stones** (the renamed currency) equal to
  **`stones = round(2 × (1 + 0.5 × F) × (1 + 0.3 × (Z − 1)) × L)`**, accumulated into the player's
  Spirit Stones balance. Spirit Stones are **earned and tracked only** in this feature; no spender
  ships (mirrors MP) — spending is deferred (FR-028).
- **FR-013**: Combat damage for a single hit MUST be
  **`damage = max(1, round(Attacker.Attack × 100 / (100 + Defender.Defence)))`** — percentage
  mitigation with diminishing returns, never below 1.
- **FR-014**: Enemy **effective stats** MUST scale with depth and level from each enemy's base
  archetype values via these formulas (base values are tunable balancing data):
  - **Enemy Max HP = round(20 × (1 + 0.5 × F) × (1 + 0.4 × (Z − 1)) × L)**
  - **Enemy Attack = round(4 × (1 + 0.4 × F) × (1 + 0.25 × (Z − 1)) × L)**
  - **Enemy Defence = round(2 × (1 + 0.3 × F) × (1 + 0.2 × (Z − 1)) × L)**
- **FR-015**: All balancing constants in FR-010 through FR-014 (per-attribute coefficients,
  bases, growth factors, the XP exponent) MUST live as **declarative tuning data**, changeable
  without rewriting the engine (Constitution Principle II).

**Content structure: Floors → Zones → Enemies**

- **FR-016**: The tower MUST be modeled as an **ordered list of Floors** (index 0, 1, 2, …), with
  **Floor 0** as the starting floor.
- **FR-017**: A Floor MUST contain an **ordered list of Zones** of **arbitrary length** — any
  floor may have any number of zones (1, 5, 12, …); no fixed "zones per floor" may be assumed.
- **FR-018**: A Zone MUST contain an **ordered list of Enemies** of **arbitrary length** — any
  zone may have any number of enemies; enemies appear in declared order and are intended to grow
  stronger through the zone.
- **FR-019**: Every Floor, Zone, and Enemy MUST be expressible as a **declarative data entry**;
  adding new content MUST require **no changes to the combat engine, stat math, or progression
  rules** (Constitution Principle II).
- **FR-020**: Each Enemy data entry MUST carry a **stable identifier**, a display name, an
  archetype/base-stat reference, and a **level**; the engine derives effective stats (FR-014) and
  XP (FR-012) from the enemy's position (floor/zone) and level.
- **FR-021**: Content MUST be **validated on load**; duplicate/missing identifiers, empty zones,
  or empty floors MUST be reported as authoring errors rather than producing a silently broken
  climb.

**Progression rules**

- **FR-022**: Defeating the current enemy MUST advance the player to the **next enemy** in the
  current zone.
- **FR-023**: Defeating the **last enemy in a zone** MUST mark that zone **cleared** and
  **unlock** the next zone on the same floor; the player MAY then proceed to that next zone.
- **FR-024**: Clearing the **last zone of a floor** MUST mark the floor **cleared** and **unlock**
  the next floor; the player MUST **ascend via an explicit action** (ascension is player-confirmed,
  never automatic) to begin at Zone 1 of the next floor.
- **FR-024a**: Unlocking MUST be **sequential**: a zone is selectable only if it is the floor's
  first zone or its immediately-previous zone is cleared; a floor is selectable only if **all**
  lower-indexed floors are cleared. (Example: Floor 3 is locked until Floors 0, 1, and 2 are all
  cleared.)
- **FR-024b**: The player MUST be able to **freely select and enter any unlocked zone** (on any
  unlocked floor) to farm or progress; entering a zone sets it as the current position at its
  first enemy.
- **FR-025**: The player MUST be able to **grind XP** when under-leveled — enemies in a zone
  **respawn** so the current (or any earlier unlocked) zone can be repeated — so the climb is
  never hard-blocked by a strength wall.

**Persistence**

- **FR-026**: The save schema MUST **bump its version** and ship a **forward migration** so that
  saves created before this rework load without crashing and without losing the player's prior
  progress data (Constitution Principle V). The migration MUST map the prior `essence` balance to
  the new **Spirit Stones** balance (rename), preserving the value.
- **FR-027**: The saved player state MUST include at least: schema version, Level, XP-toward-next,
  primary attributes (and any unspent attribute points), current HP/MP, **Spirit Stones balance**,
  the **cleared-zones/floors set (unlock frontier)**, and current position (floor index, zone
  index, enemy index). Reloading MUST restore all of these, including which zones/floors are
  unlocked.

**Currency & the existing economy**

- **FR-028**: The existing **Essence** currency MUST be **renamed to "Spirit Stones"** and
  repurposed as **combat loot** dropped by defeated enemies (FR-012a). Spirit Stones are tracked,
  accumulated, and displayed, but **MUST NOT be spendable in this feature**: the passive
  Tower-Floor generators and Essence-bought skills are **parked** (removed from active play and
  retained only as migratable save data), and the **spend side** (shops, goods, generators,
  skills) is **explicitly out of scope**, to be defined in a later spec. The migration (FR-026)
  MUST carry any prior Essence balance forward as the player's starting Spirit Stones balance.

### Stat & Progression Model (worked examples)

> These examples illustrate the formulas in FR-010 through FR-014 and are the "use different
> examples" deliverable. All numbers are computed from the formulas above.

**A. Derived stats from different attribute builds** (FR-010)

| Build (flavor) | STR | AGI | INT | Max HP (STR×10) | Attack (STR×2) | Defence (AGI×1) | Max MP (INT×1) |
|----------------|----:|----:|----:|----------------:|---------------:|----------------:|---------------:|
| Starter (balanced) | 10 | 10 | 10 | 100 | 20 | 10 | 10 |
| Bruiser (STR)      | 20 |  8 |  6 | 200 | 40 |  8 |  6 |
| Duelist (AGI)      | 10 | 22 |  6 | 100 | 20 | 22 |  6 |
| Adept (INT)        |  8 |  8 | 22 |  80 | 16 |  8 | 22 |
| Warden (STR+AGI)   | 16 | 16 |  6 | 160 | 32 | 16 |  6 |

*Reading it:* STR is survivability + offense (10 HP and 2 Attack per point), AGI is mitigation
(1 Defence per point; reserved later for evasion/speed), INT is the mana pool (1 MP per point;
reserved later for magic/abilities).

**B. Leveling curve** `XPreq(L) = round(100 × L^1.5)` (FR-011)

| Level transition | XP needed | Running total |
|------------------|----------:|--------------:|
| 1 → 2 | 100 | 100 |
| 2 → 3 | 283 | 383 |
| 3 → 4 | 520 | 903 |
| 4 → 5 | 800 | 1,703 |
| 5 → 6 | 1,118 | 2,821 |
| 10 → 11 | 3,162 | — |
| 20 → 21 | 8,944 | — |
| 50 → 51 | 35,355 | — |

**C. Enemy XP reward** `enemyXP = round(5 × (1 + 0.5F) × (1 + 0.3(Z−1)) × L)` (FR-012) and
**Spirit Stones drop** `stones = round(2 × (1 + 0.5F) × (1 + 0.3(Z−1)) × L)` (FR-012a)

| Floor F | Zone Z | Enemy Lvl L | XP reward | Spirit Stones |
|--------:|-------:|------------:|----------:|--------------:|
| 0 | 1 | 1 | 5 | 2 |
| 0 | 3 | 2 | 16 | 6 |
| 0 | 5 | 3 | 33 | 13 |
| 1 | 1 | 4 | 30 | 12 |
| 2 | 4 | 8 | 152 | 61 |
| 5 | 5 | 15 | 578 | 231 |

**D. Damage** `damage = max(1, round(ATK × 100 / (100 + DEF)))` (FR-013)

| Attacker ATK | Defender DEF | Damage | Effective mitigation |
|-------------:|-------------:|-------:|---------------------:|
| 20 | 2 | 20 | ~2% |
| 20 | 10 | 18 | ~9% |
| 20 | 50 | 13 | ~33% |
| 20 | 100 | 10 | 50% |
| 20 | 300 | 5 | 75% |

**E. Enemy effective stats** at a few positions (FR-014); pairs with the starter player (ATK 20 /
DEF 10):

| Floor | Zone | Enemy Lvl | Enemy HP | Enemy ATK | Enemy DEF | Player hits to kill | Dmg taken/hit |
|------:|-----:|----------:|---------:|----------:|----------:|--------------------:|--------------:|
| 0 | 1 | 1 | 20 | 4 | 2 | 1 | ~4 |
| 0 | 5 | 3 | 156 | 24 | 11 | 9 | ~22 |
| 1 | 1 | 4 | 120 | 22 | 10 | 7 | ~20 |

*Reading it:* the Floor 0 / Zone 1 enemy is a one-punch warm-up; by Zone 5 the same player needs
several punches and takes real damage — establishing the "each enemy stronger than the previous"
feel and the need to level up.

### Key Entities

- **Player (Dao)**: The single playable character climbing the tower. Holds Level, current XP and
  XP-to-next, primary attributes (STR/AGI/INT) plus any unspent attribute points, current HP/MP,
  Spirit Stones balance, the set of cleared/unlocked zones and floors (the unlock frontier), and
  current position (floor/zone/enemy index). Derived stats are computed, not stored.
- **Primary Attributes**: STR, AGI, INT — the only directly-leveled numbers; the single source of
  truth for derived stats.
- **Derived Stats**: Max HP, Max MP, Attack, Defence — pure functions of the primary attributes.
- **Level & XP**: Level is the growth counter; XP is the resource that buys levels via `XPreq(L)`.
- **Spirit Stones (Currency)**: The renamed Essence currency, dropped by defeated enemies and
  accumulated on the player. Earned, tracked, and saved in this feature; spending is out of scope
  (a later spec).
- **Action (Punch)**: The starting bare-handed attack; the extensible notion of "things the player
  can do in combat" (future actions/skills attach here).
- **Tower**: The ordered collection of Floors (Floor 0 = start).
- **Floor**: A position in the tower containing an ordered, arbitrary-length list of Zones.
- **Zone**: A segment of a floor containing an ordered, arbitrary-length list of Enemies.
- **Enemy**: A combatant with identity, archetype/base stats, and a level; its effective stats,
  XP reward, and Spirit Stones drop are derived from its floor/zone/level.
- **Encounter**: The active fight between the player and the current enemy (tracks remaining HP on
  both sides).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new player can start, throw their first punch, defeat the Floor 0 / Zone 1 enemy,
  and see XP awarded within **15 seconds** of opening the game, with **zero prior instruction**.
- **SC-002**: Every derived stat, level threshold, enemy stat, XP reward, and damage value shown
  in the game **matches its documented formula exactly** for at least **20 sampled
  attribute/floor/zone/level combinations** (verified by tests).
- **SC-003**: A content author can add a **new floor, a new zone, and a new enemy** purely by
  editing content data — with **no changes to engine, stat-math, or progression code** — and the
  additions appear and play correctly on next load.
- **SC-004**: Floors with **different zone counts** and zones with **different enemy counts** all
  load and play correctly, demonstrating **no hard-coded cardinality** anywhere.
- **SC-005**: A save created before this rework **loads without crashing** and with **no loss of
  prior progress data** after migration (including the prior Essence balance carried forward as
  Spirit Stones); a save created after the rework round-trips (save → reload) with **identical**
  Level, XP, attributes, HP/MP, Spirit Stones balance, and position.
- **SC-006**: At deep positions (high floor/zone/level), all stats, XP, and damage remain
  **finite and correctly formatted** (never `Infinity`/`NaN`) for values well beyond `1e15`.
- **SC-007**: An under-leveled player who cannot beat the next enemy can **grind earlier/repeatable
  enemies to gain a level and then proceed** — i.e., progress is never permanently hard-blocked.
- **SC-008**: Zone/floor **unlocking is sequential and enforced**: every unlocked zone is either a
  floor's first zone or has its previous zone cleared, every unlocked floor has all lower floors
  cleared, and the player can **freely select any unlocked zone** to grind — verified across at
  least 3 floor/zone arrangements with a locked-target attempt that is correctly refused.

## Assumptions

- **Starting attributes are 10/10/10**, chosen so the FR-010 formulas yield the requested
  baseline of ~100 HP and 10 MP with clean, teachable coefficients (10 HP & 2 Attack per STR,
  1 Defence per AGI, 1 MP per INT).
- **Attribute allocation**: each level grants **+5 attribute points** the player **manually**
  allocates among STR/AGI/INT (enabling distinct builds), with a one-tap **"auto / even split"**
  option for players who don't want to micro-manage. Unspent points persist across sessions until
  allocated.
- **Balancing constants are tuning data**, not fixed law: the coefficients/bases/growth factors in
  FR-010–FR-014 are starting values expected to be re-tuned during playtest; their *shape* (which
  attribute drives which stat, multiplicative depth scaling, diminishing-returns mitigation) is
  the spec, the exact numbers are adjustable.
- **MP currently has no consumer**: INT/MP are tracked, derived, and saved now to support future
  abilities/skills; no MP-spending action ships in this feature.
- **Combat is active this feature; auto-attack is deferred**: the shipped cadence is click-to-Punch
  with an immediate enemy counterattack per surviving exchange. **Idle auto-attack** (combat
  resolving on the tick without clicks) is planned as a **purchasable upgrade** bought with Spirit
  Stones and ships only once the currency **spend** system exists (out of scope here, FR-028). The
  engine is architected so auto-attack later reuses the same deterministic combat resolution.
- **Spirit Stones (renamed Essence)**: enemies drop Spirit Stones as loot, tracked and saved like
  any currency, but with **no spender in this feature** (mirrors MP). The legacy passive
  generators and Essence-skills are parked; the spend economy (shops/goods/upgrades) is a future
  spec. "Spirit Stones" is chosen to fit the dao/cultivation lore and to read naturally as money
  for goods later; the name is provisional and may be re-tuned like other content.
- **Enemies are repeatable for grinding** so the idle/RPG loop allows leveling before advancing
  (supports SC-007); the precise respawn/farming presentation is an implementation detail.
- **Large-number safety**: all unbounded gameplay quantities use the project's arbitrary-precision
  number type per Constitution Principle III; only UI display is formatted to native numbers.
- **The narrative goal** ("become the tower's owner/ruler") is framing for an effectively endless
  climb; this feature does not require a literal final floor or a win condition.
- **Constitution alignment**: this rework changes the game's *theme and core loop* but keeps all
  architectural principles (data-driven content, pure deterministic tick, large-number safety,
  versioned/migratable saves, UI-renders-only). The constitution's Purpose/Vision text still
  centers on Essence; reconciling that narrative is out of scope here and may warrant a future
  constitution amendment.
