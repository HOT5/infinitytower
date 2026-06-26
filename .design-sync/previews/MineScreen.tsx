import { MineScreen } from "infinity-miner-ds";

const shafts = [
  { id: "shaft-1", displayName: "Upper Shaft", locked: false, richnessTier: "Common", dominantOreIds: ["coal", "iron"] },
  { id: "shaft-2", displayName: "Fractured Depths", locked: false, richnessTier: "Rich", dominantOreIds: ["gold"] },
  { id: "shaft-3", displayName: "Abyssal Bore", locked: true, unlockHint: "Reach 10,000 cr" },
];

const wrap = { width: 720, minHeight: 540, padding: 0 };

export function ActiveMine() {
  return (
    <div style={wrap}>
      <MineScreen
        shafts={shafts}
        activeShaftId="shaft-1"
        nodeTypeName="Coal Seam"
        shaftName="Upper Shaft"
        richnessTier="Common"
        regenCount={1}
        channels={[
          { id: "coal", displayName: "Coal", amount: 760, eligible: true },
          { id: "iron", displayName: "Iron", amount: 95, eligible: true },
        ]}
        hitsLanded={1}
        hitsRequired={3}
        blockOreName="Coal Seam"
        blockOreId="coal"
        equippedPickaxeName="Iron Pickaxe"
        canRefresh={false}
        refreshReason="not-depleted"
        refreshLabel="Resurvey · Free"
        onSwing={() => {}}
        onSelectShaft={() => {}}
        onRefresh={() => {}}
      />
    </div>
  );
}

export function RichShaft() {
  return (
    <div style={wrap}>
      <MineScreen
        shafts={shafts}
        activeShaftId="shaft-2"
        nodeTypeName="Gold Vein"
        shaftName="Fractured Depths"
        richnessTier="Rich"
        regenCount={0}
        channels={[
          { id: "gold", displayName: "Gold", amount: 220, eligible: true },
          { id: "quartz", displayName: "Quartz", amount: 88, eligible: true },
          { id: "silver", displayName: "Silver", amount: 31, eligible: true },
        ]}
        hitsLanded={2}
        hitsRequired={4}
        blockOreName="Gold Vein"
        blockOreId="gold"
        lastYield={12}
        lastChannelName="Gold"
        floatKey={3}
        equippedPickaxeName="Steel Pickaxe"
        canRefresh={false}
        refreshReason="not-depleted"
        refreshLabel="Resurvey · Free"
        onSwing={() => {}}
        onSelectShaft={() => {}}
        onRefresh={() => {}}
      />
    </div>
  );
}

export function DepletedReadyToRefresh() {
  return (
    <div style={wrap}>
      <MineScreen
        shafts={shafts}
        activeShaftId="shaft-1"
        nodeTypeName="Spent Vein"
        shaftName="Upper Shaft"
        richnessTier="Spent"
        regenCount={3}
        channels={[
          { id: "coal", displayName: "Coal", amount: 0, eligible: false },
          { id: "iron", displayName: "Iron", amount: 0, eligible: false },
        ]}
        depleted
        hitsLanded={0}
        hitsRequired={1}
        equippedPickaxeName="Iron Pickaxe"
        canRefresh
        refreshReason="ready"
        refreshLabel="Resurvey · Free"
        onSwing={() => {}}
        onSelectShaft={() => {}}
        onRefresh={() => {}}
      />
    </div>
  );
}
