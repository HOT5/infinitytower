# Feature Specification: Pickaxe Durability Drains on Mined-Out Blocks, Not Per Strike

**Feature Branch**: `HOT5/059-pickaxe-durability-drain-timing`

**Created**: 2026-12-22

**Status**: Draft

**Input**: Owner request (translated from Russian): "Pickaxe durability should decrease not from the number of strikes, but after the ore has been mined out." — today durability drains on each strike/click on a block; it must instead drain once, when the ore block is fully mined out (dug out). Current state verified against `src/engine/mining/toolWear.ts`, `src/engine/mining/stages/hitExtract.ts`, `src/state/store.ts`, and `src/content/mining.ts`: each player swing (`reduceSwing`, store.ts:288) resolves through the `hitExtract` stage, which accumulates `hitsLanded += effectiveHitsPerSwing` on `site.blockProgress` (hitExtract.ts:51); the block breaks only at `hitsLanded >= ore.densityTier × tuning.hitsPerDensityTier` (hitExtract.ts:55), yielding ore and resetting `blockProgress` to null (hitExtract.ts:57–74). Durability wear is applied **per swing, unconditionally**, by `applyWear` (store.ts:332–334 → toolWear.ts:20–33), subtracting `tier.wearPerSwing` (authored `d(1)` for every tier, mining.ts:737–878) and clamping at 0. Durability 0 never blocks mining (FR-006): inside the worn band (`durability < wornThresholdFraction × durabilityMax`, 0.25 × max; resolver.ts:110–112) the swing lands `wornHitsFactor × hitsPerSwing` hits (factor 0.5; resolver.ts:113–115). Repair (`repairPickaxe`, economy.ts:165–191) restores durability to max for a flat material cost. Auto-miners never route through `reduceSwing` and never wear (FR-010). Backpack-blocked swings return before resolve and never wear (store.ts:289). Specify only — no code, no plan, no tasks.

## Background

Mining is hit-based since 020: an ore block takes `densityTier × 3` landed hits to break (e.g. 3 hits for a density-tier-1 block, 24 for tier 8), while each click lands `hitsPerSwing` (1–8 by tier). Under the 028 tool economy, every click already costs the equipped pickaxe 1 durability point — so a player swinging at a hard block pays for every partial strike, and tool life is consumed mostly by hits that produce no ore at all. Partial progress on a block is currently "free" only in the sense that the block persists; the wear it caused is already spent.

The owner wants tool wear to track *output*, not effort: the pickaxe degrades as it mines ore out of the world, not as it swings at it. A block damaged but never finished should not cost durability; the swing that finally digs the block out should cost exactly one wear tick. This makes tool life proportional to ore extracted per block cycle, and it makes the worn-tool penalty a slower-burn consequence (tools last longer in wall-clock terms — see Assumptions on retuning).

Everything else in the tool economy is unchanged and binding: the worn-band hit penalty, the never-hard-blocked rule (FR-006), flat-cost repair, robot exemption (FR-010), and the backpack-blocked no-wear guard.

## User Scenarios & Testing

### User Story 1 — Durability drains when a block is mined out (Priority: P1)

A player swings a pickaxe at an ore block. The first several swings land hits but do not finish the block; the durability readout does not move. The swing that lands the final hit digs the block out, ore is yielded, and the equipped pickaxe's durability drops by exactly one authored wear amount. Mining out more blocks drains durability once per block.

**Why this priority**: This is the core behaviour change the owner asked for. Everything else (penalty, repair, robots) is explicitly unchanged and only needs regression coverage.

**Independent Test**: With a seeded state, count swings against a known block profile (density tier × `hitsPerDensityTier` hits, `hitsPerSwing` known) and read the equipped tool's durability before and after: it must be unchanged until the breaking swing, then drop by exactly one wear amount; break N blocks and it has dropped N wear amounts.

**Acceptance Scenarios**:

1. **Given** a full-durability equipped pickaxe and a block needing more hits than one swing provides, **When** the player swings and lands hits but does not finish the block, **Then** durability is unchanged.
2. **Given** a block one swing away from breaking, **When** the player swings and the block breaks (ore yielded, block progress cleared), **Then** the equipped pickaxe's durability drops by exactly one authored per-block wear amount.
3. **Given** a block that breaks in a single swing (swing lands ≥ the block's hit threshold immediately), **When** the swing resolves, **Then** durability still drops by exactly one wear amount — the drop is per mined-out block, never per swing.
4. **Given** a session in which the player mines out several blocks, **When** each breaks, **Then** durability drops once per block (N blocks → N wear amounts total), with no additional drops from the partial swings in between.
5. **Given** the site is fully depleted (no eligible ore remaining), **When** the player swings, **Then** no block is mined out and durability does not drop (depleted guard — existing behaviour).
6. **Given** a backpack with zero headroom, **When** the player swings, **Then** the swing is blocked before resolve and durability does not drop (existing 023 guard — unchanged).

---

### User Story 2 — Unfinished blocks are free (Priority: P1)

Durability must never drop for work that did not produce a mined-out block. A block the player damages, abandons (switches shaft/site), or leaves mid-progress costs nothing; the partial hit progress simply persists (or resets, per existing behaviour) without having been charged.

**Why this priority**: This is the other half of the owner's sentence ("not from the number of strikes") and the most visible player-facing consequence — the difference between the old and new feel is exactly this.

**Independent Test**: Swing at a block many times without breaking it, switching away and back between swings; durability must never move. Then break the block and confirm the single drop.

**Acceptance Scenarios**:

1. **Given** a block with partial hit progress, **When** the player switches to another shaft/site (or resurveys, resetting block progress), **Then** no durability was dropped for the abandoned progress — mining it out later drops exactly one wear amount from whatever point it is resumed or restarted.
2. **Given** a block mid-progress, **When** the player reloads the save, **Then** the persisted partial progress and durability are both intact, and the durability drop still occurs only when the block eventually breaks.
3. **Given** an equipped pickaxe swapped between swings on the same partial block, **When** the block finally breaks, **Then** the wear is applied to the tool equipped at the moment of the break.

---

### User Story 3 — Penalty, zero durability, repair, and robots are unchanged (Priority: P2)

The 028 tool economy's guarantees survive the timing change: a worn pickaxe mines slower but is never blocked; at durability 0 mining continues; repair still restores max durability for a flat cost; auto-miner robots still neither wear tools nor lose hits.

**Why this priority**: Regression coverage for invariants the owner did not ask to change — FR-006 (never hard-blocked) and FR-010 (robots ignore durability) are constitution-adjacent guarantees that must not silently break.

**Independent Test**: Drive a pickaxe to 0 durability, confirm swings still land full worn-band hits and blocks still break and yield; run a repair and confirm restoration; run a robot cycle and confirm zero durability change on all owned tools.

**Acceptance Scenarios**:

1. **Given** durability inside the worn band (below 25% of max), **When** the player swings, **Then** the swing lands the worn-band hit amount (0.5 × `hitsPerSwing`) — identical to today; a block broken by a worn tool drops one wear amount like any other break.
2. **Given** durability at 0, **When** the player swings, **Then** mining is never hard-blocked (FR-006); the durability floor clamp at 0 still holds (no negative values).
3. **Given** a worn tool and sufficient repair materials, **When** the player repairs, **Then** durability restores to max for the tier's flat repair cost (economy.ts reject paths unchanged).
4. **Given** auto-miner robots active, **When** they mine, **Then** no tool durability changes anywhere and their hits are never wear-adjusted (FR-010 — robots never route through player wear).

---

### Edge Cases

- **Block damaged but never finished**: no durability drop — the strike-count model charged for these, the block-completion model must not.
- **Pickaxe hits zero mid-mining**: wear clamps at 0 (existing floor); blocks keep breaking and yielding; the worn-band hit penalty (0.5×) applies instead of any hard stop. Durability does not go negative and mining is never blocked.
- **Non-ore blocks**: do not exist — every site block is drawn from the site's eligible ore channels (`blockProgress.oreId` is always an ore). No drain rule is needed for a hypothetical non-ore block; if one is ever authored, the plan step must decide whether it drains.
- **Break with clamped yield**: when the vein remainder is smaller than the yield roll, the block still breaks and still drains one wear amount — the block was mined out (the clamp is existing 020 behaviour; the depleted guard already prevents swinging at an empty site).
- **Backpack cut on break**: a breaking swing whose yield is partially cut by backpack headroom still counts as mined out (units were extracted — same rationale as 036 mining XP) and drains one wear amount. The zero-headroom case remains blocked-before-resolve with no drain.
- **Abandoned progress on switch/resurvey**: partial block progress is per-site and resets on shaft switch or resurvey (existing behaviour); abandoned progress never drains because it never completed a block.
- **Tool swap mid-block**: wear follows the equipped tool at the break moment, not the tool that landed the partial hits.
- **Save round-trip mid-block**: `blockProgress` and the durability map are both persisted; reload must not double-drain or skip a drain.
- **No new randomness**: the drain is deterministic (no PRNG draws added) — determinism invariants (Constitution IV) hold.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a player swing mines out an ore block (block progress reaches the break threshold and the block is cleared), the system MUST decrement the equipped pickaxe's durability by exactly one authored per-block wear amount.
- **FR-002**: The system MUST NOT decrement durability on any swing that lands hits without completing a block.
- **FR-003**: Durability MUST drop at most once per swing (a swing completes at most one block under the current model).
- **FR-004**: Durability MUST clamp at 0; mining MUST remain possible at 0 (FR-006 soft penalty unchanged), and the worn-band effective-hits penalty (below `wornThresholdFraction × durabilityMax`) MUST apply exactly as it does today.
- **FR-005**: Swings blocked for zero backpack headroom, and swings at a depleted site (no eligible ore remaining), MUST NOT decrement durability.
- **FR-006**: Auto-miner robots MUST remain entirely exempt: no durability changes and no wear-adjusted hits (FR-010).
- **FR-007**: Repair MUST continue to restore an owned tool's durability to max for its flat material cost, with today's reject paths (unknown/unowned tier, already at max, insufficient materials).
- **FR-008**: The per-block wear amount MUST stay authored content data (Constitution II — one data entry, no engine fork); the existing per-tier wear field carries the per-block amount. Any rename or retune of the field is a plan-step decision, not a new mechanic.
- **FR-009**: The persisted durability map MUST keep its current shape and meaning (per owned pickaxe id, Decimal-valued, absent key = full): no save-version bump and no migration is required (Constitution V — the state shape is unchanged; only the frequency of decrements changes). Existing saves MUST load with all durability values intact and no warnings.
- **FR-010**: The change MUST introduce no new PRNG draws and no clock reads (Constitution IV determinism).
- **FR-011**: All durability quantities MUST remain decimal-valued (Constitution III) — the per-block wear amount and the durability map follow the existing `Decimal` handling.
- **FR-012**: No new UI surface is introduced by this spec: the existing durability readout (bar, current/max pair, worn chip) keeps rendering live durability, which now visibly changes on block completion instead of on every strike. Any additional visual feedback (e.g. a pulse on the readout when a block breaks) is out of scope here and, if the owner later wants it, MUST pass the `/frontend-design` gate (Constitution XII) as its own change.

### Key Entities

- **Pickaxe Tier**: authored tool definition carrying `durabilityMax` and the per-tier wear amount (currently `wearPerSwing`, semantically "wear per mined-out block" after this change), plus `hitsPerSwing` and hardness/density caps (unchanged roles).
- **Tool Durability**: per-owned-pickaxe durability value (Decimal), floor 0, absent = full; decremented once per mined-out block by the equipped tool's wear amount; restored to max by repair.
- **Block Progress**: the active site's in-progress ore block — which ore it is and how many hits have landed; the moment it clears is the durability-drop event.
- **Tuning**: `hitsPerDensityTier` (hits to break = density tier × this), `wornThresholdFraction`, `wornHitsFactor` — all roles unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a fixed block profile, the durability drop after mining out N blocks is exactly N × the tier's per-block wear amount, and the drop after K partial (non-breaking) swings on the same or repeated blocks is exactly 0.
- **SC-002**: A player who breaks blocks in a session observes the durability readout move only on the swings that yield ore — never on swings that only accumulate block progress.
- **SC-003**: A pickaxe carried to 0 durability still mines: blocks still break and yield, and the worn-band hit penalty still applies at exactly its current factor — behaviour identical to today's at-equivalents.
- **SC-004**: Every save written by the current build loads after this change with its durability values, owned tools, and block progress intact, with zero load warnings and no migration step.
- **SC-005**: Robot-only mining cycles produce zero durability change across all owned tools (verified over a multi-cycle run).

## Assumptions

- **"Mined out" means the block-completion event**: the swing on which block progress reaches the break threshold and the block clears. Yield clamping or backpack cuts on that swing do not prevent the drain (the block was mined out); zero-headroom and depleted swings are pre-resolve blocks and drain nothing.
- **Non-ore blocks do not exist** in authored content — every block is an ore block from the site's eligible channels — so no separate rule for non-ore blocks is specified.
- **One block per swing**: the current model completes at most one block per swing, so "once per mined-out block" and "at most once per swing" coincide.
- **Wear amount semantics**: the existing per-tier authored wear amount (currently 1 per strike) becomes the per-block wear amount. Whether `durabilityMax`/wear values need retuning because tools now last substantially longer in play time (a block takes up to `densityTier × 3` hits, so per-block drain is slower than per-strike drain by that factor) is a **balance decision deliberately left to the owner** — this spec changes the timing only, not the numbers.
- **No new UI**: the durability readout already shows live values; how the drop is felt visually (silent bar update vs. new feedback) is an owner decision gated by `/frontend-design` if it becomes a change.
- **Repair cadence**: with drains per block, repairs become less frequent; repair cost/balance is unchanged by this spec.
- **Robots**: FR-010 exemption is untouched — robots neither drain nor benefit from the worn band.