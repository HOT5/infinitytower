import { activeRecipes, availableOf, GRID_HEIGHT, GRID_WIDTH, recipeInputs } from "../../core/crafting";
import type { GridCell, ItemCount, RecipeDef } from "../../core/contracts";
import { itemDef } from "../../core/inventory";
import { vanillaBaseCatalog } from "../../core/vanillaBase";
import type { ItemStack } from "../../core/state";
import { ForestScene } from "../components/ForestScene";
import { bootCoreKernel, useCoreKernel } from "./useCoreKernel";

function nameOf(itemId: string): string {
  return itemDef(vanillaBaseCatalog, itemId)?.name ?? itemId;
}

function gridFromRecipe(recipe: RecipeDef): (GridCell | null)[] {
  const cells: (GridCell | null)[] = Array.from({ length: GRID_WIDTH * GRID_HEIGHT }, () => null);
  if (recipe.kind === "shaped") {
    recipe.pattern?.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell !== null && r < GRID_HEIGHT && c < GRID_WIDTH) cells[r * GRID_WIDTH + c] = cell;
      });
    });
  } else {
    recipe.inputs?.forEach((input, index) => {
      if (index < cells.length) cells[index] = input;
    });
  }
  return cells;
}

function canCraft(inventory: ItemStack[], recipe: RecipeDef): boolean {
  return recipeInputs(recipe).every((entry: ItemCount) => availableOf(inventory, entry.itemId) >= entry.count);
}

function inputLabel(recipe: RecipeDef): string {
  return recipeInputs(recipe)
    .map((entry: ItemCount) => `${nameOf(entry.itemId)} ×${entry.count}`)
    .join(", ");
}

export function CraftingScreen() {
  const state = useCoreKernel();
  const kernel = bootCoreKernel();
  const recipes = activeRecipes(vanillaBaseCatalog);

  const craft = (recipe: RecipeDef): void => {
    kernel.dispatch({ type: "craft:grid", grid: gridFromRecipe(recipe) });
  };

  return (
    <section className="core-crafting" aria-labelledby="core-crafting-title">
      <h2 className="screen-title" id="core-crafting-title">Crafting</h2>
      <div className="scene-surface">
        <ForestScene />
      </div>
      <div className="panel">
        <div className="recipe-list">
          {recipes.map((recipe) => {
            const craftable = canCraft(state.inventory, recipe);
            const cells = gridFromRecipe(recipe);
            return (
              <div key={recipe.id} className="recipe">
                <div className="recipe-grid" aria-hidden="true">
                  {cells.map((cell, index) => (
                    <span key={index} className={`recipe-cell${cell === null ? " empty" : ""}`}>
                      {cell === null ? null : nameOf(cell.itemId)}
                    </span>
                  ))}
                </div>
                <div className="recipe-info">
                  <p className="recipe-output">
                    {nameOf(recipe.output.itemId)} ×{recipe.output.count}
                  </p>
                  <p className="muted recipe-inputs">{inputLabel(recipe)}</p>
                </div>
                <button
                  type="button"
                  className="button"
                  disabled={!craftable}
                  aria-label={`Craft ${nameOf(recipe.output.itemId)}`}
                  onClick={() => craft(recipe)}
                >
                  Craft
                </button>
              </div>
            );
          })}
        </div>
        <p className="muted">Pick a recipe to craft it — inputs are consumed from your inventory.</p>
      </div>
    </section>
  );
}