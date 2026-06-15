import { d } from "../lib/decimal";
import type { SkillDef } from "../engine/economy";

/**
 * Skill definitions (declarative data, Constitution II).
 * Ids are stable save keys — never rename or reuse.
 */
export const skills: SkillDef[] = [
  {
    id: "focused-mind",
    name: "Focused Mind",
    description: "Doubles the Essence gained from each manual channel.",
    cost: d(100),
    modifiers: [{ target: "click", op: "multiply", value: d(2) }],
  },
  {
    id: "resonance",
    name: "Resonance",
    description: "All Tower Floors produce 50% more Essence.",
    cost: d(500),
    modifiers: [{ target: "floor-production", op: "multiply", value: d("1.5") }],
  },
  {
    id: "overcharge",
    name: "Overcharge",
    description: "Doubles ALL Essence generation, clicks and floors alike.",
    cost: d(5000),
    modifiers: [{ target: "global", op: "multiply", value: d(2) }],
  },
];
