import { d } from "../lib/decimal";
import type { GoalEvent, Requirement } from "./types";

export interface QuestObjective {
  label: string;
  event: GoalEvent;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  reward: string;
  glyph: string;
  chapter: string;
  prerequisite: Requirement;
  objectives: readonly QuestObjective[];
}

export interface QuestChapter {
  name: string;
  goalIds: readonly string[];
}

export type QuestStatusWord = "Completed" | "Available" | "Locked";

export const REMOVED_GOAL_IDS: readonly string[] = [
  "q-wood",
  "q-stone",
  "q-bench",
  "q-pick",
  "q-ore",
  "q-charcoal",
  "q-ingots",
  "q-bronze",
];

const EMPTY: Requirement = { kind: "all", terms: [] };

const STEAM_PROOF: GoalEvent = {
  kind: "proof",
  recipeId: "steam-smelt-copper",
  batches: 6,
  ticks: 30,
  output: { copperIngot: d(12) },
};

export const QUESTS: readonly QuestDef[] = [
  {
    id: "q-tut-table",
    title: "Crafting Time",
    description: "A flat surface turns scavenged material into tools.",
    reward: "Crafting Table installed.",
    glyph: "bench",
    chapter: "Tutorial",
    prerequisite: EMPTY,
    objectives: [{ label: "Install the Crafting Table", event: { kind: "install", stationId: "workbench", target: 1 } }],
  },
  {
    id: "q-tut-flint",
    title: "Where's the Flint?",
    description: "Sparks for the fire starter live in gravel — scavenge the Forest floor.",
    reward: "2 gravel dug — sparks in hand.",
    glyph: "ore",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-table" },
    objectives: [{ label: "Collect gravel ×2 in the Forest", event: { kind: "gather", sourceId: "forest-gravel", target: 2 } }],
  },
  {
    id: "q-tut-tools",
    title: "Tools",
    description: "Flint is the first pick head — craft it from gravel at the bench, then forge the Flint pickaxe in Production.",
    reward: "Flint pickaxe forged — the first tool is ready.",
    glyph: "pick",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-flint" },
    objectives: [
      { label: "Craft Flint pickaxe ×1", event: { kind: "pickaxe", tier: 1, target: 1 } },
    ],
  },
  {
    id: "q-tut-stone",
    title: "Get That Stone",
    description: "With a Flint pickaxe in hand, the pit face gives up loose cobblestone for the building works.",
    reward: "32 cobblestone banked for the furnace works.",
    glyph: "ore",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-tools" },
    objectives: [{ label: "Gather cobblestone ×32 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 32 } }],
  },
  {
    id: "q-tut-leather",
    title: "Rest in Pieces",
    description: "Placeholder hide-and-scavenge stand-in — the field cache yields leather until the herds arrive.",
    reward: "Placeholder hide-and-scavenge stand-in — the field cache yields leather until the herds arrive.",
    glyph: "wood",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-stone" },
    objectives: [{ label: "Scavenge the field for leather ×3", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } }],
  },
  {
    id: "q-tut-wool",
    title: "Fluffy and Red",
    description: "Placeholder fiber stand-in — the field cache yields wool until the flocks arrive.",
    reward: "Placeholder fiber stand-in — the field cache yields wool until the flocks arrive.",
    glyph: "wood",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-leather" },
    objectives: [{ label: "Scavenge the field for wool ×3", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } }],
  },
  {
    id: "q-tut-fire",
    title: "Fire, Fire, Grandpa!",
    description: "Raise the flint-and-cobblestone hearth and light it — the first fire of the valley.",
    reward: "Furnace installed — fire, fire, grandpa!",
    glyph: "furnace",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-wool" },
    objectives: [{ label: "Install the furnace", event: { kind: "install", stationId: "furnace", target: 1 } }],
  },
  {
    id: "q-t0-sand",
    title: "Sand: The Gathering",
    description: "Sand is the Stone Age's root — gather it from the forest floor for bricks and glasswork.",
    reward: "64 sand banked — coke oven bricks are within reach.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-tut-fire" },
    objectives: [{ label: "Gather sand ×64 in the Forest", event: { kind: "gather", sourceId: "forest-sand", target: 64 } }],
  },
  {
    id: "q-t0-clay",
    title: "Clay: The Gathering",
    description: "Clay lines the riverbanks. Dig it for bricks, buckets and heat-proof gloves.",
    reward: "64 clay banked — bricks, buckets and gloves await.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-tut-fire" },
    objectives: [{ label: "Gather clay ×64 in the Forest", event: { kind: "gather", sourceId: "forest-clay", target: 64 } }],
  },
  {
    id: "q-t0-coke-oven",
    title: "Getting (Char)coal",
    description: "Shape Unfired Coke Oven Bricks from clay and sand with a wooden form, fire them in the furnace, then craft the controller, casings and hatch and assemble the Coke Oven — the dreamcraft chain that turns wood and coal into fuel.",
    reward: "Coke Oven multiblock assembled. Wood becomes charcoal; coal becomes coke; every run also yields creosote oil.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-sand" },
    objectives: [
      { label: "Shape Unfired Coke Oven Bricks ×37", event: { kind: "recipe", recipeId: "craft-unfired-coke-oven-brick", target: 37 } },
      { label: "Install the Coke Oven", event: { kind: "install", stationId: "coke-oven", target: 1 } },
    ],
  },
  {
    id: "q-t0-coke-fuel",
    title: "Finally, Some Powerful Fuel",
    description: "Charcoal from the coke oven — the Stone Age's first true fuel.",
    reward: "1 charcoal — the Stone Age's first true fuel.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-coke-oven" },
    objectives: [{ label: "Complete a charcoal batch (charcoal ×1)", event: { kind: "recipe", recipeId: "make-charcoal", target: 1 } }],
  },
  {
    id: "q-t0-copper-sky",
    title: "Copper Sky, Iron Curtain",
    description: "Flint in hand, the curtain lifts — copper, tin and coal veins open.",
    reward: "Flint in hand, the curtain lifts — copper, tin and coal veins open.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-sand" }, { kind: "fact", id: "q-t0-clay" }] },
    objectives: [{ label: "Collect gravel ×3 in the Forest", event: { kind: "gather", sourceId: "forest-gravel", target: 3 } }],
  },
  {
    id: "q-t0-basic-processing",
    title: "Basic Processing",
    description: "Bank loose cobblestone from the pit face — every Stone Age machine starts as rubble.",
    reward: "12 cobblestone banked for the processing works.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-copper-sky" },
    objectives: [{ label: "Gather cobblestone ×12 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 12 } }],
  },
  {
    id: "q-t0-mortar",
    title: "Macerator v0.1 Alpha",
    description: "Carve a mortar from stone and flint — the hand-cranked equivalent of a macerator.",
    reward: "Mortar installed — the hand-cranked macerator equivalent.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-basic-processing" },
    objectives: [{ label: "Craft a mortar", event: { kind: "recipe", recipeId: "craft-mortar", target: 1 } }],
  },
  {
    id: "q-t0-barrel",
    title: "Something to Carry Liquids",
    description: "Shape a clay bucket and fire it in the furnace to finally carry liquids.",
    reward: "A fired clay bucket — something to carry liquids.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-mortar" }, { kind: "fact", id: "q-t0-clay" }] },
    objectives: [
      { label: "Shape a clay bucket", event: { kind: "recipe", recipeId: "craft-clay-bucket", target: 1 } },
      { label: "Fire the clay bucket", event: { kind: "recipe", recipeId: "fire-clay-bucket", target: 1 } },
    ],
  },
  {
    id: "q-t0-paper",
    title: "Book Parts",
    description: "Turn wood into pulp at the lathe and press paper — the parts of a book.",
    reward: "32 pulp and 8 paper — the book parts are yours.",
    glyph: "book",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-barrel" },
    objectives: [
      { label: "Complete 16 pulp batches (wood-pulp ×32)", event: { kind: "recipe", recipeId: "lathe-pulp", target: 16 } },
      { label: "Craft paper ×8", event: { kind: "recipe", recipeId: "craft-paper", target: 8 } },
    ],
  },
  {
    id: "q-t0-upgrade",
    title: "Upgrade 2.0",
    description: "Haul bulk cobblestone for the upgrade works. The crafting table wants a wider bench.",
    reward: "128 cobblestone banked for the upgrade works.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-copper-sky" },
    objectives: [{ label: "Gather cobblestone ×128 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 128 } }],
  },
  {
    id: "q-t0-cotton",
    title: "Cotton, Cotton and More Cotton",
    description: "Scavenge the field cache for cotton and string — placeholder fibers until the farms and flocks arrive.",
    reward: "Cotton and string scavenged — placeholder fibers until the farms and flocks arrive.",
    glyph: "wood",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Scavenge the field for cotton ×2", event: { kind: "gather", sourceId: "field-scavenge", target: 2 } },
      { label: "Scavenge the field for string ×2", event: { kind: "gather", sourceId: "field-scavenge", target: 2 } },
    ],
  },
  {
    id: "q-t0-iron",
    title: "Getting Iron",
    description: "Smelt iron ore into ingots — the metal of tools, crowbars and blast-furnace bricks.",
    reward: "36 iron ingots — the tool metal is secured.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [{ label: "Complete 36 iron smelts (iron ingots ×36)", event: { kind: "smelt", ingotId: "ironIngot", target: 36 } }],
  },
  {
    id: "q-t0-zinc",
    title: "Options For Finding Zinc",
    description: "Guidance: zinc lies beyond the Stone Age. Prospect later, when the veins run deeper.",
    reward: "Guidance noted — zinc lies beyond the Stone Age.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [],
  },
  {
    id: "q-t0-redstone",
    title: "Redstone",
    description: "Mine redstone ore, cinnabar and ruby — the deep veins' glittering trio.",
    reward: "32 redstone ore, 16 cinnabar and 8 ruby gathered.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Gather redstone ore ×32 in the Mine", event: { kind: "gather", sourceId: "mine-redstone", target: 32 } },
      { label: "Gather cinnabar ×16 in the Mine", event: { kind: "gather", sourceId: "mine-cinnabar", target: 16 } },
      { label: "Gather ruby ×8 in the Mine", event: { kind: "gather", sourceId: "mine-ruby", target: 8 } },
    ],
  },
  {
    id: "q-t0-copper",
    title: "Copper",
    description: "Smelt copper — the Stone Age's first forged metal.",
    reward: "24 copper ingots — the Stone Age's first forged metal.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Complete 24 copper smelts (copper ingots ×24)", event: { kind: "smelt", ingotId: "copperIngot", target: 24 } },
    ],
  },
  {
    id: "q-t0-tin",
    title: "Tin",
    description: "Smelt tin ore into ingots. The second half of bronze starts here.",
    reward: "8 tin ingots from the smelts.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [{ label: "Complete 8 tin smelts (tin ingots ×8)", event: { kind: "smelt", ingotId: "tinIngot", target: 8 } }],
  },
  {
    id: "q-t0-gloves",
    title: "Don't Burn Your Fingers!",
    description: "Leather and string make oven gloves, so hot bricks can be handled safely.",
    reward: "Oven gloves crafted — hot brick handling is safe.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-cotton" },
    objectives: [
      { label: "Scavenge the field for leather ×3", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } },
      { label: "Scavenge the field for string ×3", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } },
      { label: "Craft oven gloves", event: { kind: "recipe", recipeId: "craft-oven-gloves", target: 1 } },
    ],
  },
  {
    id: "q-t0-bronze",
    title: "Making Bronze",
    description: "Alloy copper and tin into bronze — the age's first true metal.",
    reward: "16 bronze ingots from the alloy batches.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-copper" }, { kind: "fact", id: "q-t0-tin" }] },
    objectives: [{ label: "Complete 4 bronze batches (bronze ×16)", event: { kind: "recipe", recipeId: "alloy-bronze", target: 4 } }],
  },
  {
    id: "q-t0-tools",
    title: "Important Tools",
    description: "Forge the five hand tools — hammer, wrench, file, screwdriver and saw — from iron and wood.",
    reward: "Hammer, wrench, file, screwdriver and saw forged.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-iron" },
    objectives: [
      { label: "Craft a hammer", event: { kind: "recipe", recipeId: "craft-hammer", target: 1 } },
      { label: "Craft a wrench", event: { kind: "recipe", recipeId: "craft-wrench", target: 1 } },
      { label: "Craft a file", event: { kind: "recipe", recipeId: "craft-file", target: 1 } },
      { label: "Craft a screwdriver", event: { kind: "recipe", recipeId: "craft-screwdriver", target: 1 } },
      { label: "Craft a saw", event: { kind: "recipe", recipeId: "craft-saw", target: 1 } },
    ],
  },
  {
    id: "q-t0-redstone-grind",
    title: "Redstone, Early Game Processing",
    description: "Grind redstone ore at the crafting table, hammer in hand, into fine dust.",
    reward: "32 redstone dust ground from ore.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-tools" }, { kind: "fact", id: "q-t0-redstone" }] },
    objectives: [{ label: "Grind redstone dust ×32", event: { kind: "recipe", recipeId: "grind-redstone", target: 16 } }],
  },
  {
    id: "q-t0-hammer",
    title: "When All You Have is a Hammer...",
    description: "A milestone: with a hammer in hand, every grinding recipe opens.",
    reward: "Milestone noted — the hammer is in hand.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: [],
  },
  {
    id: "q-t0-crowbar",
    title: "Got a Flat Tire?",
    description: "Forge an iron crowbar. No tires exist here yet — but something will need prying someday.",
    reward: "Iron crowbar forged.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: [{ label: "Craft a crowbar", event: { kind: "recipe", recipeId: "craft-crowbar", target: 1 } }],
  },
  {
    id: "q-t0-coins",
    title: "Coins! Coins! Coins!",
    description: "Ledger note: commerce has no place in the Stone Age — the vending idea is struck from the game.",
    reward: "Ledger noted — commerce has no place in the Stone Age.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: [],
  },
  {
    id: "q-t0-proceed",
    title: "You Shall Proceed",
    description: "Fire bricks, build the Primitive Blast Furnace and pass the Tier 0 gate. The Steam Age awaits.",
    reward: "Primitive blast furnace installed — Tier 0 complete; the Steam Age awaits.",
    glyph: "book",
    chapter: "Stone Age",
    prerequisite: {
      kind: "all",
      terms: [
        { kind: "fact", id: "q-t0-bronze" },
        { kind: "fact", id: "q-t0-tools" },
        { kind: "fact", id: "q-t0-hammer" },
      ],
    },
    objectives: [{ label: "Install the Primitive Blast Furnace", event: { kind: "install", stationId: "primitive-blast-furnace", target: 1 } }],
  },
  {
    id: "q-boiler",
    title: "Install a Steam boiler",
    description: "Use 2 bronze ingots and 2 stone to install a boiler. Feed it fuel and water to supply Steam.",
    reward: "Steam boiler installed.",
    glyph: "boiler",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-t0-bronze" },
    objectives: [{ label: "Install a Steam boiler", event: { kind: "install", stationId: "steam-boiler", target: 1 } }],
  },
  {
    id: "q-processor",
    title: "Install a Steam processor",
    description: "Use 2 bronze ingots and 2 stone to install the processor for Steam-powered smelting.",
    reward: "Steam processor installed.",
    glyph: "furnace",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-t0-bronze" },
    objectives: [{ label: "Install a Steam processor", event: { kind: "install", stationId: "steam-processor", target: 1 } }],
  },
  {
    id: "q-first-steam",
    title: "Finish a Steam batch",
    description: "Supply the Steam processor and run a copper smelt using 1 copper.",
    reward: "2 copper ingots from the batch. Unlocks the next Steam goal.",
    glyph: "ingot",
    chapter: "Steam Power",
    prerequisite: {
      kind: "all",
      terms: [
        { kind: "fact", id: "q-boiler" },
        { kind: "fact", id: "q-processor" },
      ],
    },
    objectives: [{ label: "Complete a Steam copper batch", event: { kind: "recipe", recipeId: "steam-smelt-copper", target: 1 } }],
  },
  {
    id: "q-steam-proven",
    title: "Sustain Steam production",
    description: "Keep Steam copper smelting running. The proof tracks batches, supplied ticks and copper ingots produced.",
    reward: "12 copper ingots from six batches.",
    glyph: "boiler",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-first-steam" },
    objectives: [
      { label: "Complete Steam copper batches", event: STEAM_PROOF },
      { label: "Supply processing ticks", event: STEAM_PROOF },
      { label: "Produce copper ingots", event: STEAM_PROOF },
    ],
  },
];

export const QUEST_CHAPTERS: readonly QuestChapter[] = (() => {
  const chapters: { name: string; goalIds: string[] }[] = [];
  for (const quest of QUESTS) {
    const chapter = chapters.find((entry) => entry.name === quest.chapter);
    if (chapter === undefined) chapters.push({ name: quest.chapter, goalIds: [quest.id] });
    else chapter.goalIds.push(quest.id);
  }
  return chapters;
})();

export function questTitle(id: string): string {
  return QUESTS.find((quest) => quest.id === id)?.title ?? id;
}

export function questEvents(quest: QuestDef): readonly GoalEvent[] {
  const events: GoalEvent[] = [];
  for (const objective of quest.objectives) {
    if (!events.some((event) => event === objective.event)) events.push(objective.event);
  }
  return events;
}

export function validateQuestRegistry(quests: readonly QuestDef[]): readonly string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const quest of quests) {
    const where = `quest "${quest.id}"`;
    if (seen.has(quest.id)) problems.push(`duplicate quest id "${quest.id}"`);
    seen.add(quest.id);
    if (quest.title.trim() === "") problems.push(`${where} missing title`);
    if (quest.description.trim() === "") problems.push(`${where} missing description`);
    if (!(quest.glyph in QUEST_GLYPHS)) problems.push(`${where} references unknown glyph "${quest.glyph}"`);
    const counts = new Map<GoalEvent, number>();
    for (const objective of quest.objectives) {
      if (objective.label.trim() === "") problems.push(`${where} has an objective with an empty label`);
      counts.set(objective.event, (counts.get(objective.event) ?? 0) + 1);
    }
    for (const [event, count] of counts) {
      const expected = event.kind === "proof" ? 2 + (Object.keys(event.output).length > 0 ? 1 : 0) : 1;
      if (count !== expected) {
        problems.push(`${where} "${event.kind}" event is bound by ${count} objective labels, expected ${expected}`);
      }
    }
  }
  return problems;
}

export const QUEST_GLYPHS: Readonly<Record<string, readonly string[]>> = {
  book: [
    "..ssssssssssss..",
    "..scccccccccls..",
    "..sclllllllcls..",
    "..sclllllllcls..",
    "..sclhhlhhlcls..",
    "..sclllllllcls..",
    "..sclhlllllcls..",
    "..sclllllllcls..",
    "..sclhhlhhlcls..",
    "..sclllllllcls..",
    "..scccccccccls..",
    "..ssssssssssss..",
  ],
  wood: [
    "................",
    "...ssssssss.....",
    "..sccccccccs....",
    ".scccchhhhhcs...",
    ".scccsssssscs...",
    ".sccsllllllcs...",
    ".scsllhhllscs...",
    ".scsllhhllscs...",
    "..sclllllscs....",
    "...ssssssss.....",
    "................",
    "................",
  ],
  ore: [
    "................",
    ".....ss.........",
    "...ssllsss......",
    "..slhllclls.....",
    ".sllclllhlss....",
    ".slhllllsllss...",
    ".sllcclslclhls..",
    "..slllslllcccs..",
    "...sssllcllls...",
    "......ssssss....",
    "................",
    "................",
  ],
  bench: [
    "................",
    "................",
    "..ssssssssssss..",
    ".shhhhhhhhhhc..",
    ".scccccccccccc..",
    "..scllllllcs....",
    "..sc......cs....",
    "..sc......cs....",
    "..sc......cs....",
    "..ss......ss....",
    "................",
    "................",
  ],
  pick: [
    "................",
    "...ssssssss.....",
    "..shhhhhhhhss...",
    "......slllhhls..",
    ".....sch...lls..",
    "....sch.....ls..",
    "...sch..........",
    "..sch...........",
    ".sch............",
    ".ss.............",
    "................",
    "................",
  ],
  furnace: [
    "................",
    ".....sssss......",
    "....sllllls.....",
    "...sllhllhls....",
    "...sllllllls....",
    "...slsssslls....",
    "...slscchsls....",
    "...slschhsls....",
    "...slcchhcls....",
    "...sssssssss....",
    "................",
    "................",
  ],
  ingot: [
    "................",
    "................",
    ".....sssssss....",
    "....shhhhhhs....",
    "...shcccccchs...",
    "..shcccccccchs..",
    ".shhhhhhhhhhhs..",
    ".scccccccccccs..",
    "..sssssssssss...",
    "................",
    "................",
    "................",
  ],
  boiler: [
    "................",
    "......shhs......",
    "......shhs......",
    "...sssssssss....",
    "..sclllllllcs...",
    "..sclhhsllccs...",
    "..sclhssllccs...",
    "..scllllllccs...",
    "...sssssssss....",
    "....ss...ss.....",
    "................",
    "................",
  ],
};

export const QUEST_GLYPH_PALETTE: Readonly<Record<string, string>> = {
  s: "#48535a",
  l: "#829098",
  c: "#b48163",
  h: "#edbd95",
};

export const QUEST_STATUS_PIXELS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  Completed: [
    [1, 4],
    [2, 5],
    [3, 6],
    [4, 5],
    [5, 4],
    [6, 3],
    [7, 2],
  ],
  Available: [
    [4, 1],
    [3, 2],
    [5, 2],
    [2, 3],
    [6, 3],
    [1, 4],
    [7, 4],
    [2, 5],
    [6, 5],
    [3, 6],
    [5, 6],
    [4, 7],
  ],
  Locked: [
    [3, 1],
    [4, 1],
    [5, 1],
    [2, 2],
    [6, 2],
    [2, 3],
    [6, 3],
    [1, 4, 7],
    [1, 5, 7],
    [1, 6, 7],
    [1, 7, 7],
  ],
};

export const QUEST_STATUS_COLORS: Readonly<Record<QuestStatusWord, string>> = {
  Completed: "#a9c5ad",
  Available: "#e1a880",
  Locked: "#b6bec2",
};