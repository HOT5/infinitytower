import { d, ZERO, type Decimal } from "../../decimal";
import { miningContent, type CoalResearchRateTarget, type MiningContent } from "../../../../content/mining";
import type { ModuleContext, ModuleDescriptor, ModuleTransition } from "../../registry";
import { newlyFacts } from "../steam/state";
import { synchronizeInventory } from "../steam/inventory";
import type { SteamState } from "../steam/model";

export function researchedOverride(
  target: CoalResearchRateTarget,
  researchedIds: readonly string[],
  content: MiningContent = miningContent,
): Decimal | null {
  for (const item of content.coalResearch) {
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

export function legacyTickRates(
  state: SteamState,
  content: MiningContent = miningContent,
): LegacyTickRates | null {
  const legacy = state.legacy;
  const gen = content.generators[0];
  const lab = content.labs[0];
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
    : d(legacy.generatorCount).mul(researchedOverride("generatorPower", legacy.researchedIds, content) ?? gen.powerPerSec);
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
  content.drills.forEach((fleet, index) => {
    const owned = legacy.drillCounts[fleet.digsOreId] ?? 0;
    if (owned <= 0) return;
    let running = 0;
    if (remaining.gt(ZERO)) {
      const capacity = remaining.div(fleet.powerDrawPerSec).floor();
      running = capacity.lt(d(owned)) ? capacity.toNumber() : owned;
      if (running > 0) remaining = remaining.sub(d(running).mul(fleet.powerDrawPerSec));
    }
    const digRate =
      index === 0 ? researchedOverride("drillDig", legacy.researchedIds, content) ?? fleet.digPerSec : fleet.digPerSec;
    fleets.push({ oreId: fleet.digsOreId, owned, running, rate: d(running).mul(digRate) });
  });
  return { fuelOreId: gen.fuelOreId, fuelBurned, power, science, labsRunning, fleets };
}

export function settleLegacyTick(
  state: SteamState,
  content: MiningContent = miningContent,
): SteamState {
  const legacy = state.legacy;
  if (legacy === undefined || !legacy.enabled) return state;
  const rates = legacyTickRates(state, content);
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

export function createLegacyModule(content: MiningContent = miningContent): ModuleDescriptor {
  function phase(_state: unknown, context: ModuleContext): ModuleTransition {
    const before = context.modules.steam as SteamState | undefined;
    if (before === undefined) return { state: null, blockReason: "invalid-command", facts: [] };
    const after = settleLegacyTick(before, content);
    if (after === before) return { state: null, blockReason: null, facts: [] };
    const updated = synchronizeInventory(before, after, context);
    if (updated.blockReason !== null) return { state: null, blockReason: updated.blockReason, facts: [] };
    const patches: Record<string, unknown> = { steam: updated.state };
    if (updated.stock !== null) patches.stock = updated.stock;
    return { state: null, patches, blockReason: null, facts: newlyFacts(before, updated.state) };
  }

  return {
    id: "legacy",
    release: "1.0.0",
    hostApi: "^1.0.0",
    stateVersion: 1,
    requires: { steam: "^1.0.0" },
    optional: {},
    packs: [],
    commandSchemas: {},
    phases: [phase],
    init() {
      return null;
    },
    migrateOne() {
      return null;
    },
    validate(state) {
      return state === null ? [] : ["state"];
    },
    project(state) {
      return state;
    },
    handleCommand(state) {
      return { state, blockReason: "invalid-command", facts: [] };
    },
  };
}

export const legacyModule = createLegacyModule();
