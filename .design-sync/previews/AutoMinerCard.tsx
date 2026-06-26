import { AutoMinerCard } from "infinity-miner-ds";

const shafts = [
  { id: "shaft-1", displayName: "Upper Shaft", locked: false, richnessTier: "Common", dominantOreIds: ["coal"] },
  { id: "shaft-2", displayName: "Fractured Depths", locked: false, richnessTier: "Rich", dominantOreIds: ["gold", "iron"] },
];

const crawlerUpgrades = [
  { id: "speed", displayName: "Swing Speed", level: 1, maxLevel: 5, costLabel: "120 cr", canAfford: true },
  { id: "yield", displayName: "Deep Scoop", level: 0, maxLevel: 3, costLabel: "250 cr", canAfford: false },
];

const wrap = { width: 500, padding: 16 };

export function Unassigned() {
  return (
    <div style={wrap}>
      <AutoMinerCard
        miner={{ tierId: "crawler", displayName: "Crawler Mk I", intervalSec: 5, extraHits: 0, yieldMul: 1, assignedShaftId: null, upgrades: crawlerUpgrades }}
        unlockedShafts={shafts}
        onAssignShaft={() => {}}
        onBuyUpgrade={() => {}}
      />
    </div>
  );
}

export function Assigned() {
  return (
    <div style={wrap}>
      <AutoMinerCard
        miner={{ tierId: "crawler", displayName: "Crawler Mk I", intervalSec: 5, extraHits: 1, yieldMul: 1.2, assignedShaftId: "shaft-2", upgrades: crawlerUpgrades }}
        unlockedShafts={shafts}
        onAssignShaft={() => {}}
        onBuyUpgrade={() => {}}
      />
    </div>
  );
}

export function UpgradedMiner() {
  return (
    <div style={wrap}>
      <AutoMinerCard
        miner={{
          tierId: "mining-bot", displayName: "Mining Bot", intervalSec: 3, extraHits: 2, yieldMul: 1.5,
          assignedShaftId: "shaft-1",
          upgrades: [
            { id: "speed", displayName: "Swing Speed", level: 3, maxLevel: 5, costLabel: "480 cr", canAfford: true },
            { id: "yield", displayName: "Deep Scoop", level: 2, maxLevel: 3, costLabel: "900 cr", canAfford: false },
            { id: "hits", displayName: "Multi-Strike", level: 1, maxLevel: 3, costLabel: "600 cr", canAfford: true },
          ],
        }}
        unlockedShafts={shafts}
        onAssignShaft={() => {}}
        onBuyUpgrade={() => {}}
      />
    </div>
  );
}
