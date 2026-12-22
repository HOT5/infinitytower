/**
 * Dev-only admin screen (owner request) — the dedicated grant console,
 * opened from the "Admin panel" item in the Settings menu. Gated by
 * ADMIN_ENABLED (src/lib/admin.ts: build-time DEV flag AND runtime
 * localhost hostname); outside the gate the entry button, this screen,
 * and every adminGrant dispatch are absent — production bundles never
 * carry the UI.
 *
 * Layout: header strip + a full-width panel of `.panel-face` section
 * cards — short ones tile horizontally (a growing card always absorbs
 * the leftover width), tall ones own their row and scroll inside.
 * Extensibility is deliberate-but-boring: a future
 * admin feature is one more <AdminSection> block in the JSX — no
 * registry, no framework. All grants flow through the existing
 * `adminGrant` store action / pure reducer (no new purchase paths, no
 * save-schema change).
 */
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { content } from "../../content";
import { backpackUpgradeLevel } from "../../engine/economy";
import { formatInt } from "../../lib/format";
import { ZERO } from "../../lib/decimal";
import { store, type AdminGrant } from "../../state/store";
import { OreIcon } from "../components/OreIcon";

function grant(g: AdminGrant): void {
  store.dispatch({ type: "adminGrant", grant: g });
}

function GrantBtn({
  g,
  primary,
  disabled,
  children,
}: {
  g: AdminGrant;
  primary?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`sketch-btn admin-grant-btn${primary ? " sketch-btn--primary" : ""}`}
      disabled={disabled}
      onClick={() => grant(g)}
    >
      {children}
    </button>
  );
}

/** One card in the flow — adding a section = adding one of these. */
function AdminSection({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <section className="panel-face admin-card" aria-label={title}>
      <div className="panel-face__head">
        <span className="eyebrow">{title}</span>
        {meta && <span className="admin-card__meta">{meta}</span>}
      </div>
      <div className="panel-face__body admin-card__body">{children}</div>
    </section>
  );
}

function Row({
  label,
  icon,
  value,
  valueGold,
  buttons,
  sub,
}: {
  label: string;
  icon?: ReactNode;
  value?: string;
  valueGold?: boolean;
  buttons?: ReactNode;
  sub?: boolean;
}) {
  return (
    <div className={`admin-row${sub ? " admin-row--sub" : ""}`}>
      <span className="admin-row__label">
        {icon}
        <span>{label}</span>
      </span>
      {value && (
        <span className={`admin-row__value${valueGold ? " admin-row__value--gold" : ""}`}>{value}</span>
      )}
      {buttons && <span className="admin-row__buttons">{buttons}</span>}
    </div>
  );
}

export function AdminScreen({ onBack }: { onBack: () => void }) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const ownedPickaxes = new Set(state.mine.ownedPickaxeIds ?? [state.mine.equippedPickaxeId]);
  ownedPickaxes.add(state.mine.equippedPickaxeId);
  const lockedShafts = content.mines.filter((m) => !state.mine.unlockedShaftIds.includes(m.id)).length;

  return (
    <div className="admin-screen" aria-label="Admin">
      <header className="admin-header">
        <h1 className="admin-title">Admin</h1>
        <span className="admin-stamp eyebrow">Dev only</span>
        <button type="button" className="sketch-ghost admin-back" onClick={onBack}>
          ← Back
        </button>
      </header>

      <div className="admin-flow">
        <AdminSection title="Currency">
          <Row
            label="Credits"
            value={formatInt(state.mine.credits)}
            buttons={
              <>
                <GrantBtn g={{ kind: "credits", amount: 1 }}>+1</GrantBtn>
                <GrantBtn g={{ kind: "credits", amount: 2 }}>+2</GrantBtn>
                <GrantBtn g={{ kind: "credits", amount: 100 }}>+100</GrantBtn>
                <GrantBtn g={{ kind: "credits", amount: 10_000 }}>+10k</GrantBtn>
                <GrantBtn g={{ kind: "credits", amount: 1_000_000 }}>+1M</GrantBtn>
              </>
            }
          />
        </AdminSection>

        <AdminSection title="Ores">
          {content.oreTypes.map((ore) => (
            <Row
              key={ore.id}
              label={ore.displayName}
              icon={<OreIcon oreId={ore.id} size={16} />}
              value={formatInt(state.mine.inventory[ore.id] ?? ZERO)}
              buttons={
                <>
                  <GrantBtn g={{ kind: "ore", oreId: ore.id, amount: 1 }}>+1</GrantBtn>
                  <GrantBtn g={{ kind: "ore", oreId: ore.id, amount: 2 }}>+2</GrantBtn>
                  <GrantBtn g={{ kind: "ore", oreId: ore.id, amount: 100 }}>+100</GrantBtn>
                </>
              }
            />
          ))}
        </AdminSection>

        <AdminSection title="Equipment">
          {content.pickaxes.map((pickaxe) => {
            const owned = ownedPickaxes.has(pickaxe.id);
            const equipped = state.mine.equippedPickaxeId === pickaxe.id;
            return (
              <Row
                key={pickaxe.id}
                label={pickaxe.displayName}
                value={equipped ? "Equipped" : owned ? "Owned" : undefined}
                valueGold={equipped}
                buttons={
                  owned ? undefined : (
                    <GrantBtn g={{ kind: "pickaxe", pickaxeId: pickaxe.id }} primary>
                      Grant
                    </GrantBtn>
                  )
                }
              />
            );
          })}
        </AdminSection>

        <AdminSection title="Backpack">
          {content.backpackUpgrades.map((def) => {
            const level = backpackUpgradeLevel(state, content, def.id);
            const maxed = level >= def.maxLevel;
            return (
              <Row
                key={def.id}
                label={def.displayName}
                value={`Lv ${level}/${def.maxLevel}`}
                buttons={
                  <>
                    <GrantBtn g={{ kind: "backpackUpgrade", upgradeId: def.id, amount: 1 }} disabled={maxed}>+1</GrantBtn>
                    <GrantBtn g={{ kind: "backpackUpgrade", upgradeId: def.id, amount: 2 }} disabled={maxed}>+2</GrantBtn>
                  </>
                }
              />
            );
          })}
        </AdminSection>

        <AdminSection title="Robots">
          {content.autoMiners.map((tier) => {
            const miner = state.mine.ownedMiners.find((m) => m.tierId === tier.id);
            return (
              <div key={tier.id} className="admin-group">
                <Row
                  label={tier.displayName}
                  value={miner ? "Owned" : undefined}
                  buttons={
                    miner ? undefined : (
                      <GrantBtn g={{ kind: "miner", minerTierId: tier.id }} primary>
                        Grant
                      </GrantBtn>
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
                        sub
                        label={u.displayName}
                        value={`Lv ${level}/${u.maxLevel}`}
                        buttons={
                          <>
                            <GrantBtn g={{ kind: "minerUpgrade", minerTierId: tier.id, upgradeId: u.id, amount: 1 }} disabled={maxed}>+1</GrantBtn>
                            <GrantBtn g={{ kind: "minerUpgrade", minerTierId: tier.id, upgradeId: u.id, amount: 2 }} disabled={maxed}>+2</GrantBtn>
                          </>
                        }
                      />
                    );
                  })}
              </div>
            );
          })}
        </AdminSection>

        <AdminSection title="Shafts" meta={lockedShafts > 0 ? `${lockedShafts} locked` : undefined}>
          <Row
            label="Unlock all shafts"
            buttons={
              <GrantBtn g={{ kind: "unlockShafts" }} primary disabled={lockedShafts === 0}>
                {lockedShafts === 0 ? "All unlocked" : "Unlock all"}
              </GrantBtn>
            }
          />
        </AdminSection>
      </div>
    </div>
  );
}