import { d } from "../lib/decimal";
import type { GameContent } from "../engine/economy";
import { generators } from "./generators";
import { skills } from "./skills";

/** The aggregate game content consumed by the generic engine. */
export const content: GameContent = {
  baseClick: d(1),
  generators,
  skills,
};
