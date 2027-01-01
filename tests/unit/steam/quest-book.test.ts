import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import {
  QUESTS,
  QUEST_CHAPTERS,
  QUEST_GLYPHS,
  REMOVED_GOAL_IDS,
  questEvents,
  questTitle,
  validateQuestRegistry,
  type QuestDef,
} from "../../../src/content/quest-book";
import { createInitialSteamState, applySteamCommand } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";
import { selectQuestBook } from "../../../src/state/steam-selectors";

const S = steamContent;

function fresh(): SteamState {
  return createInitialSteamState(0, S);
}

function withFact(state: SteamState, factId: string): SteamState {
  return { ...state, facts: { ...state.facts, [factId]: true } };
}

function entryOf(entries: ReturnType<typeof selectQuestBook>, goalId: string) {
  const entry = entries.find((e) => e.id === goalId);
  if (entry === undefined) throw new Error(`no quest-book entry for "${goalId}"`);
  return entry;
}

function defWith(overrides: Partial<QuestDef>): QuestDef {
  const base: QuestDef = {
    id: "test-quest",
    title: "Test quest",
    description: "Test description",
    reward: "Test reward",
    glyph: "book",
    chapter: "Handwork",
    prerequisite: { kind: "all", terms: [] },
    objectives: [{ label: "Do the thing", event: { kind: "gather", sourceId: "mine-stone", target: 2 } }],
  };
  return { ...base, ...overrides };
}

function eventShape(event: { kind: string; [key: string]: unknown }): readonly [string, string, unknown] {
  if (event.kind === "gather") return [event.kind, String(event.sourceId), event.target];
  if (event.kind === "install") return [event.kind, String(event.stationId), event.target];
  if (event.kind === "recipe") return [event.kind, String(event.recipeId), event.target];
  if (event.kind === "smelt") return [event.kind, String(event.ingotId), event.target];
  return [event.kind, String(event.recipeId), null];
}

describe("selectQuestBook", () => {
  it("returns entries for all 35 quests in registry order", () => {
    const entries = selectQuestBook(fresh());
    expect(entries).toHaveLength(35);
    expect(entries.map((e) => e.id)).toEqual(QUESTS.map((q) => q.id));
  });

  it("marks a fresh profile as 1 available and 34 locked with zero progress", () => {
    const entries = selectQuestBook(fresh());
    const available = entries.filter((e) => e.status === "available");
    const locked = entries.filter((e) => e.status === "locked");
    expect(available.map((e) => e.id)).toEqual(["q-tut-table"]);
    expect(locked).toHaveLength(34);
    for (const entry of entries) {
      for (const objective of entry.objectives) {
        expect(objective.current).toBe(0);
        expect(objective.met).toBe(false);
      }
    }
  });

  it("lists unmet prerequisite titles for locked quests", () => {
    const entries = selectQuestBook(fresh());
    expect(entryOf(entries, "q-t0-sand").requiredTitles).toEqual(["Fire, Fire, Grandpa!"]);
    expect(entryOf(entries, "q-t0-clay").requiredTitles).toEqual(["Fire, Fire, Grandpa!"]);
    expect(entryOf(entries, "q-t0-coke-oven").requiredTitles).toEqual(["Sand: The Gathering"]);
    expect(entryOf(entries, "q-t0-coke-fuel").requiredTitles).toEqual(["Getting (Char)coal"]);
    expect(entryOf(entries, "q-t0-copper-sky").requiredTitles).toEqual(["Sand: The Gathering", "Clay: The Gathering"]);
    expect(entryOf(entries, "q-t0-barrel").requiredTitles).toEqual(["Macerator v0.1 Alpha", "Clay: The Gathering"]);
    for (const goalId of ["q-boiler", "q-processor"]) {
      expect(entryOf(entries, goalId).requiredTitles).toEqual(["Making Bronze"]);
    }
    expect(entryOf(entries, "q-first-steam").requiredTitles).toEqual([
      "Install a Steam boiler",
      "Install a Steam processor",
    ]);
    expect(entryOf(entries, "q-steam-proven").requiredTitles).toEqual(["Finish a Steam batch"]);
  });

  it("drops satisfied prerequisite titles when unlocking", () => {
    const entries = selectQuestBook(withFact(fresh(), "q-t0-clay"));
    expect(entryOf(entries, "q-t0-barrel").status).toBe("locked");
    expect(entryOf(entries, "q-t0-barrel").requiredTitles).toEqual(["Macerator v0.1 Alpha"]);
  });

  it("marks completed facts and keeps Stone Age counting at 1 of 24", () => {
    let state = withFact(fresh(), "q-tut-fire");
    for (let i = 0; i < 64; i += 1) {
      const gathered = applySteamCommand(state, { kind: "gather", sourceId: "forest-sand", nowMs: 0 }, S);
      expect(gathered.blockReason).toBeNull();
      state = gathered.state;
    }
    expect(state.facts["q-t0-sand"]).toBe(true);
    const entries = selectQuestBook(state);
    expect(entryOf(entries, "q-t0-sand").status).toBe("completed");
    const stoneAge = QUEST_CHAPTERS.find((chapter) => chapter.name === "Stone Age");
    expect(stoneAge).toBeDefined();
    const completedInStoneAge = stoneAge!.goalIds.filter((id) => entryOf(entries, id).status === "completed");
    expect(completedInStoneAge).toEqual(["q-t0-sand"]);
    expect(stoneAge!.goalIds).toHaveLength(24);
  });

  it("binds each objective row to its registry label", () => {
    const entries = selectQuestBook(fresh());
    const cokeOven = entryOf(entries, "q-t0-coke-oven");
    expect(cokeOven.objectives.map((o) => o.label)).toEqual([
      "Shape Unfired Coke Oven Bricks ×37",
      "Install the Coke Oven",
    ]);
    const gloves = entryOf(entries, "q-t0-gloves");
    expect(gloves.objectives.map((o) => o.label)).toEqual([
      "Scavenge the field for leather ×3",
      "Scavenge the field for string ×3",
      "Craft oven gloves",
    ]);
    const tools = entryOf(entries, "q-tut-tools");
    expect(tools.objectives.map((o) => o.label)).toEqual(["Craft Flint pickaxe ×1"]);
    expect(questEvents(QUESTS.find((q) => q.id === "q-tut-tools") as QuestDef)).toEqual([
      { kind: "pickaxe", tier: 1, target: 1 },
    ]);
  });

  it("uses the 1:1 charcoal text and unlocks copper sky from sand and clay", () => {
    const fuel = QUESTS.find(quest => quest.id === "q-t0-coke-fuel");
    expect(fuel?.reward).toBe("1 charcoal — the Stone Age's first true fuel.");
    expect(fuel?.objectives[0]?.label).toBe("Complete a charcoal batch (charcoal ×1)");
    let state = withFact(fresh(), "q-t0-sand");
    state = withFact(state, "q-t0-clay");
    expect(state.facts["q-t0-coke-fuel"]).toBe(false);
    expect(entryOf(selectQuestBook(state), "q-t0-copper-sky").status).toBe("available");
    expect(QUESTS).toHaveLength(35);
  });

  it("expands the proof event into labelled batches, ticks and ingots", () => {
    const freshEntries = selectQuestBook(fresh());
    expect(entryOf(freshEntries, "q-steam-proven").objectives).toEqual([
      { label: "Complete Steam copper batches", current: 0, target: 6, met: false, jump: null },
      { label: "Supply processing ticks", current: 0, target: 30, met: false, jump: null },
      { label: "Produce copper ingots", current: 0, target: 12, met: false, jump: null },
    ]);
    const mid: SteamState = {
      ...fresh(),
      proof: { batches: 3, ticks: 10, output: { copperIngot: d(4) } },
    };
    expect(entryOf(selectQuestBook(mid), "q-steam-proven").objectives).toEqual([
      { label: "Complete Steam copper batches", current: 3, target: 6, met: false, jump: null },
      { label: "Supply processing ticks", current: 10, target: 30, met: false, jump: null },
      { label: "Produce copper ingots", current: 4, target: 12, met: false, jump: null },
    ]);
  });
});

describe("Stone Age registry", () => {
  it("splits 35 quests across 3 chapters in derivation order", () => {
    expect(QUEST_CHAPTERS.map((c) => c.name)).toEqual(["Tutorial", "Stone Age", "Steam Power"]);
    expect(QUEST_CHAPTERS[0].goalIds).toHaveLength(7);
    expect(QUEST_CHAPTERS[1].goalIds).toHaveLength(24);
    expect(QUEST_CHAPTERS[2].goalIds).toHaveLength(4);
    expect(QUEST_CHAPTERS.flatMap((c) => c.goalIds)).toEqual(QUESTS.map((q) => q.id));
  });

  it("chains the tutorial linearly and gates the Stone Age roots on q-tut-fire", () => {
    const tutorialIds = ["q-tut-table", "q-tut-flint", "q-tut-tools", "q-tut-stone", "q-tut-leather", "q-tut-wool", "q-tut-fire"];
    expect(QUEST_CHAPTERS[0].goalIds).toEqual(tutorialIds);
    const tutorial = QUESTS.filter((q) => q.chapter === "Tutorial");
    expect(tutorial.map((q) => q.prerequisite)).toEqual([
      { kind: "all", terms: [] },
      { kind: "fact", id: "q-tut-table" },
      { kind: "fact", id: "q-tut-flint" },
      { kind: "fact", id: "q-tut-tools" },
      { kind: "fact", id: "q-tut-stone" },
      { kind: "fact", id: "q-tut-leather" },
      { kind: "fact", id: "q-tut-wool" },
    ]);
    for (const rootId of ["q-t0-sand", "q-t0-clay"]) {
      const root = QUESTS.find((q) => q.id === rootId) as QuestDef;
      expect(root.prerequisite).toEqual({ kind: "fact", id: "q-tut-fire" });
    }
  });

  it("keeps every removed goal id out of the registry", () => {
    const ids = QUESTS.map((q) => q.id);
    for (const removedId of REMOVED_GOAL_IDS) {
      expect(ids).not.toContain(removedId);
    }
    expect(REMOVED_GOAL_IDS).toEqual([
      "q-wood",
      "q-stone",
      "q-bench",
      "q-pick",
      "q-ore",
      "q-charcoal",
      "q-ingots",
      "q-bronze",
    ]);
  });

  it("shapes milestone quests with empty objective lists", () => {
    const entries = selectQuestBook(fresh());
    for (const goalId of ["q-t0-zinc", "q-t0-hammer", "q-t0-coins"]) {
      expect(entryOf(entries, goalId).objectives).toEqual([]);
      expect(questEvents(QUESTS.find((q) => q.id === goalId) as QuestDef)).toEqual([]);
    }
  });

  it("re-points the kept Steam Power quests at q-t0-bronze with unchanged display strings", () => {
    const boiler = QUESTS.find((q) => q.id === "q-boiler") as QuestDef;
    const processor = QUESTS.find((q) => q.id === "q-processor") as QuestDef;
    expect(boiler.title).toBe("Install a Steam boiler");
    expect(boiler.description).toBe(
      "Use 2 bronze ingots and 2 stone to install a boiler. Feed it fuel and water to supply Steam.",
    );
    expect(processor.title).toBe("Install a Steam processor");
    expect(processor.description).toBe(
      "Use 2 bronze ingots and 2 stone to install the processor for Steam-powered smelting.",
    );
    expect(boiler.prerequisite).toEqual({ kind: "fact", id: "q-t0-bronze" });
    expect(processor.prerequisite).toEqual({ kind: "fact", id: "q-t0-bronze" });
  });

  it("matches every objective target against the spec half-scale table", () => {
    const expected: Record<string, readonly (readonly [string, string, unknown])[]> = {
      "q-t0-sand": [["gather", "forest-sand", 64]],
      "q-t0-clay": [["gather", "forest-clay", 64]],
      "q-t0-coke-oven": [
        ["recipe", "craft-unfired-coke-oven-brick", 37],
        ["install", "coke-oven", 1],
      ],
      "q-t0-coke-fuel": [["recipe", "make-charcoal", 1]],
      "q-t0-copper-sky": [["gather", "forest-gravel", 3]],
      "q-t0-basic-processing": [["gather", "mine-stone", 12]],
      "q-t0-mortar": [["recipe", "craft-mortar", 1]],
      "q-t0-barrel": [
        ["recipe", "craft-clay-bucket", 1],
        ["recipe", "fire-clay-bucket", 1],
      ],
      "q-t0-paper": [
        ["recipe", "lathe-pulp", 16],
        ["recipe", "craft-paper", 8],
      ],
      "q-t0-upgrade": [["gather", "mine-stone", 128]],
      "q-t0-cotton": [
        ["gather", "field-scavenge", 2],
        ["gather", "field-scavenge", 2],
      ],
      "q-t0-iron": [["smelt", "ironIngot", 36]],
      "q-t0-zinc": [],
      "q-t0-redstone": [
        ["gather", "mine-redstone", 32],
        ["gather", "mine-cinnabar", 16],
        ["gather", "mine-ruby", 8],
      ],
      "q-t0-copper": [["smelt", "copperIngot", 24]],
      "q-t0-tin": [["smelt", "tinIngot", 8]],
      "q-t0-gloves": [
        ["gather", "field-scavenge", 3],
        ["gather", "field-scavenge", 3],
        ["recipe", "craft-oven-gloves", 1],
      ],
      "q-t0-bronze": [["recipe", "alloy-bronze", 4]],
      "q-t0-tools": [
        ["recipe", "craft-hammer", 1],
        ["recipe", "craft-wrench", 1],
        ["recipe", "craft-file", 1],
        ["recipe", "craft-screwdriver", 1],
        ["recipe", "craft-saw", 1],
      ],
      "q-t0-redstone-grind": [["recipe", "grind-redstone", 16]],
      "q-t0-hammer": [],
      "q-t0-crowbar": [["recipe", "craft-crowbar", 1]],
      "q-t0-coins": [],
      "q-t0-proceed": [["install", "primitive-blast-furnace", 1]],
    };
    expect(Object.keys(expected)).toHaveLength(24);
    for (const quest of QUESTS) {
      if (!quest.id.startsWith("q-t0-")) continue;
      const actual = questEvents(quest).map((event) => eventShape(event as { kind: string; [key: string]: unknown }));
      expect(actual, `targets for ${quest.id}`).toEqual(expected[quest.id]);
    }
  });
});

describe("quest registry", () => {
  it("validates clean with no problems", () => {
    expect(validateQuestRegistry(QUESTS)).toEqual([]);
  });

  it("resolves every glyph key", () => {
    for (const quest of QUESTS) {
      expect(QUEST_GLYPHS[quest.glyph], `unknown glyph "${quest.glyph}"`).toBeDefined();
    }
  });

  it("partitions the 35 goal ids across chapters with no duplicates", () => {
    const ids = QUEST_CHAPTERS.flatMap((chapter) => chapter.goalIds);
    expect(ids).toHaveLength(35);
    expect(new Set(ids).size).toBe(35);
    expect([...ids].sort()).toEqual([...QUESTS.map((q) => q.id)].sort());
  });

  it("derives content goals from the registry with deduped events", () => {
    expect(S.goals.map((g) => g.id)).toEqual(QUESTS.map((q) => q.id));
    for (const quest of QUESTS) {
      const goal = S.goals.find((g) => g.id === quest.id);
      expect(goal, `no goal for ${quest.id}`).toBeDefined();
      expect(goal?.prerequisite).toEqual(quest.prerequisite);
      expect(goal?.events).toEqual([...questEvents(quest)]);
    }
  });

  it("dedupes repeated objective events by reference", () => {
    const proven = QUESTS.find((q) => q.id === "q-steam-proven");
    expect(proven).toBeDefined();
    expect(questEvents(proven as QuestDef)).toHaveLength(1);
  });

  it("falls back to the id for unknown titles", () => {
    expect(questTitle("no-such-quest")).toBe("no-such-quest");
  });

  it("flags duplicate quest ids", () => {
    const problems = validateQuestRegistry([defWith({}), defWith({})]);
    expect(problems).toContain('duplicate quest id "test-quest"');
  });

  it("flags missing title and description", () => {
    expect(validateQuestRegistry([defWith({ title: "  " })])).toContain('quest "test-quest" missing title');
    expect(validateQuestRegistry([defWith({ description: "" })])).toContain('quest "test-quest" missing description');
  });

  it("flags unknown glyphs", () => {
    expect(validateQuestRegistry([defWith({ glyph: "nope" })])).toContain(
      'quest "test-quest" references unknown glyph "nope"',
    );
  });

  it("flags empty objective labels", () => {
    const problems = validateQuestRegistry([
      defWith({ objectives: [{ label: "", event: { kind: "gather", sourceId: "mine-stone", target: 2 } }] }),
    ]);
    expect(problems).toContain('quest "test-quest" has an objective with an empty label');
  });

  it("flags objective-label count mismatches against event counts", () => {
    const proof = { kind: "proof" as const, recipeId: "steam-smelt-copper", batches: 6, ticks: 30, output: { copperIngot: d(12) } };
    const short = validateQuestRegistry([
      defWith({ objectives: [{ label: "Only one", event: proof }] }),
    ]);
    expect(short).toContain('quest "test-quest" "proof" event is bound by 1 objective labels, expected 3');
    const gather = { kind: "gather" as const, sourceId: "mine-stone", target: 2 };
    const over = validateQuestRegistry([
      defWith({ objectives: [{ label: "One", event: gather }, { label: "Two", event: gather }] }),
    ]);
    expect(over).toContain('quest "test-quest" "gather" event is bound by 2 objective labels, expected 1');
  });
});