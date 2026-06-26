import { EquipmentScreen } from "infinity-miner-ds";

const shafts = [
  { id: "shaft-1", displayName: "Upper Shaft", locked: false, richnessTier: "Common", dominantOreIds: ["coal"] },
  { id: "shaft-2", displayName: "Fractured Depths", locked: false, richnessTier: "Rich", dominantOreIds: ["gold"] },
];

const wrap = { width: 600, padding: 16, minHeight: 500 };

export function EquippedWithUpgrade() {
  return (
    <div style={wrap}>
      <EquipmentScreen
        equipped={{ displayName: "Iron Pickaxe", yieldRange: "3–7", hardness: "Medium", density: "Medium" }}
        next={{ displayName: "Steel Pickaxe", yieldRange: "7–15", hardness: "Hard", density: "High", cost: 2500, canAfford: true }}
        ownedMiners={[]}
        unlockedShafts={shafts}
        onBuyUpgrade={() => {}}
      />
    </div>
  );
}

export function WithAutomation() {
  return (
    <div style={wrap}>
      <EquipmentScreen
        equipped={{ displayName: "Steel Pickaxe", yieldRange: "7–15", hardness: "Hard", density: "High" }}
        next={null}
        ownedMiners={[
          { tierId: "crawler", displayName: "Crawler Mk I", intervalSec: 5, extraHits: 1, yieldMul: 1.2, assignedShaftId: "shaft-1",
            upgrades: [
              { id: "speed", displayName: "Swing Speed", level: 2, maxLevel: 5, costLabel: "240 cr", canAfford: true },
              { id: "yield", displayName: "Deep Scoop", level: 0, maxLevel: 3, costLabel: "250 cr", canAfford: false },
            ],
          },
        ]}
        unlockedShafts={shafts}
        onAssignShaft={() => {}}
        onBuyMinerUpgrade={() => {}}
      />
    </div>
  );
}

export function MaxTier() {
  return (
    <div style={wrap}>
      <EquipmentScreen
        equipped={{ displayName: "Diamond Drill", yieldRange: "25–60", hardness: "Extreme", density: "Dense" }}
        next={null}
        ownedMiners={[]}
        unlockedShafts={shafts}
      />
    </div>
  );
}
