# Quickstart Validation Guide: Auto Miner Redesign (021)

**Produced by**: `/speckit-plan` Phase 1
**Date**: 2026-06-26

---

## Prerequisites

```bash
npm run dev          # start the dev server
npm run test         # all 239+ tests must stay green throughout
npm run typecheck    # strict TypeScript must pass
```

---

## Scenario 1: Auto miner produces ores (P1)

**Setup**: Fresh save or a save with credits ≥ 50 (Crawler Drone cost).

1. Open the Shop → Automation tab.
2. Buy the **Crawler Drone** (costs 50 cr).
3. Open Equipment → should see a new "Automation" section with the Crawler Drone card.
4. Assign the Crawler to any unlocked shaft via the shaft selector on the card.
5. Wait 10 seconds without clicking Mine.
6. Open Inventory or watch the MineScreen ore counter.

**Expected**: Ore inventory for copper/tin increases without any manual swing. The miner fires approximately `floor(10 000ms / 10 000ms) = 1` swing in 10 s.

**Regression check**: Credits do not increase passively (the old credits/sec behavior is gone).

---

## Scenario 2: Shaft assignment (P2)

**Setup**: ≥ 2 unlocked shafts, ≥ 1 owned auto miner.

1. In Equipment → Automation, assign the Crawler to Shaft A.
2. Observe ores accumulating from Shaft A's vein.
3. Change the assignment to Shaft B.
4. Observe that ores now come from Shaft B's ore types.
5. Set assignment to "Unassigned".
6. Confirm no ore accumulates for 30 s.

---

## Scenario 3: Multiple miners concurrently (P2 extension)

**Setup**: Credits to buy both Crawler Drone (50 cr) and Mining Bot (500 cr).

1. Buy Crawler Drone → assign to Shaft A.
2. Buy Mining Bot → assign to Shaft B.
3. Wait 30 s.

**Expected**: Shaft A ores increase (from Crawler's swing interval), Shaft B ores increase independently (from Mining Bot's faster interval). Both show in inventory simultaneously.

---

## Scenario 4: Equipment screen miner card (P3)

1. Purchase any auto miner.
2. Navigate to Equipment.
3. Verify the Automation section appears below the Pickaxe section.
4. Verify the card shows: miner name, shaft assignment control, effective swing interval in seconds, upgrade rows with costs and levels.
5. With no miners owned, verify the Automation section is absent (or shows a "No automation" placeholder).

---

## Scenario 5: Upgrade purchase (P4)

**Setup**: Owned Crawler Drone, sufficient credits.

1. In Equipment → Crawler Drone card, click "Upgrade" on Swing Speed.
2. Verify credits are deducted by the authored `baseCost` (25 cr for Crawler).
3. Verify the card shows "Swing Speed Lv 1" and the displayed effective interval decreases.
4. Purchase again (Lv 2) — verify cost increased by `costGrowth` factor.
5. Reach max level — verify button shows "Max" and is disabled.

**Cross-miner isolation**: Buy Mining Bot. Verify its Swing Speed shows Lv 0 while Crawler shows its purchased level.

---

## Scenario 6: Offline catch-up (P1)

1. Own a Crawler Drone assigned to a shaft.
2. Note current ore inventory.
3. Close the tab entirely.
4. Reopen after ≥ 1 minute.

**Expected**: On load, ore inventory is higher than at close. The difference should be approximately `floor(elapsed / 10 000ms) × avgYieldPerBreak` for the assigned shaft's ore types.

**Performance check**: The load must complete in < 1 second even if the player was away for 8 hours.

---

## Scenario 7: Save migration from v10 (Constitution V)

Run migration unit test:

```bash
npx vitest run tests/unit/save/migration.test.ts
```

**Expected**: A synthetic v10 save envelope with `mine.autoMinerTierId: "crawler"` migrates to v11 with `mine.ownedMiners: [{ tierId: "crawler", assignedShaftId: null, upgradeLevels: {}, lastSwingMs: <savedAt> }]`. A v10 save with `autoMinerTierId` absent migrates to `ownedMiners: []`. No credits or ore loss.

---

## Smoke tests (continuous)

```bash
npm run test         # all tests green (expect +15–20 new tests for this feature)
npm run typecheck    # zero errors
npm run lint         # zero warnings
```

The existing combat-regex smoke gate must still pass (no HP/attack/etc. words leaked).
