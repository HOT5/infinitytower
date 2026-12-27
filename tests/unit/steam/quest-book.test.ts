import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import {
  QUESTS,
  QUEST_CHAPTERS,
  QUEST_GLYPHS,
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

describe("selectQuestBook", () => {
  it("returns entries for all 12 quests in registry order", () => {
    const entries = selectQuestBook(fresh());
    expect(entries.map((e) => e.id)).toEqual(QUESTS.map((q) => q.id));
  });

  it("marks a fresh profile as 3 available and 9 locked with zero progress", () => {
    const entries = selectQuestBook(fresh());
    const available = entries.filter((e) => e.status === "available");
    const locked = entries.filter((e) => e.status === "locked");
    expect(available.map((e) => e.id)).toEqual(["q-wood", "q-stone", "q-bench"]);
    expect(locked).toHaveLength(9);
    for (const entry of entries) {
      for (const objective of entry.objectives) {
        expect(objective.current).toBe(0);
        expect(objective.met).toBe(false);
      }
    }
  });

  it("lists unmet prerequisite titles for locked quests", () => {
    const entries = selectQuestBook(fresh());
    expect(entryOf(entries, "q-pick").requiredTitles).toEqual(["Install a workbench"]);
    for (const goalId of ["q-ore", "q-charcoal", "q-ingots", "q-bronze"]) {
      expect(entryOf(entries, goalId).requiredTitles).toEqual(["Craft a stone pick"]);
    }
    for (const goalId of ["q-boiler", "q-processor"]) {
      expect(entryOf(entries, goalId).requiredTitles).toEqual(["Alloy bronze"]);
    }
    expect(entryOf(entries, "q-first-steam").requiredTitles).toEqual([
      "Install a Steam boiler",
      "Install a Steam processor",
    ]);
    expect(entryOf(entries, "q-steam-proven").requiredTitles).toEqual(["Finish a Steam batch"]);
  });

  it("drops satisfied prerequisite titles when unlocking", () => {
    const entries = selectQuestBook(withFact(withFact(fresh(), "q-wood"), "q-stone"));
    expect(entryOf(entries, "q-pick").status).toBe("locked");
    expect(entryOf(entries, "q-pick").requiredTitles).toEqual(["Install a workbench"]);
  });

  it("marks completed facts and keeps Handwork counting at 1 of 4", () => {
    let state = fresh();
    const first = applySteamCommand(state, { kind: "gather", sourceId: "forest-wood", nowMs: 0 }, S);
    expect(first.blockReason).toBeNull();
    state = first.state;
    const second = applySteamCommand(state, { kind: "gather", sourceId: "forest-wood", nowMs: 1000 }, S);
    expect(second.blockReason).toBeNull();
    state = second.state;
    expect(state.facts["q-wood"]).toBe(true);
    const entries = selectQuestBook(state);
    expect(entryOf(entries, "q-wood").status).toBe("completed");
    const handwork = QUEST_CHAPTERS[0];
    const completedInHandwork = handwork.goalIds.filter((id) => entryOf(entries, id).status === "completed");
    expect(completedInHandwork).toEqual(["q-wood"]);
    expect(completedInHandwork.length).toBe(1);
    expect(handwork.goalIds.length).toBe(4);
  });

  it("binds each objective row to its registry label", () => {
    const entries = selectQuestBook(fresh());
    const ore = entryOf(entries, "q-ore");
    expect(ore.objectives.map((o) => o.label)).toEqual([
      "Gather copper in the Mine",
      "Gather tin in the Mine",
    ]);
  });

  it("expands the proof event into labelled batches, ticks and ingots", () => {
    const freshEntries = selectQuestBook(fresh());
    expect(entryOf(freshEntries, "q-steam-proven").objectives).toEqual([
      { label: "Complete Steam copper batches", current: 0, target: 6, met: false },
      { label: "Supply processing ticks", current: 0, target: 30, met: false },
      { label: "Produce copper ingots", current: 0, target: 12, met: false },
    ]);
    const mid: SteamState = {
      ...fresh(),
      proof: { batches: 3, ticks: 10, output: { "copper-ingot": d(4) } },
    };
    expect(entryOf(selectQuestBook(mid), "q-steam-proven").objectives).toEqual([
      { label: "Complete Steam copper batches", current: 3, target: 6, met: false },
      { label: "Supply processing ticks", current: 10, target: 30, met: false },
      { label: "Produce copper ingots", current: 4, target: 12, met: false },
    ]);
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

  it("partitions the 12 goal ids across chapters with no duplicates", () => {
    const ids = QUEST_CHAPTERS.flatMap((chapter) => chapter.goalIds);
    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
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
    const proof = { kind: "proof" as const, recipeId: "steam-smelt-copper", batches: 6, ticks: 30, output: { "copper-ingot": d(12) } };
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