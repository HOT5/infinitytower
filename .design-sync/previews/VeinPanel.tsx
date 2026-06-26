import { VeinPanel } from "infinity-miner-ds";

const wrap = { width: 380, padding: 16 };

export function ActiveVein() {
  return (
    <div style={wrap}>
      <VeinPanel
        nodeTypeName="Coal Seam"
        shaftName="Upper Shaft"
        richnessTier="Common"
        regenCount={2}
        channels={[
          { id: "coal", displayName: "Coal", amount: 840, eligible: true },
          { id: "iron", displayName: "Iron", amount: 120, eligible: true },
        ]}
      />
    </div>
  );
}

export function RichVein() {
  return (
    <div style={wrap}>
      <VeinPanel
        nodeTypeName="Gold Vein"
        shaftName="Fractured Depths"
        richnessTier="Rich"
        regenCount={0}
        channels={[
          { id: "gold", displayName: "Gold", amount: 310, eligible: true },
          { id: "quartz", displayName: "Quartz", amount: 75, eligible: true },
          { id: "silver", displayName: "Silver", amount: 42, eligible: true },
        ]}
      />
    </div>
  );
}

export function DepletedVein() {
  return (
    <div style={wrap}>
      <VeinPanel
        nodeTypeName="Iron Deposit"
        shaftName="Deep Cut"
        richnessTier="Sparse"
        regenCount={5}
        channels={[
          { id: "iron", displayName: "Iron", amount: 0, eligible: false },
        ]}
      />
    </div>
  );
}
