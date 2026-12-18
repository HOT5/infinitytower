# Feature Specification: Smelting — furnace queue, bars from raw ore

**Feature Branch**: `029-smelting`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "M-012 Smelting / refining recipes — Pure recipe handler; bars > raw ore. Single-metal bars only; alloys come later with the refinery tier (M-024). Smelting beyond raw ore is time-based: a furnace queue whose batches take real time, plus an upgradeable furnace."

## Owner decisions (2026-12-17, carried over from the voided first attempt — still valid)

1. **Time-based furnace queue** — smelting is not instant: batches occupy a furnace queue and take real time to complete. The furnace is upgradeable.
2. **Bars only** — this feature ships single-metal bars (one input ore channel → one bar type). Alloys / multi-material refining come later with the refinery tier (M-024) and are OUT OF SCOPE here.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Smelt raw ore into bars (Priority: P1)

The player owns a furnace with a queue. They select a smelting recipe they can afford (e.g. copper ore → copper bars), queue a batch, and the raw ore is consumed immediately. The batch takes real time to smelt; while it runs, the player sees it progressing in the queue. When it completes, the bars land in the player's inventory. Batches keep progressing while the player is away (idle/offline), and everything queued and finished is waiting on return.

**Why this priority**: The furnace queue turning raw ore into bars is the core of the feature and a viable game increment on its own (with Story 2's selling); everything else hangs on it.

**Independent Test**: With copper ore in stock, queue a copper batch; ore disappears, a running batch with a visible duration appears; after the authored duration passes (simulated or real), copper bars appear in the inventory. Queue a batch, leave, return — the batch is complete and the bars are there.

**Acceptance Scenarios**:

1. **Given** the player holds enough of a recipe's input ore, **When** they queue that batch, **Then** the ore is consumed and a batch with its authored duration appears in the furnace queue.
2. **Given** a queued batch whose duration has elapsed, **When** the game processes time (online or after returning from offline), **Then** the batch is removed from the queue and its bars are added to the bar inventory.
3. **Given** the player lacks the input ore for a recipe, **When** they view that recipe, **Then** it is visibly unavailable and queueing it consumes nothing.
4. **Given** the player queues a batch and closes the game, **When** they return after the duration has passed, **Then** the batch completed offline and the bars are in the inventory — no batch is lost.
5. **Given** the queue is at the furnace's current capacity, **When** the player tries to queue another batch, **Then** it is rejected (nothing consumed) and the reason is visible.

---

### User Story 2 - Bars are worth more than raw ore (Priority: P1)

A completed batch's bars are worth more, when sold, than the raw ore the batch consumed. The player sells bars for credits just like ore, and the premium is visible: smelting is a deliberate upgrade over dumping raw ore on the market. This is the "bars > raw ore" economic loop that gives the furnace a reason to exist.

**Why this priority**: Without a value premium over raw ore, the queue has no incentive to use; this closes the loop and makes Story 1 meaningful.

**Independent Test**: Sell a batch's bars; compare the credits earned against selling the same input ore at market prices — the bars earn strictly more.

**Acceptance Scenarios**:

1. **Given** completed bars in the bar inventory, **When** the player sells them, **Then** credits are gained and the bars are removed.
2. **Given** a recipe and current market prices, **When** comparing selling the batch's bars vs selling its input ore, **Then** the bars' total value is strictly higher (per authored tuning).
3. **Given** zero bars, **When** the player views the sell control for bars, **Then** it is unavailable and nothing is consumed.

---

### User Story 3 - Upgrade the furnace (Priority: P2)

The player spends resources to upgrade the furnace. Each furnace level improves the queue according to authored effects (e.g. more parallel batch slots and/or shorter smelt times — exact effects and costs are tuning decided in the plan). The current level, its effects, and the next upgrade's cost are visible.

**Why this priority**: The upgrade path is the owner-mandated progression hook beyond the queue, but the game is fully playable without it (Stories 1–2 are the MVP).

**Independent Test**: With sufficient resources, upgrade the furnace; the queue's capacity/effect changes as authored; with insufficient resources, nothing is consumed and the upgrade is visibly unavailable.

**Acceptance Scenarios**:

1. **Given** the player can afford the next furnace level, **When** they upgrade, **Then** the level increases and the queue's authored effect for that level applies immediately.
2. **Given** the player cannot afford the upgrade, **When** they view the upgrade option, **Then** it is visibly unavailable and attempting it consumes nothing.
3. **Given** any save, **When** the player inspects the furnace, **Then** the current level and the next level's effects/cost are shown.

---

### Edge Cases

- Queueing a batch consumes the ore at queue time; selling that ore afterwards cannot cancel or corrupt a running batch (the ore is already spent).
- Batch completes exactly while the game is offline for a long stretch: completion is credited in bounded catch-up steps, never by replaying every second.
- A v16 (pre-smelting) save loads: the furnace is seeded at its default level with an empty queue and zero bars; no progress is lost.
- Corrupt or malformed furnace/bar state in a save degrades gracefully (seeded defaults with a warning), never wiping the rest of the save.
- A recipe whose input ore channel does not exist in content is rejected at content load, not at runtime.
- Huge Decimal quantities (late-game bars/ore) round-trip through saves without precision loss.
- Auto miners and the backpack system are untouched by smelting: bars do not occupy the mining backpack, and robots do not smelt.
- The player can hold both ore and bars simultaneously; each is stored, sold, and displayed independently.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST provide a furnace with a batch queue. The player MUST be able to queue a smelting batch when they hold at least the recipe's input ore; queueing MUST consume the input ore at queue time.
- **FR-002**: Each smelting recipe MUST be authored data: an input ore channel, an output bar, output quantity, and a real-time duration. Batches MUST complete deterministically from elapsed game time (time is an engine input), including offline catch-up in bounded steps.
- **FR-003**: A completed batch MUST deliver its bars into a bar inventory that is distinct from the raw-ore inventory; bars MUST NOT occupy the mining backpack capacity.
- **FR-004**: The player MUST be able to sell bars for credits, and the authored value of a batch's bars MUST exceed the authored market value of the same batch's input ore ("bars > raw ore").
- **FR-005**: The furnace MUST be upgradeable through authored levels; each level's queue effects (e.g. parallel slots and/or duration factor) and upgrade cost MUST be authored content, and the current level's effects MUST apply while that level is active.
- **FR-006**: The number of simultaneously queued batches MUST be bounded by the current furnace level's capacity; queueing beyond it MUST be rejected without consuming anything.
- **FR-007**: Smelting recipes MUST be declarative content: adding a new recipe (or a new smeltable ore) MUST be a data entry with zero changes to the engine's queue handler (Constitution II/XI). Per-ore bespoke handler branches are FORBIDDEN.
- **FR-008**: Every recipe MUST be single-metal: exactly one input ore channel producing one bar type. Multi-input / alloy recipes are OUT OF SCOPE (owner decision; deferred to M-024).
- **FR-009**: Save migration from the current version MUST seed furnace level, queue, and bar inventory state for older saves; an older save MUST load without error or progress loss, and corrupt furnace state MUST degrade to defaults rather than wipe the save (Constitution V).
- **FR-010**: Content load-time validation MUST reject: recipes referencing unknown ore or bar channels, non-positive quantities or durations, upgrade costs/effects outside authored bounds, and any alloy-style (multi-input) recipe.
- **FR-011**: All gameplay quantities (ore amounts, bar amounts, durations, prices, upgrade costs) MUST use the project's arbitrary-precision Decimal type (Constitution III); native number is FORBIDDEN for gameplay values.
- **FR-012**: The smelting surface MUST show, for the player: the furnace level and its current effects, every queued batch with its progress toward completion, available recipes with affordability, and the bar inventory with its sell value.
- **FR-013**: Smelting MUST be reachable and usable without combat, accounts, or network; all state is local and serializable (Constitution VII).

### Key Entities

- **Smelting recipe**: authored data — input ore channel, output bar, output quantity, real-time duration. Single-metal only. Validated against known channels at content load.
- **Furnace**: the player's smelting building — current level, per-level queue capacity and effects, authored upgrade ladder (cost + effects per level).
- **Queued batch**: a recipe instance in the queue — input consumed at queue time, progress derived from elapsed game time, completion delivers bars.
- **Bar channel**: a new keyed resource channel (additive per Constitution XI) — bars held in their own inventory, sellable for credits at a premium over the input ore.
- **Furnace upgrade**: a rung of the furnace ladder — cost and the queue effects it grants; applies immediately on purchase.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player holding the input ore can queue a batch within one viewing of the smelting surface, and the batch's bars appear in the inventory exactly after the authored duration of game time — no extra input required.
- **SC-002**: 100% of queued batches complete while the player is away; on return, every finished batch's bars are credited and no batch is lost or duplicated.
- **SC-003**: For every authored recipe, selling the batch's bars earns strictly more credits than selling the same batch's input ore at market prices.
- **SC-004**: 100% of pre-feature (v16) saves load post-migration with the furnace seeded at its default level, an empty queue, zero bars, and zero delta to credits, inventory, veins, tools, and miners.
- **SC-005**: Adding a new smelting recipe requires a content data entry only — zero engine code changes — and the new recipe is immediately queueable.
- **SC-006**: The queue never holds more batches than the current furnace level allows, and an upgrade measurably increases queue capacity or shortens batch time as authored.

## Assumptions

- **Owner decisions carry over** from the voided first attempt (recorded above): time-based furnace queue + upgradeable furnace; single-metal bars only, alloys deferred to the refinery tier (M-024).
- **No fuel mechanic**: batches simply take real time; there is no fuel resource to manage. This keeps the idle loop honest and simple (a fuel system would be a separate spec if ever wanted).
- **Ore is consumed at queue time** (not at completion) — the simplest consistent rule; it also makes "sell the ore you planned to smelt" harmless to running batches.
- **Which ore channels are smeltable, and the exact quantities, durations, prices, and upgrade effects/costs**, are authored tuning decided in the plan/tasks steps, bounded by FR-004 (bars > raw ore) and FR-010 (validation). The starter vein is Copper, so a copper bar recipe is the natural first content.
- **Bars are not yet crafting material**: 028 tool recipes stay raw-ore-based; retargeting them to bars is a later tuning/spec decision, not part of M-012.
- **Selling bars** mirrors the existing ore-selling pattern; the exact surface (market vs direct sell) is a plan decision.
- **Furnace availability**: the furnace is available from the start of the game (the starter Copper vein makes the first recipe meaningful immediately); any unlock gating is tuning.
- Testing runs in CI only; dependencies via npm; no claude-mem capture (retired, constitution v3.0.0 Principle VIII) — durable knowledge lives in the Feature Ledger and this feature's spec/plan/tasks.