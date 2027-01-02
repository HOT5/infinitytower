import { Decimal } from "../../decimal";
import {
  validateVeinContent,
  veinContent,
  type VeinContent,
  type VeinMaterialDef,
  type VeinMixDef,
} from "../../../../content/veins";

export interface VeinCatalog {
  content: VeinContent;
  mixById: Readonly<Record<string, VeinMixDef>>;
  materialLevel: Readonly<Record<string, number>>;
  digest: string;
}

function indexMixes(mixes: readonly VeinMixDef[]): Readonly<Record<string, VeinMixDef>> {
  const index: Record<string, VeinMixDef> = {};
  for (const mix of mixes) {
    if (mix.id === "__proto__" || mix.id === "constructor" || mix.id === "prototype") {
      throw new Error(`unsafe vein mix id ${mix.id}`);
    }
    index[mix.id] = mix;
  }
  return Object.freeze(index);
}

function indexMaterialLevels(materials: readonly VeinMaterialDef[]): Readonly<Record<string, number>> {
  const index: Record<string, number> = {};
  for (const material of materials) {
    if (material.id === "__proto__" || material.id === "constructor" || material.id === "prototype") {
      throw new Error(`unsafe vein material id ${material.id}`);
    }
    index[material.id] = material.level;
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

export function compileVeinCatalog(content: VeinContent): VeinCatalog {
  const problems = validateVeinContent(content);
  if (problems.length > 0) throw new Error(problems.join(" | "));
  return Object.freeze({
    content,
    mixById: indexMixes(content.mixes),
    materialLevel: indexMaterialLevels(content.materials),
    digest: digest(stableText(content)),
  });
}

export const veinCatalog = compileVeinCatalog(veinContent);