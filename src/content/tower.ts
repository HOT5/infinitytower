import type { TowerContent } from "../engine/model";

/**
 * Seed tower content (declarative data, Constitution II / FR-016–020).
 *
 * Floors → Zones → Enemies are ordered, arbitrary-length arrays. The floor index (F,
 * 0-based) and zone index (Z) come from array position; each enemy carries its own level.
 * Effective stats and rewards derive from position + level in engine/combat (no per-enemy
 * absolute tuning). Ids are stable save keys (zone ids persist in clearedZones) — never
 * rename or reuse. Add content by editing these arrays; no engine change is required.
 */
export const tower: TowerContent = {
  floors: [
    {
      id: "floor-0",
      name: "The Threshold",
      zones: [
        {
          id: "f0-z1",
          name: "Cracked Steps",
          enemies: [
            { id: "f0-z1-e1", name: "Dust Wisp", archetype: "grunt", level: 1 },
            { id: "f0-z1-e2", name: "Dust Wisp", archetype: "grunt", level: 2 },
            { id: "f0-z1-e3", name: "Pebble Imp", archetype: "grunt", level: 3 },
          ],
        },
        {
          id: "f0-z2",
          name: "Dim Landing",
          enemies: [
            { id: "f0-z2-e1", name: "Pebble Imp", archetype: "grunt", level: 3 },
            { id: "f0-z2-e2", name: "Cave Darter", archetype: "skirmisher", level: 4 },
            { id: "f0-z2-e3", name: "Pebble Imp", archetype: "grunt", level: 4 },
          ],
        },
        {
          id: "f0-z3",
          name: "Hollow Hall",
          enemies: [
            { id: "f0-z3-e1", name: "Cave Darter", archetype: "skirmisher", level: 5 },
            { id: "f0-z3-e2", name: "Stone Knuckle", archetype: "brute", level: 5 },
            { id: "f0-z3-e3", name: "Grave Moth", archetype: "grunt", level: 6 },
          ],
        },
        {
          id: "f0-z4",
          name: "Sunken Arch",
          enemies: [
            { id: "f0-z4-e1", name: "Grave Moth", archetype: "grunt", level: 6 },
            { id: "f0-z4-e2", name: "Cave Darter", archetype: "skirmisher", level: 7 },
            { id: "f0-z4-e3", name: "Stone Knuckle", archetype: "brute", level: 7 },
          ],
        },
        {
          id: "f0-z5",
          name: "Warden's Rest",
          enemies: [
            { id: "f0-z5-e1", name: "Hollow Sentinel", archetype: "grunt", level: 8 },
            { id: "f0-z5-e2", name: "Stone Warden", archetype: "brute", level: 9 },
          ],
        },
      ],
    },
    {
      id: "floor-1",
      name: "Ash Landing",
      zones: [
        {
          id: "f1-z1",
          name: "Cinder Walk",
          enemies: [
            { id: "f1-z1-e1", name: "Ash Crawler", archetype: "grunt", level: 9 },
            { id: "f1-z1-e2", name: "Ash Crawler", archetype: "grunt", level: 10 },
            { id: "f1-z1-e3", name: "Ember Darter", archetype: "skirmisher", level: 10 },
          ],
        },
        {
          id: "f1-z2",
          name: "Smoldering Tier",
          enemies: [
            { id: "f1-z2-e1", name: "Ember Darter", archetype: "skirmisher", level: 11 },
            { id: "f1-z2-e2", name: "Slag Brute", archetype: "brute", level: 11 },
            { id: "f1-z2-e3", name: "Cinder Shade", archetype: "grunt", level: 12 },
          ],
        },
        {
          id: "f1-z3",
          name: "Molten Gate",
          enemies: [
            { id: "f1-z3-e1", name: "Cinder Shade", archetype: "grunt", level: 13 },
            { id: "f1-z3-e2", name: "Slag Warden", archetype: "brute", level: 14 },
          ],
        },
      ],
    },
    {
      id: "floor-2",
      name: "Echo Gallery",
      zones: [
        {
          id: "f2-z1",
          name: "Whisper Vault",
          enemies: [
            { id: "f2-z1-e1", name: "Echo Wraith", archetype: "skirmisher", level: 15 },
            { id: "f2-z1-e2", name: "Echo Wraith", archetype: "skirmisher", level: 16 },
            { id: "f2-z1-e3", name: "Resonant Hulk", archetype: "brute", level: 16 },
          ],
        },
        {
          id: "f2-z2",
          name: "Silent Apex",
          enemies: [
            { id: "f2-z2-e1", name: "Hollow Choir", archetype: "grunt", level: 17 },
            { id: "f2-z2-e2", name: "Apex Warden", archetype: "brute", level: 18 },
          ],
        },
      ],
    },
  ],
};
