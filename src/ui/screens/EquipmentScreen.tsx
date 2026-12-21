import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { HARDNESS_LABELS, DENSITY_LABELS } from "../../content/mining";
import { researchUnlockState } from "../../engine/research";
import { formatInt } from "../../lib/format";
import { AutoMinerCard } from "../components/AutoMinerCard";
import { LockIcon, MinerIcon } from "../components/icons";
import { pickaxeRarity, rarClass } from "../components/rarity";
import { DurabilityReadout, MaterialsRow } from "../components/ToolBits";
import { coversCost } from "../components/toolChecks";

export function EquipmentScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const pick = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  // 030 (R5): a research-locked tier is not advertised as the next pick until
  // its unlock node is researched; ungated/unlocked tiers behave as before.
  const researchedIds = state.mine.research?.researchedNodeIds ?? [];
  const nextPick = pick
    ? content.pickaxes.find(
        (p) =>
          p.prereqTierId === pick.id &&
          researchUnlockState(content, researchedIds, "unlockToolTier", p.id) !== "locked",
      )
    : undefined;
  // 028 (SC-002): crafting replaces credit purchase — Craft is enabled iff
  // the live stock covers the recipe (prereq is the equipped tier = owned).
  const canCraft = nextPick?.recipe ? coversCost(nextPick.recipe, state.mine.inventory) : false;
  // Ever-owned set (owner decision 2026-12-16): unlocks and equipability key
  // off ownership, not the equipped pickaxe. Equipped always counts as owned.
  const ownedIds = new Set([...(state.mine.ownedPickaxeIds ?? []), state.mine.equippedPickaxeId]);

  if (!pick) {
    return (
      <div className="eq-screen eq-screen--empty" aria-label="Equipment">
        <p className="eq-empty">No pickaxe equipped.</p>
      </div>
    );
  }

  // 037 (R3, contract §2.2): Repair enablement = worn AND the flat repair
  // cost covered — mirrors of the reducer's reject paths, never replacements.
  const heroDur = state.mine.pickaxeDurability?.[pick.id] ?? pick.durabilityMax;
  const heroCanRepair =
    heroDur.lt(pick.durabilityMax) && coversCost(pick.repairCost, state.mine.inventory);

  return (
    <div className="eq-screen" aria-label="Equipment">
      {/* Equipped card */}
      <div className="eq-hero">
        <p className="eq-slot-label">Equipped</p>
        <span className="eq-card__name">{pick.displayName}</span>
        <div className="eq-card__stats">
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Yield</span>
            <span className="eq-card__stat-value">{formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)} ore</span>
          </div>
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Hardness</span>
            <span className="eq-card__stat-value">{HARDNESS_LABELS[pick.maxHardnessTier] ?? `H${pick.maxHardnessTier}`}</span>
          </div>
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Density</span>
            <span className="eq-card__stat-value">{DENSITY_LABELS[pick.maxDensityTier] ?? `D${pick.maxDensityTier}`}</span>
          </div>
        </div>
        {/* 028 FR-008: durability readout + repair on the equipped tool.
            037 (FR-004/FR-005, R3): the 028 `durability < max` render guard is
            DELETED — Repair is always visible for the owned tool, disabled
            (never hidden) at full durability or short materials; the reason
            rides the visible pair + materials row (design-notes D3). */}
        <div className="eq-hero__dur">
          <DurabilityReadout tier={pick} current={heroDur} />
          {/* 037 (R4/D4, contract §2.5): have/need chips immediately LEFT of
              the Repair control — the FULL row at every state (never
              shortOnly), mirroring the Craft card's materials display. */}
          <MaterialsRow entries={pick.repairCost} inventory={state.mine.inventory} />
          <button
            type="button"
            className="sketch-btn eq-hero__repair"
            onClick={() => store.dispatch({ type: "repairPickaxe", tierId: pick.id })}
            disabled={!heroCanRepair}
            aria-label={`Repair ${pick.displayName}`}
          >
            Repair
          </button>
        </div>
      </div>

      {/* Next tier card */}
      {nextPick ? (
        <div className="eq-upgrade-preview">
          <p className="eq-slot-label">Next Tier</p>
          <span className="eq-card__name">{nextPick.displayName}</span>
          <div className="eq-card__stats">
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Yield</span>
              <span className="eq-card__stat-value">{formatInt(nextPick.yieldMin)}–{formatInt(nextPick.yieldMax)} ore</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Hardness</span>
              <span className="eq-card__stat-value">{HARDNESS_LABELS[nextPick.maxHardnessTier] ?? `H${nextPick.maxHardnessTier}`}</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Density</span>
              <span className="eq-card__stat-value">{DENSITY_LABELS[nextPick.maxDensityTier] ?? `D${nextPick.maxDensityTier}`}</span>
            </div>
            <div className="eq-card__stat eq-card__stat--plain">
              <span className="eq-card__stat-label">Materials</span>
              <MaterialsRow entries={nextPick.recipe ?? []} inventory={state.mine.inventory} />
            </div>
          </div>
          {ownedIds.has(nextPick.id) ? (
            <span className="eq-craft-owned">Owned — equip it from the ladder below.</span>
          ) : (
            // 034: the requirements live exactly once — the Materials stat row
            // above; the below-Craft shortOnly duplicate was deleted (FR-001).
            <button
              type="button"
              className={`sketch-btn${canCraft ? " sketch-btn--primary" : ""}`}
              onClick={() => store.dispatch({ type: "craftPickaxe", tierId: nextPick.id })}
              disabled={!canCraft}
            >
              Craft
            </button>
          )}
        </div>
      ) : (
        <div className="eq-upgrade-preview eq-upgrade-preview--maxed">
          <p className="eq-slot-label">Upgrades</p>
          <span className="eq-card__name eq-card__name--maxed">Max tier</span>
          <p className="eq-empty">Every pickaxe tier crafted.</p>
        </div>
      )}

      {/* Pickaxe ladder */}
      <section className="panel-face eq-ladder" aria-label="Pickaxe ladder">
        <header className="panel-face__head">
          <span className="eyebrow">Pickaxe ladder</span>
          <span className="shop-col__summary">tier {pick.tier} / {content.pickaxes.length}</span>
        </header>
        <div className="panel-face__body">
          <div className="eq-ladder__grid">
            {content.pickaxes.map((p) => {
              const owned = ownedIds.has(p.id);
              const equipped = p.id === pick.id;
              // 037 (contract §2.2/§2.6): every owned card computes its own
              // durability + repair enablement independently (US2 scenario 6).
              const current = state.mine.pickaxeDurability?.[p.id] ?? p.durabilityMax;
              const canRepair =
                current.lt(p.durabilityMax) && coversCost(p.repairCost, state.mine.inventory);
              return (
                <div
                  key={p.id}
                  className={`item-card eq-ladder-card ${rarClass(pickaxeRarity(p.tier))}${equipped ? " eq-ladder-card--equipped" : ""}${owned ? "" : " eq-ladder-card--locked"}`}
                  tabIndex={0}
                >
                  <div className="eq-ladder-card__top">
                    <span className="eq-ladder-card__tier">{p.tier}</span>
                    <span className="eq-ladder-card__name">{p.displayName}</span>
                    {!owned && (
                      <span className="eq-ladder-card__lock" aria-hidden="true">
                        <LockIcon />
                      </span>
                    )}
                  </div>
                  <span className="eq-ladder-card__meta">
                    {formatInt(p.yieldMin)}–{formatInt(p.yieldMax)} ore · H{p.maxHardnessTier} D{p.maxDensityTier}
                  </span>
                  {owned && (
                    <div className="eq-ladder-card__dur">
                      <DurabilityReadout tier={p} current={current} />
                    </div>
                  )}
                  {/* 037 (FR-004, R3): the `durability < max` render guard is
                      DELETED — Repair renders whenever the tool is owned.
                      D4 row: materials chips LEFT, Repair at the right edge;
                      the row carries the card's bottom-pin (margin-top:auto —
                      the button's old __equip class is dropped). */}
                  {owned && (
                    <span className="eq-ladder-card__repair-row">
                      {/* R4/contract §2.5: the FULL have/need row at every
                          state — visible beside the ENABLED control too. */}
                      <MaterialsRow entries={p.repairCost} inventory={state.mine.inventory} />
                      <button
                        type="button"
                        className="sketch-btn eq-ladder-card__repair"
                        onClick={() => store.dispatch({ type: "repairPickaxe", tierId: p.id })}
                        disabled={!canRepair}
                        aria-label={`Repair ${p.displayName}`}
                      >
                        Repair
                      </button>
                    </span>
                  )}
                  {owned && !equipped && (
                    <button
                      type="button"
                      className="sketch-btn eq-ladder-card__equip"
                      onClick={() => store.dispatch({ type: "equipPickaxe", pickaxeId: p.id })}
                      aria-label={`Equip ${p.displayName}`}
                    >
                      Equip
                    </button>
                  )}
                  <span className="tip" role="tooltip">
                    <span className="tip__title">{p.displayName}</span>
                    <span className="tip__row"><span>Yield</span><b>{formatInt(p.yieldMin)}–{formatInt(p.yieldMax)} ore</b></span>
                    <span className="tip__row"><span>Hardness</span><b>{HARDNESS_LABELS[p.maxHardnessTier] ?? `H${p.maxHardnessTier}`}</b></span>
                    <span className="tip__row"><span>Density</span><b>{DENSITY_LABELS[p.maxDensityTier] ?? `D${p.maxDensityTier}`}</b></span>
                    <span className="tip__row"><span>Hits / swing</span><b>{p.hitsPerSwing}</b></span>
                    <span className="tip__row"><span>Status</span><b>{equipped ? "Equipped" : owned ? "Owned" : "Locked"}</b></span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Automation section */}
      <section className="panel-face eq-automation" aria-label="Automation">
        <header className="panel-face__head">
          <span className="eyebrow">Automation</span>
          <span className="shop-col__summary">
            {state.mine.ownedMiners.length > 0 ? `${state.mine.ownedMiners.length} rig${state.mine.ownedMiners.length !== 1 ? "s" : ""}` : ""}
          </span>
        </header>
        <div className="panel-face__body">
          {state.mine.ownedMiners.length === 0 ? (
            <>
              <p className="ops-hint">No auto-miners yet — the Store sells them. Assigned rigs swing for you on their shaft.</p>
              <div className="eq-roster">
                {content.autoMiners.map((tier) => (
                  <div className="ops-row" key={tier.id}>
                    <span className="ops-row__ico ops-row__ico--miner">
                      <MinerIcon minerId={tier.id} size={14} />
                    </span>
                    <span className="ops-row__name">
                      {tier.displayName}
                      <span className="ops-row__sub">in the Store</span>
                    </span>
                    <span className="ops-row__val ops-row__val--gold">{formatInt(tier.cost)} cr</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="eq-automation__grid">
              {state.mine.ownedMiners.map((miner) => {
                const tier = content.autoMiners.find((t) => t.id === miner.tierId);
                if (!tier) return null;
                return <AutoMinerCard key={miner.tierId} miner={miner} tier={tier} state={state} />;
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}