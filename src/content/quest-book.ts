export interface QuestChapter {
  name: string;
  goalIds: readonly string[];
}

export interface QuestCopy {
  description: string;
  objectiveLabels: readonly string[];
  reward: string;
  glyph: string;
}

export type QuestStatusWord = "Completed" | "Available" | "Locked";

export const QUEST_CHAPTERS: readonly QuestChapter[] = [
  { name: "Handwork", goalIds: ["q-wood", "q-stone", "q-bench", "q-pick"] },
  { name: "Metallurgy", goalIds: ["q-ore", "q-charcoal", "q-ingots", "q-bronze"] },
  { name: "Steam Power", goalIds: ["q-boiler", "q-processor", "q-first-steam", "q-steam-proven"] },
];

export const QUEST_COPY: Readonly<Record<string, QuestCopy>> = {
  "q-wood": {
    description: "Hand-gather wood in the Forest.",
    objectiveLabels: ["Gather wood in the Forest"],
    reward: "2 wood from gathering.",
    glyph: "wood",
  },
  "q-stone": {
    description: "Pick up loose stone in the Mine to make your first tools.",
    objectiveLabels: ["Collect loose stone in the Mine"],
    reward: "2 stone from gathering.",
    glyph: "ore",
  },
  "q-bench": {
    description: "Build the workbench with 2 wood.",
    objectiveLabels: ["Install a workbench"],
    reward: "Workbench installed. The stone pick recipe is available.",
    glyph: "bench",
  },
  "q-pick": {
    description: "Use the workbench to craft a stone pick with 2 wood and 2 stone.",
    objectiveLabels: ["Craft a stone pick"],
    reward: "Opens access to copper, tin and coal, and the furnace recipe.",
    glyph: "pick",
  },
  "q-ore": {
    description: "Hand-mine copper and tin in the Mine. Both ores can be smelted in the furnace.",
    objectiveLabels: ["Gather copper in the Mine", "Gather tin in the Mine"],
    reward: "1 copper and 1 tin from gathering.",
    glyph: "ore",
  },
  "q-charcoal": {
    description: "Turn wood into charcoal at the furnace to fuel your copper and tin smelts.",
    objectiveLabels: ["Complete a charcoal batch"],
    reward: "2 charcoal from the batch.",
    glyph: "furnace",
  },
  "q-ingots": {
    description: "Smelt each ore separately in the furnace. Each batch uses 1 charcoal.",
    objectiveLabels: ["Complete a copper smelt", "Complete a tin smelt"],
    reward: "1 copper ingot and 1 tin ingot from the two batches.",
    glyph: "ingot",
  },
  "q-bronze": {
    description: "Combine 3 copper ingots and 1 tin ingot in the furnace.",
    objectiveLabels: ["Complete a bronze batch"],
    reward: "4 bronze ingots from the batch. Opens access to iron, spring water and Steam machines.",
    glyph: "ingot",
  },
  "q-boiler": {
    description: "Use 2 bronze ingots and 2 stone to install a boiler. Feed it fuel and water to supply Steam.",
    objectiveLabels: ["Install a Steam boiler"],
    reward: "Steam boiler installed.",
    glyph: "boiler",
  },
  "q-processor": {
    description: "Use 2 bronze ingots and 2 stone to install the processor for Steam-powered smelting.",
    objectiveLabels: ["Install a Steam processor"],
    reward: "Steam processor installed.",
    glyph: "furnace",
  },
  "q-first-steam": {
    description: "Supply the Steam processor and run a copper smelt using 1 copper.",
    objectiveLabels: ["Complete a Steam copper batch"],
    reward: "2 copper ingots from the batch. Unlocks the next Steam goal.",
    glyph: "ingot",
  },
  "q-steam-proven": {
    description: "Keep Steam copper smelting running. The proof tracks batches, supplied ticks and copper ingots produced.",
    objectiveLabels: ["Complete Steam copper batches", "Supply processing ticks", "Produce copper ingots"],
    reward: "12 copper ingots from six batches.",
    glyph: "boiler",
  },
};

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