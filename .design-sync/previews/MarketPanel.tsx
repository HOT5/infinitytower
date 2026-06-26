import { MarketPanel } from "infinity-miner-ds";

const wrap = { width: 520, padding: 16 };

export function ActiveMarket() {
  return (
    <div style={wrap}>
      <MarketPanel
        ores={[
          { id: "coal", displayName: "Coal", price: 3, stock: 500 },
          { id: "iron", displayName: "Iron", price: 12, stock: 200 },
          { id: "gold", displayName: "Gold", price: 85, stock: 50 },
        ]}
        secondsUntilTick={28}
        payoutTotal={4710}
        canSell
        onSellAll={() => {}}
        onSellOre={() => {}}
      />
    </div>
  );
}

export function MarketEmpty() {
  return (
    <div style={wrap}>
      <MarketPanel
        ores={[
          { id: "coal", displayName: "Coal", price: 3, stock: 500 },
          { id: "iron", displayName: "Iron", price: 12, stock: 200 },
        ]}
        secondsUntilTick={12}
        payoutTotal={0}
        canSell={false}
      />
    </div>
  );
}

export function PriceTick() {
  return (
    <div style={wrap}>
      <MarketPanel
        ores={[
          { id: "coal", displayName: "Coal", price: 5, stock: 500 },
          { id: "iron", displayName: "Iron", price: 18, stock: 200 },
          { id: "gold", displayName: "Gold", price: 120, stock: 50 },
          { id: "quartz", displayName: "Quartz", price: 9, stock: 300 },
        ]}
        secondsUntilTick={3}
        payoutTotal={2880}
        canSell
        onSellAll={() => {}}
      />
    </div>
  );
}
