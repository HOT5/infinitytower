import { d } from "../lib/decimal";
import type { GeneratorDef } from "../engine/economy";

/**
 * Tower Floor definitions (declarative data, Constitution II).
 * Ids are stable save keys — never rename or reuse.
 */
export const generators: GeneratorDef[] = [
  {
    id: "spark-floor",
    name: "Spark Floor",
    description: "A faint flicker of Essence rises from the base of the tower.",
    baseCost: d(10),
    costGrowth: 1.15,
    baseProduction: d("0.1"),
  },
  {
    id: "ember-floor",
    name: "Ember Floor",
    description: "Glowing embers steadily channel Essence upward.",
    baseCost: d(150),
    costGrowth: 1.15,
    baseProduction: d(1),
  },
  {
    id: "pulse-floor",
    name: "Pulse Floor",
    description: "Rhythmic pulses amplify the tower's Essence output.",
    baseCost: d(2000),
    costGrowth: 1.16,
    baseProduction: d(8),
  },
];
