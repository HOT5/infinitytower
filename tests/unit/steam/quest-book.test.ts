import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import { QUEST_CHAPTERS, QUEST_COPY, QUEST_GLYPHS } from "../../../src/content/quest-book";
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

describe("selectQuestBook", () => {
  it("returns entries for all 12 goals in content order", () => {
    const entries = selectQuestBook(fresh(), S);
    expect(entries.map((e) => e.id)).toEqual(S.goals.map((g) => g.id));
  });

  it("marks a fresh profile as 3 available and 9 locked with zero progress", () => {
    const entries = selectQuestBook(fresh(), S);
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
    const entries = selectQuestBook(fresh(), S);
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
    const entries = selectQuestBook(withFact(withFact(fresh(), "q-wood"), "q-stone"), S);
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
    const entries = selectQuestBook(state, S);
    expect(entryOf(entries, "q-wood").status).toBe("completed");
    const handwork = QUEST_CHAPTERS[0];
    const completedInHandwork = handwork.goalIds.filter((id) => entryOf(entries, id).status === "completed");
    expect(completedInHandwork).toEqual(["q-wood"]);
    expect(completedInHandwork.length).toBe(1);
    expect(handwork.goalIds.length).toBe(4);
  });

  it("expands the proof event into batches, ticks and ingots", () => {
    const freshEntries = selectQuestBook(fresh(), S);
    expect(entryOf(freshEntries, "q-steam-proven").objectives).toEqual([
      { current: 0, target: 6, met: false },
      { current: 0, target: 30, met: false },
      { current: 0, target: 12, met: false },
    ]);
    const mid: SteamState = {
      ...fresh(),
      proof: { batches: 3, ticks: 10, output: { "copper-ingot": d(4) } },
    };
    expect(entryOf(selectQuestBook(mid, S), "q-steam-proven").objectives).toEqual([
      { current: 3, target: 6, met: false },
      { current: 10, target: 30, met: false },
      { current: 4, target: 12, met: false },
    ]);
  });
});

describe("quest-book content module", () => {
  it("partitions the 12 goal ids across chapters with no duplicates", () => {
    const ids = QUEST_CHAPTERS.flatMap((chapter) => chapter.goalIds);
    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
    expect([...ids].sort()).toEqual([...S.goals.map((g) => g.id)].sort());
  });

  it("gives every goal copy with matching objective-label counts", () => {
    expect(Object.keys(QUEST_COPY).sort()).toEqual([...S.goals.map((g) => g.id)].sort());
    for (const goal of S.goals) {
      const copy = QUEST_COPY[goal.id];
      expect(copy, `missing copy for ${goal.id}`).toBeDefined();
      const expanded = goal.events.reduce((count, event) => count + (event.kind === "proof" ? 3 : 1), 0);
      expect(copy.objectiveLabels).toHaveLength(expanded);
    }
  });

  it("resolves every glyph key", () => {
    for (const copy of Object.values(QUEST_COPY)) {
      expect(QUEST_GLYPHS[copy.glyph], `unknown glyph "${copy.glyph}"`).toBeDefined();
    }
  });
});