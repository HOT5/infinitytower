# Contract: Prestige + Automation Tree

## §1 `prestige(state): MiningState` (new module `src/engine/prestige.ts`)

- Reject (same reference) when derived level < 25.
- On success: `miningXp = ZERO` (level → 1); `points += floor((level − 20) / 5)`
  computed from the level at the moment of the action; `hasPrestiged = true`.
  Pickaxes, shafts, research, auto-miners, credits, ore — unchanged.

## §2 `buyAutomationUpgrade(state, content, upgradeId): MiningState`

Reject (same reference) when: unknown id; `!hasPrestiged`; already owned;
`points < cost`. On success: `points −= cost`, append id to
`ownedUpgradeIds`. Effects apply immediately via §3.

## §3 Auto-miner hooks (`src/engine/autoMiner.ts`)

- `speed` owned → `effectiveSwingIntervalMs` × 0.75 (after per-miner
  `swing-speed` reduction; existing `tier.swingIntervalMs / 2` floor kept).
- `yield` owned → `effectiveYieldMultiplier` × d(1.5) (on top of per-miner
  `yield-bonus`).
- `auto-sell` owned → after each `tickMiner` / `offlineCatchUpMiner`
  advance, if the robot backpack is full (headroom ≤ 0) and non-empty, sell
  the whole backpack at current market prices (`sellMinerOre` pricing path).
- Robots grant no mining XP, with or without tree upgrades.

## §4 `automationViews(state, content): AutomationView[]`

`AutomationView = { upgrade: AutomationUpgradeDef, owned: boolean, affordable: boolean, locked: boolean }`
(`locked` = `!hasPrestiged`). UI shows the tree locked note before the first
prestige; the prestige button shows the points the prestige will grant.

## §5 Content

`MiningContent.automationUpgrades` — see data-model.md §1.2 (pinned costs
and effects). Validation in `validateMiningContent`.

## §6 Tests (CI-only)

- Prestige at 25/30/50 → 1/2/6 points, level → 1, all other progress
  unchanged; below 25 rejected.
- Second prestige adds to the pool; tree purchases persist across
  re-prestige and reload.
- Tree: locked before first prestige; auto-sell deducts 1, speed 1, yield 2;
  insufficient points / already-owned rejected; speed/yield change
  `effectiveSwingIntervalMs` / `effectiveYieldMultiplier`; auto-sell sells
  when full; robots still grant no XP.
