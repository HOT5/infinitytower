import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { HARDNESS_LABELS, DENSITY_LABELS } from "../../content/mining";
import { store } from "../../state/store";
import { formatInt } from "../../lib/format";
import { MinerIcon, PickaxeIcon } from "../components/icons";
import { OpsColumn } from "../components/OpsColumn";
import { minerRarity, pickaxeRarity, rarClass } from "../components/rarity";

export function ShopScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const ownedMinerIds = new Set(state.mine.ownedMiners.map((m) => m.tierId));
  const equippedId = state.mine.equippedPickaxeId;
  const equippedTier = content.pickaxes.find((p) => p.id === equippedId)?.tier ?? 1;
  const shopPickaxes = content.pickaxes;

  return (
    <div className="shop-screen">
      {/* ---- Pickaxes ---- */}
      <section className="panel-face shop-col" aria-label="Pickaxe shop">
        <header className="panel-face__head shop-col__header">
          <span className="shop-col__title">Pickaxes</span>
          <span className="shop-col__summary">tier {equippedTier} / {shopPickaxes.length}</span>
        </header>
        <div className="shop-col__body">
          {shopPickaxes.length === 0 ? (
            <p className="shop-empty">All pickaxes owned.</p>
          ) : (
            shopPickaxes.map((pick) => {
              const isEquipped = pick.id === equippedId;
              const isNext = pick.prereqTierId === equippedId;
              const isLocked = !isEquipped && !isNext;
              const canBuy = isNext && pick.upgradeCost !== undefined && state.mine.credits.gte(pick.upgradeCost);

              return (
                <div
                  key={pick.id}
                  className={`item-card shop-row ${rarClass(pickaxeRarity(pick.tier))}`}
                  tabIndex={0}
                >
                  <span className="shop-row__icon" aria-hidden="true">
                    <PickaxeIcon size={20} />
                  </span>
                  <div className="shop-row__info">
                    <span className="shop-row__name">{pick.displayName}</span>
                    <span className="shop-row__desc">
                      {formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)} ore/hit
                    </span>
                  </div>
                  {/* Always rendered (empty when N/A) so the fixed price column
                      keeps buy buttons aligned on equipped rows. */}
                  <span className="shop-row__price">
                    {pick.upgradeCost && !isEquipped ? `${formatInt(pick.upgradeCost)} cr` : ""}
                  </span>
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
                  <span className="tip tip--below" role="tooltip">
                    <span className="tip__title">{pick.displayName}</span>
                    <span className="tip__row"><span>Yield</span><b>{formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)} ore</b></span>
                    <span className="tip__row"><span>Hardness</span><b>{HARDNESS_LABELS[pick.maxHardnessTier] ?? `H${pick.maxHardnessTier}`}</b></span>
                    <span className="tip__row"><span>Density</span><b>{DENSITY_LABELS[pick.maxDensityTier] ?? `D${pick.maxDensityTier}`}</b></span>
                    <span className="tip__row"><span>Hits / swing</span><b>{pick.hitsPerSwing}</b></span>
                  </span>
                </div>
              );
            })
          )}
          <p className="ops-hint">Each pickaxe unlocks the next tier — buy them in order.</p>
        </div>
      </section>

      {/* ---- Auto Miners ---- */}
      <section className="panel-face shop-col" aria-label="Auto-miner shop">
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

      <OpsColumn />
    </div>
  );
}