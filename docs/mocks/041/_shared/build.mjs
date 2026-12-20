#!/usr/bin/env node
/**
 * build.mjs — assemble the committed mock pages from _shared authoring blocks.
 * Zero dependencies (node stdlib only). The pages are BUILD OUTPUT: never
 * hand-edit docs/mocks/041/index.html or logo.html — edit _shared/blocks/, rebuild.
 *
 * Usage:
 *   node build.mjs          # write index.html (+ logo.html when its block exists)
 *   node build.mjs --check  # exit 1 if committed pages differ from a fresh build (C8)
 *
 * Block conventions:
 *   - strip.html = persistent status strip (header in #app); map.html = hub-map
 *     home view (<section class="surface" data-route="map">, first child of #content).
 *   - surface-*.html / overlays.html fragments carry their own
 *     <section class="surface" data-route="..."> (or overlay layers).
 *   - logo.html block may inline SVG masters via <!--INLINE:logo/<name>.svg-->
 *     markers; markers are repeatable (every occurrence is replaced).
 *   - tokens.css + base.css are required; every other block is optional with a
 *     warning (the scaffold checkpoint builds an empty-but-valid page before
 *     surfaces exist — verify.mjs C2 is the completeness gate at T024).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)); // _shared/
const OUT_DIR = join(HERE, '..'); // docs/mocks/041/
const BLOCKS = join(HERE, 'blocks');
const FONTS = join(HERE, 'fonts');
const LOGO_DIR = join(HERE, 'logo');

const SURFACES = ['mine', 'inventory', 'equipment', 'shop', 'market', 'furnace', 'research'];
const CONCEPTS = ['concept-a', 'concept-b', 'concept-c'];

const warnings = [];

function readBlock(name) {
  const p = join(BLOCKS, name);
  if (!existsSync(p)) {
    warnings.push(`missing block: blocks/${name}`);
    return null;
  }
  return readFileSync(p, 'utf8');
}

function requireBlock(name) {
  const p = join(BLOCKS, name);
  if (!existsSync(p)) throw new Error(`required block missing: blocks/${name}`);
  return readFileSync(p, 'utf8');
}

function fontFaces() {
  const face = (weight, file) => {
    const b64 = readFileSync(join(FONTS, file)).toString('base64');
    return (
      `@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:${weight};` +
      `font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2')}`
    );
  };
  return [face(400, 'ibm-plex-mono-400.woff2'), face(600, 'ibm-plex-mono-600.woff2')].join('\n');
}

function head(title) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a0e18">
<title>${title}</title>
<style>
${fontFaces()}
</style>
<style>
${requireBlock('tokens.css')}
</style>
<style>
${requireBlock('base.css')}
</style>
</head>`;
}

function buildIndex() {
  const strip = readBlock('strip.html') ?? '<!-- strip.html missing -->';
  const map = readBlock('map.html') ?? '<!-- map.html missing -->';
  const overlays = readBlock('overlays.html') ?? '<!-- overlays.html missing -->';
  const sections = SURFACES.map((s) => readBlock(`surface-${s}.html`) ?? `<!-- surface-${s}.html missing -->`);
  const router = readBlock('router.js') ?? '';
  return `${head('Infinity Miner — Redesign Mock')}
<body>
<div id="app">
${strip.trim()}
<main id="content">
${map.trim()}
${sections.map((s) => s.trim()).join('\n')}
${overlays.trim()}
</main>
</div>
<div id="popover" class="popover" role="dialog" aria-label="Row detail" hidden></div>
<script>
${router}
</script>
</body>
</html>
`;
}

function buildLogo() {
  const block = readBlock('logo.html');
  if (!block) return null;
  let out = block;
  for (const c of CONCEPTS) {
    const marker = `<!--INLINE:logo/${c}.svg-->`;
    const p = join(LOGO_DIR, `${c}.svg`);
    if (existsSync(p)) {
      out = out.replaceAll(marker, readFileSync(p, 'utf8'));
    } else {
      warnings.push(`missing logo master: logo/${c}.svg`);
      out = out.replaceAll(marker, `<!-- missing ${c}.svg -->`);
    }
  }
  return `${head('Infinity Miner — Logo Concepts')}
<body>
${out.trim()}
</body>
</html>
`;
}

const check = process.argv.includes('--check');
const pages = [
  ['index.html', buildIndex()],
  ['logo.html', buildLogo()],
];

let fail = false;
for (const [name, content] of pages) {
  const path = join(OUT_DIR, name);
  if (content === null) {
    if (check && existsSync(path)) {
      console.error(`CHECK FAIL: ${name} is committed but its block is missing`);
      fail = true;
    } else {
      console.log(`skip ${name}: block missing`);
    }
    continue;
  }
  if (check) {
    const committed = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (committed === null) {
      console.error(`CHECK FAIL: ${name} is not committed`);
      fail = true;
    } else if (committed !== content) {
      console.error(`CHECK FAIL: ${name} differs from a fresh build — edit blocks, then rebuild`);
      fail = true;
    } else {
      console.log(`check ok: ${name}`);
    }
  } else {
    writeFileSync(path, content);
    console.log(`wrote ${name} (${(Buffer.byteLength(content) / 1024).toFixed(1)} KB)`);
  }
}

if (warnings.length) {
  console.warn('warnings:\n - ' + warnings.join('\n - '));
}
process.exit(fail ? 1 : 0);