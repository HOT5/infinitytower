import { ShopScreen } from "infinity-miner-ds";

const pickaxes = [
  { id: "rusty", displayName: "Rusty Pickaxe", tier: 0, yieldRange: "1–3", hardness: "Soft", density: "Low", status: "equipped" as const },
  { id: "iron", displayName: "Iron Pickaxe", tier: 1, yieldRange: "3–7", hardness: "Medium", density: "Medium", cost: 500, status: "next" as const, costProgress: 0.6, deltaLine: "+2–4 yield" },
  { id: "steel", displayName: "Steel Pickaxe", tier: 2, yieldRange: "7–15", hardness: "Hard", density: "High", cost: 2500, status: "locked" as const },
  { id: "mithril", displayName: "Mithril Pickaxe", tier: 3, yieldRange: "15–35", hardness: "Very Hard", density: "Dense", cost: 12000, status: "locked" as const },
];

const miners = [
  { id: "crawler", displayName: "Crawler Mk I", swingIntervalSec: 5, cost: 800, status: "owned" as const },
  { id: "mining-bot", displayName: "Mining Bot", swingIntervalSec: 3, cost: 3500, status: "available" as const, costProgress: 0.45 },
  { id: "industrial", displayName: "Industrial Rig", swingIntervalSec: 1.5, cost: 20000, status: "locked" as const },
];

const wrap = { width: 640, padding: 16, minHeight: 480 };

export function PickaxesTab() {
  return (
    <div style={wrap}>
      <ShopScreen credits={320} pickaxes={pickaxes} miners={miners} onBuyPickaxe={() => {}} onBuyMiner={() => {}} />
    </div>
  );
}
