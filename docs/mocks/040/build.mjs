/* ============================================================================
   build.mjs — assembles the self-contained mock pages (feature 040).
   Reads the canonical authoring blocks in _shared/, inlines fonts as base64,
   injects the logo mark into the shell script, and writes each _pages/*.html
   source out as a fully self-contained docs/mocks/040/<name>.html deliverable.
   Run: node docs/mocks/040/build.mjs
   ============================================================================ */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SHARED = join(ROOT, "_shared");
const PAGES = join(ROOT, "_pages");
const FONTS = join(ROOT, "fonts");

/* ---- fonts: base64 @font-face for the three IBM Plex Mono weights -------- */
function fontFace(weight, file) {
  const b64 = readFileSync(join(FONTS, file)).toString("base64");
  return (
    `@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:${weight};` +
    `font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}`
  );
}

const fontCss = [
  fontFace(400, "ibm-plex-mono-400.woff2"),
  fontFace(500, "ibm-plex-mono-500.woff2"),
  fontFace(700, "ibm-plex-mono-700.woff2")
].join("\n");

const sharedCss = [
  fontCss,
  readFileSync(join(SHARED, "tokens.css"), "utf8"),
  readFileSync(join(SHARED, "shell.css"), "utf8")
].join("\n");

/* ---- shell script: inject the logo mark (single line, backtick-safe) ----- */
const logoSvg = readFileSync(join(SHARED, "logo.svg"), "utf8").replace(/\s+/g, " ").trim();
const sharedJs = readFileSync(join(SHARED, "shell.js"), "utf8").replace("__LOGO_SVG__", logoSvg);

/* ---- assemble each page -------------------------------------------------- */
const CSS_MARKER = "/*@SHARED_CSS@*/";
const JS_MARKER = "//@SHARED_JS@";

function assemble(name) {
  const src = readFileSync(join(PAGES, name), "utf8");
  let out = src.replace(CSS_MARKER, () => sharedCss);
  if (out.includes(JS_MARKER)) {
    out = out.replace(JS_MARKER, () => sharedJs);
  }
  const dest = join(ROOT, name);
  writeFileSync(dest, out, "utf8");
  const kb = (Buffer.byteLength(out, "utf8") / 1024).toFixed(1);
  console.log(`  ${name}  ${kb} KB`);
}

const sources = readdirSync(PAGES).filter((f) => f.endsWith(".html")).sort();
if (!sources.length) {
  console.error("No _pages/*.html sources found — nothing to build.");
  process.exit(1);
}

console.log(`Building ${sources.length} mock page(s):`);
for (const name of sources) assemble(name);
console.log("Done.");