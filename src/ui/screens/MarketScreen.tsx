/** MarketScreen — dedicated market view (014-ui-nav-redesign US5). */
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import { MarketPanel } from "../components/MarketPanel";

// ponytail: stable no-op — App.tsx background ticker owns settlement (FR-016);
// passing a live arrow here would re-trigger MarketPanel's useEffect every render.
const noopSettle = (_nowMs: number) => {};

export function MarketScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  let payoutTotal = ZERO;
  for (const ore of content.oreTypes) {
    const bal = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    payoutTotal = payoutTotal.add(bal.mul(price));
  }
  return (
    <MarketPanel
      oreTypes={content.oreTypes}
      market={state.market}
      tickIntervalMs={content.marketTuning.tickIntervalMs}
      inventory={state.mine.inventory}
      payoutTotal={payoutTotal}
      canSell={payoutTotal.gt(0)}
      onSellAll={() => store.dispatch({ type: "sellAll" })}
      onSellOre={(oreId) => store.dispatch({ type: "sellOre", oreId })}
      onSettle={noopSettle}
    />
  );
}
