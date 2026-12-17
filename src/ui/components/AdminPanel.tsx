/**
 * Dev-only admin panel (owner request) — rendered inside the Settings menu,
 * gated by ADMIN_ENABLED (src/lib/admin.ts: build-time DEV flag AND localhost
 * hostname). Every grant dispatches the store's `adminGrant` action, so state
 * stays consistent through the same reducer seam as every purchase; no
 * save-schema change. Charcoal Forge theme, dense label-left / buttons-right
 * rows in a scrollable well so the 312px settings card never overflows.
 */
import type { ReactNode } from "react";
import { content } from "../../content";
import { backpackUpgradeLevel } from "../../engine/economy";
import type { MiningState } from "../../engine/model";
import { store, type AdminGrant } from "../../state/store";
import { OreIcon } from "./OreIcon";

function grant(g: AdminGrant): void {
  store.dispatch({ type: "adminGrant", grant: g });
}

function Btn({ g, disabled, children }: { g: AdminGrant; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      className="sketch-btn admin-grant-btn"
      disabled={disabled}
      onClick={() => grant(g)}
    >
      {children}
    </button>
  );
}

function Row({ label, icon, buttons }: { label: string; icon?: ReactNode; buttons: ReactNode }) {
  return (
    <div className="admin-row">
      <span className="admin-row__label">
        {icon}
        <span>{label}</span>
      </span>
      <span className="admin-row__buttons">{buttons}</span>
    </div>
  );
}

export function AdminPanel({ state }: { state: MiningState }) {
  const ownedPickaxes = new Set(state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId]);
  ownedPickaxes.add(state.mine.equippedPickaxeId);
  const allShaftsUnlocked = content.mines.every((m) => state.mine.unlockedShaftIds.includes(m.id));

  return (
    <div className="admin-panel">
      <span className="admin-panel__tag eyebrow">Dev only — admin</span>
      <div className="admin-well">
        <p className="eyebrow admin-section">Currency</p>
        <Row
          label="Credits"
          buttons={
            <>
              <Btn g={{ kind: "credits", amount: 1 }}>+1</Btn>
              <Btn g={{ kind: "credits", amount: 2 }}>+2</Btn>
              <Btn g={{ kind: "credits", amount: 100 }}>+100</Btn>
              <Btn g={{ kind: "credits", amount: 10_000 }}>+10k</Btn>
              <Btn g={{ kind: "credits", amount: 1_000_000 }}>+1M</Btn>
            </>
          }
        />
        {content.oreTypes.map((ore) => (
          <Row
            key={ore.id}
            label={ore.displayName}
            icon={<OreIcon oreId={ore.id} size={14} />}
            buttons={
              <>
                <Btn g={{ kind: "ore", oreId: ore.id, amount: 1 }}>+1</Btn>
                <Btn g={{ kind: "ore", oreId: ore.id, amount: 2 }}>+2</Btn>
                <Btn g={{ kind: "ore", oreId: ore.id, amount: 100 }}>+100</Btn>
              </>
            }
          />
        ))}

        <p className="eyebrow admin-section">Equipment</p>
        {content.pickaxes.map((pickaxe) => (
          <Row
            key={pickaxe.id}
            label={pickaxe.displayName}
            buttons={
              ownedPickaxes.has(pickaxe.id) ? (
                <span className="admin-owned">Owned</span>
              ) : (
                <Btn g={{ kind: "pickaxe", pickaxeId: pickaxe.id }}>Grant</Btn>
              )
            }
          />
        ))}
        {content.backpackUpgrades.map((def) => {
          const level = backpackUpgradeLevel(state, content, def.id);
          const maxed = level >= def.maxLevel;
          return (
            <Row
              key={def.id}
              label={`${def.displayName} · Lv ${level}/${def.maxLevel}`}
              buttons={
                <>
                  <Btn g={{ kind: "backpackUpgrade", upgradeId: def.id, amount: 1 }} disabled={maxed}>+1</Btn>
                  <Btn g={{ kind: "backpackUpgrade", upgradeId: def.id, amount: 2 }} disabled={maxed}>+2</Btn>
                </>
              }
            />
          );
        })}

        <p className="eyebrow admin-section">Robots</p>
        {content.autoMiners.map((tier) => {
          const miner = state.mine.ownedMiners.find((m) => m.tierId === tier.id);
          return (
            <div key={tier.id} className="admin-group">
              <Row
                label={tier.displayName}
                buttons={
                  miner ? (
                    <span className="admin-owned">Owned</span>
                  ) : (
                    <Btn g={{ kind: "miner", minerTierId: tier.id }}>Grant</Btn>
                  )
                }
              />
              {miner &&
                tier.upgrades.map((u) => {
                  const level = miner.upgradeLevels[u.id] ?? 0;
                  const maxed = level >= u.maxLevel;
                  return (
                    <Row
                      key={u.id}
                      label={`${u.displayName} · Lv ${level}/${u.maxLevel}`}
                      buttons={
                        <>
                          <Btn g={{ kind: "minerUpgrade", minerTierId: tier.id, upgradeId: u.id, amount: 1 }} disabled={maxed}>+1</Btn>
                          <Btn g={{ kind: "minerUpgrade", minerTierId: tier.id, upgradeId: u.id, amount: 2 }} disabled={maxed}>+2</Btn>
                        </>
                      }
                    />
                  );
                })}
            </div>
          );
        })}

        <p className="eyebrow admin-section">Shafts</p>
        <Row
          label="Unlock all shafts"
          buttons={
            <Btn g={{ kind: "unlockShafts" }} disabled={allShaftsUnlocked}>
              {allShaftsUnlocked ? "Unlocked" : "Grant"}
            </Btn>
          }
        />
      </div>
    </div>
  );
}