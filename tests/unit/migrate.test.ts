import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { content } from "../../src/content";
import type { GameState } from "../../src/engine/model";
import { createInitialState } from "../../src/engine/state";
import { migrate, reconcileWithContent } from "../../src/engine/save/migrate";
import { exportSave, importSave } from "../../src/engine/save/storage";
import {
  CURRENT_SAVE_VERSION,
  deserialize,
  toEnvelope,
  validateEnvelope,
} from "../../src/engine/save/schema";

const v1Envelope = () => ({
  version: 1,
  savedAt: 1000,
  state: {
    essence: "1234",
    ownedGenerators: { "spark-floor": "3" },
    unlockedSkills: ["focused-mind"],
    lastTick: 1000,
    stats: { totalEssenceEarned: "9999", totalClicks: 42 },
  },
});

describe("migrate v1 → v2 (FR-026, SC-005)", () => {
  it("renames Essence → Spirit Stones, seeds a fresh dao, parks legacy data", () => {
    const validated = validateEnvelope(v1Envelope());
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const migrated = migrate(validated.value);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);

    const state = reconcileWithContent(deserialize(migrated.state), content);
    expect(state.spiritStones.toNumber()).toBe(1234); // carried over
    expect(state.player.level.toNumber()).toBe(1); // fresh dao
    expect(state.player.attributes.str.toNumber()).toBe(10);
    expect(state.player.currentHp.toNumber()).toBe(100);
    expect(state.stats.totalSpiritStonesEarned.toNumber()).toBe(9999);
    expect(state.legacy?.ownedGenerators["spark-floor"]).toBe("3");
    expect(state.legacy?.unlockedSkills).toEqual(["focused-mind"]);
    expect(state.activeRun.roster.length).toBeGreaterThan(0);
    expect(state.enemyHp.toString()).toBe(state.activeRun.roster[state.position.enemyIndex].maxHp.toString());
  });

  it("migrates a v2 save to v3 with RNG and an active run", () => {
    const base = createInitialState(content, 5000);
    const v2State = toEnvelope(base, 5000).state as unknown as Record<string, unknown>;
    delete v2State.rng;
    delete v2State.activeRun;
    const migrated = migrate({ version: 2, savedAt: 5000, state: v2State });
    const state = reconcileWithContent(deserialize(migrated.state), content);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.rng.seed).toBeTruthy();
    expect(state.activeRun.roster.length).toBeGreaterThan(0);
    expect(state.position.floorIndex).toBe(base.position.floorIndex);
    expect(state.position.zoneIndex).toBe(base.position.zoneIndex);
  });

  it("throws for an unknown (unmigratable) version → caller starts fresh", () => {
    expect(() => migrate({ version: 0, savedAt: 0, state: {} })).toThrow();
  });
});

describe("migrate v3 → v4 (feature 010 skill token market)", () => {
  it("converts old time-based skills to zero-progress token entries, preserving progress", () => {
    const base = createInitialState(content, 5000);
    const v3State = toEnvelope(base, 5000).state as unknown as Record<string, unknown>;
    // Re-shape into a v3 save: old skills were { skillId: unlockEpochMs }.
    v3State.spiritStones = "4321";
    v3State.skills = { "iron-body": 1_700_000_000_000 };

    const migrated = migrate({ version: 3, savedAt: 5000, state: v3State });
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);

    const state = reconcileWithContent(deserialize(migrated.state), content);
    expect(state.spiritStones.toNumber()).toBe(4321); // protected progress preserved
    const iron = state.skills["iron-body"];
    expect(iron).toBeDefined();
    expect(iron.tokens).toBe(0); // token mechanic resets to zero (spec-sanctioned)
    expect(iron.level.toNumber()).toBe(0);
    expect(iron.xp.toNumber()).toBe(0);
  });
});

describe("reconcileWithContent (clamping)", () => {
  it("clamps an out-of-range position and drops stale cleared ids", () => {
    const base = createInitialState(content, 0);
    const broken: GameState = {
      ...base,
      position: { floorIndex: 99, zoneIndex: 99, enemyIndex: 99 },
      clearedZones: ["ghost-zone", "f0-z1"],
      enemyHp: d(0),
      player: { ...base.player, currentHp: d(0) },
    };
    const fixed = reconcileWithContent(broken, content);
    expect(fixed.position.floorIndex).toBe(content.tower.floors.length - 1);
    expect(fixed.clearedZones).toEqual(["f0-z1"]); // ghost dropped
    expect(fixed.enemyHp.toNumber()).toBeGreaterThan(0); // restored to current enemy max
    expect(fixed.player.currentHp.toNumber()).toBe(100); // restored to max (was 0)
  });

  it("clamps an over-max enemyHp to the current enemy's max", () => {
    const base = createInitialState(content, 0);
    const overcap: GameState = { ...base, enemyHp: d("1e9") };
    const fixed = reconcileWithContent(overcap, content);
    expect(fixed.enemyHp.toString()).toBe(fixed.activeRun.roster[fixed.position.enemyIndex].maxHp.toString());
  });

  it("repairs a missing/stale active run without losing progress", () => {
    const base = createInitialState(content, 0);
    const broken: GameState = { ...base, activeRun: { ...base.activeRun, zoneId: "ghost", roster: [] } };
    const fixed = reconcileWithContent(broken, content);
    expect(fixed.activeRun.zoneId).toBe(content.tower.floors[0].zones[0].id);
    expect(fixed.activeRun.roster.length).toBeGreaterThan(0);
    expect(fixed.player.level.toString()).toBe(base.player.level.toString());
  });
});

describe("v2 round-trip (SC-005)", () => {
  it("serialize → deserialize preserves all fields", () => {
    const base = createInitialState(content, 7000);
    const mutated: GameState = {
      ...base,
      spiritStones: d(555),
      player: {
        ...base.player,
        level: d(4),
        xp: d(120),
        attributes: { str: d(16), agi: d(12), int: d(10) },
        unspentPoints: d(2),
        currentHp: d(140),
        currentMp: d(10),
      },
      position: { floorIndex: 0, zoneIndex: 2, enemyIndex: 1 },
      enemyHp: d(44),
      clearedZones: ["f0-z1", "f0-z2"],
    };

    const back = deserialize(toEnvelope(mutated, 7000).state);
    expect(back.spiritStones.toNumber()).toBe(555);
    expect(back.player.level.toNumber()).toBe(4);
    expect(back.player.xp.toNumber()).toBe(120);
    expect(back.player.attributes.str.toNumber()).toBe(16);
    expect(back.player.unspentPoints.toNumber()).toBe(2);
    expect(back.player.currentHp.toNumber()).toBe(140);
    expect(back.position).toEqual({ floorIndex: 0, zoneIndex: 2, enemyIndex: 1 });
    expect(back.enemyHp.toNumber()).toBe(44);
    expect(back.clearedZones).toEqual(["f0-z1", "f0-z2"]);
    expect(back.rng).toEqual(mutated.rng);
    expect(back.activeRun.runId).toBe(mutated.activeRun.runId);
    expect(back.activeRun.roster).toHaveLength(mutated.activeRun.roster.length);
  });

  it("preserves the active run exactly through envelope round-trip", () => {
    const base = createInitialState(content, 9000);
    const back = deserialize(toEnvelope(base, 9000).state);
    expect(back.activeRun).toEqual(base.activeRun);
    expect(back.enemyHp.toString()).toBe(base.enemyHp.toString());
  });

  it("export/import preserves the active run and current enemy HP", () => {
    const base = createInitialState(content, 9000);
    const imported = importSave(exportSave(base), content);
    expect(imported.activeRun).toEqual(base.activeRun);
    expect(imported.enemyHp.toString()).toBe(base.enemyHp.toString());
  });
});

describe("validateEnvelope", () => {
  it("rejects a non-object and missing fields without throwing", () => {
    expect(validateEnvelope(null).ok).toBe(false);
    expect(validateEnvelope({ version: 2 }).ok).toBe(false);
    expect(validateEnvelope("nope").ok).toBe(false);
  });
});
