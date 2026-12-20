#!/usr/bin/env node
/**
 * 039 mock-set walk — standalone Playwright validation.
 *
 * Run from the repo root:  node docs/mocks/039/walk.mjs
 *
 * NOT a vitest test and NOT wired into CI (owner rule: repo tests run in CI
 * only). This is the spec-mandated artifact walk (FR-012 / SC-002 / SC-003 /
 * SC-004 / SC-006) — the one Playwright exception to the no-local-tests rule.
 *
 * Asserts contracts/hash-navigation.md "Walk assertions" 1–8 and reports the
 * WalkReport shape from data-model.md §6 per hash:
 *   { hash, surfaceName, sectionVisible, chromeVisible, noHScroll360,
 *     tapTargetsOk, consoleClean, offlineClean, combatClean }
 * plus a signature-elements check per surface. Exits non-zero on any failure.
 */
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.join(HERE, 'index.html');
const BASE = pathToFileURL(INDEX).href;
const SETTLE = 160; // ms — hashchange is async; let the router settle after each nav

const OVERLAYS = new Set(['settings', 'dialog-reset', 'dialog-export', 'dialog-import', 'admin']);

// The 12 hashes: 7 game surfaces + 5 overlay layers (contracts/hash-navigation.md).
const HASHES = [
  { hash: 'mine',          name: 'Mine' },
  { hash: 'inventory',     name: 'Inventory' },
  { hash: 'equipment',     name: 'Equipment' },
  { hash: 'shop',          name: 'Shop' },
  { hash: 'market',        name: 'Market' },
  { hash: 'furnace',       name: 'Furnace' },
  { hash: 'research',      name: 'Research' },
  { hash: 'settings',      name: 'Settings' },
  { hash: 'dialog-reset',  name: 'Dialog · reset' },
  { hash: 'dialog-export', name: 'Dialog · export' },
  { hash: 'dialog-import', name: 'Dialog · import' },
  { hash: 'admin',         name: 'Admin' },
];

// ---------------------------------------------------------------------------
// In-page inspection. Everything the browser needs is defined inside the
// evaluated function (no Node-scope closure). One call per hash returns the
// desktop-state report: section/chrome visibility, signature elements, combat.
// ---------------------------------------------------------------------------
function inspectInPage(hash) {
  const overlay = ['settings', 'dialog-reset', 'dialog-export', 'dialog-import', 'admin'].includes(hash);
  const sel = overlay ? `[data-overlay="${hash}"]` : `[data-surface="${hash}"]`;
  const target = document.querySelector(sel);
  const rendered = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
  };
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => [...root.querySelectorAll(s)];
  const visCount = (s, root = document) => qa(s, root).filter(rendered).length;
  const rowHasText = (rootSel, text) => {
    const root = q(rootSel);
    if (!root) return false;
    return qa('.row', root).some((r) => rendered(r) && r.textContent.includes(text));
  };
  const textIn = (sel2) => { const el = q(sel2); return el ? el.textContent : ''; };
  const cardByEyebrow = (rootSel, label) => {
    const root = q(rootSel);
    if (!root) return null;
    return qa('.card', root).find((c) => {
      const e = c.querySelector('.eyebrow');
      return e && e.textContent.trim().startsWith(label);
    });
  };

  const sectionVisible = !!(target && target.classList.contains('is-active') && rendered(target));
  const chromeVisible = rendered(q('.strip')) && rendered(q('.nav'));
  // FR-017 combat gate over rendered text (body.innerText excludes display:none).
  const combatClean = !/\b(enem(y|ies)|\bHP\b|attack|defen[cs]e|fight\w*|combat)\b/i
    .test(document.body.innerText);

  const sec = `[data-surface="${hash}"]`;
  let sigOk = false;
  let sigNote = '';
  switch (hash) {
    case 'mine': {
      const shafts = visCount('[data-shaft]', q(sec)); // 2 unlocked buttons + 1 locked div
      sigOk = rendered(q('#swingBtn')) && rendered(q('#ringSvg')) && rendered(q('#veinReadout')) && shafts >= 3;
      sigNote = `swing + ring + vein readout · ${shafts} shaft rows`;
      break;
    }
    case 'inventory': {
      const bp = rowHasText(sec, '385/400');
      const oresCard = cardByEyebrow(sec, 'Ores');
      const oreRows = oresCard ? visCount('.row', oresCard) : 0;
      sigOk = bp && oreRows >= 4;
      sigNote = `backpack 385/400 · ${oreRows} ore rows`;
      break;
    }
    case 'equipment': {
      const subs = qa('[role="tablist"] button[data-subtab]', q(sec)).map((b) => b.dataset.subtab);
      const dur = rowHasText(sec, '272/400');
      sigOk = ['tools', 'materials', 'automation'].every((s) => subs.includes(s)) && dur;
      sigNote = `subtabs ${subs.join('/')} · durability row`;
      break;
    }
    case 'shop': {
      const minersCard = cardByEyebrow(sec, 'Auto-miners');
      const minerRows = minersCard ? visCount('.row', minersCard) : 0;
      const chips = visCount('.chip', q(sec));
      sigOk = minerRows >= 4 && chips >= 1;
      sigNote = `${minerRows} miner rows · ${chips} cost chips`;
      break;
    }
    case 'market': {
      const subs = qa('[role="tablist"] button[data-subtab]', q(sec)).map((b) => b.dataset.subtab);
      const pricesCard = cardByEyebrow(sec, 'Ore prices');
      const priceRows = pricesCard ? visCount('.row', pricesCard) : 0;
      const sellAll = rowHasText(sec, 'Sell all ore');
      sigOk = ['prices', 'bars'].every((s) => subs.includes(s)) && priceRows >= 4 && sellAll;
      sigNote = `subtabs ${subs.join('/')} · ${priceRows} price rows · sell-all`;
      break;
    }
    case 'furnace': {
      const subs = qa('[role="tablist"] button[data-subtab]', q(sec)).map((b) => b.dataset.subtab);
      const bars = visCount('.bar', q('[data-subpanel="queue"]', q(sec)));
      sigOk = ['recipes', 'queue', 'rungs'].every((s) => subs.includes(s)) && bars >= 1;
      sigNote = `subtabs ${subs.join('/')} · ${bars} progress bars (Queue)`;
      break;
    }
    case 'research': {
      const nodesCard = cardByEyebrow(sec, 'Nodes');
      const nodeRows = nodesCard ? visCount('.row', nodesCard) : 0;
      const rp = q('[data-chip="rp"] .v');
      sigOk = nodeRows === 5 && rendered(rp);
      sigNote = `${nodeRows} node rows · RP chip "${rp ? rp.textContent.trim() : '—'}"`;
      break;
    }
    case 'settings': {
      const o = '[data-overlay="settings"]';
      const ui = rowHasText(o, 'UI size');
      const cloud = rowHasText(o, 'Cloud save');
      const rows = ['dialog-export', 'dialog-import', 'dialog-reset', 'admin']
        .every((h) => !!q(`${o} a.row--tap[href="#${h}"]`));
      sigOk = ui && cloud && rows;
      sigNote = 'UI size · cloud save · export/import/reset · admin entry';
      break;
    }
    case 'dialog-reset': {
      const o = '[data-overlay="dialog-reset"]';
      const copy = rendered(q(`${o} .dialog-copy`));
      const btns = visCount('.dialog-actions button', q(o));
      const honest = textIn(o).includes('Preview only');
      sigOk = copy && btns >= 2 && honest;
      sigNote = 'confirm copy · Cancel + Reset · preview-honesty line';
      break;
    }
    case 'dialog-export': {
      const o = '[data-overlay="dialog-export"]';
      const ta = rendered(q(`${o} #exportJson`));
      const copyBtn = rendered(q(`${o} #copySaveBtn`));
      sigOk = ta && copyBtn;
      sigNote = 'read-only JSON textarea · Copy button';
      break;
    }
    case 'dialog-import': {
      const o = '[data-overlay="dialog-import"]';
      const ta = rendered(q(`${o} textarea`));
      const imp = rendered(q(`${o} .btn--primary`));
      sigOk = ta && imp;
      sigNote = 'paste textarea · Import button';
      break;
    }
    case 'admin': {
      const o = '[data-overlay="admin"]';
      const banner = textIn(o).includes('Developer preview');
      const grantRows = qa(`${o} .row`).filter((r) => r.querySelector('.btn[data-toast]') && rendered(r)).length;
      sigOk = banner && grantRows >= 3;
      sigNote = `developer banner · ${grantRows} grant rows`;
      break;
    }
  }

  return { sectionVisible, chromeVisible, combatClean, sigOk, sigNote };
}

// 360×800 geometry: no horizontal scroll + every visible interactive target ≥ 44×44.
function geoInPage() {
  const de = document.documentElement;
  const noHScroll = de.scrollWidth <= de.clientWidth && document.body.scrollWidth <= de.clientWidth;
  const bad = [];
  for (const el of document.querySelectorAll('button, a, [role="button"], .tap')) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width === 0 || r.height === 0 || cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (r.width < 44 || r.height < 44) {
      const cls = (el.className || '').toString().trim().split(/\s+/)[0] || el.tagName.toLowerCase();
      bad.push(`${cls} ${Math.round(r.width)}×${Math.round(r.height)} "${(el.textContent || '').trim().slice(0, 18)}"`);
    }
  }
  return {
    noHScroll,
    tapTargetsOk: bad.length === 0,
    scrollW: de.scrollWidth,
    clientW: de.clientWidth,
    bad: bad.slice(0, 8),
  };
}

// ---------------------------------------------------------------------------
const consoleErrors = [];
const pageErrors = [];
const netRequests = [];

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('request', (req) => {
    const url = req.url();
    // SC-003: zero NETWORK requests. file:// (the doc), data: (inlined fonts)
    // and blob: are local — only http(s)/ws/etc. count as a violation.
    if (!/^(file|data|blob):/.test(url)) netRequests.push(url);
  });

  const rows = [];
  let failures = 0;

  for (const { hash, name } of HASHES) {
    consoleErrors.length = 0;
    pageErrors.length = 0;
    netRequests.length = 0;

    // Desktop pass — visibility, signature, combat, console, offline.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(BASE);
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForTimeout(SETTLE);

    // Furnace progress bars live in the hidden Queue subtab — open it first.
    if (hash === 'furnace') {
      await page.click('[data-surface="furnace"] [data-subtab="queue"]');
      await page.waitForTimeout(SETTLE);
    }

    const desk = await page.evaluate(inspectInPage, hash);

    // Phone geometry pass — 360×800.
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(SETTLE);
    const geo = await page.evaluate(geoInPage);

    const consoleClean = consoleErrors.length === 0 && pageErrors.length === 0;
    const offlineClean = netRequests.length === 0;
    const pass = desk.sectionVisible && desk.chromeVisible && geo.noHScroll &&
      geo.tapTargetsOk && consoleClean && offlineClean && desk.combatClean && desk.sigOk;
    if (!pass) failures++;

    rows.push({
      hash, name,
      sectionVisible: desk.sectionVisible,
      chromeVisible: desk.chromeVisible,
      noHScroll360: geo.noHScroll,
      tapTargetsOk: geo.tapTargetsOk,
      consoleClean,
      offlineClean,
      combatClean: desk.combatClean,
      sigOk: desk.sigOk,
      sigNote: desk.sigNote,
      pass,
      detail: { geo, consoleErrors: [...consoleErrors], pageErrors: [...pageErrors], netRequests: [...netRequests] },
    });
  }

  // --- SC-006 color/type audit (once) -------------------------------------
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE);
  await page.waitForTimeout(SETTLE);
  const typeAudit = await page.evaluate(() => {
    const cs = getComputedStyle(document.body);
    return { bg: cs.backgroundColor, font: cs.fontFamily };
  });
  const src = fs.readFileSync(INDEX, 'utf8');
  const mandatedHexes = ['#0a0e18', '#58c4dd', '#9d7bd8'].filter((h) => src.includes(h));
  const bgOk = typeAudit.bg === 'rgb(10, 14, 24)';
  const fontOk = /(^|,\s*)"?IBM Plex Mono"?/.test(typeAudit.font) && typeAudit.font.trim().startsWith('"IBM Plex Mono"');
  const hexOk = mandatedHexes.length === 3;

  // --- Depth-2 spot-check (contract walk assertion 8) ---------------------
  await page.goto(BASE);
  await page.waitForTimeout(SETTLE);
  await page.click('[data-gear]');
  await page.waitForTimeout(SETTLE);
  const gearOk = await page.evaluate(() =>
    location.hash === '#settings' &&
    !!document.querySelector('[data-overlay="settings"].is-active'));
  await page.click('[data-overlay="settings"] a.row--tap[href="#dialog-reset"]');
  await page.waitForTimeout(SETTLE);
  const resetOk = await page.evaluate(() =>
    location.hash === '#dialog-reset' &&
    !!document.querySelector('[data-overlay="dialog-reset"].is-active'));

  await browser.close();

  // --- Report -------------------------------------------------------------
  const Y = (b) => (b ? '✓' : '✗');
  console.log('\n039 mock walk — 12 hashes (file://' + path.basename(INDEX) + ')\n');
  console.log('hash           surface         sec  chrm scr  tap  con  off  cmb  sig  result');
  console.log('─'.repeat(78));
  for (const r of rows) {
    console.log(
      `${r.hash.padEnd(14)} ${r.name.padEnd(15)} ` +
      `${Y(r.sectionVisible)}    ${Y(r.chromeVisible)}   ${Y(r.noHScroll360)}    ${Y(r.tapTargetsOk)}   ` +
      `${Y(r.consoleClean)}   ${Y(r.offlineClean)}   ${Y(r.combatClean)}   ${Y(r.sigOk)}   ${r.pass ? 'PASS' : 'FAIL'}`
    );
    if (!r.pass) {
      const d = r.detail;
      if (!r.noHScroll360) console.log(`    └ h-scroll: scrollW=${d.geo.scrollW} clientW=${d.geo.clientW}`);
      if (!r.tapTargetsOk) console.log(`    └ small targets: ${d.geo.bad.join('; ')}`);
      if (!r.consoleClean) console.log(`    └ console: ${[...d.consoleErrors, ...d.pageErrors].join(' | ')}`);
      if (!r.offlineClean) console.log(`    └ network: ${d.netRequests.join(', ')}`);
      if (!r.combatClean) console.log('    └ combat regex matched rendered text');
      if (!r.sigOk) console.log(`    └ signature: ${r.sigNote}`);
    } else {
      console.log(`    └ ${r.sigNote}`);
    }
  }

  console.log('─'.repeat(78));
  console.log('SC-006 color/type audit:');
  console.log(`  body background ${typeAudit.bg} = rgb(10, 14, 24) .... ${Y(bgOk)}`);
  console.log(`  body font-family "${typeAudit.font}"`);
  console.log(`  starts with IBM Plex Mono ................ ${Y(fontOk)}`);
  console.log(`  mandated hexes present (${mandatedHexes.join(' ')}) ... ${Y(hexOk)}`);
  console.log('Depth-2 spot-check:');
  console.log(`  gear → #settings .......................... ${Y(gearOk)}`);
  console.log(`  reset row → #dialog-reset ................. ${Y(resetOk)}`);

  const auditOk = bgOk && fontOk && hexOk && gearOk && resetOk;
  const allPass = failures === 0 && auditOk;

  console.log('─'.repeat(78));
  if (allPass) {
    console.log(`ALL PASS — 12/12 hashes, audit green (exit 0)\n`);
    process.exit(0);
  } else {
    console.log(`FAIL — ${failures} hash(es) failed, audit ${auditOk ? 'green' : 'RED'} (exit 1)\n`);
    process.exit(1);
  }
}

main().catch((e) => { console.error('walk crashed:', e); process.exit(1); });