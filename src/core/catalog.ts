import type { CatalogError, ContentCatalog, DropEntry } from "./contracts";

const NAMESPACED_ID = /^[a-z0-9-]+:[a-z0-9_-]+$/;

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function checkId(errors: CatalogError[], path: string, id: unknown): void {
  if (typeof id !== "string" || !NAMESPACED_ID.test(id)) {
    errors.push({ path: `${path}.id`, message: `id "${String(id)}" is not namespaced (expected "namespace:name")` });
  }
}

function checkDuplicates(errors: CatalogError[], path: string, ids: string[]): void {
  const seen = new Map<string, number>();
  ids.forEach((id, index) => {
    const first = seen.get(id);
    if (first === undefined) seen.set(id, index);
    else errors.push({ path: `${path}[${index}].id`, message: `duplicate entry "${id}" (first seen at ${path}[${first}])` });
  });
}

function checkDropEntries(errors: CatalogError[], path: string, entries: DropEntry[], itemIds: Set<string>): void {
  if (!Array.isArray(entries)) {
    errors.push({ path, message: "drop table must be an array" });
    return;
  }
  entries.forEach((entry, index) => {
    const entryPath = `${path}[${index}]`;
    if (typeof entry?.item !== "string" || !itemIds.has(entry.item)) {
      errors.push({ path: `${entryPath}.item`, message: `unknown item reference "${String(entry?.item)}"` });
    }
    if (!isInteger(entry?.min) || entry.min < 0) {
      errors.push({ path: `${entryPath}.min`, message: `min must be an integer >= 0, got ${String(entry?.min)}` });
    }
    if (!isInteger(entry?.max) || entry.max < 0) {
      errors.push({ path: `${entryPath}.max`, message: `max must be an integer >= 0, got ${String(entry?.max)}` });
    }
    if (isInteger(entry?.min) && isInteger(entry?.max) && entry.min > entry.max) {
      errors.push({ path: entryPath, message: `min (${entry.min}) exceeds max (${entry.max})` });
    }
  });
}

export function validateCatalog(catalog: ContentCatalog): CatalogError[] {
  const errors: CatalogError[] = [];
  const itemIds = new Set<string>();

  if (!Array.isArray(catalog?.items) || !Array.isArray(catalog?.blocks) || !Array.isArray(catalog?.mobs)) {
    errors.push({ path: "catalog", message: "catalog must have items, blocks, and mobs arrays" });
    return errors;
  }

  catalog.items.forEach((item, index) => {
    const path = `items[${index}]`;
    checkId(errors, path, item?.id);
    if (typeof item?.id === "string") itemIds.add(item.id);
    if (typeof item?.name !== "string" || item.name.length === 0) {
      errors.push({ path: `${path}.name`, message: "name must be a non-empty string" });
    }
    if (!isInteger(item?.stackSize) || item.stackSize < 1 || item.stackSize > 64) {
      errors.push({ path: `${path}.stackSize`, message: `stackSize must be an integer 1..64, got ${String(item?.stackSize)}` });
    }
    if (item?.durability !== undefined && (!isInteger(item.durability) || item.durability < 1)) {
      errors.push({ path: `${path}.durability`, message: `durability must be an integer >= 1, got ${String(item.durability)}` });
    }
  });
  checkDuplicates(errors, "items", catalog.items.map((item) => String(item?.id)));

  catalog.blocks.forEach((block, index) => {
    const path = `blocks[${index}]`;
    checkId(errors, path, block?.id);
    if (typeof block?.name !== "string" || block.name.length === 0) {
      errors.push({ path: `${path}.name`, message: "name must be a non-empty string" });
    }
    if (typeof block?.hardness !== "number" || !Number.isFinite(block.hardness) || block.hardness < 0) {
      errors.push({ path: `${path}.hardness`, message: `hardness must be a finite number >= 0, got ${String(block?.hardness)}` });
    }
    checkDropEntries(errors, `${path}.drops`, block?.drops, itemIds);
  });
  checkDuplicates(errors, "blocks", catalog.blocks.map((block) => String(block?.id)));

  catalog.mobs.forEach((mob, index) => {
    const path = `mobs[${index}]`;
    checkId(errors, path, mob?.id);
    if (typeof mob?.name !== "string" || mob.name.length === 0) {
      errors.push({ path: `${path}.name`, message: "name must be a non-empty string" });
    }
    if (!isInteger(mob?.health) || mob.health < 1) {
      errors.push({ path: `${path}.health`, message: `health must be an integer >= 1, got ${String(mob?.health)}` });
    }
    checkDropEntries(errors, `${path}.loot`, mob?.loot, itemIds);
  });
  checkDuplicates(errors, "mobs", catalog.mobs.map((mob) => String(mob?.id)));

  return errors;
}