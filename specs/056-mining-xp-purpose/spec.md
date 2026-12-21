# Feature Specification: Mining XP Purpose — Research Level Gates + Prestige

**Feature Branch**: `HOT5/056-mining-xp-research`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "056 — Mining XP purpose: research level gates + Prestige. Owner-approved design: (1) Research level gates: efficient-mining no gate; gold-smelting mining level 8; deep-drilling 10; redstone-smelting 15; neutronium-forging 20. (2) Prestige unlocks at mining level 25; resets mining XP only (level → 1); pickaxes, shafts, research, auto-miners stay. Prestige Points = floor((level - 20) / 5) (25 → 1, 30 → 2, 50 → 6). (3) Automation tree: prestige points buy automation upgrades (auto-miners): auto-sell, speed, yield. First prestige unlocks the automation tree. (4) Ascendancy FUTURE, out of scope. Current state verified: XP 1 per extracted unit player swings only, RuneScape curve 1–99, research 5 nodes, buyResearchNode reject order, auto-miners 4 tiers. Save miningXp persisted, level derived. No implementation — specify only."

## Background

Mining XP exists today but gates nothing. One XP is granted per extracted unit by player swings only; the mining level is derived from persisted `miningXp` via the RuneScape curve (1–99), and is displayed only on the mine screen. Research nodes are gated only by research-point cost and prerequisite nodes. Auto-miners (4 tiers) are bought with credits and grant no XP — manual mining remains the only path to levels.

This feature gives mining level a purpose without changing the XP curve: (1) research nodes gain mining-level requirements, and (2) prestige converts high mining levels into permanent automation upgrades. Ascendancy (virtual level 100, reset everything, Ascension Points) is explicitly future and out of scope.

## User Scenarios & Testing

### User Story 1 — Research gated by mining level (Priority: P1)

A player who has accumulated enough research points but not enough mining level sees a research node they cannot yet buy, and is told why. When their mining level reaches the gate, the node becomes buyable through the normal purchase flow.

**Why this priority**: This is the core purpose-giving change; it makes mining level matter immediately, before prestige is reached. It is also independently shippable: gates alone are a complete, playable increment.

**Independent Test**: Set a player's mining level below a gate and attempt purchase with sufficient RP and prereqs met — the purchase is rejected and the node shows the level reason. Raise the level to the gate — the same purchase succeeds.

**Acceptance Scenarios**:

1. **Given** a player at mining level 7 with enough RP and prereqs for `gold-smelting` (gate 8), **When** they attempt to buy it, **Then** the purchase is rejected, nothing is consumed, and the node shows "Requires Mining level 8 — you are 7".
2. **Given** a player at mining level 8 with enough RP and prereqs for `gold-smelting`, **When** they buy it, **Then** the purchase succeeds and RP is deducted as today.
3. **Given** a player at any mining level, **When** they view `efficient-mining`, **Then** no level requirement is shown and the node is buyable subject only to cost and prereqs.
4. **Given** a node missing both prereqs and mining level, **When** viewed, **Then** both reasons are available; the missing-prereq reason is shown first, and the level reason is also displayed.
5. **Given** `deep-drilling` (gate 10), `redstone-smelting` (gate 15), and `neutronium-forging` (gate 20), **When** the player's level is one below each gate, **Then** each is rejected; at the gate level, each is buyable subject to cost and prereqs.
6. **Given** a player buys a node they already researched, **When** they attempt again, **Then** the purchase is rejected before any level or cost check (existing behaviour preserved).

---

### User Story 2 — Prestige resets mining XP only (Priority: P1)

A player at mining level 25+ chooses to prestige. Mining XP resets to level 1, prestige points are granted by formula, and everything else — pickaxes, shafts, research, auto-miners, credits, ore — is untouched. The automation tree becomes available.

**Why this priority**: Prestige is the second purpose-giving pillar and the entry point to the automation tree. It must be safe (no accidental progress loss) and precisely scoped.

**Independent Test**: Raise a player to level 25, prestige, and verify: level is 1, 1 prestige point is granted, and all other progress is unchanged. Repeat at level 30 (2 points) and level 50 (6 points).

**Acceptance Scenarios**:

1. **Given** a player at mining level 24, **When** they look for the prestige action, **Then** it is unavailable (no button / disabled with the required level shown).
2. **Given** a player at mining level 25, **When** they prestige, **Then** mining XP resets so their mining level is 1, 1 prestige point is granted, and pickaxes, shafts, research, auto-miners, credits, and ore are unchanged.
3. **Given** a player at mining level 30 who prestiges, **When** the reset completes, **Then** 2 prestige points are granted (floor((30 − 20) / 5)).
4. **Given** a player at mining level 50 who prestiges, **When** the reset completes, **Then** 6 prestige points are granted.
5. **Given** a player who prestiges at level 25 and later prestiges again at level 30, **When** the second prestige completes, **Then** the second grant (2 points) is added to the unspent prestige-point pool, and any automation-tree purchases made after the first prestige remain owned.
6. **Given** a player prestiges, **When** they reload the game, **Then** prestige points, tree purchases, and reset XP all persist; a save from before this feature loads with zero prestige points and no tree purchases.

---

### User Story 3 — Automation tree bought with prestige points (Priority: P2)

After the first prestige, the player can spend prestige points on automation upgrades for auto-miners: auto-sell, speed, and yield. Purchases persist across prestiges and reloads, and auto-miners still grant no mining XP.

**Why this priority**: The tree is the payoff for prestige. It depends on prestige existing, but the gate system (Story 1) is shippable without it.

**Independent Test**: Prestige at level 25 (1 point), buy the auto-sell upgrade, and verify auto-miners sell automatically while mining XP still only accrues from player swings.

**Acceptance Scenarios**:

1. **Given** a player who has never prestiged, **When** they look for the automation tree, **Then** it is locked with a note that it unlocks on first prestige.
2. **Given** a player with 1 unspent prestige point after first prestige, **When** they buy the auto-sell upgrade, **Then** the point is deducted, the upgrade is owned, and auto-miners sell extracted ore automatically.
3. **Given** a player buys a speed upgrade, **When** auto-miners run, **Then** they swing faster than before the purchase, by the authored amount.
4. **Given** a player buys a yield upgrade, **When** auto-miners extract, **Then** they yield more per swing than before the purchase, by the authored amount.
5. **Given** a player with insufficient prestige points for an upgrade, **When** they attempt to buy it, **Then** the purchase is rejected and nothing is deducted.
6. **Given** a player with an automation-tree purchase who prestiges again, **When** the reset completes, **Then** the purchase remains owned and still applies.
7. **Given** auto-miners running (with or without tree upgrades), **When** they extract ore, **Then** no mining XP is granted — XP still accrues only from player swings.

---

### Edge Cases

- A prestige attempt below level 25 is rejected; no state changes.
- Prestige grants points based on the level at the moment of the prestige action; levels gained after the grant do not retroactively add points.
- Re-prestige at a level below 25 is impossible (level resets to 1 and must be re-earned), so every grant is computed from a level ≥ 25.
- A research node with no `minMiningLevel` set is ungated by level — absence means no gate, not level 1.
- A `minMiningLevel` value outside 1–99 (or non-integer) is rejected at content load time, consistent with other authored-content validation.
- Prestige points are an integer pool; a purchase costing more than the pool is rejected and the pool is unchanged.
- Buying an automation-tree upgrade that is already owned is rejected (at most once per upgrade, unless a future plan adds levels — see Assumptions).
- A save written before this feature (save v6) loads cleanly: prestige state defaults to zero/unowned, and the player can prestige normally once they reach level 25.

## Requirements

### Functional Requirements

#### Research level gates

- **FR-001**: Each research node MAY declare an optional `minMiningLevel` requirement. Absence of the field means no level gate.
- **FR-002**: The gate values are pinned: `efficient-mining` — no gate; `gold-smelting` — 8; `deep-drilling` — 10; `redstone-smelting` — 15; `neutronium-forging` — 20.
- **FR-003**: `minMiningLevel`, when present, MUST be an integer in the range 1–99 and MUST be validated at content load time.
- **FR-004**: The level check in `buyResearchNode` MUST be evaluated in this reject order (each rejection leaves state unchanged): (1) unknown node, (2) already researched, (3) missing prerequisite, (4) mining level below `minMiningLevel`, (5) insufficient research points. The existing checks keep their current relative order; the level check is inserted between prereqs and cost.
- **FR-005**: Node display views (`researchNodeViews`) MUST expose, for every node, its required level (or none) and whether the current level blocks purchase. When the level blocks, the displayed reason MUST read "Requires Mining level X — you are Y" (required level X, current level Y). A node missing prereqs shows the prereq reason first; the level reason is still shown when applicable.
- **FR-006**: A level gate MUST NOT change the node's research-point cost, prereq graph, or effect. Buying a node whose gate is met behaves exactly as today.

#### Prestige

- **FR-007**: Prestige is available when the player's mining level is at least 25, as an explicit player action (not automatic).
- **FR-008**: Prestiging resets mining XP only: mining XP becomes 0 and the derived mining level becomes 1. Pickaxes, shafts, research, auto-miners, credits, ore, and all other state MUST be unchanged.
- **FR-009**: Prestige grants Prestige Points equal to `floor((level - 20) / 5)`, computed from the mining level at the moment of prestige (25 → 1, 30 → 2, 50 → 6). Grants accumulate into a persistent unspent pool.
- **FR-010**: Prestige state (unspent prestige-point pool and automation-tree purchases) MUST persist in the save. The save version bumps from v6 to v7 with a forward migration that seeds prestige state as zero/unowned for older saves; `loadGame()` MUST NOT throw on old saves.
- **FR-011**: The first prestige unlocks the automation tree. Before the first prestige, the tree is unavailable.

#### Automation tree

- **FR-012**: The automation tree offers three prestige-point upgrades for auto-miners: auto-sell, speed, and yield. Each is a one-time purchase while the tree exists, bought with prestige points (not credits or research points).
- **FR-013**: Each tree upgrade has an authored prestige-point cost and an authored effect (auto-sell: auto-miners sell extracted ore automatically; speed: auto-miners swing faster; yield: auto-miners yield more per swing). Costs and effect magnitudes are authored data, decided in the plan from the starting values in Assumptions.
- **FR-014**: Buying an upgrade deducts its cost from the prestige-point pool, marks it owned, and applies its effect immediately. A purchase with insufficient points or for an already-owned upgrade is rejected with no state change.
- **FR-015**: Tree purchases persist across prestiges and reloads; prestige does not remove or refund them.
- **FR-016**: Auto-miners grant no mining XP, with or without tree upgrades — XP accrues only from player swings. This is intentional: manual mining is the path to levels, research gates, and prestige.

#### Non-goals

- **FR-017**: Ascendancy (virtual level 100, reset everything, Ascension Points) is out of scope — no design, no fields, no UI for it.
- **FR-018**: The XP curve (RuneScape, 1–99) is unchanged; it is pinned by existing tests.
- **FR-019**: Pickaxe and shaft unlock rules are unchanged; no level gates are added to them by this feature.
- **FR-020**: No new research nodes, auto-miner tiers, or pickaxes are added by this feature.

### Key Entities

- **ResearchNodeDef**: Declarative research node. Gains the optional `minMiningLevel` field (integer 1–99); absent = ungated. Existing fields (id, displayName, description, cost, prereqNodeIds, effect) unchanged.
- **NodeView**: Display state for one research node. Gains level information: the required level (or none) and whether the current level blocks purchase, alongside the existing status and missing-prereq information.
- **Prestige state**: Persisted player state holding the unspent Prestige Point pool and the set of owned automation-tree upgrades. Defaults to zero/unowned for migrated saves.
- **Automation tree upgrade**: Declarative upgrade definition (id, display name, prestige-point cost, effect kind). Owned once, purchased with prestige points, applies to auto-miners.

## Success Criteria

- **SC-001**: All five pinned gate values are enforced: a purchase one level below each gate (8, 10, 15, 20) is rejected with the level reason shown, and succeeds at the gate level when cost and prereqs are met.
- **SC-002**: Prestige at levels 25, 30, and 50 grants exactly 1, 2, and 6 prestige points respectively, resets the level to 1, and leaves pickaxes, shafts, research, auto-miners, credits, and ore unchanged.
- **SC-003**: The automation tree unlocks on first prestige, and its three upgrades (auto-sell, speed, yield) can be bought with prestige points, persist across re-prestige and reload, and do not grant mining XP.
- **SC-004**: A v6 save loads into the new version without error and with zero prestige state; no player progress is lost.
- **SC-005**: Verification is CI-only: unit tests for gate enforcement, reject order, prestige formula/reset scope, and tree purchases; Playwright probes against the live dev server verify the UI reasons and prestige flow programmatically. No screenshots are used.

## Assumptions

- Prestige is an explicit player action (button) rather than automatic at level 25, so a player cannot lose XP accidentally. The button shows the points the prestige will grant.
- The automation tree uses one-time purchases (no levels) for its three upgrades. Starting values for the plan to pin: auto-sell costs 1 prestige point; speed costs 1 prestige point; yield costs 2 prestige points. Effect magnitudes (speed and yield increases) are authored data decided in the plan. A future plan may add levels; this spec does not.
- Prestige points accumulate in one pool across prestiges; tree purchases are spent from that pool and never refunded.
- The mining level used for gates and prestige is the derived level from persisted `miningXp`; level is never stored separately.
- UI copy for the level reason follows the pinned format: "Requires Mining level X — you are Y".
- Verification is CI-only (unit tests + Playwright probes against the live dev server, no screenshots), per standing project rules.

## Open Questions

- None blocking. One item for the owner, recorded here so the plan can pin it: the exact prestige-point costs and effect magnitudes for the three automation-tree upgrades (starting values are recorded in Assumptions; the plan may adjust them before implementation).
