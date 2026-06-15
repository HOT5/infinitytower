import { beforeEach, describe, expect, it, vi } from "vitest";
import { content } from "../../src/content";
import { d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import {
  CURRENT_SAVE_VERSION,
  SAVE_KEY,
  deserialize,
  serialize,
  toEnvelope,
  validateEnvelope,
} from "../../src/engine/save/schema";
import { migrate, reconcileWithContent } from "../../src/engine/save/migrate";
import { loadGame, saveGame } from "../../src/engine/save/storage";

const NOW = 1_700_000_000_000;

describe("save round-trip", () => {
  it("preserves representative and huge values", () => {
    const state = {
      ...createInitialState(content, NOW),
      essence: d("1.2345e10"),
      ownedGenerators: { "spark-floor": d(12), "ember-floor": d(3) },
      unlockedSkills: ["focused-mind"],
      stats: { totalEssenceEarned: d("9.9e120"), totalClicks: 415 },
    };
    const round = deserialize(serialize(state));
    expect(round.essence.eq(state.essence)).toBe(true);
    expect(round.ownedGenerators["spark-floor"].eq(d(12))).toBe(true);
    expect(round.ownedGenerators["ember-floor"].eq(d(3))).toBe(true);
    expect(round.unlockedSkills).toEqual(["focused-mind"]);
    expect(round.stats.totalEssenceEarned.eq(d("9.9e120"))).toBe(true);
    expect(round.stats.totalClicks).toBe(415);
  });

  it("throws on malformed serialized Decimal", () => {
    const bad = serialize(createInitialState(content, NOW));
    bad.essence = "not-a-number";
    expect(() => deserialize(bad)).toThrow();
  });
});

describe("validateEnvelope", () => {
  it("rejects non-objects", () => {
    expect(validateEnvelope(null).ok).toBe(false);
    expect(validateEnvelope(42).ok).toBe(false);
    expect(validateEnvelope([]).ok).toBe(false);
  });

  it("rejects a missing version", () => {
    expect(validateEnvelope({ savedAt: NOW, state: {} }).ok).toBe(false);
  });

  it("rejects bad field types", () => {
    const bad = {
      version: 1,
      savedAt: NOW,
      state: {
        essence: 5, // should be string
        ownedGenerators: {},
        unlockedSkills: [],
        lastTick: NOW,
        stats: { totalEssenceEarned: "0", totalClicks: 0 },
      },
    };
    expect(validateEnvelope(bad).ok).toBe(false);
  });

  it("accepts a well-formed envelope", () => {
    const env = toEnvelope(createInitialState(content, NOW), NOW);
    expect(validateEnvelope(env).ok).toBe(true);
  });
});

describe("migrate", () => {
  it("is idempotent at the current version", () => {
    const env = toEnvelope(createInitialState(content, NOW), NOW);
    expect(env.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrate(env)).toEqual(env);
  });
});

describe("reconcileWithContent", () => {
  it("drops unknown generator ids and dedups skills", () => {
    const state = {
      ...createInitialState(content, NOW),
      ownedGenerators: { "spark-floor": d(1), "ghost-floor": d(99) },
      unlockedSkills: ["focused-mind", "focused-mind", "ghost-skill"],
    };
    const reconciled = reconcileWithContent(state, content);
    expect(reconciled.ownedGenerators["ghost-floor"]).toBeUndefined();
    expect(reconciled.ownedGenerators["spark-floor"].eq(d(1))).toBe(true);
    expect(reconciled.unlockedSkills).toEqual(["focused-mind"]);
  });
});

describe("loadGame resilience (Constitution V)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns a fresh state on corrupt JSON and does not overwrite", () => {
    localStorage.setItem(SAVE_KEY, "{not valid json");
    const setSpy = vi.spyOn(Storage.prototype, "setItem");
    const state = loadGame(content, NOW);
    expect(state.essence.eq(d(0))).toBe(true);
    expect(setSpy).not.toHaveBeenCalled();
    setSpy.mockRestore();
  });

  it("round-trips state through storage", () => {
    const original = {
      ...createInitialState(content, NOW),
      essence: d("12345"),
      ownedGenerators: { "spark-floor": d(5) },
      unlockedSkills: ["focused-mind"],
    };
    expect(saveGame(original, NOW)).toBe(true);
    const loaded = loadGame(content, NOW);
    expect(loaded.essence.eq(d("12345"))).toBe(true);
    expect(loaded.ownedGenerators["spark-floor"].eq(d(5))).toBe(true);
    expect(loaded.unlockedSkills).toEqual(["focused-mind"]);
  });
});
