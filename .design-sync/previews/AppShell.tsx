import { AppShell } from "infinity-miner-ds";

const shafts = [
  { id: "shaft-1", displayName: "Upper Shaft", locked: false, richnessTier: "Common", dominantOreIds: ["coal"] },
  { id: "shaft-2", displayName: "Fractured Depths", locked: false, richnessTier: "Rich", dominantOreIds: ["gold"] },
  { id: "shaft-3", displayName: "Abyssal Bore", locked: true, unlockHint: "Reach 10,000 cr" },
];

const wrap = { width: 1280, height: 720 };

export function MineView() {
  return (
    <div style={wrap}>
      <AppShell
        activeScreen="mine"
        titleCredits={1240}
        titleOres={[{ id: "coal", displayName: "Coal", amount: 380 }, { id: "gold", displayName: "Gold", amount: 12 }]}
        mine={{
          shafts,
          activeShaftId: "shaft-1",
          nodeTypeName: "Coal Seam",
          shaftName: "Upper Shaft",
          richnessTier: "Common",
          regenCount: 2,
          channels: [
            { id: "coal", displayName: "Coal", amount: 640, eligible: true },
            { id: "iron", displayName: "Iron", amount: 80, eligible: true },
          ],
          hitsLanded: 1,
          hitsRequired: 3,
          blockOreName: "Coal Seam",
          blockOreId: "coal",
          equippedPickaxeName: "Iron Pickaxe",
          canRefresh: false,
          refreshReason: "not-depleted",
          refreshLabel: "Resurvey · Free",
        }}
      />
    </div>
  );
}

export function ShopView() {
  return (
    <div style={wrap}>
      <AppShell
        activeScreen="shop"
        titleCredits={3750}
        titleOres={[{ id: "gold", displayName: "Gold", amount: 47 }]}
        shop={{
          credits: 3750,
          pickaxes: [
            { id: "rusty", displayName: "Rusty Pickaxe", tier: 0, yieldRange: "1–3", hardness: "Soft", density: "Low", status: "equipped" as const },
            { id: "iron", displayName: "Iron Pickaxe", tier: 1, yieldRange: "3–7", hardness: "Medium", density: "Medium", cost: 500, status: "next" as const, costProgress: 1 },
            { id: "steel", displayName: "Steel Pickaxe", tier: 2, yieldRange: "7–15", hardness: "Hard", density: "High", cost: 2500, status: "available" as const, costProgress: 0.9 },
          ],
          miners: [
            { id: "crawler", displayName: "Crawler Mk I", swingIntervalSec: 5, cost: 800, status: "owned" as const },
            { id: "mining-bot", displayName: "Mining Bot", swingIntervalSec: 3, cost: 3500, status: "locked" as const },
          ],
        }}
      />
    </div>
  );
}
