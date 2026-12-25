import { d, type Decimal } from "../lib/decimal";

export interface MiningTuning {
  tapYield: { oreId: string; qty: Decimal };
  starterCoalGrant: { oreId: string; qty: Decimal };
  starterGenerators: number;
  starterDrills: number;
  starterLabs: number;
  defaultLabSharePercent: number;
}

export interface OreType {
  id: string;
  displayName: string;
}

export interface GeneratorDef {
  id: string;
  displayName: string;
  fuelOreId: string;
  priceOreId: string;
  burnPerSec: Decimal;
  powerPerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}

export interface DrillDef {
  id: string;
  displayName: string;
  digsOreId: string;
  priceOreId: string;
  powerDrawPerSec: Decimal;
  digPerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}

export interface LabDef {
  id: string;
  displayName: string;
  priceOreId: string;
  powerDrawPerSec: Decimal;
  sciencePerSec: Decimal;
  basePrice: Decimal;
  priceGrowth: number;
}

export type CoalResearchRateTarget = "generatorPower" | "drillDig";

export type CoalResearchEffect =
  | { kind: "rateOverride"; target: CoalResearchRateTarget; value: Decimal }
  | { kind: "eraGoal" };

export interface CoalResearchItemDef {
  id: string;
  displayName: string;
  description: string;
  scienceCost: Decimal;
  prereqIds: string[];
  effect: CoalResearchEffect;
}

export interface VillageDef {
  housePriceOreId: string;
  basePrice: Decimal;
  priceGrowth: number;
  bedsPerHouse: number;
  arrivalIntervalSec: number;
  housePowerDraw: Decimal;
  maxHouses: number;
  starterPopulation: number;
}

export interface EraEndPreviewDef {
  eraName: string;
  teaserLine: string;
  previewLines: string[];
}

export interface MiningContent {
  tuning: MiningTuning;
  oreTypes: OreType[];
  generators: GeneratorDef[];
  drills: DrillDef[];
  labs: LabDef[];
  coalResearch: CoalResearchItemDef[];
  village: VillageDef;
  eraEndPreview: EraEndPreviewDef;
}

export const miningContent: MiningContent = {
  tuning: {
    tapYield: { oreId: "coal", qty: d(1) },
    starterCoalGrant: { oreId: "coal", qty: d(20) },
    starterGenerators: 1,
    starterDrills: 0,
    starterLabs: 0,
    defaultLabSharePercent: 0,
  },
  oreTypes: [
    { id: "coal", displayName: "Coal" },
    { id: "iron", displayName: "Iron" },
    { id: "copper", displayName: "Copper" },
    { id: "gold", displayName: "Gold" },
  ],
  generators: [
    {
      id: "coal-generator",
      displayName: "Generator",
      fuelOreId: "coal",
      priceOreId: "coal",
      burnPerSec: d(1),
      powerPerSec: d(2),
      basePrice: d(15),
      priceGrowth: 1.15,
    },
  ],
  drills: [
    {
      id: "coal-drill",
      displayName: "Drill",
      digsOreId: "coal",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(3),
      basePrice: d(10),
      priceGrowth: 1.15,
    },
    {
      id: "iron-drill",
      displayName: "Iron Drill",
      digsOreId: "iron",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(25),
      priceGrowth: 1.15,
    },
    {
      id: "copper-drill",
      displayName: "Copper Drill",
      digsOreId: "copper",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(40),
      priceGrowth: 1.15,
    },
    {
      id: "gold-drill",
      displayName: "Gold Drill",
      digsOreId: "gold",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(60),
      priceGrowth: 1.15,
    },
  ],
  labs: [
    {
      id: "coal-lab",
      displayName: "Lab",
      priceOreId: "coal",
      powerDrawPerSec: d(2),
      sciencePerSec: d(1),
      basePrice: d(50),
      priceGrowth: 1.15,
    },
  ],
  coalResearch: [
    {
      id: "better-engine",
      displayName: "Better engine",
      description: "Each generator makes 3 power.",
      scienceCost: d(200),
      prereqIds: [],
      effect: { kind: "rateOverride", target: "generatorPower", value: d(3) },
    },
    {
      id: "better-drill-bit",
      displayName: "Better drill bit",
      description: "Each drill digs 5 coal per second.",
      scienceCost: d(2000),
      prereqIds: [],
      effect: { kind: "rateOverride", target: "drillDig", value: d(5) },
    },
    {
      id: "steelworks",
      displayName: "Steelworks",
      description: "Ends the coal era.",
      scienceCost: d(40000),
      prereqIds: ["better-engine", "better-drill-bit"],
      effect: { kind: "eraGoal" },
    },
  ],
  village: {
    housePriceOreId: "coal",
    basePrice: d(30),
    priceGrowth: 1.3,
    bedsPerHouse: 2,
    arrivalIntervalSec: 30,
    housePowerDraw: d(1),
    maxHouses: 12,
    starterPopulation: 2,
  },
  eraEndPreview: {
    eraName: "Industry",
    teaserLine: "Opens the Industry era — better equipment, deeper shafts, new resources.",
    previewLines: [
      "Steelworks lets you make better equipment, which lets you dig deeper and discover new resources.",
    ],
  },
};

export function validateMiningContent(content: MiningContent): string[] {
  const problems: string[] = [];
  const oreIds = new Set(content.oreTypes.map((o) => o.id));
  if (!oreIds.has(content.tuning.tapYield.oreId)) problems.push(`tuning.tapYield.oreId "${content.tuning.tapYield.oreId}" not in oreTypes`);
  if (!content.tuning.tapYield.qty.gt(0)) problems.push("tuning.tapYield.qty must be > 0");
  if (!oreIds.has(content.tuning.starterCoalGrant.oreId)) problems.push(`tuning.starterCoalGrant.oreId "${content.tuning.starterCoalGrant.oreId}" not in oreTypes`);
  if (!content.tuning.starterCoalGrant.qty.gt(0)) problems.push("tuning.starterCoalGrant.qty must be > 0");
  if (content.tuning.starterGenerators < 1) problems.push("tuning.starterGenerators must be >= 1");
  if (content.generators.length < 1) problems.push("generators must have >= 1 entry");
  if (content.drills.length < 1) problems.push("drills must have >= 1 entry");
  if (content.labs.length < 1) problems.push("labs must have >= 1 entry");
  for (const g of content.generators) {
    if (!oreIds.has(g.fuelOreId)) problems.push(`generator "${g.id}" fuelOreId "${g.fuelOreId}" not in oreTypes`);
    if (!oreIds.has(g.priceOreId)) problems.push(`generator "${g.id}" priceOreId "${g.priceOreId}" not in oreTypes`);
    if (!g.burnPerSec.gt(0)) problems.push(`generator "${g.id}" burnPerSec must be > 0`);
    if (!g.powerPerSec.gt(0)) problems.push(`generator "${g.id}" powerPerSec must be > 0`);
    if (!g.basePrice.gt(0)) problems.push(`generator "${g.id}" basePrice must be > 0`);
    if (!(g.priceGrowth > 1)) problems.push(`generator "${g.id}" priceGrowth must be > 1`);
  }
  const seenDigsOreIds = new Set<string>();
  for (const drill of content.drills) {
    if (!oreIds.has(drill.digsOreId)) problems.push(`drill "${drill.id}" digsOreId "${drill.digsOreId}" not in oreTypes`);
    if (seenDigsOreIds.has(drill.digsOreId)) problems.push(`drill "${drill.id}" duplicate digsOreId "${drill.digsOreId}" — one fleet per dug ore`);
    seenDigsOreIds.add(drill.digsOreId);
    if (!oreIds.has(drill.priceOreId)) problems.push(`drill "${drill.id}" priceOreId "${drill.priceOreId}" not in oreTypes`);
    if (!drill.powerDrawPerSec.gt(0)) problems.push(`drill "${drill.id}" powerDrawPerSec must be > 0`);
    if (!drill.digPerSec.gt(0)) problems.push(`drill "${drill.id}" digPerSec must be > 0`);
    if (!drill.basePrice.gt(0)) problems.push(`drill "${drill.id}" basePrice must be > 0`);
    if (!(drill.priceGrowth > 1)) problems.push(`drill "${drill.id}" priceGrowth must be > 1`);
  }
  for (const lab of content.labs) {
    if (!oreIds.has(lab.priceOreId)) problems.push(`lab "${lab.id}" priceOreId "${lab.priceOreId}" not in oreTypes`);
    if (!lab.powerDrawPerSec.gt(0)) problems.push(`lab "${lab.id}" powerDrawPerSec must be > 0`);
    if (!lab.sciencePerSec.gt(0)) problems.push(`lab "${lab.id}" sciencePerSec must be > 0`);
    if (!lab.basePrice.gt(0)) problems.push(`lab "${lab.id}" basePrice must be > 0`);
    if (!(lab.priceGrowth > 1)) problems.push(`lab "${lab.id}" priceGrowth must be > 1`);
  }
  const researchIds = new Set(content.coalResearch.map((r) => r.id));
  for (const item of content.coalResearch) {
    if (!item.scienceCost.gt(0)) problems.push(`coalResearch "${item.id}" scienceCost must be > 0`);
    for (const prereq of item.prereqIds) {
      if (!researchIds.has(prereq)) problems.push(`coalResearch "${item.id}" prereq "${prereq}" not in coalResearch`);
    }
    if (item.effect.kind === "rateOverride" && !item.effect.value.gt(0)) {
      problems.push(`coalResearch "${item.id}" rateOverride value must be > 0`);
    }
  }
  const v = content.village;
  if (!oreIds.has(v.housePriceOreId)) problems.push(`village.housePriceOreId "${v.housePriceOreId}" not in oreTypes`);
  if (!v.basePrice.gt(0)) problems.push("village.basePrice must be > 0");
  if (!(v.priceGrowth > 1)) problems.push("village.priceGrowth must be > 1");
  if (v.bedsPerHouse < 1) problems.push("village.bedsPerHouse must be >= 1");
  if (v.arrivalIntervalSec <= 0) problems.push("village.arrivalIntervalSec must be > 0");
  if (!v.housePowerDraw.gt(0)) problems.push("village.housePowerDraw must be > 0");
  if (v.maxHouses < 1) problems.push("village.maxHouses must be >= 1");
  if (v.starterPopulation < 1) problems.push("village.starterPopulation must be >= 1");
  return problems;
}
