import type { NumberRange, TowerContent, ZoneDef, ZoneEnemyRule } from "../engine/model";

function exact(value: number): NumberRange {
  return { min: value, max: value };
}

function enemy(
  enemyType: string,
  hp: number,
  attack: number,
  defence: number,
  xpReward: number,
  stonesReward: number,
): ZoneEnemyRule {
  return {
    enemyType,
    hp: exact(hp),
    attack: exact(attack),
    defence: exact(defence),
    xpReward: exact(xpReward),
    stonesReward: exact(stonesReward),
  };
}

function zone(id: string, name: string, enemies: ZoneEnemyRule[]): ZoneDef {
  return {
    id,
    name,
    encounter: {
      quantity: { min: enemies.length, max: enemies.length },
      enemies,
    },
  };
}

/**
 * Seed tower content (declarative data, Constitution II). Zones define dynamic encounter
 * rules with exact ranges for the first feature slice so current balance is preserved.
 */
export const tower: TowerContent = {
  floors: [
    {
      id: "floor-0",
      name: "The Threshold",
      zones: [
        zone("f0-z1", "Cracked Steps", [
          enemy("dust-wisp", 20, 4, 2, 5, 2),
          enemy("dust-wisp", 40, 8, 4, 10, 4),
          enemy("pebble-imp", 60, 12, 6, 15, 6),
        ]),
        zone("f0-z2", "Dim Landing", [
          enemy("pebble-imp", 84, 15, 7, 20, 8),
          enemy("cave-darter", 90, 28, 7, 26, 10),
          enemy("pebble-imp", 112, 20, 10, 26, 10),
        ]),
        zone("f0-z3", "Hollow Hall", [
          enemy("cave-darter", 144, 42, 10, 40, 16),
          enemy("stone-knuckle", 288, 36, 18, 40, 16),
          enemy("grave-moth", 216, 36, 17, 48, 19),
        ]),
        zone("f0-z4", "Sunken Arch", [
          enemy("grave-moth", 264, 42, 19, 57, 23),
          enemy("cave-darter", 246, 69, 16, 67, 27),
          enemy("stone-knuckle", 493, 59, 29, 67, 27),
        ]),
        zone("f0-z5", "Warden's Rest", [
          enemy("hollow-sentinel", 416, 64, 29, 88, 35),
          enemy("stone-warden", 749, 86, 42, 99, 40),
        ]),
      ],
    },
    {
      id: "floor-1",
      name: "Ash Landing",
      zones: [
        zone("f1-z1", "Cinder Walk", [
          enemy("ash-crawler", 270, 50, 23, 68, 27),
          enemy("ash-crawler", 300, 56, 26, 75, 30),
          enemy("ember-darter", 240, 78, 18, 75, 30),
        ]),
        zone("f1-z2", "Smoldering Tier", [
          enemy("ember-darter", 370, 108, 24, 107, 43),
          enemy("slag-brute", 739, 92, 45, 107, 43),
          enemy("cinder-shade", 504, 84, 37, 117, 47),
        ]),
        zone("f1-z3", "Molten Gate", [
          enemy("cinder-shade", 702, 109, 47, 156, 62),
          enemy("slag-warden", 1210, 141, 66, 168, 67),
        ]),
      ],
    },
    {
      id: "floor-2",
      name: "Echo Gallery",
      zones: [
        zone("f2-z1", "Whisper Vault", [
          enemy("echo-wraith", 480, 151, 34, 150, 60),
          enemy("echo-wraith", 512, 161, 36, 160, 64),
          enemy("resonant-hulk", 1024, 138, 67, 160, 64),
        ]),
        zone("f2-z2", "Silent Apex", [
          enemy("hollow-choir", 952, 153, 65, 221, 88),
          enemy("apex-warden", 1613, 194, 90, 234, 94),
        ]),
      ],
    },
  ],
};
