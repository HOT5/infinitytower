import type { GameContent } from "../engine/model";
import { validateTower } from "../engine/validate";
import { archetypes } from "./archetypes";
import { enemyTypes } from "./enemies";
import { skills } from "./skills";
import { tower } from "./tower";
import { tuning } from "./tuning";

/** The aggregate game content consumed by the generic engine (Constitution II). */
export const content: GameContent = {
  tuning,
  archetypes,
  enemyTypes,
  tower,
  skills,
};

// Validate authored content on load (FR-021): surface problems instead of shipping a
// silently broken climb. Dev builds throw; production logs and continues.
const problems = validateTower(content);
if (problems.length > 0) {
  const message = `Invalid tower content:\n- ${problems.join("\n- ")}`;
  const isDev = (import.meta as { env?: { DEV?: boolean } }).env?.DEV ?? false;
  if (isDev) {
    throw new Error(message);
  } else {
    console.error(`[content] ${message}`);
  }
}
