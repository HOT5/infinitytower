#!/usr/bin/env node
/**
 * verify.mjs — mechanical contract walk (C1–C8, contracts/mock-page-contract.md)
 * for the committed 041 mock pages. Node ESM + the installed playwright
 * devDependency (zero new packages, research R7). Loads docs/mocks/041/
 * index.html + logo.html over file:// (no server), at phone viewports.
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

const ROUTES = ['mine', 'inventory', 'equipment', 'shop', 'market', 'furnace', 'research', 'settings', 'dialogs', 'admin'];
const GAMEPLAY = ROUTES.slice(0, 7);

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
    .filter((u) => !u.startsWith('data:') && u !== 'none');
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
      // checkVisibility, not offsetParent: the shell strips are position:fixed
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

const anchors = new Set(); // computed .sec-title colors sampled across the gameplay route walk (US3 SA4)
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
    const shell = document.getElementById('shell');
    const sheet = document.getElementById('settings-layer');
    const gear = document.getElementById('gear');
    const activeTab = Array.from(document.querySelectorAll('.tab')).find((t) => t.classList.contains('tab--active'));
    return {
      shown,
      shellVisible: !!shell && vis(shell),
      sheetVisible: !!sheet && vis(sheet),
      gearExpanded: gear ? gear.getAttribute('aria-expanded') : null,
      activeTab: activeTab ? activeTab.getAttribute('data-route') : null,
    };
  }, route);

  // settings shows the sheet over the last surface (deep-link defaults to mine)
  const expectSurface = route === 'settings' ? 'mine' : route;
  ok(route, 'C2 route section visible', state.shown.includes(expectSurface), `shown=[${state.shown}]`);
  ok(route, 'C2 other sections hidden', state.shown.length === 1 && state.shown[0] === expectSurface, `shown=[${state.shown}]`);
  ok(route, 'C2 shell intact', state.shellVisible);
  if (route === 'settings') {
    ok(route, 'C2 settings sheet visible + gear expanded', state.sheetVisible && state.gearExpanded === 'true');
  } else {
    ok(route, 'C2 settings sheet hidden', !state.sheetVisible);
  }
  const expectTab = GAMEPLAY.includes(route) ? route : 'mine';
  ok(route, 'C2 active tab synced', state.activeTab === expectTab, `active=${state.activeTab}`);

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

  // C7 copy gates + anchor sampling (US3 SA4): the section's bound --accent,
  // resolved from the token (market carries no .sec-title, so sample the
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

// unknown/empty hash → #mine (C2)
for (const hash of ['', '#nope']) {
  await page.goto(INDEX_URL + hash);
  await page.evaluate(() => document.fonts.ready);
  const shown = await page.evaluate(() => Array.from(document.querySelectorAll('section[data-route]'))
    .filter((s) => !s.hidden && s.offsetParent !== null).map((s) => s.getAttribute('data-route')));
  ok('unknown-hash', `C2 '${hash || '(empty)'}' resolves to #mine`, shown.length === 1 && shown[0] === 'mine', `shown=[${shown}]`);
}

// ── C2 click-only walk (from #mine) ─────────────────────────────────────
await page.goto(`${INDEX_URL}#mine`);
await page.evaluate(() => document.fonts.ready);
for (const route of GAMEPLAY) {
  await page.click(`.tab[data-route="${route}"]`);
  await page.waitForTimeout(40);
  const st = await page.evaluate(() => ({
    hash: location.hash,
    shown: Array.from(document.querySelectorAll('section[data-route]'))
      .filter((s) => !s.hidden && s.offsetParent !== null).map((s) => s.getAttribute('data-route')),
  }));
  ok('walk', `C2 tab click reaches #${route}`, st.hash === `#${route}` && st.shown.length === 1 && st.shown[0] === route,
    `hash=${st.hash} shown=[${st.shown}]`);
}

// gear → settings; entries → dialogs + admin; close → back
await page.click('#gear');
await page.waitForTimeout(40);
let st = await page.evaluate(() => ({
  hash: location.hash,
  sheetVisible: !document.getElementById('settings-layer').hidden,
}));
ok('walk', 'C2 gear reaches #settings', st.hash === '#settings' && st.sheetVisible, `hash=${st.hash}`);

await page.click('#settings-layer [data-open-dialog="export"]');
await page.waitForTimeout(40);
st = await page.evaluate(() => ({
  layerVisible: !document.getElementById('dialog-layer').hidden,
  exportVisible: !document.querySelector('[data-dialog-state="export"]').hidden,
}));
ok('walk', 'C2 settings entry opens export dialog', st.layerVisible && st.exportVisible, JSON.stringify(st));

// the dialog backdrop sits over the sheet: close the dialog first (click-only walk)
await page.click('#dialog-layer [data-dialog-state="export"] [data-dialog-action="dialog-close"]');
await page.waitForTimeout(40);
st = await page.evaluate(() => document.getElementById('dialog-layer').hidden);
ok('walk', 'C2 export dialog Close returns to the sheet', st === true);

await page.click('#settings-layer [data-nav="admin"]');
await page.waitForTimeout(40);
st = await page.evaluate(() => ({
  hash: location.hash,
  adminVisible: !document.querySelector('section[data-route="admin"]').hidden,
  sheetHidden: document.getElementById('settings-layer').hidden,
}));
ok('walk', 'C2 admin entry reaches #admin', st.hash === '#admin' && st.adminVisible && st.sheetHidden, JSON.stringify(st));

await page.goto(`${INDEX_URL}#settings`);
await page.reload(); // fresh load: lastSurface resets to mine (the sheet's backdrop surface)
await page.waitForTimeout(40);
await page.click('#settings-layer [data-close-settings]');
await page.waitForTimeout(40);
st = await page.evaluate(() => ({ hash: location.hash, sheetHidden: document.getElementById('settings-layer').hidden }));
ok('walk', 'C2 settings Close returns to surface', st.hash === '#mine' && st.sheetHidden, JSON.stringify(st));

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
  }));
  ok('mine', 'C5 one swing moves remainder + ring', after.remainder === '93' && after.offset > before.offset + 5,
    `remainder=${after.remainder} offset=${after.offset}`);
  ok('mine', 'C5 float mirrors yield vocabulary', after.floats.includes('+10 MAGNETITE'), after.floats.join(' | '));
  ok('mine', 'C5 XP ticks (69 → 79 / 976)', after.xp === '79 / 976', after.xp);
  ok('mine', 'C5 backpack ticks (213 → 223/400)', after.carried.startsWith('223/400'), after.carried);
  ok('mine', 'C5 vein channel decrements', after.magnetite === '68/110', after.magnetite);
  ok('mine', 'C5 wallet chip frozen (Note B)', after.credits === before.credits && after.credits === '1.2K', after.credits);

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
  }));
  ok('mine', 'C5 depleted state blocks hero + guidance', depleted.panelVisible && depleted.swingDisabled &&
    depleted.ariaLabel === 'Depleted' && /Vein depleted/.test(depleted.text) && /Resurvey/.test(depleted.text),
    `sum=${depleted.sum}`);

  await page.click('[data-resurvey]');
  await page.waitForTimeout(40);
  const reset = await page.evaluate(() => ({
    remainder: document.querySelector('[data-remainder]').textContent.trim(),
    panelHidden: document.querySelector('[data-depleted-panel]').hidden,
    swingEnabled: !document.querySelector('[data-swing]').disabled,
  }));
  ok('mine', 'C5 Resurvey resets the sim vein', reset.remainder === '103' && reset.panelHidden && reset.swingEnabled,
    JSON.stringify(reset));
}

// ── C6 interaction + a11y floor ─────────────────────────────────────────
await page.goto(`${INDEX_URL}#mine`);
await page.evaluate(() => document.fonts.ready);
{
  await page.click('.row--detail');
  await page.waitForTimeout(40);
  let pop = await page.evaluate(() => ({
    visible: !document.getElementById('popover').hidden,
    text: document.getElementById('popover').textContent,
    expanded: document.querySelector('.row--detail').getAttribute('aria-expanded'),
  }));
  ok('mine', 'C6 popover opens on tap', pop.visible && /Magnetite/.test(pop.text) && pop.expanded === 'true', pop.text.slice(0, 40));

  // popover close button is itself a ≥44px target
  await targetsAtLeast44(page, 'popover-open');

  await page.click('.popover-close');
  await page.waitForTimeout(40);
  pop = await page.evaluate(() => document.getElementById('popover').hidden);
  ok('mine', 'C6 popover closes on ✕', pop);

  await page.click('.row--detail');
  await page.waitForTimeout(40);
  await page.click('.sec-title'); // tap-outside closes (FR-011)
  await page.waitForTimeout(40);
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

  // reduced motion → no running animations
  const rmPage = await ctx390.newPage();
  await rmPage.emulateMedia({ reducedMotion: 'reduce' });
  await rmPage.goto(`${INDEX_URL}#mine`);
  await rmPage.evaluate(() => document.fonts.ready);
  const anim = await rmPage.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  ok('mine', 'C6 reduced motion: no running animations', anim === 0, `running=${anim}`);
  await rmPage.close();
}

// ── C3 at 320×568 (very narrow phone) + C7 guidance presence ────────────
await page.setViewportSize({ width: 320, height: 568 });
for (const route of ROUTES) {
  await page.goto(`${INDEX_URL}#${route}`);
  await page.evaluate(() => document.fonts.ready);
  await noOverflow(page, route, 320, 568);
  await targetsAtLeast44(page, route);
}

// guidance presence on depicted blocked states (FR-012, US2 SA2–SA5)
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

// desktop 1280 intact (not the review target, FR-004)
await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(`${INDEX_URL}#mine`);
await page.evaluate(() => document.fonts.ready);
await noOverflow(page, 'desktop', 1280, 900);
const shellIntact = await page.evaluate(() => {
  const s = document.getElementById('shell');
  return !!s && s.offsetParent !== null && document.querySelectorAll('.tab').length === 7;
});
ok('desktop', 'C3 shell intact at 1280', shellIntact);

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
  console.log('RED LINES — fix in _shared/blocks/, rebuild, re-verify (T024):');
  for (const r of results.filter((x) => !x.pass)) console.log(`  [${r.route}] ${r.check}${r.detail ? ' — ' + r.detail : ''}`);
}
process.exit(failures === 0 ? 0 : 1);