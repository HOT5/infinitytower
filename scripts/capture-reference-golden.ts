import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { steamContent } from "../src/content/steam";
import {
  catalogRevision,
  handSeedTrace,
  legacyTrace,
  replayTrace,
  shippedReplayer,
  walkthroughTrace,
} from "../tests/reference/harness";

const traces = [walkthroughTrace(), handSeedTrace(), legacyTrace()];
const golden = {
  catalogRevision: catalogRevision(steamContent),
  traces: Object.fromEntries(
    traces.map((trace) => [trace.id, replayTrace(shippedReplayer, trace)]),
  ),
};
const outPath = join(dirname(fileURLToPath(import.meta.url)), "..", "tests", "reference", "golden", "records.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify(golden, null, 2)}\n`, "utf8");
console.log(`wrote ${outPath}`);