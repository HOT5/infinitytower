/**
 * ToolPanel — vertical list of every pickaxe tier (design-notes.md §4.4).
 *
 * Stateless: takes the full pickaxe ladder, the equipped id, the owned set,
 * live durability + inventory, and the equip/craft/repair callbacks. Per-row
 * state (equipped / next-up / locked / craftable / repairable) is derived
 * inline as pure predicates over props — no separate selector module
 * (Principle X ponytail, rung 3).
 *
 * 028: credit purchase is GONE (SC-002) — the next-tier action is **Craft**
 * (enabled iff stock covers the recipe; otherwise the missing materials are
 * listed), every owned row shows its durability readout, and a tool below
 * max durability offers **Repair** (FR-007/FR-008, contracts §6).
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import { content } from "../../content";
import { HARDNESS_LABELS, DENSITY_LABELS, type PickaxeTier } from "../../content/mining";
import { researchUnlockState } from "../../engine/research";
import { DurabilityReadout, MaterialsRow } from "./ToolBits";
import { coversCost } from "./toolChecks";

export interface ToolPanelProps {
  pickaxes: PickaxeTier[];
  equippedPickaxeId: string;
  /** Pickaxe ids the player has ever owned; owned rows get Equip + durability. */
  ownedPickaxeIds?: string[];
  /** 028: durability per owned tier id; absent key = FULL (data-model §2). */
  pickaxeDurability?: Record<string, Decimal>;
  /** Live inventory — drives craft/repair enablement + missing-materials lists. */
  inventory?: Record<string, Decimal>;
  /** 030: researched research-node ids; a research-locked tier is never in the craftable set (R5). */
  researchedIds?: string[];
  title?: string;
  /** When true: no sketch-card wrapper, no title/summary — just the list. */
  bare?: boolean;
  onCraft: (pickaxeId: string) => void;
  onRepair: (pickaxeId: string) => void;
  onEquip: (pickaxeId: string) => void;
}

function deltaLine(equipped: PickaxeTier, next: PickaxeTier): string | null {
  const dyMin = next.yieldMin.minus(equipped.yieldMin).toNumber();
  const dyMax = next.yieldMax.minus(equipped.yieldMax).toNumber();
  const dh = next.maxHardnessTier !== equipped.maxHardnessTier;
  const dd = next.maxDensityTier !== equipped.maxDensityTier;
  const parts: string[] = [];
  if (dyMin !== 0 || dyMax !== 0) {
    const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
    parts.push(`${sign(dyMin)}–${sign(dyMax)} ore`);
  }
  if (dh) parts.push(`H${equipped.maxHardnessTier}→H${next.maxHardnessTier}`);
  if (dd) parts.push(`D${equipped.maxDensityTier}→D${next.maxDensityTier}`);
  if (parts.length === 0) return null;
  return `Δ ${parts.join(" · ")}`;
}

export function ToolPanel({
  pickaxes,
  equippedPickaxeId,
  ownedPickaxeIds,
  pickaxeDurability,
  inventory = {},
  researchedIds = [],
  onCraft,
  onRepair,
  onEquip,
  title = "Equipment",
  bare = false,
}: ToolPanelProps) {
  const equipped = pickaxes.find((t) => t.id === equippedPickaxeId);
  const nextTier = pickaxes.find((t) => t.prereqTierId === equippedPickaxeId);

  return (
    <section className={`mine-tools${bare ? "" : " sketch-card"}`} aria-label="Equipment">
      {!bare && <h2 className="mine-tools__title">{title}</h2>}
      {!bare && equipped && (
        <p className="mine-tools__summary">
          Equipped cap: {HARDNESS_LABELS[equipped.maxHardnessTier] ?? `H${equipped.maxHardnessTier}`} ·{" "}
          {DENSITY_LABELS[equipped.maxDensityTier] ?? `D${equipped.maxDensityTier}`}
          {nextTier ? ` · Next: ${nextTier.displayName}` : " · Max tier"}
        </p>
      )}
      <ul className="mine-tools__list">
        {pickaxes.map((tier) => {
          const tierEquipped = tier.id === equippedPickaxeId;
          // Owned (ever-owned) rows offer Equip + durability + Repair; the
          // craft flow stays for the next tier only when it is not owned yet.
          const tierOwned = tierEquipped || (ownedPickaxeIds ?? []).includes(tier.id);
          const isNextUp =
            !tierEquipped &&
            !tierOwned &&
            tier.prereqTierId === equippedPickaxeId &&
            tier.recipe !== undefined &&
            researchUnlockState(content, researchedIds, "unlockToolTier", tier.id) !== "locked";
          const locked = !tierEquipped && !tierOwned && !isNextUp;
          const craftable = isNextUp && coversCost(tier.recipe!, inventory);
          const durability = pickaxeDurability?.[tier.id] ?? tier.durabilityMax;
          const belowMax = durability.lt(tier.durabilityMax);
          const repairable =
            tierOwned && belowMax && coversCost(tier.repairCost, inventory);
          const itemClass =
            "mine-tools__item" +
            (tierEquipped ? " mine-tools__item--equipped" : locked ? " mine-tools__item--locked" : "");
          const delta = isNextUp && equipped ? deltaLine(equipped, tier) : null;

          return (
            <li key={tier.id} className={itemClass}>
              <div className="mine-tools__info">
                <span className="mine-tools__rank" aria-label={`Tier ${tier.tier}`}>
                  {tier.tier}
                </span>
                <div className="mine-tools__info-body">
                  <span className="mine-tools__name">{tier.displayName}</span>
                  <span className="mine-tools__meta">
                    <span className="mine-tools__yield">
                      {formatInt(tier.yieldMin)}–{formatInt(tier.yieldMax)} ore
                    </span>
                    <span className="mine-tools__thresholds">
                      {HARDNESS_LABELS[tier.maxHardnessTier] ?? `H${tier.maxHardnessTier}`} ·{" "}
                      {DENSITY_LABELS[tier.maxDensityTier] ?? `D${tier.maxDensityTier}`}
                    </span>
                  </span>
                  {delta && <p className="mine-tools__delta">{delta}</p>}
                  {tierOwned && (
                    <span className="mine-tools__dur-row">
                      <DurabilityReadout tier={tier} current={durability} />
                      {belowMax && (
                        <button
                          type="button"
                          className="sketch-btn mine-tools__repair"
                          onClick={() => onRepair(tier.id)}
                          disabled={!repairable}
                          aria-label={`Repair ${tier.displayName}`}
                        >
                          Repair
                        </button>
                      )}
                    </span>
                  )}
                </div>
              </div>
              {tierEquipped ? (
                <span className="mine-tools__equipped-tag">Equipped</span>
              ) : tierOwned ? (
                <button
                  type="button"
                  className="sketch-btn mine-tools__equip"
                  onClick={() => onEquip(tier.id)}
                  aria-label={`Equip ${tier.displayName}`}
                >
                  Equip
                </button>
              ) : locked ? (
                <span className="mine-tools__lock" aria-label="Locked">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z" />
                  </svg>
                </span>
              ) : tier.recipe ? (
                <span className="mine-tools__craft">
                  <button
                    type="button"
                    className={`mine-tools__buy sketch-btn${craftable ? " sketch-btn--primary" : ""}`}
                    onClick={() => onCraft(tier.id)}
                    disabled={!craftable}
                    aria-label={`Craft ${tier.displayName}`}
                  >
                    <span className="sketch-btn__icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 14 L12 8 L18 14" />
                      </svg>
                    </span>
                    Craft
                  </button>
                  {!craftable && (
                    <MaterialsRow
                      entries={tier.recipe}
                      inventory={inventory}
                      shortOnly
                      className="mine-tools__missing"
                    />
                  )}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}