import type { CatalogError, ContentCatalog, DropEntry, FuelDef, ItemCount, PickaxeTier, RecipeDef, SmeltRecipe } from "./contracts";
import { GRID_HEIGHT, GRID_WIDTH } from "./crafting";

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

function checkCell(errors: CatalogError[], path: string, cell: ItemCount | null | undefined, itemIds: Set<string>): void {
  if (cell === null || cell === undefined || typeof cell.itemId !== "string" || !itemIds.has(cell.itemId)) {
    errors.push({ path: `${path}.itemId`, message: `unknown item reference "${String(cell?.itemId)}"` });
  } else if (!isInteger(cell.count) || cell.count < 1) {
    errors.push({ path: `${path}.count`, message: `count must be an integer >= 1, got ${String(cell.count)}` });
  }
}

function checkRecipes(errors: CatalogError[], recipes: readonly RecipeDef[] | undefined, itemIds: Set<string>): void {
  if (recipes === undefined) return;
  if (!Array.isArray(recipes)) {
    errors.push({ path: "recipes", message: "recipes must be an array" });
    return;
  }
  recipes.forEach((recipe, index) => {
    const path = `recipes[${index}]`;
    checkId(errors, path, recipe?.id);
    if (recipe?.source !== "vanilla" && recipe?.source !== "gtnh") {
      errors.push({ path: `${path}.source`, message: `source must be "vanilla" or "gtnh", got ${String(recipe?.source)}` });
    }
    if (recipe?.kind !== "shaped" && recipe?.kind !== "shapeless") {
      errors.push({ path: `${path}.kind`, message: `kind must be "shaped" or "shapeless", got ${String(recipe?.kind)}` });
    }
    if (recipe?.kind === "shaped") {
      const pattern = recipe.pattern;
      if (!Array.isArray(pattern) || pattern.length === 0 || pattern.length > GRID_HEIGHT) {
        errors.push({ path: `${path}.pattern`, message: `shaped pattern must be a non-empty grid of at most ${GRID_HEIGHT} rows` });
        return;
      }
      let filled = 0;
      pattern.forEach((row, r) => {
        if (!Array.isArray(row) || row.length > GRID_WIDTH) {
          errors.push({ path: `${path}.pattern[${r}]`, message: `pattern rows must have at most ${GRID_WIDTH} cells` });
          return;
        }
        row.forEach((cell, c) => {
          if (cell === null || cell === undefined) return;
          filled += 1;
          checkCell(errors, `${path}.pattern[${r}][${c}]`, cell, itemIds);
        });
      });
      if (filled === 0) errors.push({ path: `${path}.pattern`, message: "shaped pattern must have at least one item cell" });
    }
    if (recipe?.kind === "shapeless") {
      const inputs = recipe.inputs;
      if (!Array.isArray(inputs) || inputs.length === 0) {
        errors.push({ path: `${path}.inputs`, message: "shapeless recipe must have at least one input" });
        return;
      }
      inputs.forEach((input, i) => checkCell(errors, `${path}.inputs[${i}]`, input, itemIds));
    }
    checkCell(errors, `${path}.output`, recipe?.output, itemIds);
  });
  checkDuplicates(errors, "recipes", recipes.map((recipe) => String(recipe?.id)));
}

function checkSmelting(errors: CatalogError[], smelting: readonly SmeltRecipe[] | undefined, itemIds: Set<string>): void {
  if (smelting === undefined) return;
  if (!Array.isArray(smelting)) {
    errors.push({ path: "smelting", message: "smelting must be an array" });
    return;
  }
  const seenInputs = new Map<string, number>();
  smelting.forEach((recipe, index) => {
    const path = `smelting[${index}]`;
    checkId(errors, path, recipe?.id);
    if (typeof recipe?.input !== "string" || !itemIds.has(recipe.input)) {
      errors.push({ path: `${path}.input`, message: `unknown item reference "${String(recipe?.input)}"` });
    } else {
      const first = seenInputs.get(recipe.input);
      if (first === undefined) seenInputs.set(recipe.input, index);
      else errors.push({ path: `${path}.input`, message: `duplicate smelting input "${recipe.input}" (first seen at smelting[${first}])` });
    }
    if (typeof recipe?.output !== "string" || !itemIds.has(recipe.output)) {
      errors.push({ path: `${path}.output`, message: `unknown item reference "${String(recipe?.output)}"` });
    }
  });
  checkDuplicates(errors, "smelting", smelting.map((recipe) => String(recipe?.id)));
}

function checkFuels(errors: CatalogError[], fuels: readonly FuelDef[] | undefined, itemIds: Set<string>): void {
  if (fuels === undefined) return;
  if (!Array.isArray(fuels)) {
    errors.push({ path: "fuels", message: "fuels must be an array" });
    return;
  }
  fuels.forEach((fuel, index) => {
    const path = `fuels[${index}]`;
    if (typeof fuel?.itemId !== "string" || !itemIds.has(fuel.itemId)) {
      errors.push({ path: `${path}.itemId`, message: `unknown item reference "${String(fuel?.itemId)}"` });
    }
    if (typeof fuel?.burnTicks !== "number" || !Number.isFinite(fuel.burnTicks) || fuel.burnTicks <= 0) {
      errors.push({ path: `${path}.burnTicks`, message: `burnTicks must be a finite number > 0, got ${String(fuel?.burnTicks)}` });
    }
  });
  checkDuplicates(errors, "fuels", fuels.map((fuel) => String(fuel?.itemId)));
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

  if (
    !Array.isArray(catalog?.items) ||
    !Array.isArray(catalog?.blocks) ||
    !Array.isArray(catalog?.mobs) ||
    !Array.isArray(catalog?.tiers)
  ) {
    errors.push({ path: "catalog", message: "catalog must have items, blocks, mobs, and tiers arrays" });
    return errors;
  }

  const tiersByNumber = new Map<number, PickaxeTier>();
  catalog.tiers.forEach((tier, index) => {
    const path = `tiers[${index}]`;
    if (!isInteger(tier?.tier) || tier.tier < 1) {
      errors.push({ path: `${path}.tier`, message: `tier must be an integer >= 1, got ${String(tier?.tier)}` });
    } else if (!tiersByNumber.has(tier.tier)) {
      tiersByNumber.set(tier.tier, tier);
    }
    if (typeof tier?.name !== "string" || tier.name.length === 0) {
      errors.push({ path: `${path}.name`, message: "name must be a non-empty string" });
    }
    if (!isInteger(tier?.durability) || tier.durability < 1) {
      errors.push({ path: `${path}.durability`, message: `durability must be an integer >= 1, got ${String(tier?.durability)}` });
    }
  });
  checkDuplicates(errors, "tiers", catalog.tiers.map((tier) => String(tier?.tier)));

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
    if (item?.tier !== undefined) {
      if (!isInteger(item.tier) || item.tier < 1) {
        errors.push({ path: `${path}.tier`, message: `tier must be an integer >= 1, got ${String(item.tier)}` });
      } else {
        const tierEntry = tiersByNumber.get(item.tier);
        if (tierEntry === undefined) {
          errors.push({ path: `${path}.tier`, message: `unknown tier ${item.tier}` });
        } else if (item.durability === undefined) {
          errors.push({ path: `${path}.durability`, message: `tiered items require durability (tier ${item.tier} = ${tierEntry.durability})` });
        } else if (item.durability !== tierEntry.durability) {
          errors.push({
            path: `${path}.durability`,
            message: `durability ${String(item.durability)} does not match tier ${item.tier} durability ${tierEntry.durability}`,
          });
        }
      }
    }
  });
  checkDuplicates(errors, "items", catalog.items.map((item) => String(item?.id)));

  checkRecipes(errors, catalog.recipes, itemIds);
  checkSmelting(errors, catalog.smelting, itemIds);
  checkFuels(errors, catalog.fuels, itemIds);

  catalog.blocks.forEach((block, index) => {
    const path = `blocks[${index}]`;
    checkId(errors, path, block?.id);
    if (typeof block?.name !== "string" || block.name.length === 0) {
      errors.push({ path: `${path}.name`, message: "name must be a non-empty string" });
    }
    if (typeof block?.hardness !== "number" || !Number.isFinite(block.hardness) || block.hardness < 0) {
      errors.push({ path: `${path}.hardness`, message: `hardness must be a finite number >= 0, got ${String(block?.hardness)}` });
    }
    if (!isInteger(block?.requiredTier) || block.requiredTier < 0) {
      errors.push({ path: `${path}.requiredTier`, message: `requiredTier must be an integer >= 0, got ${String(block?.requiredTier)}` });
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