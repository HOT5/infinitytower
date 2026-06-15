import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { tuning } from "../../src/content/tuning";
import type { EnemyArchetype, GameContent, GameState } from "../../src/engine/model";
import { activeEnemy } from "../../src/engine/combat";
import { createInitialState } from "../../src/engine/state";
import {
  applyAllocate,
  applyAutoAllocate,
  applyPunch,
  applySelectZone,
} from "../../src/engine/actions";

const grunt: EnemyArchetype = { id: "grunt", name: "Grunt" };

// Zone with a weak L1 enemy (one-punch) then two tanky L5 enemies (survive a punch).
const content: GameContent = {
  tuning,
  archetypes: [grunt],
  tower: {
    floors: [
      {
        id: "f0",
        name: "F0",
        zones: [
          {
            id: "f0z0",
            name: "z",
            enemies: [
              { id: "weak", name: "Weak", archetype: "grunt", level: 1 },
              { id: "tough1", name: "Tough", archetype: "grunt", level: 5 },
              { id: "tough2", name: "Tough", archetype: "grunt", level: 5 },
            ],
          },
        ],
      },
    ],
  },
};

function atEnemy(enemyIndex: number, hpOverride?: number): GameState {
  const base = createInitialState(content, 0);
  let s: GameState = { ...base, position: { ...base.position, enemyIndex } };
  const enemy = activeEnemy(s, content);
  s = { ...s, enemyHp: enemy ? enemy.maxHp : d(0) };
  if (hpOverride !== undefined) s = { ...s, player: { ...s.player, currentHp: d(hpOverride) } };
  return s;
}

describe("applyPunch (US1)", () => {
  it("defeats a weak enemy, awards XP + Spirit Stones, advances to the next enemy", () => {
    const next = applyPunch(atEnemy(0), content);
    expect(next.player.xp.toNumber()).toBe(5); // enemyXp(0,0,1)
    expect(next.spiritStones.toNumber()).toBe(2); // stonesDrop(0,0,1)
    expect(next.stats.totalEnemiesDefeated).toBe(1);
    expect(next.stats.totalPunches).toBe(1);
    expect(next.position.enemyIndex).toBe(1);
  });

  it("a surviving enemy counterattacks once (both HP drop)", () => {
    const next = applyPunch(atEnemy(1), content); // L5: HP 100, ATK 20, DEF 10
    expect(next.enemyHp.toNumber()).toBe(82); // 100 - damage(20,10)=18
    expect(next.player.currentHp.toNumber()).toBe(82); // 100 - damage(20,10)=18
    expect(next.stats.totalEnemiesDefeated).toBe(0);
    expect(next.stats.totalPunches).toBe(1);
  });

  it("on player defeat: heal to full and respawn at enemy 0 of the zone (FR-008a)", () => {
    const next = applyPunch(atEnemy(2, 3), content); // low HP, enemy survives & counters for 18
    expect(next.player.currentHp.toNumber()).toBe(100); // healed to max
    expect(next.position.enemyIndex).toBe(0); // respawn at zone start
  });

  it("is a no-op when there is no active enemy", () => {
    const s = atEnemy(99);
    expect(applyPunch(s, content)).toBe(s);
  });
});

describe("allocate / selectZone reducers (US2/US3)", () => {
  it("applyAllocate spends a point and recomputes derived stats", () => {
    const base = createInitialState(content, 0);
    const withPoints: GameState = {
      ...base,
      player: { ...base.player, unspentPoints: d(3) },
    };
    const next = applyAllocate(withPoints, content, "str");
    expect(next.player.attributes.str.toNumber()).toBe(11);
    expect(next.player.unspentPoints.toNumber()).toBe(2);
  });

  it("applyAutoAllocate spends all points", () => {
    const base = createInitialState(content, 0);
    const withPoints: GameState = {
      ...base,
      player: { ...base.player, unspentPoints: d(6) },
    };
    const next = applyAutoAllocate(withPoints, content);
    expect(next.player.unspentPoints.toNumber()).toBe(0);
  });

  it("applySelectZone refuses a locked zone (identity)", () => {
    const base = createInitialState(content, 0);
    expect(applySelectZone(base, content, 5, 0)).toBe(base);
  });
});
