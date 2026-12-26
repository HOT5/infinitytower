const { readFileSync, writeFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { join } = require("node:path");
const { buildSync } = createRequire(require.resolve("vite"))("esbuild");

const preview = join(__dirname, "forest-riverbank.html");
const { outputFiles } = buildSync({
  stdin: {
    resolveDir: __dirname,
    contents: `
      export {
        BACKDROP_TREES, HERO, SCENE_H, SCENE_W, buildGlints, buildTerrain, drawWater,
        extendBackdrop, makePaint, paintCedar, paintExtended,
      } from "../src/ui/components/forestSceneArt.ts";
      export {
        RIVERBANK, RIVERBANK_ACTIONS, RIVERBANK_DURATION, RIVERBANK_STILL,
        paintClayPatch, paintDirtPatch, paintRiverbankImpact, paintRiverbankTool,
      } from "../src/ui/components/forestRiverbankArt.ts";
    `,
  },
  bundle: true,
  format: "iife",
  globalName: "ForestRiverbankArt",
  write: false,
});
const source = readFileSync(preview, "utf8");
writeFileSync(preview, source.replace(
  /(<script id="forest-riverbank-art">)[\s\S]*?(<\/script>)/,
  (_, open, close) => `${open}\n${outputFiles[0].text}  ${close}`,
));
