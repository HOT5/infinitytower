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

export interface LegacyTickRates {
  fuelOreId: string;
  fuelBurned: Decimal;
  power: Decimal;
  science: Decimal;
  labsRunning: number;
  fleets: { oreId: string; owned: number; running: number; rate: Decimal }[];
}

export function legacyTickRates(state: SteamState): LegacyTickRates | null {
  const legacy = state.legacy;
  const gen = miningContent.generators[0];
  const lab = miningContent.labs[0];
  if (legacy === undefined || gen === undefined || lab === undefined) return null;

  const fuelBalance = state.inventory[gen.fuelOreId] ?? ZERO;
  const demand = d(legacy.generatorCount).mul(gen.burnPerSec);
  const fuelBurned =
    legacy.generatorCount > 0 && fuelBalance.gt(ZERO)
      ? demand.lt(fuelBalance)
        ? demand
        : fuelBalance
      : ZERO;
  const starved = legacy.generatorCount <= 0 || fuelBalance.lte(ZERO);
  const power = starved
    ? ZERO
    : d(legacy.generatorCount).mul(researchedOverride("generatorPower", legacy.researchedIds) ?? gen.powerPerSec);
  let science = ZERO;
  let labsRunning = 0;
  let remaining = ZERO;
  if (power.gt(ZERO)) {
    const labBudget = power.mul(d(legacy.labSharePercent)).div(d(100)).floor();
    labsRunning = Math.min(legacy.labCount, labBudget.div(lab.powerDrawPerSec).floor().toNumber());
    if (labsRunning > 0) science = d(labsRunning).mul(lab.sciencePerSec);
    remaining = power.sub(labBudget);
  }
  const fleets: LegacyTickRates["fleets"] = [];
  miningContent.drills.forEach((fleet, index) => {
    const owned = legacy.drillCounts[fleet.digsOreId] ?? 0;
    if (owned <= 0) return;
    let running = 0;
    if (remaining.gt(ZERO)) {
      const capacity = remaining.div(fleet.powerDrawPerSec).floor();
      running = capacity.lt(d(owned)) ? capacity.toNumber() : owned;
      if (running > 0) remaining = remaining.sub(d(running).mul(fleet.powerDrawPerSec));
    }
    const digRate =
      index === 0 ? researchedOverride("drillDig", legacy.researchedIds) ?? fleet.digPerSec : fleet.digPerSec;
    fleets.push({ oreId: fleet.digsOreId, owned, running, rate: d(running).mul(digRate) });
  });
  return { fuelOreId: gen.fuelOreId, fuelBurned, power, science, labsRunning, fleets };
}

export function settleLegacyTick(state: SteamState): SteamState {
  const legacy = state.legacy;
  if (legacy === undefined || !legacy.enabled) return state;
  const rates = legacyTickRates(state);
  if (rates === null) return state;

  let inventory = state.inventory;
  let science = legacy.science;
  let changed = false;

  if (rates.fuelBurned.gt(ZERO)) {
    inventory = { ...inventory, [rates.fuelOreId]: (inventory[rates.fuelOreId] ?? ZERO).sub(rates.fuelBurned) };
    changed = true;
  }
  if (rates.labsRunning > 0) {
    science = science.add(rates.science);
    changed = true;
  }
  for (const fleet of rates.fleets) {
    if (fleet.running <= 0) continue;
    inventory = { ...inventory, [fleet.oreId]: (inventory[fleet.oreId] ?? ZERO).add(fleet.rate) };
    changed = true;
  }

  if (!changed) return state;
  return { ...state, inventory, legacy: { ...legacy, science } };
}