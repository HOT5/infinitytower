import { ToolPanel } from "infinity-miner-ds";

const wrap = { width: 480, padding: 16 };

const pickaxes = [
  {
    id: "rusty", displayName: "Rusty Pickaxe", tier: 0,
    yieldRange: "1–3", hardness: "Soft", density: "Low",
    status: "equipped" as const,
  },
  {
    id: "iron", displayName: "Iron Pickaxe", tier: 1,
    yieldRange: "3–7", hardness: "Medium", density: "Medium",
    cost: 500, status: "next" as const, costProgress: 0.72,
    deltaLine: "+2–4 yield · harder rock",
  },
  {
    id: "steel", displayName: "Steel Pickaxe", tier: 2,
    yieldRange: "7–15", hardness: "Hard", density: "High",
    cost: 2500, status: "locked" as const,
  },
];

export function PickaxeList() {
  return (
    <div style={wrap}>
      <ToolPanel pickaxes={pickaxes} title="Pickaxes" onBuy={() => {}} />
    </div>
  );
}

export function PickaxeListBare() {
  return (
    <div style={wrap}>
      <ToolPanel pickaxes={pickaxes} bare onBuy={() => {}} />
    </div>
  );
}
