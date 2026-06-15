import { describe, expect, it } from "vitest";
import { tuning } from "../../src/content/tuning";
import type { EnemyArchetype, GameContent, GameState, Position } from "../../src/engine/model";
import { createInitialState } from "../../src/engine/state";
import {
  advanceAfterDefeat,
  ascend,
  floorCleared,
  floorUnlocked,
  selectZone,
  zoneUnlocked,
} from "../../src/engine/progression";

const grunt: EnemyArchetype = { id: "grunt", name: "Grunt" };

const content: GameContent = {
  tuning,
  archetypes: [grunt],
  tower: {
    floors: [
      {
        id: "f0",
        name: "F0",
        zones: [
          { id: "f0z0", name: "z", enemies: [e("f0z0e0"), e("f0z0e1")] },
          { id: "f0z1", name: "z", enemies: [e("f0z1e0"), e("f0z1e1")] },
        ],
      },
      { id: "f1", name: "F1", zones: [{ id: "f1z0", name: "z", enemies: [e("f1z0e0")] }] },
      { id: "f2", name: "F2", zones: [{ id: "f2z0", name: "z", enemies: [e("f2z0e0")] }] },
    ],
  },
};

function e(id: string) {
  return { id, name: id, archetype: "grunt", level: 1 };
}

function stateWith(cleared: string[], position?: Position): GameState {
  const base = createInitialState(content, 0);
  return { ...base, clearedZones: cleared, position: position ?? base.position };
}

describe("sequential unlock gating (formulas.md §7, FR-024a, SC-008)", () => {
  it("starts with only Floor 0 / Zone 1 unlocked", () => {
    const s = stateWith([]);
    expect(floorUnlocked(s, 0, content)).toBe(true);
    expect(floorUnlocked(s, 1, content)).toBe(false);
    expect(zoneUnlocked(s, 0, 0, content)).toBe(true);
    expect(zoneUnlocked(s, 0, 1, content)).toBe(false); // previous zone not cleared
    expect(zoneUnlocked(s, 1, 0, content)).toBe(false); // floor locked
  });

  it("unlocks the next zone once its predecessor is cleared", () => {
    const s = stateWith(["f0z0"]);
    expect(zoneUnlocked(s, 0, 1, content)).toBe(true);
    expect(floorUnlocked(s, 1, content)).toBe(false); // floor 0 not fully cleared
  });

  it("locks Floor 2 until Floors 0 AND 1 are fully cleared", () => {
    const f0Done = stateWith(["f0z0", "f0z1"]);
    expect(floorCleared(f0Done, 0, content)).toBe(true);
    expect(floorUnlocked(f0Done, 1, content)).toBe(true);
    expect(floorUnlocked(f0Done, 2, content)).toBe(false); // floor 1 not cleared

    const f01Done = stateWith(["f0z0", "f0z1", "f1z0"]);
    expect(floorUnlocked(f01Done, 2, content)).toBe(true);
  });
});

describe("selectZone / ascend (FR-024, FR-024b)", () => {
  it("moves to an unlocked zone at its first enemy", () => {
    const s = stateWith(["f0z0"]);
    const moved = selectZone(s, content, 0, 1);
    expect(moved.position).toEqual({ floorIndex: 0, zoneIndex: 1, enemyIndex: 0 });
  });

  it("refuses a locked zone (identity)", () => {
    const s = stateWith([]);
    expect(selectZone(s, content, 1, 0)).toBe(s);
  });

  it("ascends to Zone 1 of the next floor when it is unlocked", () => {
    const s = stateWith(["f0z0", "f0z1"]);
    const up = ascend(s, content);
    expect(up.position).toEqual({ floorIndex: 1, zoneIndex: 0, enemyIndex: 0 });
  });

  it("refuses to ascend when the next floor is locked (identity)", () => {
    const s = stateWith([]);
    expect(ascend(s, content)).toBe(s);
  });
});

describe("advanceAfterDefeat (clear + respawn, FR-022/023/025)", () => {
  it("advances to the next enemy within a zone", () => {
    const s = stateWith([], { floorIndex: 0, zoneIndex: 0, enemyIndex: 0 });
    const next = advanceAfterDefeat(s, content);
    expect(next.position.enemyIndex).toBe(1);
    expect(next.clearedZones).toEqual([]);
  });

  it("clears the zone and respawns it after the last enemy", () => {
    const s = stateWith([], { floorIndex: 0, zoneIndex: 0, enemyIndex: 1 });
    const next = advanceAfterDefeat(s, content);
    expect(next.position.enemyIndex).toBe(0); // respawn for grinding
    expect(next.clearedZones).toContain("f0z0");
    expect(next.enemyHp.toNumber()).toBeGreaterThan(0); // reset to new enemy max
  });
});
