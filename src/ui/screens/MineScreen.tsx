/**
 * MineScreen — composition root for the v5 mining game (design-notes.md §4.5).
 *
 * The only "screen" in MVP. Reads the live MiningState via
 * `useSyncExternalStore` over the singleton store, derives the active site +
 * the per-swing yield delta, and wires the four panels to dispatch actions.
 *
 * Per-swing yield delta is the diff between this render's ore total and the
 * previous render's ore total, captured in a ref so the float-pop only fires
 * on the swing that produced it (not on every re-render). The monotonically-
 * increasing `floatKey` forces React to remount the float element so the CSS
 * keyframe replays even on identical consecutive yields.
 */
import { useRef } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { Decimal } from "../../lib/decimal";
import { store } from "../../state/store";
import { Inventory } from "../components/Inventory";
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

interface YieldFloat {
  value: Decimal | null;
  key: number;
}

export function MineScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const siteDef = firstSite(state.mine.activeMineId);
  const site = state.mine.sites[siteDef.id];

  // Per-swing yield float: detect ore increases vs. previous render. Sell All
  // and Buy Upgrade actions either decrease ore or leave it unchanged, so a
  // positive delta is unambiguously a swing yield.
  const prevOreRef = useRef<Decimal>(state.mine.inventory.ore);
  const floatRef = useRef<YieldFloat>({ value: null, key: 0 });
  if (state.mine.inventory.ore.gt(prevOreRef.current)) {
    floatRef.current = {
      value: state.mine.inventory.ore.sub(prevOreRef.current),
      key: floatRef.current.key + 1,
    };
  }
  prevOreRef.current = state.mine.inventory.ore;

  // Node-type lookup for the panel header.
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId);
  if (!nodeType) throw new Error(`nodeTypeId "${siteDef.nodeTypeId}" missing`);

  return (
    <div className="mine-screen">
      <div className="mine-screen__top">
        <VeinPanel
          site={site}
          startingRemaining={siteDef.startingRemaining}
          nodeType={nodeType}
        />
        <ToolPanel
          pickaxes={content.pickaxes}
          equippedPickaxeId={state.mine.equippedPickaxeId}
          credits={state.mine.credits}
          onBuy={() => store.dispatch({ type: "buyUpgrade" })}
        />
      </div>
      <div className="mine-screen__bottom">
        <SwingButton
          depleted={site.remaining.lte(0)}
          lastYield={floatRef.current.value}
          floatKey={floatRef.current.key}
          onSwing={() => store.dispatch({ type: "swing" })}
        />
        <Inventory
          ore={state.mine.inventory.ore}
          credits={state.mine.credits}
          sellPrice={content.tuning.sellPrice}
          onSellAll={() => store.dispatch({ type: "sellAll" })}
        />
      </div>
      {/* Header mine display name is read by App.tsx via the same content lookup
          (single source of truth — see App.tsx) so it isn't re-rendered here. */}
    </div>
  );
}
