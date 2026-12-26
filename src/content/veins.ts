import { d, type Decimal } from "../lib/decimal";

export interface VeinRoleSet {
  primary: string;
  secondary: string;
  inBetween: string;
  sporadic: string;
}

export interface VeinMixDef {
  id: string;
  displayName: string;
  weight: number;
  density: number;
  roles: VeinRoleSet;
}

export interface VeinMaterialDef {
  id: string;
  displayName: string;
  level: number;
}

export interface GatherSourceDef {
  id: string;
  gain: Readonly<Record<string, Decimal>>;
  requirement: Readonly<Record<string, never>>;
}

export interface SmeltDef {
  ingotId: string;
  sources: readonly string[];
}

export interface PickaxeTierDef {
  tier: number;
  name: string;
  gtnhLevelName: string;
  level: number;
  prerequisiteTier: number | null;
  inputs: Readonly<Record<string, Decimal>>;
}

export interface VeinTuning {
  identificationThreshold: number;
  gridCells: number;
  gridCols: number;
  guaranteedPerMix: number;
  blocksPerLayerBase: number;
}

export interface VeinContent {
  mixes: readonly VeinMixDef[];
  materials: readonly VeinMaterialDef[];
  gatherSources: readonly GatherSourceDef[];
  smeltRecipes: readonly SmeltDef[];
  directUseExempt: readonly string[];
  pickaxes: readonly PickaxeTierDef[];
  tuning: VeinTuning;
}

export const VEIN_LAYER_COUNT = 4;

export const VEIN_LAYER_ROLE_KEYS: readonly (keyof VeinRoleSet)[][] = [
  ["primary", "sporadic"],
  ["inBetween", "primary", "sporadic"],
  ["inBetween", "secondary", "sporadic"],
  ["secondary", "sporadic"],
];

const NO_REQUIREMENT: Readonly<Record<string, never>> = {};

export const veinContent: VeinContent = {
  mixes: [
    { id: "Coal", displayName: "Coal", weight: 80, density: 5, roles: { primary: "coal", secondary: "coal", inBetween: "coal", sporadic: "lignite" } },
    { id: "LigniteCoal", displayName: "Lignite Coal", weight: 160, density: 7, roles: { primary: "lignite", secondary: "lignite", inBetween: "lignite", sporadic: "coal" } },
    { id: "Magnetite", displayName: "Magnetite", weight: 160, density: 2, roles: { primary: "magnetite", secondary: "magnetite", inBetween: "iron", sporadic: "vanadiummagnetite" } },
    { id: "Gold", displayName: "Gold", weight: 160, density: 2, roles: { primary: "magnetite", secondary: "magnetite", inBetween: "vanadiummagnetite", sporadic: "gold" } },
    { id: "Iron", displayName: "Iron", weight: 120, density: 3, roles: { primary: "brownlimonite", secondary: "yellowlimonite", inBetween: "bandediron", sporadic: "malachite" } },
    { id: "Cassiterite", displayName: "Cassiterite", weight: 50, density: 4, roles: { primary: "tin", secondary: "tin", inBetween: "cassiterite", sporadic: "tin" } },
    { id: "Copper", displayName: "Copper", weight: 80, density: 3, roles: { primary: "chalcopyrite", secondary: "iron", inBetween: "pyrite", sporadic: "copper" } },
    { id: "Salts", displayName: "Salts", weight: 50, density: 2, roles: { primary: "rocksalt", secondary: "salt", inBetween: "lepidolite", sporadic: "spodumene" } },
    { id: "Redstone", displayName: "Redstone", weight: 60, density: 2, roles: { primary: "redstone", secondary: "redstone", inBetween: "ruby", sporadic: "cinnabar" } },
    { id: "Soapstone", displayName: "Soapstone", weight: 40, density: 2, roles: { primary: "soapstone", secondary: "talc", inBetween: "glauconite", sporadic: "pentlandite" } },
    { id: "Diamond", displayName: "Diamond", weight: 40, density: 1, roles: { primary: "graphite", secondary: "graphite", inBetween: "diamond", sporadic: "coal" } },
    { id: "Apatite", displayName: "Apatite", weight: 60, density: 2, roles: { primary: "apatite", secondary: "apatite", inBetween: "tricalciumphosphate", sporadic: "pyrochlore" } },
    { id: "Lapis", displayName: "Lapis", weight: 40, density: 4, roles: { primary: "lazurite", secondary: "sodalite", inBetween: "lapis", sporadic: "calcite" } },
    { id: "Manganese", displayName: "Manganese", weight: 20, density: 2, roles: { primary: "grossular", secondary: "spessartine", inBetween: "pyrolusite", sporadic: "tantalite" } },
    { id: "OilSand", displayName: "Oil Sand", weight: 40, density: 5, roles: { primary: "oilsands", secondary: "oilsands", inBetween: "oilsands", sporadic: "oilsands" } },
    { id: "CopperTin", displayName: "Copper Tin", weight: 80, density: 3, roles: { primary: "chalcopyrite", secondary: "vermiculite", inBetween: "cassiterite", sporadic: "alunite" } },
    { id: "MineralSand", displayName: "Mineral Sand", weight: 80, density: 3, roles: { primary: "basalticmineralsand", secondary: "graniticmineralsand", inBetween: "fullersearth", sporadic: "gypsum" } },
    { id: "GarnetTin", displayName: "Garnet Tin", weight: 80, density: 3, roles: { primary: "cassiteritesand", secondary: "garnetsand", inBetween: "asbestos", sporadic: "diatomite" } },
    { id: "KaoliniteZeolite", displayName: "Kaolinite Zeolite", weight: 60, density: 4, roles: { primary: "kaolinite", secondary: "zeolite", inBetween: "fullersearth", sporadic: "glauconitesand" } },
    { id: "Mica", displayName: "Mica", weight: 20, density: 2, roles: { primary: "kyanite", secondary: "mica", inBetween: "cassiterite", sporadic: "pollucite" } },
    { id: "Dolomite", displayName: "Dolomite", weight: 40, density: 4, roles: { primary: "dolomite", secondary: "wollastonite", inBetween: "trona", sporadic: "andradite" } },
  ],
  materials: [
    { id: "lignite", displayName: "Lignite Coal", level: 0 },
    { id: "pyrochlore", displayName: "Pyrochlore", level: 0 },
    { id: "coal", displayName: "Coal", level: 1 },
    { id: "chalcopyrite", displayName: "Chalcopyrite", level: 1 },
    { id: "pyrite", displayName: "Pyrite", level: 1 },
    { id: "copper", displayName: "Copper", level: 1 },
    { id: "brownlimonite", displayName: "Brown Limonite", level: 1 },
    { id: "malachite", displayName: "Malachite", level: 1 },
    { id: "rocksalt", displayName: "Rock Salt", level: 1 },
    { id: "salt", displayName: "Salt", level: 1 },
    { id: "cinnabar", displayName: "Cinnabar", level: 1 },
    { id: "soapstone", displayName: "Soapstone", level: 1 },
    { id: "apatite", displayName: "Apatite", level: 1 },
    { id: "lazurite", displayName: "Lazurite", level: 1 },
    { id: "sodalite", displayName: "Sodalite", level: 1 },
    { id: "lapis", displayName: "Lapis", level: 1 },
    { id: "calcite", displayName: "Calcite", level: 1 },
    { id: "grossular", displayName: "Grossular", level: 1 },
    { id: "oilsands", displayName: "Oilsands", level: 1 },
    { id: "basalticmineralsand", displayName: "Basaltic Mineral Sand", level: 1 },
    { id: "graniticmineralsand", displayName: "Granitic Mineral Sand", level: 1 },
    { id: "gypsum", displayName: "Gypsum", level: 1 },
    { id: "cassiteritesand", displayName: "Cassiterite Sand", level: 1 },
    { id: "garnetsand", displayName: "Garnet Sand", level: 1 },
    { id: "asbestos", displayName: "Asbestos", level: 1 },
    { id: "diatomite", displayName: "Diatomite", level: 1 },
    { id: "mica", displayName: "Mica", level: 1 },
    { id: "trona", displayName: "Trona", level: 1 },
    { id: "dolomite", displayName: "Dolomite", level: 1 },
    { id: "andradite", displayName: "Andradite", level: 1 },
    { id: "magnetite", displayName: "Magnetite", level: 2 },
    { id: "iron", displayName: "Iron", level: 2 },
    { id: "vanadiummagnetite", displayName: "Vanadium Magnetite", level: 2 },
    { id: "gold", displayName: "Gold", level: 2 },
    { id: "yellowlimonite", displayName: "Yellow Limonite", level: 2 },
    { id: "bandediron", displayName: "Banded Iron", level: 2 },
    { id: "lepidolite", displayName: "Lepidolite", level: 2 },
    { id: "spodumene", displayName: "Spodumene", level: 2 },
    { id: "ruby", displayName: "Ruby", level: 2 },
    { id: "talc", displayName: "Talc", level: 2 },
    { id: "glauconite", displayName: "Glauconite", level: 2 },
    { id: "pentlandite", displayName: "Pentlandite", level: 2 },
    { id: "graphite", displayName: "Graphite", level: 2 },
    { id: "tricalciumphosphate", displayName: "Tricalcium Phosphate", level: 2 },
    { id: "spessartine", displayName: "Spessartine", level: 2 },
    { id: "pyrolusite", displayName: "Pyrolusite", level: 2 },
    { id: "vermiculite", displayName: "Vermiculite", level: 2 },
    { id: "alunite", displayName: "Alunite", level: 2 },
    { id: "fullersearth", displayName: "Fuller's Earth", level: 2 },
    { id: "kaolinite", displayName: "Kaolinite", level: 2 },
    { id: "zeolite", displayName: "Zeolite", level: 2 },
    { id: "glauconitesand", displayName: "Glauconite Sand", level: 2 },
    { id: "kyanite", displayName: "Kyanite", level: 2 },
    { id: "pollucite", displayName: "Pollucite", level: 2 },
    { id: "wollastonite", displayName: "Wollastonite", level: 2 },
    { id: "tin", displayName: "Tin", level: 3 },
    { id: "cassiterite", displayName: "Cassiterite", level: 3 },
    { id: "tantalite", displayName: "Tantalite", level: 3 },
    { id: "redstone", displayName: "Redstone", level: 4 },
    { id: "diamond", displayName: "Diamond", level: 4 },
  ],
  gatherSources: [
    { id: "forest-wood", gain: { wood: d(1) }, requirement: NO_REQUIREMENT },
    { id: "forest-flint", gain: { flint: d(1) }, requirement: NO_REQUIREMENT },
  ],
  smeltRecipes: [
    { ingotId: "copperIngot", sources: ["copper", "chalcopyrite", "malachite"] },
    { ingotId: "ironIngot", sources: ["magnetite", "brownlimonite", "yellowlimonite", "bandediron", "graniticmineralsand", "basalticmineralsand"] },
  ],
  directUseExempt: ["coal", "lignite"],
  pickaxes: [
    { tier: 1, name: "Flint pickaxe", gtnhLevelName: "01-Copper", level: 1, prerequisiteTier: null, inputs: { flint: d(5), wood: d(2) } },
    { tier: 2, name: "Copper pickaxe", gtnhLevelName: "02-Iron", level: 2, prerequisiteTier: 1, inputs: { copperIngot: d(5), wood: d(2) } },
    { tier: 3, name: "Iron pickaxe", gtnhLevelName: "03-Tin", level: 3, prerequisiteTier: 2, inputs: { ironIngot: d(8), wood: d(2) } },
  ],
  tuning: {
    identificationThreshold: 10,
    gridCells: 120,
    gridCols: 15,
    guaranteedPerMix: 2,
    blocksPerLayerBase: 3,
  },
};

export function validateVeinContent(content: VeinContent): string[] {
  const problems: string[] = [];
  const materialIds = new Set(content.materials.map((m) => m.id));
  const levelOf = new Map(content.materials.map((m) => [m.id, m.level]));

  if (content.mixes.length !== 21) problems.push(`mix table size ${content.mixes.length} != 21`);
  const seenMixIds = new Set<string>();
  for (const mix of content.mixes) {
    if (seenMixIds.has(mix.id)) problems.push(`duplicate mix id "${mix.id}"`);
    seenMixIds.add(mix.id);
    if (!(mix.weight > 0)) problems.push(`mix "${mix.id}" weight must be > 0`);
    if (!(mix.density > 0)) problems.push(`mix "${mix.id}" density must be > 0`);
    for (const key of Object.keys(mix.roles) as (keyof VeinRoleSet)[]) {
      if (!materialIds.has(mix.roles[key])) {
        problems.push(`mix "${mix.id}" role ${key} material "${mix.roles[key]}" not in materials`);
      }
    }
  }

  if (content.materials.length !== 60) problems.push(`material table size ${content.materials.length} != 60`);
  const seenMaterialIds = new Set<string>();
  for (const material of content.materials) {
    if (seenMaterialIds.has(material.id)) problems.push(`duplicate material id "${material.id}"`);
    seenMaterialIds.add(material.id);
    if (!Number.isInteger(material.level) || material.level < 0 || material.level > 4) {
      problems.push(`material "${material.id}" level must be an integer 0-4`);
    }
  }

  for (const mix of content.mixes) {
    const levels = Object.values(mix.roles).map((id) => levelOf.get(id));
    if (levels.every((level) => level !== undefined && level > 3)) {
      problems.push(`mix "${mix.id}" is unmineable at every tier`);
    }
  }

  if (content.pickaxes.length !== 3) problems.push(`pickaxe table size ${content.pickaxes.length} != 3`);
  const stockIds = new Set<string>([
    ...materialIds,
    "wood",
    "flint",
    ...content.smeltRecipes.map((recipe) => recipe.ingotId),
  ]);
  for (const pickaxe of content.pickaxes) {
    if (pickaxe.level !== pickaxe.tier) problems.push(`pickaxe tier ${pickaxe.tier} level must equal its contract level`);
    const expectedPrereq = pickaxe.tier === 1 ? null : pickaxe.tier - 1;
    if (pickaxe.prerequisiteTier !== expectedPrereq) {
      problems.push(`pickaxe tier ${pickaxe.tier} prerequisite chain broken`);
    }
    for (const [id, qty] of Object.entries(pickaxe.inputs)) {
      if (!stockIds.has(id)) problems.push(`pickaxe tier ${pickaxe.tier} input "${id}" is not a known material, gathered resource, or ingot`);
      if (!qty.gt(0)) problems.push(`pickaxe tier ${pickaxe.tier} input "${id}" quantity must be > 0`);
    }
  }

  const seenSources = new Set<string>();
  for (const recipe of content.smeltRecipes) {
    if (recipe.sources.length === 0) problems.push(`smelt "${recipe.ingotId}" has no sources`);
    for (const source of recipe.sources) {
      if (!materialIds.has(source)) problems.push(`smelt "${recipe.ingotId}" source "${source}" not in materials`);
      if (seenSources.has(source)) problems.push(`duplicate smelt source "${source}"`);
      seenSources.add(source);
    }
  }
  for (const exempt of content.directUseExempt) {
    if (!materialIds.has(exempt)) problems.push(`direct-use exemption "${exempt}" not in materials`);
  }

  if (content.mixes.length * content.tuning.guaranteedPerMix > content.tuning.gridCells) {
    problems.push("initial-field guarantee infeasible: mixes x guaranteedPerMix exceeds gridCells");
  }

  for (const mix of content.mixes) {
    const roleLevels = Object.values(mix.roles).map((id) => levelOf.get(id));
    const known = roleLevels.filter((level): level is number => level !== undefined);
    if (known.length !== roleLevels.length) continue;
    const band = Math.max(1, ...known);
    let budget = 0;
    VEIN_LAYER_ROLE_KEYS.forEach((roleKeys) => {
      const minable = roleKeys.some((key) => (levelOf.get(mix.roles[key]) ?? 5) <= band);
      if (minable) budget += content.tuning.blocksPerLayerBase + mix.density;
    });
    if (budget < content.tuning.identificationThreshold) {
      problems.push(`mix "${mix.id}" minable-block budget ${budget} < ${content.tuning.identificationThreshold} at its lowest reachable tier band`);
    }
  }
  return problems;
}

const veinProblems = validateVeinContent(veinContent);
if (veinProblems.length > 0) {
  throw new Error(`vein content invalid: ${veinProblems.join("; ")}`);
}