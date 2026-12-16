# Feature Specification: Backpack Capacity — Ore Carry Limit, Clamp-to-Headroom & Capacity Upgrades

**Feature Branch**: `HOT5/speckit-backpack-inventory`

**Created**: 2026-12-16

**Status**: Resolved — owner decisions applied (2026-12-16): (1) no per-tap ceiling; (2) mining over a nearly-full backpack deposits **only the remaining headroom — excess is cut** (no vein refund); (3) capacity-only MVP ships. **Revision (PR #30 review, 2026-12-16)**: stop-on-full returns in narrow form — at **zero headroom** the swing/tick is **blocked** (button disabled, vein not spent, RNG not consumed, explicit "backpack full" feedback); the deposit clamp remains for partial headroom.

**Input**: User description: "背包 (backpack) capacity concept — the backpack has an overall size limit that accumulates; while it is full you cannot mine/deposit ore and must free space (sell/discard). The limit grows via an upgrade purchased for in-game currency (Shop/Inventory). No overflow reset. Save migration v11 → v12."

## Context

Today the player's ore inventory (`MineState.inventory`, a `Record<oreId, Decimal>` keyed per `OreType.id`) is **uncapped**. Ore accumulates without bound from both manual swings (`src/state/store.ts::reduceSwing`) and auto miners (`src/engine/autoMiner.ts::tickMiner`). Selling (`018-individual-resource-sell`) is optional — nothing in the loop forces a sell decision.

This spec introduces a **backpack capacity** that bounds how much ore the player can carry at once:

1. The backpack has an overall size. Ore accumulates toward it.
2. When the rolled yield exceeds the free space, only the **remaining headroom is deposited — the excess is cut** (owner decision 2026-12-16). When headroom is **zero**, mining is **blocked** (owner revision, PR #30 review): the swing does not fire, the vein is not decremented, and no RNG is consumed.
3. To keep banking ore you must **free space** by selling ore (`018`'s per-ore sell and sell-all).
4. Capacity is **expanded by an upgrade** purchased with credits (Shop / Inventory), not by discarding ore. There is **no overflow reset** — ore is never silently destroyed.

The cap is a **structural limit on carried volume**, distinct from the rate limiter discussed in the open question below.

### Capacity representation (recommendation, owner may override)

The owner described the limit as "N slots **or** total ore volume". This spec recommends **total ore volume**:

> `used = Σ_c inventory[c]` over all channels, bounded by `capacity`.

Rationale: it is the minimal-diff model — `inventory` is already a keyed `Decimal` map and capacity is one more `Decimal`; it composes with Constitution III (Decimal everywhere) and with per-channel yields from `013`; and it matches the owner's "the limit accumulates" framing. A **slot-count** model (each distinct ore type occupies one slot) is a materially different game rule — it caps *variety* rather than *volume*, and would need slot allocation/eviction machinery. It is recorded as a rejected alternative in `research.md` §R2 and can be swapped in later without touching the migration (the persisted field is a single `Decimal` either way).

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Backpack fills, deposits clamp to headroom, zero headroom blocks (Priority: P1)

The player carries ore until the backpack is full. With partial headroom, swings keep working — the vein is mined and RNG advances — but the **deposit is clamped to the free headroom**; anything beyond capacity is cut. At **zero headroom** mining is **blocked**: the Mine control is disabled with explicit feedback ("Backpack Full — sell ore to free space"), the vein is untouched, and no RNG is spent. The player must sell ore to make room before mining resumes.

**Why this priority**: This is the entire feature. Without the cap there is no backpack, no sell pressure, and no upgrade motivation. Every other story is an add-on to this limit.

**Independent Test**: With a small authored capacity, swing until the backpack reports full, then confirm the Mine control is disabled and that a swing attempt leaves inventory, vein remainder, and RNG counter unchanged. Sell one ore channel and confirm the next swing banks ore again. Fully testable without any upgrade, UI meter, or autominer work.

**Acceptance Scenarios**:

1. **Given** a backpack with capacity `C` and current total `U < C`, **When** the player swings and the rolled yield fits in the remaining headroom, **Then** ore is deposited exactly as today.
2. **Given** the backpack total equals capacity (`U == C`), **When** the player attempts to swing, **Then** the swing is **blocked** (owner revision, PR #30 review): the Mine control is disabled, no deposit occurs, the vein `remaining` is unchanged, and the RNG counter does not advance.
3. **Given** headroom is smaller than the rolled yield (e.g. `U = C - 2`, roll = 5), **When** the player swings, **Then** only 2 ore is deposited and the remaining 3 are **cut** (owner decision: excess is cut, not refunded to the vein; the vein is decremented by the full roll as today).
4. **Given** the backpack is full, **When** the player sells any ore, **Then** capacity headroom increases by the sold amount and the next swing banks ore normally.
5. **Given** the backpack is full, **When** the player reloads the game, **Then** the backpack is still full and deposits are still clamped (the cap is not reset by load).

---

### User Story 2 — Capacity is expanded by a credit upgrade (Priority: P2)

The player purchases a backpack capacity upgrade with credits. The purchase raises the authored capacity, persists, and survives reload. Capacity upgrades follow the same declarative content + geometric cost ladder already used by pickaxe tiers and auto-miner upgrades.

**Why this priority**: The upgrade is the progression sink that makes the cap meaningful — without it the backpack is a permanent wall. It can ship after P1 because a fixed capacity is already a playable (if punishing) game.

**Independent Test**: Purchase a capacity upgrade and confirm capacity rises by the authored delta, credits are deducted, the new capacity persists across a reload, and the purchase is rejected when credits are insufficient. Testable without any UI meter.

**Acceptance Scenarios**:

1. **Given** the player has enough credits, **When** they buy the next capacity upgrade, **Then** credits are deducted and `backpackCapacity` increases by the authored delta.
2. **Given** the player lacks credits, **When** they attempt the purchase, **Then** nothing changes (no partial deduction, no capacity change).
3. **Given** a capacity upgrade has a maximum level, **When** the player reaches it, **Then** the upgrade is shown as maxed and further purchases are rejected.
4. **Given** capacity upgrade costs scale geometrically, **When** the player views level `n+1`, **Then** its cost is higher than level `n` by the authored growth factor.
5. **Given** the player buys a capacity upgrade, **When** they reload, **Then** the increased capacity persists (save schema v12).

---

### User Story 3 — Backpack state is visible and the release valve is obvious (Priority: P3)

The player can see how full the backpack is and what it costs to expand. The UI surfaces fill state (used / capacity) on the Inventory screen and the Mine screen, warns when full, and points at selling as the way to free space. Capacity upgrades are purchasable from Shop and/or Inventory.

**Why this priority**: A cap the player cannot see reads as a bug. But P1/P2 are functionally complete without it, so it is a presentation layer that can land after the engine gate.

**Independent Test**: Fill the backpack and confirm the Inventory screen shows the full state and a "sell to free space" affordance, and that the Mine screen's swing control reflects the blocked state. Testable by inspecting rendered state against a known-full backpack.

**Acceptance Scenarios**:

1. **Given** a backpack at `U / C`, **When** the player opens the Inventory screen, **Then** they see the used vs. capacity figure and a fill indicator.
2. **Given** the backpack is full, **When** the player views the Mine screen, **Then** the full state is communicated and selling is presented as the way to continue.
3. **Given** the backpack is full, **When** the player uses the existing per-ore sell button (`018`) or sell-all, **Then** headroom increases and mining resumes.
4. **Given** a capacity upgrade is affordable, **When** the player views the Shop/Inventory upgrade entry, **Then** they can buy it and see the new capacity.
5. **Given** the backpack is near capacity, **When** a swing would overflow, **Then** the player is not surprised by a silently reduced yield (the clamped amount is legible).

---

### User Story 4 — Auto miners and offline catch-up respect the cap (Priority: P4)

Auto miners (`021`) deposit ore into the same backpack and are subject to the same capacity gate. An auto miner working a shaft does not overflow the backpack; when the backpack is full it stops depositing until the player sells. Offline catch-up is likewise bounded by capacity.

**Why this priority**: Automation is the dominant ore source late-game. If it bypasses the cap the feature is trivially defeated. It is P4 only because manual mining (P1) must be correct first, but it **must** land before the feature is considered shipped.

**Independent Test**: Assign an auto miner to a shaft, fill the backpack by other means, and confirm the miner's ore deposits stop at capacity rather than exceeding it. Repeat with an offline period longer than the catch-up cap.

**Acceptance Scenarios**:

1. **Given** an assigned auto miner and a backpack below capacity, **When** a tick fires, **Then** ore is deposited as today.
2. **Given** the backpack is full, **When** an auto miner tick fires, **Then** no ore is deposited and the vein is not consumed by that swing.
3. **Given** an auto miner with a yield-bonus upgrade, **When** the boosted yield would exceed headroom, **Then** the deposited amount is clamped to headroom (the post-resolver multiplier must not push the total past capacity).
4. **Given** the player is offline long enough to hit the 8-hour catch-up cap, **When** the game loads, **Then** deposited ore is bounded by remaining headroom, not by the raw catch-up formula.
5. **Given** the backpack is full and an auto miner is running, **When** the player sells ore, **Then** the miner resumes depositing on its next tick without reassignment.

---

### User Story 5 — Save v11 → v12 migration and legacy-save compatibility (Priority: P5)

Saves written before this feature load without error and receive the authored starter capacity. Player progress is never lost. Malformed or unknown saves still start fresh rather than throwing at the UI.

**Why this priority**: Constitution V (save compatibility) is mandatory, but the migration is mechanical and lands in the foundational phase rather than as a late story. It is listed last only because it is the least novel work.

**Independent Test**: Load a hand-written v11 fixture without a capacity field and confirm it migrates to v12 with the starter default, retaining inventory, credits, shafts, and owned miners. Also load a v1 save and confirm the existing chain-collapse path still reaches v12.

**Acceptance Scenarios**:

1. **Given** a valid v11 save, **When** it loads, **Then** it migrates to v12 with `backpackCapacity` set to the authored starter default and every other field preserved byte-for-byte.
2. **Given** a v1–v4 save, **When** it loads, **Then** the existing `discardAndSeed` chain still runs and lands on a valid v12 state.
3. **Given** a v12 save whose capacity field is missing or malformed, **When** it loads, **Then** it falls back to the authored starter default with a console warning rather than throwing.
4. **Given** any migrated save, **When** the player exports and re-imports it, **Then** capacity round-trips losslessly.
5. **Given** a future-version save, **When** it loads, **Then** the game starts fresh with a console warning (never a crash).

---

### Edge Cases

- **Headroom is zero.** Mining is blocked (owner revision, PR #30 review): the reducer returns the same state reference — no vein spent, no RNG consumed, `blockProgress` untouched — and the Mine control is disabled with a "sell ore" hint. (Superseded earlier decision: the swing used to resolve and clamp to zero.)
- **A single yield exceeds total capacity.** The whole roll is cut; nothing is deposited. Capacity upgrades must eventually out-grow the top pickaxe's `yieldMax`, or the player can never bank ore again — this is a content-tuning constraint, checked at content load (FR-011).
- **Capacity upgrade purchased while the backpack is over-capacity** (possible only if a future mechanic lowers capacity). Capacity is never reduced by this feature, so this cannot occur; the guard is still written defensively.
- **Sell-all zeroes every channel.** Headroom becomes the full capacity in one action; the next swing banks normally. No special handling.
- **Two auto miners on the same shaft with a nearly-full backpack.** Each swing is resolved sequentially; the first fills the headroom, the second is gated. No locking or batching.
- **Auto-miner yield multiplier applied after resolution.** `tickMiner` multiplies `result.yields[c]` by `effectiveYieldMultiplier` *outside* `resolve()`. A clamp inside the resolver would be defeated by that multiplier — see `contracts/save-migration.md` §5 and `research.md` §R4. This is the single most likely place the feature silently leaks.
- **Offline catch-up.** `offlineCatchUpMiner` uses an average-yield formula and never calls `resolve()`. It must be clamped separately or it bypasses the cap entirely.
- **Legacy save with inventory already above the new starter capacity.** The migration sets the starter default; if the player's existing inventory exceeds it, the backpack loads *over* capacity rather than being truncated (truncating would destroy progress — Constitution V). Deposits clamp to zero headroom until they sell below capacity. This is intentional and must be stated in the UI.
- **Reduced-motion / keyboard users.** The fill indicator is not conveyed by colour alone (Constitution XII; the Charcoal Forge rarity tokens from `022` are the only saturated colour family).

---

## Open Questions *(RESOLVED — owner decision 2026-12-16)*

### ~~[OPEN QUESTION] What unit does the per-action limit bind to?~~ → RESOLVED: no second limit

**Owner decision**: neither Option A nor Option B ships. **No per-tap ceiling exists** — capacity-only MVP. The trade-off analysis below is retained for the record.

#### Option A — Per-tap ceiling

> One player action (one click / one swing on the vein) may extract at most `N` ore, regardless of capacity. The backpack itself is bounded only by its capacity.

| | |
|---|---|
| **Pro** | Directly shapes the *feel* of a click: a Steel pickaxe cannot dump 40 ore in one tap. Keeps early and late game clicks comparable. |
| **Pro** | Trivial to implement inside the existing pipeline — one clamp on the rolled yield, no new state, no clock. |
| **Con** | Redundant with capacity in the early game (rolls are already small), so it only bites late — where it may fight the yield-bonus upgrade from `021`. |
| **Con** | Interacts badly with auto miners, which fire many swings per tick; a per-tap cap multiplies across `MAX_LIVE_SWINGS` and per-tick `swingCount`. |
| **Con** | Adds a tunable the owner must balance against pickaxe `yieldMin/yieldMax` and ore `densityTier`. |

#### Option B — Per-session / per-tick budget

> The limit is measured against a *mining run*: a session of manual mining, or one auto-miner tick cycle. The budget refills per run.

| | |
|---|---|
| **Pro** | Matches idle-game conventions (a "haul" you bank before selling) and gives the sell decision a natural rhythm. |
| **Pro** | Sits naturally with the autominer tick, which already has a per-cycle shape. |
| **Con** | Requires a session/tick boundary that does not exist today — the store has no session concept, and `lastTick`/`lastSwingMs` are the only time anchors. New state, new reset rules. |
| **Con** | Offline behaviour becomes ambiguous: does an 8-hour catch-up earn one budget or many? |
| **Con** | Largest implementation cost of the three options; risks a second, confusing limit on top of capacity. |

#### Recommendation (for the owner, not a decision)

**Resolved**: Option A rejected by the owner (no per-tap ceiling). Option B not chosen. All requirements below are capacity-only; FR-029/FR-030 are marked NOT ADOPTED.

---

## Requirements *(mandatory)*

### Functional Requirements

**Capacity model**

- **FR-001**: System MUST track a single backpack capacity value per player, expressed as the project's arbitrary-precision number type, authored in `src/content/mining.ts` (declarative content, Constitution II).
- **FR-002**: Backpack used-volume MUST be computed as the sum of all ore channels in `MineState.inventory`. Capacity MUST NOT be tracked per channel.
- **FR-003**: System MUST enforce the cap at every ore **deposit** point so that *every* ore-producing path is covered — manual swings and auto-miner swings alike. The resolver is NOT modified (Constitution XI; `resolve(action, site, content, rng)` is signature-locked): enforcement is a single shared pure deposit helper (`depositUpToCapacity`) applied by all deposit callers (store `reduceSwing`, `tickMiner`, `offlineCatchUpMiner`). *(Owner decision 2026-12-16: clamp at deposit, not resolver stages — a resolver stage cannot see backpack state without breaking the locked signature, and `tickMiner`'s post-resolver multiplier would defeat it.)*
- **FR-004**: Swings are blocked at **zero headroom** (owner revision, PR #30 review, 2026-12-16): when used ≥ capacity, `reduceSwing` returns the unchanged state — vein `remaining` is NOT decremented, RNG is NOT consumed, `blockProgress` is untouched — and the Mine control is disabled with a "backpack full — sell ore" hint. With partial headroom the swing resolves exactly as today. *(Supersedes the earlier "NEVER blocked" decision.)*
- **FR-005**: With partial headroom, when the yield to deposit exceeds it, System MUST deposit only the headroom amount. The un-taken remainder is **cut** (owner decision: "excess отрезается") — it is NOT refunded to the vein and NOT carried. The vein is decremented by the full roll, exactly as today.
- **FR-006**: No overflow *reset* exists — inventory is never truncated to zero by this feature. The only inventory loss path is the FR-005 clamp of an over-capacity deposit, which the owner explicitly accepted.

**Upgrades**

- **FR-007**: Player MUST be able to purchase backpack-capacity upgrades with credits, from the Shop and/or Inventory surface.
- **FR-008**: Capacity upgrades MUST be declarative content entries (id, display name, delta, base cost, cost growth, max level) following the existing `AutoMinerUpgradeDef` pattern, not engine special-cases.
- **FR-009**: Upgrade costs MUST scale geometrically per level; costs are paid in credits via the existing Decimal economy.
- **FR-010**: A purchase MUST be rejected (no state change, no partial deduction) when credits are insufficient or the upgrade is at max level.
- **FR-011**: Content load-time validation MUST assert that the top pickaxe tier's `yieldMax` does not exceed the maximum achievable capacity, so the player can never reach an unwinnable full-and-stuck state.

**UI**

- **FR-012**: UI MUST render used vs. capacity and a fill indicator on the Inventory screen, and MUST reflect the blocked state on the Mine screen.
- **FR-013**: UI MUST present selling (`018` per-ore sell and sell-all) as the way to free space when the backpack is full or near-full.
- **FR-014**: UI MUST NOT compute economy or capacity arithmetic itself; it renders state and dispatches intents (existing Architecture Invariant 5).
- **FR-015**: Any change to the visual/interactive surface MUST clear the `/frontend-design` gate before implementation (Constitution XII). The Charcoal Forge token set from `022-itrtg-ui-redesign` is the binding visual system.

**Automation integration (`021`)**

- **FR-016**: Auto-miner swings MUST be subject to the same capacity gate as manual swings.
- **FR-017**: The auto-miner yield-bonus multiplier MUST be applied *before* the capacity clamp, or the clamp MUST be re-applied after it, so a boosted yield can never push total inventory past capacity.
- **FR-018**: Offline catch-up MUST be bounded by remaining headroom. It MUST NOT deposit ore beyond capacity.
- **FR-019**: A full backpack pauses auto-miner swings (owner revision, PR #30 review): a tick at zero headroom mines nothing — veins are NOT consumed and RNG is NOT spent — and the miner auto-resumes on the next tick once the player sells and frees space. Offline catch-up at zero headroom leaves `lastSwingMs` untouched, so the earned backlog is not lost.

**Sell integration (`018`)**

- **FR-020**: Selling ore MUST increase available headroom by exactly the amount sold. No sell path may be blocked by capacity.
- **FR-021**: `sellAll` and `sellOre` MUST remain clock-free and pure; the capacity change is a consequence of the inventory change, not a separate mutation.

**Save / migration**

- **FR-022**: Save schema MUST be bumped from v11 to v12 and `CURRENT_SAVE_VERSION` updated to 12.
- **FR-023**: A forward migration `migrateV11toV12` MUST be registered in the `MIGRATIONS` walker and MUST set `backpackCapacity` to the authored starter default when absent, preserving every other field.
- **FR-024**: `loadGame()` MUST NOT throw to the UI. A missing or malformed capacity field falls back to the authored starter default with a console warning (Constitution V).
- **FR-025**: Migration MUST be forward-only and lossless. Inventory above the new starter capacity is preserved as-is (loading over-capacity), never truncated.
- **FR-026**: Capacity MUST be persisted as a Decimal string so it round-trips losslessly through export/import.

**Determinism / purity**

- **FR-027**: The capacity gate and clamp stages MUST be pure — no `Math.random()`, no `Date.now()`, no module-level mutable state under `src/engine/` (Constitution IV).
- **FR-028**: The same `(action, site, content, rng)` MUST produce byte-identical results including the blocked-swing case.

**Conditional on the open question — NOT ADOPTED**

- **FR-029**: *[NOT ADOPTED — owner rejected Option A]* No per-tap ceiling ships.
- **FR-030**: *[NOT ADOPTED — owner did not choose Option B]* No per-session/per-tick budget ships.

### Key Entities

- **BackpackCapacity**: The player's current carry limit. A single `Decimal` on `MineState`, seeded from authored starter content and raised by purchased upgrades. Persisted in save v12.
- **BackpackUpgrade**: An authored content entry describing one purchasable capacity increase. Attributes: `id`, `displayName`, `capacityDelta`, `baseCost`, `costGrowth`, `maxLevel`.
- **Backpack fill state** *(derived, not persisted)*: `used = Σ inventory[c]`, `headroom = capacity - used`. Computed at render/enforcement time; never stored, so it can never desync from inventory.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a small authored capacity, a player can fill the backpack and observe that a zero-headroom swing is blocked — the Mine control is disabled and, even if a swing is dispatched, inventory, vein remainder, and RNG counter are all unchanged.
- **SC-002**: A partially-filling swing deposits exactly the headroom and the excess is cut; total inventory never exceeds capacity.
- **SC-003**: Selling any ore immediately restores headroom and the next swing extracts normally — no reload, no reassignment, no waiting.
- **SC-004**: A capacity upgrade purchase raises capacity by the authored delta, deducts credits, and survives a full reload.
- **SC-005**: An auto miner with a full backpack mines nothing over a 2-minute observation window (veins and RNG untouched), and resumes within one tick of the player selling.
- **SC-006**: An 8-hour offline period produces deposited ore bounded by headroom, never by the raw catch-up formula.
- **SC-007**: A hand-written v11 fixture without a capacity field loads to a valid v12 state with the starter default and zero field loss.
- **SC-008**: A v1 save still loads via the existing chain-collapse path and lands on valid v12 state.
- **SC-009**: No code path can push total inventory above capacity — verified by a test that hammers swings, ticks, yield bonuses, and offline catch-up against a tiny capacity.
- **SC-010**: Typecheck, lint, and the CI test suite are green; the combat-regex smoke gate still passes (no forbidden words leak into the UI).

---

## Assumptions

- The existing `MineState.inventory` keyed-channel map **is** the backpack; no separate inventory container is introduced.
- Capacity is a **single global** value for the player, not per-shaft and per-mine. (The game currently has one player-side mine state; per-shaft backpacks are out of scope.)
- `018`'s sell paths are the intended release valve and need no new mechanics — only visibility.
- `021`'s auto miners deposit into the same inventory and are therefore in scope for the cap; their yield-bonus multiplier is the known leak point (FR-017).
- Offline catch-up keeps its current O(1) average-yield shape and the 8-hour cap; only an added headroom bound is required.
- Starter capacity is authored content, tuned so the Tier 0 loop (Rusty pickaxe, 1–2 ore/swing) is playable before the first upgrade.
- Tests are **CI-only** per owner policy; no local test runs during this work.
- Current save schema is **v11** (`CURRENT_SAVE_VERSION = 11` in `src/engine/save/schema.ts`); this spec ships as **v12**. Note that `CLAUDE.md` still says v6 and is stale on this point.
- No combat concepts are introduced; the smoke test's combat-regex gate continues to apply.