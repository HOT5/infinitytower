import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { CrawlerDroneIcon, MiningBotIcon, IndustrialRigIcon, QuantumArrayIcon, PickaxeIcon } from "../components/icons";
import type { AutoMinerTier } from "../../content/mining";

function minerIcon(tier: AutoMinerTier) {
  switch (tier.id) {
    case "crawler":    return <CrawlerDroneIcon />;
    case "mining-bot": return <MiningBotIcon />;
    case "industrial": return <IndustrialRigIcon />;
    case "quantum":    return <QuantumArrayIcon />;
    default:           return null;
  }
}

export function ShopScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const ownedMinerIds = new Set(state.mine.ownedMiners.map((m) => m.tierId));
  const equippedId = state.mine.equippedPickaxeId;
  const shopPickaxes = content.pickaxes;

  return (
    <div className="shop-screen">
      {/* ---- Left: Pickaxes ---- */}
      <div className="shop-col">
        <div className="shop-col__header">
          <span className="shop-col__title">Pickaxes</span>
        </div>

        {shopPickaxes.length === 0 ? (
          <p className="shop-empty">All pickaxes owned.</p>
        ) : (
          shopPickaxes.map((pick) => {
            const isEquipped = pick.id === equippedId;
            const isNext = pick.prereqTierId === equippedId;
            const isLocked = !isEquipped && !isNext;
            const canBuy = isNext && pick.upgradeCost !== undefined && state.mine.credits.gte(pick.upgradeCost);

            return (
              <div key={pick.id} className="shop-row">
                <span className="shop-row__icon" aria-hidden="true">
                  <PickaxeIcon size={20} />
                </span>
                <div className="shop-row__info">
                  <span className="shop-row__name">{pick.displayName}</span>
                  <span className="shop-row__desc">
                    {formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)} ore/hit
                  </span>
                </div>
                {pick.upgradeCost && !isEquipped && (
                  <span className="shop-row__price">{formatInt(pick.upgradeCost)} cr</span>
                )}
                {isEquipped ? (
                  <span className="shop-row__buy shop-row__buy--owned">Equipped</span>
                ) : isLocked ? (
                  <button type="button" className="shop-row__buy shop-row__buy--no" disabled>
                    Locked
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`shop-row__buy ${canBuy ? "shop-row__buy--ok" : "shop-row__buy--no"}`}
                    onClick={() => store.dispatch({ type: "buyUpgrade" })}
                    disabled={!canBuy}
                    aria-label={`Buy ${pick.displayName}`}
                  >
                    {canBuy ? "Buy" : "Locked"}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ---- Right: Auto Miners ---- */}
      <div className="shop-col">
        <div className="shop-col__header">
          <span className="shop-col__title">Auto Miners</span>
        </div>

        {content.autoMiners.map((tier) => {
          const isOwned = ownedMinerIds.has(tier.id);
          const prereqOwned = !tier.prereqTierId || ownedMinerIds.has(tier.prereqTierId);
          const isAvailable = !isOwned && prereqOwned;
          const isLocked = !isOwned && !prereqOwned;
          const canBuy = isAvailable && state.mine.credits.gte(tier.cost);

          return (
            <div key={tier.id} className="shop-row">
              <span className="shop-row__icon" aria-hidden="true">
                {minerIcon(tier)}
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
                <button
                  type="button"
                  className={`shop-row__buy ${canBuy ? "shop-row__buy--ok" : "shop-row__buy--no"}`}
                  onClick={() => store.dispatch({ type: "buyAutoMiner" })}
                  disabled={!canBuy}
                  aria-label={`Buy ${tier.displayName}`}
                >
                  {canBuy ? "Buy" : "Locked"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
