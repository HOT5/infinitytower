import type { MiningState } from "../../../src/engine/model";
import type { MiningContent } from "../../../src/content/mining";

export function staffAll(state: MiningState, content: MiningContent): MiningState {
  const power = state.mine.power;
  const stokers = power?.generatorCount ?? content.tuning.starterGenerators;
  const miners = power?.drillCount ?? content.tuning.starterDrills;
  const researchers = power?.labCount ?? content.tuning.starterLabs;
  const population = Math.max(power?.population ?? content.village.starterPopulation, stokers + miners + researchers);
  return {
    ...state,
    mine: { ...state.mine, power: { ...power, population, stokerCount: stokers, minerCount: miners, researcherCount: researchers } },
  };
}
