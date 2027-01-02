import { Decimal } from "../../lib/decimal";
import { veinContent, type SmeltDef } from "../veins";
import { steamContent, type GoalDef, type MachineDef, type RecipeDef, type SourceDef, type SteamContent } from "./steam";
import { validateSteamContent } from "./validate";

export interface SteamCatalog {
  content: SteamContent;
  resources: readonly string[];
  materialIds: readonly string[];
  smeltRecipes: readonly SmeltDef[];
  sourceById: Readonly<Record<string, SourceDef>>;
  recipeById: Readonly<Record<string, RecipeDef>>;
  machineById: Readonly<Record<string, MachineDef>>;
  goalById: Readonly<Record<string, GoalDef>>;
  digest: string;
}

function indexById<T extends { id: string }>(entries: readonly T[]): Readonly<Record<string, T>> {
  const index: Record<string, T> = {};
  for (const entry of entries) {
    if (entry.id === "__proto__" || entry.id === "constructor" || entry.id === "prototype") {
      throw new Error(`unsafe catalog id ${entry.id}`);
    }
    index[entry.id] = entry;
  }
  return Object.freeze(index);
}

function stableText(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    entry instanceof Decimal ? entry.toString() : entry,
  );
}

function digest(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}

export function compileSteamCatalog(
  content: SteamContent,
  materialIds: readonly string[] = veinContent.materials.map((material) => material.id),
): SteamCatalog {
  const problems = validateSteamContent(content);
  if (problems.length > 0) throw new Error(problems.join(" | "));
  return Object.freeze({
    content,
    resources: Object.freeze([...content.resources]),
    materialIds: Object.freeze([...materialIds]),
    smeltRecipes: Object.freeze([...veinContent.smeltRecipes]),
    sourceById: indexById(content.sources),
    recipeById: indexById(content.recipes),
    machineById: indexById(content.machines),
    goalById: indexById(content.goals),
    digest: digest(stableText(content)),
  });
}

export const steamCatalog = compileSteamCatalog(steamContent);
