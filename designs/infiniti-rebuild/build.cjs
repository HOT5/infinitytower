const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const read = (file) => readFileSync(join(__dirname, file), "utf8").replace(/\r\n/g, "\n");
const write = (file, value) => writeFileSync(join(__dirname, file), value);
const variants = [
  ["lantern-hall", "Lantern Hall", "The outpost after dusk", "Room directory, timber lintels and a panoramic scene above long worktables.", "#eabc78"],
  ["shift-ledger", "Shift Ledger", "The operator’s log", "A slim station rail and compact registers under a wide inspection window.", "#acd2be"],
  ["prospector-atlas", "Prospector Atlas", "The surveyor’s chart", "A chart frame with a district switcher and field notes beneath the scene.", "#e2d291"],
  ["boiler-deck", "Boiler Deck", "The machine floor", "Riveted plates, bank switches and swappable equipment bays.", "#ffac69"],
  ["field-kit", "Field Kit", "The miner’s portable kit", "A square viewfinder above a stacking work surface and bottom toolbelt.", "#bace8f"],
  ["foremans-bench", "Foreman’s Bench", "The workshop supervisor’s desk", "A wide brass-trimmed stage above a permanent action and inspection split.", "#ebba84"],
];
const workflowVariants = [
  ["alloy-console", "Alloy Console", "Balanced console and log", "Work controls and the station’s live operation log share a riveted console.", "#e7b485"],
  ["station-switchboard", "Station Switchboard", "Persistent station controls", "Switch stations and equipment bays, then resume the selection you left.", "#e9c07d"],
  ["operations-desk", "Operations Desk", "Filterable work record", "Filter recent work and jump from a record to its station or selection.", "#b6d2c2"],
  ["inspection-lens", "Inspection Lens", "Expandable details", "Scan recipes or quests in full width and open the inspector when you need it.", "#cbd2a0"],
];
const css = read("layout.css");
const app = read("prototype.js");
const art = read("scenes.js");
const workflowCss = read("workflow.css");
const workflowApp = read("workflow.js");

for (const [index, [id, name, subtitle]] of [...variants, ...workflowVariants].entries()) {
  const secondRound = index >= variants.length;
  write(id + ".html", `<!doctype html>
<html lang="en" data-variant="${id}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} · Infiniti Tower</title>
<style>${css}${secondRound ? workflowCss : ""}</style>
<body>
<header id="chrome"></header>
<nav id="navigation" aria-label="Stations"></nav>
<main id="worksite"></main>
<script>const variant = ${JSON.stringify({ id, name, subtitle })};
${art}${secondRound ? "\n" + workflowApp : ""}
${app}
</script>
</body>
</html>
`);
}

write("index.html", `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Infiniti Tower · Design Review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#191815;color:#f8ecd5;font:16px/1.5 system-ui}
main{max-width:1160px;margin:auto;padding:clamp(24px,6vw,86px) 24px}
header{background:#191815;color:#f8ecd5;border-top:4px solid #d5aa6b;padding-top:20px;margin-bottom:32px}
small{font-size:.86rem;color:#d5aa6b}.round{margin-top:30px}
h1{font:clamp(42px,8vw,100px)/1 Georgia,serif;margin:12px 0}
p{color:#d5c9b5;margin:6px 0 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px}
.round:last-of-type .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
a{display:block;color:inherit;text-decoration:none;background:#24211b;border:1px solid #494034;border-top:3px solid var(--ink);padding:24px}
a:hover,a:focus-visible{outline:2px solid var(--ink);outline-offset:3px;background:#302a22}
h2{font:28px Georgia,serif;margin:8px 0 12px}h3{font:25px Georgia,serif;margin:8px 0;color:var(--ink)}.arrow{float:right;color:var(--ink)}footer{margin-top:24px;background:#191815;color:#d5c9b5}
</style>
<main>
<header><h1>Infiniti Tower</h1><p>Ten fullscreen rebuild prototypes, from Stone Age gathering to the late-game quest atlas.</p></header>
${[["Round 1 · Visual systems", variants], ["Round 2 · Station workflows", workflowVariants]].map(([heading, entries], round) => `<section class="round"><h2>${heading}</h2><div class="grid">
${entries.map(([id, name, subtitle, desc, ink], index) => `<a href="${id}.html" style="--ink:${ink}"><span class="arrow" aria-hidden="true">↗</span><small>${round * variants.length + index + 1} · ${subtitle}</small><h3>${name}</h3><p>${desc}</p></a>`).join("\n")}
</div></section>`).join("\n")}
<footer>Open any prototype directly in your browser. Each prototype includes its art and interactions and works offline.</footer>
</main>
</html>
`);
