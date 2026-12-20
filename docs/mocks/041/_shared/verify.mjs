#!/usr/bin/env node
/**
 * verify.mjs — mechanical contract walk (C1–C8, contracts/mock-page-contract.md)
 * for the committed 041 mock pages, v2 hub-map paradigm. Node ESM + the
 * installed playwright devDependency (zero new packages, research R7/R4-v2).
 * Loads docs/mocks/041/index.html + logo.html over file:// (no server), at
 * phone viewports: #map home renders 7 node buttons + the SVG edge layer +
 * the strip; node taps push panels; back returns to the map; settings is a
 * sheet over the current view.
 *
 * Usage: node docs/mocks/041/_shared/verify.mjs
 * Exit 0 = all checks green; 1 = any failure (printed per-route report).
 * Screenshots stay a last resort per owner policy: this walk is
 * assertion-based, never visual.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SHARED = dirname(fileURLToPath(import.meta.url)); // _shared/
const MOCKS = join(SHARED, '..'); // docs/mocks/041/
const REPO_ROOT = join(SHARED, '..', '..', '..', '..');
const INDEX_URL = pathToFileURL(join(MOCKS, 'index.html')).href;
const LOGO_URL = pathToFileURL(join(MOCKS, 'logo.html')).href;

// C2 fixes exactly 11 routes: map home + 7 pushed panels + settings sheet +
// dialogs review stack + admin console.
const ROUTES = ['map', 'mine', 'inventory', 'equipment', 'shop', 'market', 'furnace', 'research', 'settings', 'dialogs', 'admin'];
const PANELS = ROUTES.slice(1, 8);

// §A.5 map-node badges: hint/alert copy must agree with the panel snapshot.
const MAP_HINTS = { mine: '103/146', inventory: '213/400', market: '+595 cr', furnace: '0:41' };
const MAP_ALERTS = { equipment: 'Rig idle' };

// SC-008 forbidden navigation patterns (FR-010): no tab strips, no per-surface
// sub-tabs, no mode switches — navigation is by space (map → panel → back).
const FORBIDDEN_PATTERNS = '[role="tablist"], [role="tab"], .tab, .tab--active, .tab-strip, .strip-tabs, [data-subtab], [data-subpanel], .seg, .seg-btn, .mode-switch, .view-switch';

// ── result bookkeeping ──────────────────────────────────────────────────
const results = []; // { route, check, pass, detail }
function ok(route, check, pass, detail = '') {
  results.push({ route, check, pass: !!pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} [${route}] ${check}${detail ? ' — ' + detail : ''}`);
}

let failures = 0;
const note = (msg) => { failures++; console.log(`FAIL ${msg}`); };

// ── gate regexes (contract C7) ──────────────────────────────────────────
const COMBAT_FORBIDDEN = /HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i; // mirrors tests/smoke/app.test.tsx
const BANNED_GLYPH = /[✓✔✗✖●○⚙←→↑↓▼▲]/;
const UNSLOP_VOCAB = /\b(additionally|crucial|delve|enhance\w*|foster\w*|landscape|pivotal|showcas\w*|testament|underscor\w*|vibrant)\b/i;
const UNSLOP_TELLS = /\b(serves as|stands as|boasts|features)\b|not just \w+[^.]{0,40}but\b|\b(I hope this helps|Let me know if)\b/i;

// ── phase A: static scans (C1 external refs, C8 provenance) ─────────────
function staticScan(name, html) {
  const route = name;
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*"([^"]+)"/g)].map((m) => m[1])
    .filter((u) => !u.startsWith('data:') && !u.startsWith('#'));
  ok(route, 'C1 no external/relative src|href refs', refs.length === 0, refs.join(', '));
  const urls = [...html.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1].trim().replace(/^["']|["']$/g, ''))
    .filter((u) => !u.startsWith('data:') && !u.startsWith('#') && u !== 'none'); // # = same-document SVG paint ref (spine-grad)
  ok(route, 'C1 no external url() refs', urls.length === 0, urls.join(', '));
  if (name === 'logo.html') {
    ok(route, 'C1 no <script> in standalone presentation', !/<script/i.test(html));
  }
}

staticScan('index.html', readFileSync(join(MOCKS, 'index.html'), 'utf8'));
staticScan('logo.html', readFileSync(join(MOCKS, 'logo.html'), 'utf8'));

// C8: build freshness (--check equivalent) + zero src/ diff
try {
  execFileSync(process.execPath, [join(SHARED, 'build.mjs'), '--check'], { cwd: REPO_ROOT, stdio: 'pipe' });
  ok('build', 'C8 build freshness (--check)', true);
} catch (e) {
  note('C8 build freshness: ' + String(e.stdout || e.message));
  results.push({ route: 'build', check: 'C8 build freshness (--check)', pass: false, detail: String(e.stdout || e.message) });
}
try {
  let base = null;
  for (const ref of ['origin/main', 'main']) {
    try { execFileSync('git', ['rev-parse', '--verify', ref], { cwd: REPO_ROOT, stdio: 'pipe' }); base = ref; break; } catch { /* try next */ }
  }
  if (!base) throw new Error('no main/origin/main ref found');
  const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: REPO_ROOT, encoding: 'utf8' })
    .split('\n').map((l) => l.trim()).filter(Boolean);
  const srcCommitted = changed.filter((f) => f.startsWith('src/'));
  ok('build', 'C8 zero committed src/ diff', srcCommitted.length === 0, srcCommitted.join(', '));
  const dirty = execFileSync('git', ['status', '--porcelain', '--', 'src/'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
  ok('build', 'C8 zero uncommitted src/ changes', dirty === '', dirty.split('\n')[0] || '');
} catch (e) {
  note('C8 git src-diff check could not run: ' + e.message);
  results.push({ route: 'build', check: 'C8 zero src/ diff', pass: false, detail: e.message });
}

// ── browser walk ────────────────────────────────────────────────────────
const externalRequests = [];
const consoleErrors = [];

async function attachGuards(context, page) {
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (!url.startsWith('file:') && !url.startsWith('data:')) externalRequests.push(url);
    route.continue();
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/favicon/i.test(msg.text())) consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));
}

async function renderedText(page) {
  return page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('script,style').forEach((n) => n.remove());
    return clone.textContent.replace(/\s+/g, ' ');
  });
}

async function scanCopy(route, text) {
  const combat = text.match(new RegExp(COMBAT_FORBIDDEN.source, 'gi'));
  ok(route, 'C7 combat regex clean', !combat, (combat || []).join(','));
  const glyph = text.match(BANNED_GLYPH);
  ok(route, 'C7 no banned glyphs', !glyph, glyph ? glyph[0] : '');
  const vocab = text.match(new RegExp(UNSLOP_VOCAB.source, 'gi'));
  ok(route, 'C7 unslop vocabulary clean', !vocab, (vocab || []).join(','));
  const tells = text.match(UNSLOP_TELLS);
  ok(route, 'C7 unslop tells clean', !tells, tells ? tells[0] : '');
}

async function noOverflow(page, route, w, h) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  ok(route, `C3 no horizontal overflow @ ${w}x${h}`, m.sw <= m.cw + 1, `scrollWidth=${m.sw} clientWidth=${m.cw}`);
}

async function targetsAtLeast44(page, route) {
  const small = await page.evaluate(() => {
    const sels = 'button, a[href], select, textarea, .row--detail';
    const bad = [];
    for (const el of document.querySelectorAll(sels)) {
      // checkVisibility, not offsetParent: the strip is position:sticky
      // (offsetParent null while visible); hidden sections are display:none.
      if (el.checkVisibility && !el.checkVisibility()) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const min = Math.min(r.width, r.height);
      if (min < 44 - 0.5) {
        bad.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]}=${min.toFixed(1)}`);
      }
    }
    return bad;
  });
  ok(route, 'C3 interactive targets ≥ 44px', small.length === 0, small.slice(0, 6).join(', '));
}

const anchors = new Set(); // computed .sec-title colors sampled across the route walk (US3 SA4)
const browser = await chromium.launch();

// ── index.html @ 390×844 (primary phone review viewport) ────────────────
const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
await attachGuards(ctx390, await ctx390.newPage());
const page = ctx390.pages()[0];
await page.goto(INDEX_URL);
await page.evaluate(() => document.fonts.ready);

// C2: every route standalone, fresh load by hash
for (const route of ROUTES) {
  await page.goto(`${INDEX_URL}#${route}`);
  await page.reload(); // true fresh load: a hash-only goto is same-document navigation
  await page.evaluate(() => document.fonts.ready);

  const state = await page.evaluate(() => {
    const secs = Array.from(document.querySelectorAll('section[data-route]'));
    const vis = (el) => !!el && !el.hidden && el.checkVisibility();
    const shown = secs.filter(vis).map((s) => s.getAttribute('data-route'));
    const strip = document.querySelector('.strip-status');
    const sheet = document.getElementById('settings-layer');
    const gear = document.getElementById('gear');
    const forbidden = document.querySelectorAll('[role="tablist"], [role="tab"], .tab, .tab--active, .tab-strip, .strip-tabs, [data-subtab], [data-subpanel], .seg, .seg-btn, .mode-switch, .view-switch').length;
    return {
      shown,
      stripVisible: !!strip && vis(strip),
      sheetVisible: !!sheet && vis(sheet),
      gearExpanded: gear ? gear.getAttribute('aria-expanded') : null,
      forbidden,
    };
  });

  // settings shows the sheet over the current view; a fresh deep link
  // defaults to the map beneath (router lastView init).
  const expectView = route === 'settings' ? 'map' : route;
  ok(route, 'C2 route view visible', state.shown.includes(expectView), `shown=[${state.shown}]`);
  ok(route, 'C2 other sections hidden', state.shown.length === 1 && state.shown[0] === expectView, `shown=[${state.shown}]`);
  ok(route, 'C2 strip intact (persistent chrome)', state.stripVisible);
  if (route === 'settings') {
    ok(route, 'C2 settings sheet visible + gear expanded', state.sheetVisible && state.gearExpanded === 'true');
  } else {
    ok(route, 'C2 settings sheet hidden', !state.sheetVisible);
  }
  // SC-008: forbidden navigation patterns absent across all views
  ok(route, 'C6 no forbidden nav patterns', state.forbidden === 0, `found=${state.forbidden}`);

  // pushed panels carry the back control + accent title (record §6.3)
  if (PANELS.includes(route)) {
    const frame = await page.evaluate((r) => {
      const sec = document.querySelector(`section[data-route="${r}"]`);
      const back = sec && sec.querySelector('.panel-back');
      const title = sec && sec.querySelector('.panel-title');
      return {
        back: back ? back.textContent.trim() : null,
        title: title ? title.textContent.trim().toLowerCase() : null,
      };
    }, route);
    ok(route, 'C2 panel back control "‹ Map"', frame.back === '‹ Map', String(frame.back));
    ok(route, 'C2 panel title matches route', frame.title === route, String(frame.title));
  }

  // map home: 7 node buttons + SVG edge layer + §A.5 badge agreement (FR-014)
  if (route === 'map') {
    const map = await page.evaluate(() => {
      const nodes = document.querySelectorAll('.node');
      const paths = Array.from(document.querySelectorAll('.map-edges path'));
      const grad = document.getElementById('spine-grad');
      const hint = (id) => {
        const el = document.querySelector(`.node[data-node="${id}"] .node-hint`);
        return el ? el.textContent.trim() : null;
      };
      const alert = (id) => {
        const el = document.querySelector(`.node[data-node="${id}"] .node-alert`);
        return el ? el.textContent.trim() : null;
      };
      return {
        nodes: nodes.length,
        edges: paths.length > 0 && paths.every((p) => (p.getAttribute('d') || '').length > 10),
        grad: !!grad,
        hints: Object.fromEntries(Array.from(nodes).map((n) => [n.getAttribute('data-node'), n.querySelector('.node-hint') ? n.querySelector('.node-hint').textContent.trim() : null])),
        alerts: Object.fromEntries(Array.from(nodes).map((n) => [n.getAttribute('data-node'), n.querySelector('.node-alert') ? n.querySelector('.node-alert').textContent.trim() : null])),
      };
    });
    ok('map', 'C2 seven node buttons', map.nodes === 7, `nodes=${map.nodes}`);
    ok('map', 'C2 SVG edge layer wired', map.edges && map.grad);
    const hintBad = Object.entries(MAP_HINTS).filter(([id, v]) => map.hints[id] !== v);
    ok('map', 'C2 §A.5 node hints agree with snapshot', hintBad.length === 0, hintBad.map(([id, v]) => `${id}=${map.hints[id]}≠${v}`).join(', '));
    const alertBad = Object.entries(MAP_ALERTS).filter(([id, v]) => map.alerts[id] !== v);
    ok('map', 'C2 §A.5 node alert agrees with snapshot', alertBad.length === 0, alertBad.map(([id, v]) => `${id}=${map.alerts[id]}≠${v}`).join(', '));
  }

  // Market (FR-010): ore + bar sections stacked, both visible simultaneously
  if (route === 'market') {
    const stacked = await page.evaluate(() => {
      const sec = document.querySelector('section[data-route="market"]');
      const vis = (el) => !!el && el.checkVisibility() && el.getBoundingClientRect().height > 0;
      const titles = Array.from(sec.querySelectorAll('.sec-title'));
      const ores = titles.find((t) => t.textContent.trim().toLowerCase() === 'ores');
      const bars = titles.find((t) => t.textContent.trim().toLowerCase() === 'bars');
      const oreCard = ores && ores.nextElementSibling;
      const barCard = bars && bars.nextElementSibling;
      return {
        titles: titles.map((t) => t.textContent.trim()),
        oreRows: oreCard ? oreCard.querySelectorAll('.row').length : 0,
        oreVisible: vis(oreCard),
        barRows: barCard ? barCard.querySelectorAll('.row').length : 0,
        barVisible: vis(barCard),
      };
    });
    ok('market', 'C6 ore + bar sections stacked (no sub-tabs)',
      stacked.titles.length === 2 && stacked.oreRows === 49 && stacked.oreVisible &&
      stacked.barRows === 9 && stacked.barVisible,
      JSON.stringify(stacked));
  }

  // C3 overflow + targets at 390
  await noOverflow(page, route, 390, 844);
  await targetsAtLeast44(page, route);

  // C4 computed tokens
  const tokens = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const counter = document.querySelector('.counter');
    const glow = document.querySelector('.glow-cyan, .chip--credits .chip-value');
    return {
      backdrop: body.backgroundColor,
      font: body.fontFamily,
      tabular: counter ? getComputedStyle(counter).fontVariantNumeric : null,
      glowShadow: glow ? getComputedStyle(glow).textShadow : null,
      fontsReady: document.fonts.check('16px "IBM Plex Mono"'),
    };
  });
  ok(route, 'C4 backdrop rgb(10, 14, 24)', tokens.backdrop === 'rgb(10, 14, 24)', tokens.backdrop);
  ok(route, 'C4 font IBM Plex Mono', tokens.font.includes('IBM Plex Mono'), tokens.font);
  ok(route, 'C4 tabular-nums counters', (tokens.tabular || '').includes('tabular-nums'), String(tokens.tabular));
  ok(route, 'C4 glowing counter present', tokens.glowShadow !== null && tokens.glowShadow !== 'none', String(tokens.glowShadow).slice(0, 40));
  ok(route, 'C4 inlined webfont loaded', tokens.fontsReady);

  // C7 copy gates + anchor sampling (US3 SA4): the view's bound --accent,
  // resolved from the token (settings shows the map beneath; sample the
  // custom property itself, not a consumer element's color).
  const text = await renderedText(page);
  await scanCopy(route, text);
  const accent = await page.evaluate((r) => {
    const sec = document.querySelector(`section[data-route="${r}"]`) ||
      document.querySelector('section[data-route]:not([hidden])');
    if (!sec) return null;
    let v = getComputedStyle(sec).getPropertyValue('--accent').trim();
    if (v.startsWith('#')) {
      const hex = v.length === 4 ? v.slice(1).split('').map((c) => c + c).join('') : v.slice(1);
      const n = parseInt(hex, 16);
      v = `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
    }
    return v;
  }, route);
  anchors.add(accent);
}

// anchors (US3 SA4): cyan #58c4dd and violet #9d7bd8 both appear across the sampled accent set
ok('anchors', 'C4 cyan + violet anchors present in sampled accents',
  anchors.has('rgb(88, 196, 221)') && anchors.has('rgb(157, 123, 216)'), [...anchors].join(' | '));

// unknown/empty hash → #map (C2)
for (const hash of ['', '#nope']) {
  await page.goto(INDEX_URL + hash);
  await page.evaluate(() => document.fonts.ready);
  const shown = await page.evaluate(() => Array.from(document.querySelectorAll('section[data-route]'))
    .filter((s) => !s.hidden && s.offsetParent !== null).map((s) => s.getAttribute('data-route')));
  ok('unknown-hash', `C2 '${hash || '(empty)'}' resolves to #map`, shown.length === 1 && shown[0] === 'map', `shown=[${shown}]`);
}

// ── C2 click-only map walk (from #map) ──────────────────────────────────
await page.goto(`${INDEX_URL}#map`);
await page.evaluate(() => document.fonts.ready);
for (const route of PANELS) {
  await page.click(`.node[data-node="${route}"]`);
  await page.waitForTimeout(60);
  let st = await page.evaluate(() => ({
    hash: location.hash,
    shown: Array.from(document.querySelectorAll('section[data-route]'))
      .filter((s) => !s.hidden && s.checkVisibility()).map((s) => s.getAttribute('data-route')),
    strip: !!document.querySelector('.strip-status') && document.querySelector('.strip-status').checkVisibility(),
    back: !!document.querySelector(`section[data-route="${location.hash.slice(1)}"] .panel-back`),
  }));
  ok('walk', `C2 node tap pushes #${route}`, st.hash === `#${route}` && st.shown.length === 1 && st.shown[0] === route && st.strip && st.back,
    `hash=${st.hash} shown=[${st.shown}] strip=${st.strip} back=${st.back}`);

  await page.click(`.surface[data-route="${route}"] .panel-back`);
  await page.waitForTimeout(60);
  st = await page.evaluate(() => ({
    hash: location.hash,
    mapShown: Array.from(document.querySelectorAll('section[data-route]'))
      .filter((s) => !s.hidden && s.checkVisibility()).map((s) => s.getAttribute('data-route')),
  }));
  ok('walk', `C2 back control returns to #map`, st.hash === '#map' && st.mapShown.length === 1 && st.mapShown[0] === 'map',
    `hash=${st.hash} shown=[${st.mapShown}]`);
}

// gear → settings sheet over the current view; entries → dialogs + admin
await page.click('#gear');
await page.waitForTimeout(60);
let st = await page.evaluate(() => ({
  hash: location.hash,
  sheetVisible: !document.getElementById('settings-layer').hidden,
  mapShown: Array.from(document.querySelectorAll('section[data-route="map"]')).every((s) => !s.hidden),
}));
ok('walk', 'C2 gear opens the sheet over the map', st.hash === '#settings' && st.sheetVisible && st.mapShown, `hash=${st.hash}`);

await page.click('#settings-layer [data-open-dialog="export"]');
await page.waitForTimeout(60);
st = await page.evaluate(() => ({
  layerVisible: !document.getElementById('dialog-layer').hidden,
  exportVisible: !document.querySelector('[data-dialog-state="export"]').hidden,
}));
ok('walk', 'C2 settings entry opens export dialog', st.layerVisible && st.exportVisible, JSON.stringify(st));

// the dialog backdrop sits over the sheet: close the dialog first (click-only walk)
await page.click('#dialog-layer [data-dialog-state="export"] [data-dialog-action="dialog-close"]');
await page.waitForTimeout(60);
st = await page.evaluate(() => document.getElementById('dialog-layer').hidden);
ok('walk', 'C2 export dialog Close returns to the sheet', st === true);

await page.click('#settings-layer [data-nav="admin"]');
await page.waitForTimeout(60);
st = await page.evaluate(() => ({
  hash: location.hash,
  adminVisible: !document.querySelector('section[data-route="admin"]').hidden,
  sheetHidden: document.getElementById('settings-layer').hidden,
  devChip: !!document.querySelector('section[data-route="admin"] .dev-chip') &&
    document.querySelector('section[data-route="admin"] .dev-chip').checkVisibility(),
}));
ok('walk', 'C2 admin entry reaches #admin (dev chip visible)', st.hash === '#admin' && st.adminVisible && st.sheetHidden && st.devChip, JSON.stringify(st));

await page.click('.surface[data-route="admin"] .admin-back');
await page.waitForTimeout(60);
st = await page.evaluate(() => ({
  hash: location.hash,
  mapShown: Array.from(document.querySelectorAll('section[data-route="map"]')).every((s) => !s.hidden && s.checkVisibility()),
}));
ok('walk', 'C2 admin Back returns beneath (lastView = map)', st.hash === '#map' && st.mapShown, JSON.stringify(st));

await page.goto(`${INDEX_URL}#settings`);
await page.reload(); // fresh load: lastView resets to map (the sheet's backdrop view)
await page.waitForTimeout(60);
await page.click('#settings-layer [data-close-settings]');
await page.waitForTimeout(60);
st = await page.evaluate(() => ({ hash: location.hash, sheetHidden: document.getElementById('settings-layer').hidden }));
ok('walk', 'C2 settings Close returns to the view beneath', st.hash === '#map' && st.sheetHidden, JSON.stringify(st));

// #dialogs review route: all three states stacked
await page.goto(`${INDEX_URL}#dialogs`);
await page.waitForTimeout(60);
st = await page.evaluate(() => ({
  shown: !document.querySelector('section[data-route="dialogs"]').hidden,
  items: document.querySelectorAll('section[data-route="dialogs"] .review-item').length,
}));
ok('dialogs', 'C2 review stack renders 3 dialog states', st.shown && st.items === 3, JSON.stringify(st));

// ── C5 ring gauge + Mine micro-sim (Note B: wallet chip frozen) ─────────
await page.goto(`${INDEX_URL}#mine`);
await page.evaluate(() => document.fonts.ready);
{
  const before = await page.evaluate(() => ({
    ring: !!document.querySelector('[data-ring-fill]'),
    offset: parseFloat(document.querySelector('[data-ring-fill]').getAttribute('stroke-dashoffset')),
    remainder: document.querySelector('[data-remainder]').textContent.trim(),
    credits: document.querySelector('.chip--credits .chip-value').textContent.trim(),
  }));
  ok('mine', 'C5 ring present, fill bound to 103/146', before.ring && Math.abs(before.offset - 186.9) < 1.5 && before.remainder === '103',
    `offset=${before.offset} remainder=${before.remainder}`);

  await page.click('[data-swing]');
  await page.waitForTimeout(60);
  const after = await page.evaluate(() => ({
    offset: parseFloat(document.querySelector('[data-ring-fill]').getAttribute('stroke-dashoffset')),
    remainder: document.querySelector('[data-remainder]').textContent.trim(),
    xp: document.querySelector('[data-xp-readout]').textContent.trim(),
    carried: document.querySelector('[data-carried]').textContent.trim(),
    magnetite: document.querySelector('[data-chan="magnetite"]').textContent.trim(),
    credits: document.querySelector('.chip--credits .chip-value').textContent.trim(),
    floats: Array.from(document.querySelectorAll('.float')).map((f) => f.textContent),
    mapHint: document.querySelector('.node[data-node="mine"] .node-hint').textContent.trim(),
  }));
  ok('mine', 'C5 one swing moves remainder + ring', after.remainder === '93' && after.offset > before.offset + 5,
    `remainder=${after.remainder} offset=${after.offset}`);
  ok('mine', 'C5 float mirrors yield vocabulary', after.floats.includes('+10 MAGNETITE'), after.floats.join(' | '));
  ok('mine', 'C5 XP ticks (69 → 79 / 976)', after.xp === '79 / 976', after.xp);
  ok('mine', 'C5 backpack ticks (213 → 223/400)', after.carried.startsWith('223/400'), after.carried);
  ok('mine', 'C5 vein channel decrements', after.magnetite === '68/110', after.magnetite);
  ok('mine', 'C5 wallet chip frozen (Note B)', after.credits === before.credits && after.credits === '1.2K', after.credits);
  ok('mine', 'C5 map node hint tracks the sim (§A.5)', after.mapHint === '93/146', after.mapHint);

  // ~11 taps total deplete the vein → blocked state + Resurvey guidance
  for (let i = 0; i < 10; i++) {
    await page.click('[data-swing]', { force: true }).catch(() => {});
    await page.waitForTimeout(20);
  }
  const depleted = await page.evaluate(() => ({
    panelVisible: !document.querySelector('[data-depleted-panel]').hidden,
    swingDisabled: document.querySelector('[data-swing]').disabled,
    ariaLabel: document.querySelector('[data-swing]').getAttribute('aria-label'),
    sum: document.querySelector('[data-vein-sum]').textContent.trim(),
    text: document.querySelector('[data-depleted-panel]').textContent,
    mapHint: document.querySelector('.node[data-node="mine"] .node-hint').textContent.trim(),
  }));
  ok('mine', 'C5 depleted state blocks hero + guidance', depleted.panelVisible && depleted.swingDisabled &&
    depleted.ariaLabel === 'Depleted' && /Vein depleted/.test(depleted.text) && /Resurvey/.test(depleted.text),
    `sum=${depleted.sum}`);
  ok('mine', 'C5 depleted state readable on the map node', depleted.mapHint === 'depleted', depleted.mapHint);

  await page.click('[data-resurvey]');
  await page.waitForTimeout(60);
  const reset = await page.evaluate(() => ({
    remainder: document.querySelector('[data-remainder]').textContent.trim(),
    panelHidden: document.querySelector('[data-depleted-panel]').hidden,
    swingEnabled: !document.querySelector('[data-swing]').disabled,
    mapHint: document.querySelector('.node[data-node="mine"] .node-hint').textContent.trim(),
  }));
  ok('mine', 'C5 Resurvey resets the sim vein', reset.remainder === '103' && reset.panelHidden && reset.swingEnabled && reset.mapHint === '103/146',
    JSON.stringify(reset));
}

// C5 via the map node tap path (task T019: deep link AND node tap)
await page.goto(`${INDEX_URL}#map`);
await page.evaluate(() => document.fonts.ready);
await page.click('.node[data-node="mine"]');
await page.waitForTimeout(60);
const tapped = await page.evaluate(() => {
  const ring = document.querySelector('[data-ring-fill]');
  return {
    visible: !!ring && ring.checkVisibility(),
    offset: ring ? parseFloat(ring.getAttribute('stroke-dashoffset')) : NaN,
  };
});
ok('mine', 'C5 ring reachable via node tap', tapped.visible && Math.abs(tapped.offset - 186.9) < 1.5, `offset=${tapped.offset}`);

// ── C6 interaction + a11y floor ─────────────────────────────────────────
await page.goto(`${INDEX_URL}#mine`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300); // settle entrance animation + late layout shifts
{
  // trusted mouse clicks at element centers: page.click's actionability can
  // pre-scroll a freshly navigated page, and the record §5 scroll→close
  // listener then races the popover open (the scroll task lands after the
  // click task and hides it again). Coordinates keep the taps deterministic.
  const MINE_ROW = 'section[data-route="mine"] .row--detail';
  const tap = async (sel) => {
    const box = await page.locator(sel).first().boundingBox();
    if (!box) throw new Error(`C6 tap target not visible: ${sel}`);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(60);
  };

  await tap(MINE_ROW);
  let pop = await page.evaluate(() => ({
    visible: !document.getElementById('popover').hidden,
    text: document.getElementById('popover').textContent,
    expanded: document.querySelector('section[data-route="mine"] .row--detail').getAttribute('aria-expanded'),
  }));
  ok('mine', 'C6 popover opens on tap', pop.visible && /Magnetite/.test(pop.text) && pop.expanded === 'true',
    `visible=${pop.visible} expanded=${pop.expanded} scrollY=${await page.evaluate(() => window.scrollY)} text=${pop.text.trim().slice(0, 30)}`);

  // popover close button is itself a ≥44px target
  await targetsAtLeast44(page, 'popover-open');

  await tap('.popover-close');
  pop = await page.evaluate(() => document.getElementById('popover').hidden);
  ok('mine', 'C6 popover closes on ✕', pop);

  await tap(MINE_ROW);
  await tap('section[data-route="mine"] .sec-title'); // tap-outside closes (FR-011)
  pop = await page.evaluate(() => document.getElementById('popover').hidden);
  ok('mine', 'C6 popover closes on tap-outside', pop);

  // keyboard focus visible (:focus-visible replacement, never bare outline:none)
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return { tag: el.tagName, style: cs.outlineStyle, width: cs.outlineWidth };
  });
  ok('mine', 'C6 visible keyboard focus', focus.style !== 'none' && parseFloat(focus.width) >= 1,
    `${focus.tag} outline=${focus.style} ${focus.width}`);

  // reduced motion → no running animations (panel-in, glow-pulse, floats, sheet)
  const rmPage = await ctx390.newPage();
  await rmPage.emulateMedia({ reducedMotion: 'reduce' });
  await rmPage.goto(`${INDEX_URL}#mine`);
  await rmPage.evaluate(() => document.fonts.ready);
  const anim = await rmPage.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  ok('mine', 'C6 reduced motion: no running animations', anim === 0, `running=${anim}`);
  await rmPage.close();
}

// ── C3 at 320×568 (very narrow phone): overflow, targets, map geometry ──
await page.setViewportSize({ width: 320, height: 568 });
for (const route of ROUTES) {
  await page.goto(`${INDEX_URL}#${route}`);
  await page.evaluate(() => document.fonts.ready);
  await noOverflow(page, route, 320, 568);
  await targetsAtLeast44(page, route);

  // map nodes: no overlap, no clipping at the narrowest viewport
  if (route === 'map') {
    const geo = await page.evaluate(() => {
      const wrap = document.querySelector('.map-wrap').getBoundingClientRect();
      const nodes = Array.from(document.querySelectorAll('.node')).map((n) => ({
        id: n.getAttribute('data-node'),
        r: n.getBoundingClientRect(),
      }));
      const eps = 1;
      const clipped = nodes.filter(({ r }) =>
        r.top < wrap.top - eps || r.bottom > wrap.bottom + eps ||
        r.left < wrap.left - eps || r.right > wrap.right + eps).map((n) => n.id);
      const overlaps = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i].r; const b = nodes[j].r;
          if (a.left < b.right - eps && b.left < a.right - eps &&
              a.top < b.bottom - eps && b.top < a.bottom - eps) {
            overlaps.push(`${nodes[i].id}/${nodes[j].id}`);
          }
        }
      }
      return { clipped, overlaps };
    });
    ok('map', 'C3 nodes not clipped at 320px', geo.clipped.length === 0, geo.clipped.join(', '));
    ok('map', 'C3 nodes do not overlap at 320px', geo.overlaps.length === 0, geo.overlaps.join(', '));
  }
}

// guidance presence on depicted blocked states (FR-012/FR-013, US2 SA2–SA5)
const GUIDANCE = {
  mine: [/Earn/, /cr to unlock/],                       // locked Gold Shafts
  research: [/locked/, /needs/, /Gold Smelting/, /more credits/], // locked nodes + convert shortfall
  furnace: [/found in Gold Shafts/, /Gold Smelting research/, /Redstone Smelting research/], // shortfall + locked recipes
  equipment: [/Own Tungsten Pickaxe/, /Neutronium Forging/], // research-locked tiers not craftable
  shop: [/need/, /4\.8K/, /more/],                      // purchase shortfall
  inventory: [/Deeper shafts/, /better pickaxes/],      // undiscovered exclusives
  market: [/Cinnabar/, /Ruby/, /Redstone/],             // full roster incl. tier-5 exclusives (US2 SA1)
};
for (const [route, pats] of Object.entries(GUIDANCE)) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${INDEX_URL}#${route}`);
  const text = await renderedText(page);
  const missing = pats.filter((p) => !p.test(text));
  ok(route, 'C7 blocked-state guidance present', missing.length === 0, missing.map(String).join(', '));
}

// desktop 1280 intact (not the review target, FR-004): centered 480px column
await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(`${INDEX_URL}#map`);
await page.evaluate(() => document.fonts.ready);
await noOverflow(page, 'desktop', 1280, 900);
const desktop = await page.evaluate(() => {
  const app = document.getElementById('app');
  const strip = document.querySelector('.strip-status');
  const map = document.querySelector('section[data-route="map"]');
  return {
    appWidth: app ? app.getBoundingClientRect().width : 0,
    stripVisible: !!strip && strip.checkVisibility(),
    mapVisible: !!map && map.checkVisibility(),
  };
});
ok('desktop', 'C3 desktop intact at 1280 (480px column, strip + map)',
  Math.abs(desktop.appWidth - 480) <= 1 && desktop.stripVisible && desktop.mapVisible,
  `appWidth=${desktop.appWidth}`);

// ── logo.html walk ──────────────────────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await attachGuards(ctx, await ctx.newPage());
  const lp = ctx.pages()[0];
  await lp.goto(LOGO_URL);
  await lp.evaluate(() => document.fonts.ready);

  const structure = await lp.evaluate(() => ({
    svgs: document.querySelectorAll('.logo-box svg').length,
    cards: document.querySelectorAll('.logo-page .card').length,
    rec: Array.from(document.querySelectorAll('.sec-title')).filter((h) => h.textContent.trim() === 'Recommendation').length,
    backdrop: getComputedStyle(document.body).backgroundColor,
    font: getComputedStyle(document.body).fontFamily,
    scripts: document.querySelectorAll('script').length,
  }));
  ok('logo.html', 'C1/structure 24 inlined masters, 4 cards', structure.svgs === 24 && structure.cards === 4, JSON.stringify(structure).slice(0, 80));
  ok('logo.html', 'structure exactly one Recommendation', structure.rec === 1, `rec=${structure.rec}`);
  ok('logo.html', 'C4 backdrop rgb(10, 14, 24)', structure.backdrop === 'rgb(10, 14, 24)', structure.backdrop);
  ok('logo.html', 'C4 font IBM Plex Mono', structure.font.includes('IBM Plex Mono'), structure.font);
  ok('logo.html', 'C1 standalone: no scripts', structure.scripts === 0);

  await scanCopy('logo.html', await renderedText(lp));
  await noOverflow(lp, 'logo.html', 390, 844);
  await lp.setViewportSize({ width: 320, height: 568 });
  await noOverflow(lp, 'logo.html', 320, 568);
  await ctx.close();
}

// ── C1 runtime: requests + console ──────────────────────────────────────
ok('index.html', 'C1 zero non-file/data requests', externalRequests.length === 0, externalRequests.slice(0, 3).join(', '));
ok('index.html', 'zero console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | ').slice(0, 120));

await browser.close();

// ── per-route report ────────────────────────────────────────────────────
console.log('\n── per-route report ──');
const header = ['route', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'];
const rows = ROUTES.map((route) => {
  const cell = (c) => {
    const rs = results.filter((r) => r.route === route && r.check.startsWith(c));
    if (!rs.length) return '·';
    return rs.every((r) => r.pass) ? 'ok' : 'FAIL';
  };
  return [route, cell('C2'), cell('C3'), cell('C4'), cell('C5'), cell('C6'), cell('C7')];
});
const widths = header.map((_, i) => Math.max(header[i].length, ...rows.map((r) => String(r[i]).length)));
const line = (r) => r.map((v, i) => String(v).padEnd(widths[i])).join('  ');
console.log(line(header));
for (const r of rows) console.log(line(r));
const other = results.filter((r) => !ROUTES.includes(r.route));
if (other.length) {
  console.log('\n── cross-cutting ──');
  for (const r of other) console.log(`${r.pass ? 'ok  ' : 'FAIL'} [${r.route}] ${r.check}${r.detail ? ' — ' + r.detail : ''}`);
}

failures = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failures}/${results.length} checks passed`);
if (failures > 0) {
  console.log('RED LINES — fix in _shared/blocks/, rebuild, re-verify (T020):');
  for (const r of results.filter((x) => !x.pass)) console.log(`  [${r.route}] ${r.check}${r.detail ? ' — ' + r.detail : ''}`);
}
process.exit(failures === 0 ? 0 : 1);