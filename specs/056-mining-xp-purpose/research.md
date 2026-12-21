# Research: Mining XP Purpose — Research Level Gates + Prestige

## R1 — Save version reality (binding input corrected)

- **Decision**: This feature bumps the save schema **v19 → v20**, not v6 → v7.
- **Rationale**: `src/engine/save/schema.ts` exports `CURRENT_SAVE_VERSION = 19` and
  `migrate.ts` already chains `migrateV18toV19`. The spec/task text saying
  "v6 → v7" predates the v7–v19 migrations. The migration pattern to follow is
  `migrateV18toV19` (optional slice, always written, graceful deserialize).
- **Alternatives considered**: Renumbering the chain — rejected; the walker is
  strictly sequential and every historical step is load-bearing.
- **Open item for owner**: confirm v19 → v20 is the intended bump (it is the
  only one the code supports).

## R2 — Auto-miner mechanics: continuous fill, not discrete swings

- **Decision**: Tree effects hook into the existing continuous-fill core in
  `src/engine/autoMiner.ts` (`robotFillRates` → `effectiveSwingIntervalMs`,
  `effectiveYieldMultiplier`, `advanceRobotMiner`), not into a "swing" path.
- **Rationale**: Robots accumulate `rate × elapsedMs` continuously; there are
  no discrete swings to speed up or yield-boost per swing. Speed = lower
  effective interval (rate rises via `windowMs`); yield = higher
  `effectiveYieldMultiplier`. Auto-sell reuses `sellMinerOre`'s pricing math.
- **Alternatives considered**: Per-miner `upgradeLevels` like the credit
  upgrades — rejected; prestige upgrades are global and one-time, so a
  `mine.prestige.ownedUpgradeIds` set + global modifiers is smaller.

## R3 — Prestige-point costs and effect magnitudes (pinned)

- **Decision**: `auto-sell` cost 1, `speed` cost 1, `yield` cost 2.
  Speed effect: interval × 0.75 (25% faster). Yield effect: × 1.5 per swing
  (i.e. `effectiveYieldMultiplier` × 1.5). Auto-sell: sell the robot
  backpack at current market prices whenever it fills (headroom ≤ 0 after a
  tick/catch-up advance).
- **Rationale**: Spec Assumptions' starting values, pinned verbatim; the
  magnitudes are authored data (`AutomationUpgradeDef.effect`), validated by
  `validateMiningContent`, so retuning is a content edit.
- **Alternatives considered**: Sell-on-every-tick — rejected (over-sells
  partial fills and changes pacing); sell-when-full is the smallest hook.

## R4 — Level derivation reuse

- **Decision**: Gates and prestige read `miningLevelFromXp(state.mine.miningXp ?? ZERO)`
  (`src/engine/mining/xp.ts`). No new curve, no persisted level.
- **Rationale**: The RuneScape table is pinned by tests; deriving everywhere
  keeps one source of truth and keeps prestige reset to `miningXp = ZERO`.

## R5 — Verification

- **Decision**: CI-only Vitest unit tests + Playwright probes against the live
  dev server (no screenshots). Probes assert DOM text/state for the level
  reason, prestige grant, and tree purchase; no image capture.
- **Rationale**: Owner standing rules for this feature.
