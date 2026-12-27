import { d } from "../lib/decimal";
import type { GoalEvent, Requirement } from "./steam";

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

const EMPTY: Requirement = { kind: "all", terms: [] };

const STEAM_PROOF: GoalEvent = {
  kind: "proof",
  recipeId: "steam-smelt-copper",
  batches: 6,
  ticks: 30,
  output: { "copper-ingot": d(12) },
};

export const QUESTS: readonly QuestDef[] = [
  {
    id: "q-wood",
    title: "Gather two wood",
    description: "Hand-gather wood in the Forest.",
    reward: "2 wood from gathering.",
    glyph: "wood",
    chapter: "Handwork",
    prerequisite: EMPTY,
    objectives: [{ label: "Gather wood in the Forest", event: { kind: "gather", sourceId: "forest-wood", target: 2 } }],
  },
  {
    id: "q-stone",
    title: "Collect two loose stone",
    description: "Pick up loose stone in the Mine to make your first tools.",
    reward: "2 stone from gathering.",
    glyph: "ore",
    chapter: "Handwork",
    prerequisite: EMPTY,
    objectives: [{ label: "Collect loose stone in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 2 } }],
  },
  {
    id: "q-bench",
    title: "Install a workbench",
    description: "Build the workbench with 2 wood.",
    reward: "Workbench installed. The stone pick recipe is available.",
    glyph: "bench",
    chapter: "Handwork",
    prerequisite: EMPTY,
    objectives: [{ label: "Install a workbench", event: { kind: "install", stationId: "workbench", target: 1 } }],
  },
  {
    id: "q-pick",
    title: "Craft a stone pick",
    description: "Use the workbench to craft a stone pick with 2 wood and 2 stone.",
    reward: "Opens access to copper, tin and coal, and the furnace recipe.",
    glyph: "pick",
    chapter: "Handwork",
    prerequisite: { kind: "fact", id: "q-bench" },
    objectives: [{ label: "Craft a stone pick", event: { kind: "recipe", recipeId: "craft-stone-pick", target: 1 } }],
  },
  {
    id: "q-ore",
    title: "Gather copper and tin",
    description: "Hand-mine copper and tin in the Mine. Both ores can be smelted in the furnace.",
    reward: "1 copper and 1 tin from gathering.",
    glyph: "ore",
    chapter: "Metallurgy",
    prerequisite: { kind: "fact", id: "q-pick" },
    objectives: [
      { label: "Gather copper in the Mine", event: { kind: "gather", sourceId: "mine-copper", target: 1 } },
      { label: "Gather tin in the Mine", event: { kind: "gather", sourceId: "mine-tin", target: 1 } },
    ],
  },
  {
    id: "q-charcoal",
    title: "Make charcoal",
    description: "Turn wood into charcoal at the furnace to fuel your copper and tin smelts.",
    reward: "2 charcoal from the batch.",
    glyph: "furnace",
    chapter: "Metallurgy",
    prerequisite: { kind: "fact", id: "q-pick" },
    objectives: [{ label: "Complete a charcoal batch", event: { kind: "recipe", recipeId: "make-charcoal", target: 1 } }],
  },
  {
    id: "q-ingots",
    title: "Smelt copper and tin",
    description: "Smelt each ore separately in the furnace. Each batch uses 1 charcoal.",
    reward: "1 copper ingot and 1 tin ingot from the two batches.",
    glyph: "ingot",
    chapter: "Metallurgy",
    prerequisite: { kind: "fact", id: "q-pick" },
    objectives: [
      { label: "Complete a copper smelt", event: { kind: "recipe", recipeId: "smelt-copper", target: 1 } },
      { label: "Complete a tin smelt", event: { kind: "recipe", recipeId: "smelt-tin", target: 1 } },
    ],
  },
  {
    id: "q-bronze",
    title: "Alloy bronze",
    description: "Combine 3 copper ingots and 1 tin ingot in the furnace.",
    reward: "4 bronze ingots from the batch. Opens access to iron, spring water and Steam machines.",
    glyph: "ingot",
    chapter: "Metallurgy",
    prerequisite: { kind: "fact", id: "q-pick" },
    objectives: [{ label: "Complete a bronze batch", event: { kind: "recipe", recipeId: "alloy-bronze", target: 1 } }],
  },
  {
    id: "q-boiler",
    title: "Install a Steam boiler",
    description: "Use 2 bronze ingots and 2 stone to install a boiler. Feed it fuel and water to supply Steam.",
    reward: "Steam boiler installed.",
    glyph: "boiler",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-bronze" },
    objectives: [{ label: "Install a Steam boiler", event: { kind: "install", stationId: "steam-boiler", target: 1 } }],
  },
  {
    id: "q-processor",
    title: "Install a Steam processor",
    description: "Use 2 bronze ingots and 2 stone to install the processor for Steam-powered smelting.",
    reward: "Steam processor installed.",
    glyph: "furnace",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-bronze" },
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