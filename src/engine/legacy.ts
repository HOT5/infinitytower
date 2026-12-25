import { d, ZERO, type Decimal } from "../lib/decimal";
import { miningContent } from "../content/mining";
import type { CoalResearchRateTarget } from "../content/mining";
import type { SteamState } from "./model";

export function researchedOverride(target: CoalResearchRateTarget, researchedIds: readonly string[]): Decimal | null {
  for (const item of miningContent.coalResearch) {
    if (item.effect.kind !== "rateOverride") continue;
    if (item.effect.target !== target) continue;
    if (researchedIds.includes(item.id)) return item.effect.value;
  }
  return null;
}

export function settleLegacyTick(state: SteamState): SteamState {
  const legacy = state.legacy;
  if (legacy === undefined || !legacy.enabled) return state;
  const gen = miningContent.generators[0];
  const lab = miningContent.labs[0];
  if (gen === undefined || lab === undefined) return state;

  let inventory = state.inventory;
  let science = legacy.science;
  let changed = false;

  const fuelBalance = inventory[gen.fuelOreId] ?? ZERO;
  if (legacy.generatorCount > 0 && fuelBalance.gt(ZERO)) {
    const demand = d(legacy.generatorCount).mul(gen.burnPerSec);
    const burned = demand.lt(fuelBalance) ? demand : fuelBalance;
    if (burned.gt(ZERO)) {
      inventory = { ...inventory, [gen.fuelOreId]: fuelBalance.sub(burned) };
      changed = true;
    }
  }

  const starved = legacy.generatorCount <= 0 || fuelBalance.lte(ZERO);
  const supply = starved
    ? ZERO
    : d(legacy.generatorCount).mul(researchedOverride("generatorPower", legacy.researchedIds) ?? gen.powerPerSec);

  if (supply.gt(ZERO)) {
    const labBudget = supply.mul(d(legacy.labSharePercent)).div(d(100)).floor();
    const labsRunning = Math.min(legacy.labCount, labBudget.div(lab.powerDrawPerSec).floor().toNumber());
    if (labsRunning > 0) {
      science = science.add(d(labsRunning).mul(lab.sciencePerSec));
      changed = true;
    }
    let remainingPower = supply.sub(labBudget);
    miningContent.drills.forEach((fleet, index) => {
      const owned = legacy.drillCounts[fleet.digsOreId] ?? 0;
      if (owned <= 0 || remainingPower.lte(ZERO)) return;
      const capacity = remainingPower.div(fleet.powerDrawPerSec).floor();
      const running = capacity.lt(owned) ? capacity.toNumber() : owned;
      if (running <= 0) return;
      remainingPower = remainingPower.sub(d(running).mul(fleet.powerDrawPerSec));
      const digRate =
        index === 0 ? researchedOverride("drillDig", legacy.researchedIds) ?? fleet.digPerSec : fleet.digPerSec;
      const gained = d(running).mul(digRate);
      inventory = { ...inventory, [fleet.digsOreId]: (inventory[fleet.digsOreId] ?? ZERO).add(gained) };
      changed = true;
    });
  }

  if (!changed) return state;
  return { ...state, inventory, legacy: { ...legacy, science } };
}