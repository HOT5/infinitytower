import { describe, expect, it } from "vitest";
import { veinContent } from "../../../src/content/veins";
import { steamResourceName } from "../../../src/state/steam-selectors";

describe("steamResourceName — vein material coverage", () => {
  it("resolves every smelt recipe source to a display name", () => {
    const sources = veinContent.smeltRecipes.flatMap((recipe) => recipe.sources);
    for (const id of sources) {
      expect(steamResourceName(id)).not.toBe(id);
    }
  });
});