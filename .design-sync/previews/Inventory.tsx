import { Inventory } from "infinity-miner-ds";

const wrap = { width: 500, padding: 16 };

export function WithOres() {
  return (
    <div style={wrap}>
      <Inventory
        ores={[
          { id: "coal", displayName: "Coal", amount: 1240 },
          { id: "iron", displayName: "Iron", amount: 380 },
          { id: "gold", displayName: "Gold", amount: 47 },
          { id: "quartz", displayName: "Quartz", amount: 93 },
        ]}
      />
    </div>
  );
}

export function Empty() {
  return (
    <div style={wrap}>
      <Inventory ores={[]} undiscovered={3} />
    </div>
  );
}

export function PartiallyDiscovered() {
  return (
    <div style={wrap}>
      <Inventory
        ores={[
          { id: "coal", displayName: "Coal", amount: 55 },
        ]}
        undiscovered={4}
      />
    </div>
  );
}
