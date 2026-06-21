/**
 * MineScreen — composition root for the v6 mining game (013 multi-channel).
 *
 * 3-row grid (`auto auto 1fr`):
 *  - `__top`    — VeinPanel + ToolPanel side-by-side
 *  - `__mid`    — Inventory + MarketPanel side-by-side (NEW row in 013)
 *  - `__bottom` — SwingButton hero centered
 *
 * Per-channel inventory delta tracking (vs 012's single-channel sum):
 *  After every render, we snapshot `state.mine.inventory` channel-by-channel
 *  into a ref. On the NEXT render, if exactly one channel grew, that channel's
 *  display name is the `lastChannelName` and the delta is the `lastYield`
 *  for the swing receipt. Sell All zeroes every channel (no positive delta),
 *  and Buy Upgrade doesn't touch inventory — so a positive single-channel
 *  delta is unambiguously a swing yield.
 *
 *  Why not just diff Σinventory like 012? Because the receipt needs the
 *  PICKED channel name (e.g. "+3 COPPER"), not the aggregate. The resolver
 *  picks exactly one channel per non-depleted swing (yields[picked] > 0,
 *  yields[others] = 0) so the "find the single positive delta" trick is
 *  the cheapest way to get the name without piping the resolver result
 *  through the store reducer back into the UI.
 */
import { useRef } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { Decimal, ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import { Inventory } from "../components/Inventory";
import { MarketPanel } from "../components/MarketPanel";
import { SwingButton } from "../components/SwingButton";
import { ToolPanel } from "../components/ToolPanel";
import { VeinPanel } from "../components/VeinPanel";

/** Read the first site of the active mine — MVP has exactly one. */
function firstSite(activeMineId: string) {
  const mine = content.mines.find((m) => m.id === activeMineId);
  if (!mine || mine.sites.length === 0) {
    throw new Error(`active mine "${activeMineId}" has no sites`);
  }
  return mine.sites[0];
}

/** Σ over a `Decimal`-valued record. */
function sumDecimalMap(map: Record<string, Decimal>): Decimal {
  return Object.values(map).reduce((a, x) => a.add(x), ZERO);
}

interface YieldFloat {
  value: Decimal | null;
  channelName: string | null;
  key: number;
}

export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const siteDef = firstSite(state.mine.activeMineId);
  const site = state.mine.sites[siteDef.id];

  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType) throw new Error(`nodeTypeId "${siteDef.nodeTypeId}" missing`);

  const remainingTotal = sumDecimalMap(site.remaining);

  // Per-swing yield float: find the single channel whose inventory increased
  // vs the previous render. Sell All decreases every channel; Buy Upgrade
  // doesn't touch inventory; so a positive single-channel delta means swing.
  const prevInvRef = useRef<Record<string, Decimal>>(state.mine.inventory);
  const floatRef = useRef<YieldFloat>({ value: null, channelName: null, key: 0 });
  let pickedOre: { id: string; displayName: string } | null = null;
  let pickedDelta: Decimal = ZERO;
  for (const ore of content.oreTypes) {
    const before = prevInvRef.current[ore.id] ?? ZERO;
    const now = state.mine.inventory[ore.id] ?? ZERO;
    if (now.gt(before)) {
      // TODO(future-multi-yield-spec): resolver guarantees ≤1 positive per swing,
      // so the first (= only) match is the picked channel. If a future spec ever
      // yields multiple channels per swing, the receipt would need a different shape.
      pickedOre = ore;
      pickedDelta = now.sub(before);
      break;
    }
  }
  if (pickedOre) {
    floatRef.current = {
      value: pickedDelta,
      channelName: pickedOre.displayName,
      key: floatRef.current.key + 1,
    };
  }
  prevInvRef.current = state.mine.inventory;

  // Expected sell-all payout — matches engine/economy.ts::sellAll byte-for-byte
  // (Σ inventory[c] × prices[c]). Recomputed each render; cheap (≤ 3 channels).
  let payoutTotal = ZERO;
  for (const ore of content.oreTypes) {
    const bal = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    payoutTotal = payoutTotal.add(bal.mul(price));
  }
  const canSell = payoutTotal.gt(0);

  return (
    <div className="mine-screen">
      <div className="mine-screen__top">
        <VeinPanel
          remaining={site.remaining}
          regenCount={site.regenCount}
          nodeType={nodeType}
          oreTypes={content.oreTypes}
        />
        <ToolPanel
          pickaxes={content.pickaxes}
          equippedPickaxeId={state.mine.equippedPickaxeId}
          credits={state.mine.credits}
          onBuy={() => store.dispatch({ type: "buyUpgrade" })}
        />
      </div>
      <div className="mine-screen__mid">
        <Inventory inventory={state.mine.inventory} oreTypes={content.oreTypes} />
        <MarketPanel
          oreTypes={content.oreTypes}
          market={state.market}
          tickIntervalMs={content.marketTuning.tickIntervalMs}
          payoutTotal={payoutTotal}
          canSell={canSell}
          onSellAll={() => store.dispatch({ type: "sellAll" })}
          onSettle={(nowMs) => store.dispatch({ type: "settleMarket", nowMs })}
        />
      </div>
      <div className="mine-screen__bottom">
        <SwingButton
          depleted={remainingTotal.lte(0)}
          lastYield={floatRef.current.value}
          lastChannelName={floatRef.current.channelName}
          floatKey={floatRef.current.key}
          onSwing={() => store.dispatch({ type: "swing" })}
        />
      </div>
    </div>
  );
}
