/**
 * Prestige + automation tree (056). Pure deterministic reducers.
 * Prestige resets mining XP only; the automation tree is unlocked by the
 * first prestige and bought with prestige points.
 */
import { ZERO } from "../lib/decimal";
import type { AutomationUpgradeDef, MiningContent } from "../content/mining";
import type { MiningState, PrestigeState } from "./model";
import { miningLevelFromXp } from "./mining/xp";

export const PRESTIGE_MIN_LEVEL = 25;

export const EMPTY_PRESTIGE: PrestigeState = { points: 0, ownedUpgradeIds: [], hasPrestiged: false };

export function prestigePointsForLevel(level: number): number {
  return Math.floor((level - 20) / 5);
}

export function prestige(state: MiningState): MiningState {
  const level = miningLevelFromXp(state.mine.miningXp ?? ZERO);
  if (level < PRESTIGE_MIN_LEVEL) return state;
  const current = state.mine.prestige ?? EMPTY_PRESTIGE;
  return {
    ...state,
    mine: {
      ...state.mine,
      miningXp: ZERO,
      prestige: {
        points: current.points + prestigePointsForLevel(level),
        ownedUpgradeIds: [...current.ownedUpgradeIds],
        hasPrestiged: true,
      },
    },
  };
}

export function buyAutomationUpgrade(
  state: MiningState,
  content: MiningContent,
  upgradeId: string,
): MiningState {
  const upgrade = content.automationUpgrades.find((u) => u.id === upgradeId);
  if (!upgrade) return state;
  const current = state.mine.prestige ?? EMPTY_PRESTIGE;
  if (!current.hasPrestiged) return state;
  if (current.ownedUpgradeIds.includes(upgradeId)) return state;
  if (current.points < upgrade.cost) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      prestige: {
        points: current.points - upgrade.cost,
        ownedUpgradeIds: [...current.ownedUpgradeIds, upgradeId],
        hasPrestiged: true,
      },
    },
  };
}

export interface AutomationView {
  upgrade: AutomationUpgradeDef;
  owned: boolean;
  affordable: boolean;
  locked: boolean;
}

export function automationViews(state: MiningState, content: MiningContent): AutomationView[] {
  const current = state.mine.prestige ?? EMPTY_PRESTIGE;
  return content.automationUpgrades.map((upgrade) => ({
    upgrade,
    owned: current.ownedUpgradeIds.includes(upgrade.id),
    affordable: current.points >= upgrade.cost,
    locked: !current.hasPrestiged,
  }));
}
