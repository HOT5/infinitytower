# Feature Specification: Tier-Grouped Shafts + Mining Experience

**Feature Branch**: `036-tier-shafts-mining-exp`

**Created**: 2026-12-19

**Status**: Draft

**Base commit**: `fbb31dc` (origin/main — whole stack merged through PR #49)

**Input**: Owner-approved design (coordinator brainstorming, 2026-12-19): collapse the 17 GTNH single-vein shafts (026 model: one shaft = one vein) into fewer shafts grouped by pickaxe tier, where a shaft's refresh/resurvey draws a RANDOM vein from its tier's pool through the existing weighted draw; re-author spawn weights per tier so rarer veins inside a tier are harder to roll; shaft unlocks stay credits-based. Add mining experience: XP per ore unit extracted by PLAYER swings only (auto-miners earn no XP), level curve = the RuneScape formula (owner-approved "initially"), levels FEEDBACK-ONLY (level + XP bar on the mine screen, level-up toast, NO gameplay effects — bonuses/unlocks deferred to a later feature by the owner). Persist xp only; level is derived from xp (repo convention: derived values are never persisted — precedent: backpack level, 023). Save schema + migration needed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tier-grouped shafts with random vein draws (Priority: P1)

The player sees a short shaft list grouped by pickaxe tier instead of 17 single-vein shafts. Opening a shaft and running Resurvey (or letting it refresh) draws a random ore body from that tier's pool, so the same shaft can yield different ore mixes run to run — rarer bodies inside the tier are harder to roll. Shaft unlocks stay credits-based.

**Why this priority**: This is the owner-approved content reshape; the mine screen's shaft selector and the whole refresh/resurvey flow depend on it. It is independently shippable: the mining loop plays unchanged with fewer, pooled shafts.

**Independent Test**: Fully testable by unlocking each consolidated shaft, running repeated resurveys, and checking (a) drawn bodies come only from the shaft's tier pool, (b) rarer bodies appear less often than common ones, (c) unlock rules behave as authored.

**Acceptance Scenarios**:

1. **Given** a fresh player with only the starter shaft unlocked, **When** they run Resurvey repeatedly, **Then** every drawn body belongs to the starter tier's vein pool and the composition varies between draws.
2. **Given** the tier-2 shaft unlocked, **When** the player refreshes/resurveys many times, **Then** the deep-pool veins roll visibly less often than the bulk veins, per the authored spawn weights.
3. **Given** a locked shaft, **When** the player has not met its unlock rule, **Then** it stays locked and cannot be mined, exactly as before.
4. **Given** an old save (pre-036) with unlocked shaft ids, **When** the save loads, **Then** it migrates without error and the player keeps their progress on the consolidated shaft(s).

---

### User Story 2 - Mining level and XP feedback (Priority: P2)

Every time the PLAYER's swing extracts ore, they earn mining XP proportional to the ore units extracted. The mine screen shows the current mining level and an XP bar toward the next level; crossing a level boundary shows a level-up toast. Levels are pure feedback — they change nothing about mining speed, yields, prices, or unlocks.

**Why this priority**: Additive feedback layer on top of the existing extraction loop; independently shippable and valuable on its own (long-term progression feel), but the game is fully playable without it.

**Independent Test**: Testable by swinging at a vein and checking the XP counter/level math against the curve, by running an auto-miner and verifying zero XP, and by reloading a save and verifying XP persisted while level stayed derived.

**Acceptance Scenarios**:

1. **Given** mining level 1, **When** the player extracts N ore units with their own swing, **Then** their XP increases by the authored XP-per-unit scale × N and the bar reflects progress toward the next level.
2. **Given** an auto-miner extracting ore (online or via offline catch-up), **When** the extraction resolves, **Then** the player's XP does not change.
3. **Given** XP crossing a level boundary, **When** the extraction resolves, **Then** the level display updates and a level-up toast appears once for that gain.
4. **Given** a save with mining XP, **When** it is loaded, **Then** the level shown equals the level derived from the stored XP via the curve (level is never persisted).

---

### Edge Cases

- A player gains more than one level from a single extraction (large yield + research bonus): the level display jumps to the new level; level-up feedback fires once per gain, not once per level crossed. *(Exact toast behavior for multi-level gains is a plan-step detail.)*
- XP beyond level 99: display caps at 99 (RuneScape convention); XP keeps accumulating so a later feature can use virtual levels. *(Assumption — see below.)*
- Old save whose unlocked/active shaft ids no longer exist after consolidation: migration maps them onto the consolidated shaft covering that tier; if the mapping is ambiguous the starter-tier rules degrade gracefully (never crash, never lose credits/inventory — Constitution V).
- Auto-miner offline catch-up extractions: never award XP (player swings only).
- Sporadic/in-between materials that the player's equipped pickaxe cannot mine (hardness above the tool): unchanged 026/028 behavior — no XP for units not extracted.
- Ore bodies pooled into one shaft keep their 026 material bands and rare frequencies: pooling changes WHICH body is drawn, not what a drawn body contains.

## Requirements *(mandatory)*

### Functional Requirements

**Shaft consolidation**

- **FR-001**: The content MUST collapse the 17 single-vein shafts into shafts grouped by pickaxe tier, per the tier mapping table below. The engine draw path (weighted vein selection on refresh/resurvey, deposit rolling, expected-value stock quotes, robot fill rates) is unchanged — only the authored content is reshaped.
- **FR-002**: Each consolidated shaft MUST host its tier's full vein pool; every fresh deposit (initial seeding, auto-regen, paid resurvey) draws ONE body from the pool by spawn weight through the existing seeded draw.
- **FR-003**: Spawn weights MUST be re-authored per tier so that rarer/deeper veins inside a tier roll less often than bulk veins. Exact weight values are a plan-step tuning decision.
- **FR-004**: Vein material compositions (slots, bands, rare frequencies) from the 026 rework MUST be preserved unchanged — pooling only changes which body is drawn.
- **FR-005**: The consolidated ladder is exactly THREE shafts, one per tier group, unlocks credits-based (owner decision, Item 46, 2026-12-19): the tier-1 shaft is the free starter shaft (no unlock rule — remains `tuning.starterMineId`); the tier-2 shaft unlocks at 75 credits earned (its group's first existing threshold); the tier-5 shaft unlocks at 2500 credits earned (Gold's existing threshold — Redstone's diamond-pickaxe gate folds into it; mining gold/redstone still requires a hardness-6 tool, so extraction feasibility is unchanged).
- **FR-006**: All 49 ore channels MUST remain present in the content and reachable in principle: tier-3 ores (Vanadium Magnetite, Ruby) stay available as sporadic/in-between materials inside the tier-2 and tier-5 pools exactly as in 026.
- **FR-007**: Content validation MUST keep passing after the reshape — every invariant of `contracts/mining-content.md` §8 (including "exactly 49 ore channels" and per-vein material invariants) stays enforced at load.
- **FR-008**: Saves written before this feature MUST migrate forward: shaft ids/unlocks/active selection map onto the consolidated shafts, credits, inventory, pickaxes, miners, furnace and research state are preserved, and mining XP initializes to zero. No crash, no silent progress loss (Constitution V).

**Mining experience**

- **FR-009**: The system MUST award mining XP for ore units extracted by PLAYER swings only. Auto-miner extractions (online ticks and offline catch-up) award zero XP.
- **FR-010**: The level curve MUST be the RuneScape formula: XP needed to reach level L = floor((1/4) × Σ_{l=1..L-1} floor(l + 300 × 2^(l/7))). Verified checkpoints: level 2 = 83 XP; cumulative level 99 = 13,034,431 XP. The XP-per-ore-unit scale factor is a plan-step tuning decision; pacing assumptions are recorded in Assumptions below.
- **FR-011**: The mine screen MUST display the player's mining level and an XP bar toward the next level, and MUST show a level-up toast when XP crosses a level boundary.
- **FR-012**: Levels MUST be feedback-only: no bonus, unlock, price, yield, or speed effect anywhere in this feature (owner defers gameplay effects to a later feature).
- **FR-013**: The save MUST persist total mining XP only; the level is derived from XP via the curve at display time and is never persisted (repo convention — precedent: backpack level, 023). The save schema version bumps with a forward migration defaulting XP to 0 for older saves.
- **FR-014**: XP accrues on the Decimal-based quantities already used by the extraction pipeline (ore units actually extracted, after research/extraction bonuses and tool effects); XP math itself uses the project's bounded-number conventions per Constitution III/IV (deterministic, no wall-clock or hidden entropy).

### Tier mapping table (settled — grouping key: the vein's headline/rarest ore `earliestPickaxeTier`)

| Tier group (pickaxe) | Veins pooled (headline tier) | Notes |
|---|---|---|
| Tier 1 (Wooden) | Copper, Lignite Coal, Coal, Copper-Tin (4) | Free starter shaft (no unlock rule); absorbs the former 10/25/50 cr shafts |
| Tier 2 (Iron) | Magnetite, Iron, Europa, Mineral Sand, Garnet Tin, Kaolinite Zeolite, Salts, Soapstone, Oil Sand, Dolomite, Mica (11) | Unlocks at 75 cr earned; absorbs the former 100–1800 cr shafts; Vanadium Magnetite stays sporadic (Magnetite body) |
| Tier 5 (Diamond) | Gold, Redstone (2) | Unlocks at 2500 cr earned; absorbs the former Redstone diamond-pickaxe gate; Ruby stays in-between (Redstone body) |
| Tier 3 | — none — | No headline tier-3 veins: tier-3 ores exist only as sporadic/in-between materials inside tier-2/tier-5 pools |
| Tier 4 | — none — | No ore has `earliestPickaxeTier` 4 |

Settled per the handoff brief: shafts exist ONLY for tiers that have headline veins (1, 2, 5); tiers 3–4 get no shaft, and tier-3 ore reachability is unchanged (FR-006). Decided ladder (owner, Item 46, 2026-12-19): one shaft per tier — 3 shafts total; unlocks free / 75 cr / 2500 cr (FR-005). The former 15-step credit ladder collapses into these 3 steps; vein rarity ordering inside a tier moves entirely into the re-authored spawn weights (FR-003).

### Key Entities

- **Tier pool**: the set of GTNH veins whose headline ore tier equals a pickaxe tier; the draw source for that tier's shaft(s).
- **Consolidated shaft**: a mine (selector entry, unlock rule, tier band, refresh policy) hosting one tier pool.
- **Mining XP**: persisted, unbounded gameplay quantity (Decimal) — total ore-unit XP earned by player swings.
- **Mining level**: derived, feedback-only value computed from XP via the RuneScape curve; never persisted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the reshape, the shaft selector shows exactly 3 shafts (tier-1 free starter, tier-2 at 75 cr earned, tier-5 at 2500 cr earned), and each unlock behaves exactly as authored — locked before the threshold, unlocked after, never re-locked.
- **SC-002**: Across repeated resurveys of one shaft, drawn bodies come only from that shaft's tier pool, and the observed frequency of each deeper/rarer body stays below that of bulk bodies, consistent with the authored spawn weights.
- **SC-003**: XP awarded per player extraction equals the authored scale × ore units extracted; auto-miner extractions (including offline catch-up) award exactly 0 XP.
- **SC-004**: Level/XP display matches the curve at published checkpoints (level 2 at 83 XP; level 99 cumulative at 13,034,431 XP), and the displayed level always equals the level derived from stored XP.
- **SC-005**: Loading a pre-036 save (v18 or older) succeeds without error; credits, inventory, owned pickaxes/miners, furnace and research state are preserved; unlocked shafts map onto consolidated shafts; mining XP starts at 0.
- **SC-006**: With levels at any value, extraction yields, prices, unlock rules, and research effects are bit-identical to pre-036 behavior for the same state and seed (levels change no gameplay number).

## Assumptions

- Grouping key = the vein's headline/rarest ore `earliestPickaxeTier`; shafts exist only for tiers with headline veins (1, 2, 5) — settled in this spec per the handoff brief.
- XP-per-ore-unit scale and per-tier spawn weights are tuning constants decided at the PLAN step; pacing assumption: with scale 1 XP/unit, a level-2 milestone (83 XP) lands after roughly one starter vein's worth of player swings — flagged for plan-step verification.
- Display level caps at 99 (RuneScape convention); XP accumulates beyond (virtual-level headroom for a future gameplay-effects feature).
- Vein material bands and rare frequencies are preserved from 026 unchanged; only pooling, spawn weights, and shaft structure change.
- The existing engine paths (`selectVein`, `rollDeposit`, `expectedDeposit`, resolver stages, economy/auto-miner consumers of expected deposits) stay as they are; this feature reshapes content and adds a feedback layer, not new engine mechanics.
- Tests run in CI only (owner policy); the spec's acceptance scenarios map to unit tests in the plan/tasks steps.