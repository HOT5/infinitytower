import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { MinerIcon } from "../components/icons";
import { minerRarity, rarClass } from "../components/rarity";

export function ShopScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const ownedMinerIds = new Set(state.mine.ownedMiners.map((m) => m.tierId));

  return (
    <div className="shop-screen">
      {/* 028 (SC-002): the Pickaxes purchase section is GONE — crafting
          replaces credit purchase entirely; tool tiers live in Equipment. */}
      {/* ---- Auto Miners ---- */}
      <section className="panel-face shop-col" aria-label="Auto-miner store">
        <header className="panel-face__head shop-col__header">
          <span className="shop-col__title">Auto Miners</span>
          <span className="shop-col__summary">{ownedMinerIds.size} / {content.autoMiners.length} owned</span>
        </header>
        <div className="shop-col__body">
          {content.autoMiners.map((tier, idx) => {
            const isOwned = ownedMinerIds.has(tier.id);
            const prereqOwned = !tier.prereqTierId || ownedMinerIds.has(tier.prereqTierId);
            const isAvailable = !isOwned && prereqOwned;
            const isLocked = !isOwned && !prereqOwned;
            const canBuy = isAvailable && state.mine.credits.gte(tier.cost);

            return (
              <div
                key={tier.id}
                className={`item-card shop-row ${rarClass(minerRarity(idx))}`}
                tabIndex={0}
              >
                <span className="shop-row__icon" aria-hidden="true">
                  <MinerIcon minerId={tier.id} size={20} />
                </span>
                <div className="shop-row__info">
                  <span className="shop-row__name">{tier.displayName}</span>
                  <span className="shop-row__desc">
                    swing every {tier.swingIntervalMs / 1000}s
                  </span>
                </div>
                <span className="shop-row__price">{formatInt(tier.cost)} cr</span>
                {isOwned ? (
                  <span className="shop-row__buy shop-row__buy--owned">Owned</span>
                ) : isLocked ? (
                  <button type="button" className="shop-row__buy shop-row__buy--no" disabled>
                    Locked
                  </button>
                ) : (
                  /* 043 (F-05): available-but-unaffordable reads "Buy" (disabled)
                     with the shortfall in the accessible name — never "Locked". */
                  <button
                    type="button"
                    className={`shop-row__buy ${canBuy ? "shop-row__buy--ok" : "shop-row__buy--no"}`}
                    onClick={() => store.dispatch({ type: "buyAutoMiner" })}
                    disabled={!canBuy}
                    aria-label={
                      canBuy
                        ? `Buy ${tier.displayName}`
                        : `Buy ${tier.displayName}: Need ${formatInt(tier.cost.sub(state.mine.credits))} cr`
                    }
                  >
                    Buy
                  </button>
                )}
                <span className="tip tip--below" role="tooltip">
                  <span className="tip__title">{tier.displayName}</span>
                  <span className="tip__row"><span>Swing</span><b>every {tier.swingIntervalMs / 1000}s</b></span>
                  <span className="tip__row"><span>Upgrades</span><b>{tier.upgrades.length}</b></span>
                  <span className="tip__row"><span>Cost</span><b>{formatInt(tier.cost)} cr</b></span>
                </span>
              </div>
            );
          })}
          <p className="ops-hint">Rigs swing on their assigned shaft — manage shafts and upgrades in Equipment.</p>
        </div>
      </section>
    </div>
  );
}