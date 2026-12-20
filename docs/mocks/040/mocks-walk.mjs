/* ============================================================================
   mocks-walk.mjs — Playwright validation walk for the feature 040 v2 mocks.
   Run: node docs/mocks/040/mocks-walk.mjs   (after node docs/mocks/040/build.mjs)
   Opens the two deliverables (index.html canvas + logo.html) from file:// at
   390x844 and asserts contract §6: layout/self-containment, header hooks,
   paradigm audit (SC-009), anchor walk, free-scroll walk, per-section content
   strings, dialog walk, micro-sim walk, logo sheet, and the unslop scan.
   Zero screenshots (owner policy).
   Exit 0 = all pass; any failure prints "[assertion-id] message".
   ============================================================================ */
import { chromium } from "playwright";
import { pathToFileURL, fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const DIR = dirname(fileURLToPath(import.meta.url));
const urlFor = (name) => pathToFileURL(join(DIR, name)).href;
const VIEWPORT = { width: 390, height: 844 };

const CHIPS = ["mine", "haul", "tools", "furnace", "research", "settings"];
const SECTIONS = ["mine", "haul", "tools", "furnace", "research", "settings", "admin"];
const BANNED = [
  "delve", "enhance", "foster", "landscape", "pivotal", "showcase",
  "testament", "underscore", "vibrant", "welcome to"
];

/* contract §6 per-section content strings (exact game terms, SC-007) */
const CONTENT = {
  mine: ["Chalcopyrite", "Pyrite", "Surface Shafts", "Iron Shafts", "Gold Shafts", "Earn 2500 cr", "Resurvey"],
  haul: ["Copper", "Iron", "Coal", "@ 1.6", "@ 2.4", "@ 0.8", "Copper Bar", "@ 30", "95 / 100", "Backpack Capacity"],
  tools: ["Iron Pickaxe", "Steel Pickaxe", "41 / 40", "30 / 25", "Crawler Drone", "Mining Bot", "500", "Requires Mining Bot"],
  furnace: ["Basic Furnace", "23s", "Copper Bar", "Requires Gold Smelting", "Requires Redstone Smelting", "500"],
  research: ["Efficient Mining", "Gold Smelting", "Deep Drilling", "Redstone Smelting", "Neutronium Forging", "10,000", "Researched", "Available", "Locked"],
  settings: ["Display", "Save", "Danger", "Dev"],
  admin: ["Currency", "Ores", "Equipment", "Backpack", "Robots", "Shafts"]
};

const failures = [];
function fail(id, message) {
  failures.push(`[${id}] ${message}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT });
let requests = [];
page.on("request", (req) => requests.push(req.url()));

async function load(name) {
  requests.length = 0;
  await page.goto(urlFor(name), { waitUntil: "load" });
  await page.waitForTimeout(100);
}

/* visible text only: drop scripts/styles/comments from the textContent */
async function textOf(selector) {
  return page.evaluate((sel) => {
    const root = sel ? document.querySelector(sel) : document.body;
    const clone = root.cloneNode(true);
    clone.querySelectorAll("script, style").forEach((el) => el.remove());
    return clone.textContent;
  }, selector);
}

/* ---- group 1: layout / self-containment (both deliverables) --------------- */
async function checkLayout(name) {
  const geo = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    bg: getComputedStyle(document.body).backgroundColor
  }));
  if (geo.scrollW > geo.innerW) fail("SC-003", `${name}: horizontal scroll ${geo.scrollW} > ${geo.innerW}`);
  if (geo.bg !== "rgb(10, 14, 24)") fail("SC-006", `${name}: body background ${geo.bg}`);

  const subs = await page.evaluate(() => {
    const sel = 'link[href], script[src], img[src], iframe[src], video[src], audio[src], source[src], embed[src], object[data]';
    const bad = [];
    document.querySelectorAll(sel).forEach((el) => {
      const ref = el.getAttribute("href") || el.getAttribute("src") || el.getAttribute("data") || "";
      if (ref && !ref.startsWith("data:") && !ref.startsWith("#")) bad.push(el.tagName.toLowerCase() + " " + ref);
    });
    return bad;
  });
  if (subs.length) fail("SC-002", `${name}: relative subresource refs: ${subs.join(", ")}`);

  const http = requests.filter((u) => /^https?:/i.test(u));
  if (http.length) fail("SC-002", `${name}: http(s) requests: ${http.join(", ")}`);

  const small = await page.evaluate(() => {
    const sel = 'a, button, input, textarea, select, [role="tab"], [role="button"]';
    const out = [];
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return; /* hidden, not tappable */
      const min = Math.min(r.width, r.height);
      if (min < 44) {
        const cls = String(el.className || "").split(" ")[0] || el.tagName.toLowerCase();
        out.push(`${el.tagName.toLowerCase()}.${cls} ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    });
    return out;
  });
  if (small.length) fail("SC-003", `${name}: tap targets < 44px: ${small.join(", ")}`);
}

/* ---- group 10: unslop copy audit ------------------------------------------ */
async function checkUnslop(name) {
  const text = await textOf(null);
  const lower = text.toLowerCase();
  for (const word of BANNED) {
    if (lower.includes(word)) fail("unslop", `${name}: banned filler "${word}" found`);
  }
  if (text.includes("!")) fail("unslop", `${name}: exclamation mark in UI copy`);
}

/* ---- settle helper: wait until smooth scrolling stops --------------------- */
async function settleScroll() {
  let prev = -1;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(50);
    const y = await page.evaluate(() => window.scrollY);
    if (y === prev) return;
    prev = y;
  }
}

/* ---- main canvas ---------------------------------------------------------- */
await load("index.html");
await checkLayout("index.html");

/* group 2: header hooks */
const header = await page.evaluate(() => ({
  brand: !!document.querySelector('[data-shell="brand"]'),
  credits: !!document.querySelector('[data-shell="credits"]'),
  rp: !!document.querySelector('[data-shell="rp"]'),
  backpack: !!document.querySelector('[data-shell="backpack"]'),
  chips: [...document.querySelectorAll("[data-chip]")].map((c) => c.getAttribute("data-chip")),
  gear: !!document.querySelector('[data-shell="settings-gear"]')
}));
if (!header.brand) fail("header", "missing [data-shell=brand]");
if (!header.credits) fail("header", "missing [data-shell=credits]");
if (!header.rp) fail("header", "missing [data-shell=rp]");
if (!header.backpack) fail("header", "missing [data-shell=backpack]");
if (header.chips.join() !== CHIPS.join()) fail("header", `chip order ${header.chips.join()} !== ${CHIPS.join()}`);
if (header.gear) fail("header", "[data-shell=settings-gear] present (v1 leftover)");

/* group 3: paradigm audit (SC-009, FR-017) */
const paradigm = await page.evaluate(() => ({
  tabMarkup: document.querySelectorAll(
    '[role="tab"], [role="tablist"], [role="tabpanel"], [data-tab], [data-inner-tab], [data-panel], .tabbar'
  ).length,
  order: [...document.querySelectorAll("[data-section]")].map((s) => s.id).join(),
  hoverRules: [...document.querySelectorAll("style")].flatMap((st) =>
    (st.textContent.match(/:hover[^{]*\{[^}]*\}/g) || [])
      .filter((rule) => /display\s*:|visibility\s*:|opacity\s*:/.test(rule))
  )
}));
if (paradigm.tabMarkup !== 0) fail("SC-009", `${paradigm.tabMarkup} inner-tab structures present`);
if (paradigm.order !== SECTIONS.join()) fail("FR-017", `section order "${paradigm.order}"`);
if (paradigm.hoverRules.length) fail("SC-009", `hover-gated visibility rules: ${paradigm.hoverRules.join(" | ")}`);

/* group 4: anchor walk — hash, landing below header, clicked chip active */
for (const id of CHIPS) {
  await page.click(`[data-chip="${id}"]`);
  await settleScroll();
  const r = await page.evaluate((s) => {
    const sec = document.getElementById(s).getBoundingClientRect();
    const hb = document.querySelector(".canvas-header").getBoundingClientRect().bottom;
    return {
      hash: location.hash,
      top: sec.top,
      hb,
      active: [...document.querySelectorAll("[data-chip].is-active")].map((c) => c.dataset.chip)
    };
  }, id);
  if (r.hash !== `#${id}`) fail("anchor", `chip ${id}: hash "${r.hash}"`);
  if (r.top < r.hb - 1) fail("anchor", `chip ${id}: section top ${r.top.toFixed(1)} above header bottom ${r.hb}`);
  if (r.active.join() !== id) fail("anchor", `chip ${id}: active [${r.active.join()}]`);
}
console.log("checked index.html: layout, header, paradigm, anchors");

/* group 5: free-scroll walk — sections appear in order, header stays pinned */
await page.evaluate(() => window.scrollTo(0, 0));
await settleScroll();
const seen = await page.evaluate(async () => {
  const ids = [...document.querySelectorAll("[data-section]")].map((s) => s.id);
  const firstSeen = [];
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const headerTop = [];
  for (let y = 0; y <= max; y += 300) {
    window.scrollTo({ top: y, behavior: "instant" }); /* bypass CSS smooth scroll */
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    headerTop.push(Math.round(document.querySelector(".canvas-header").getBoundingClientRect().top));
    document.querySelectorAll("[data-section]").forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0 && !firstSeen.includes(s.id)) firstSeen.push(s.id);
    });
  }
  return { ids, firstSeen, headerTop: [...new Set(headerTop)] };
});
if (seen.firstSeen.join() !== SECTIONS.join()) fail("scroll", `section visibility order "${seen.firstSeen.join()}"`);
if (seen.headerTop.some((t) => t !== 0)) fail("scroll", `header not pinned at viewport top: tops ${seen.headerTop.join()}`);

/* group 6: per-section content strings */
for (const id of SECTIONS) {
  const text = await textOf(`#${id}`);
  for (const s of CONTENT[id]) {
    if (!text.includes(s)) fail("content", `#${id}: missing string "${s}"`);
  }
}
const mineExtra = await page.evaluate(() => {
  const btn = document.querySelector('[data-action="mine"]');
  const stats = [...document.querySelectorAll(".progress-strip .stat b")].map((e) => e.textContent.trim());
  return {
    mineBtn: !!btn && /MINE/.test(btn.textContent),
    ring: !!document.querySelector(".ring-fill"),
    level: stats[0]
  };
});
if (!mineExtra.mineBtn) fail("content", "#mine: MINE button missing");
if (!mineExtra.ring) fail("content", "#mine: ring-gauge element missing");
if (mineExtra.level !== "2") fail("content", `#mine: mining level "${mineExtra.level}" !== "2"`);
const haulDetail = await page.evaluate(() => document.querySelectorAll("#haul details").length);
if (haulDetail < 1) fail("content", "#haul: no <details> disclosure");
await page.click('[data-chip="haul"]');
await settleScroll();
const det = page.locator("#haul details").first();
await det.locator("summary").click();
await page.waitForTimeout(120);
if (!(await det.evaluate((d) => d.open))) fail("content", "#haul: <details> does not open on summary click");
const dangerClass = await page.evaluate(() => !!document.querySelector("#settings .danger-zone .row.danger"));
if (!dangerClass) fail("content", "#settings: danger item missing danger class");
const devBadge = await page.evaluate(() => document.querySelector("#admin .tag.dev")?.textContent || "");
if (!devBadge.includes("dev")) fail("content", "#admin: dev badge missing");
console.log("checked index.html: free-scroll, content strings");

/* group 7: dialog walk */
for (const name of ["export", "import", "reset"]) {
  await page.click(`[data-dialog-open="${name}"]`);
  await page.waitForTimeout(100);
  const state = await page.evaluate((n) => {
    const dlg = document.getElementById("dlg-" + n);
    return { open: dlg.open, text: dlg.textContent, hasCode: !!dlg.querySelector(".save-code"), hasError: !!dlg.querySelector(".error-text") };
  }, name);
  if (!state.open) fail("dialogs", `dlg-${name}: not open after row click`);
  if (name === "reset" && !state.text.includes("This erases all progress. There is no undo.")) {
    fail("dialogs", "reset: consequence copy missing");
  }
  if (name === "export" && !state.hasCode) fail("dialogs", "export: save code block missing");
  if (name === "import" && !state.hasError) fail("dialogs", "import: error state missing");
  await page.click(`#dlg-${name} [data-dialog-close]`);
  await page.waitForTimeout(100);
  const closed = await page.evaluate((n) => !document.getElementById("dlg-" + n).open, name);
  if (!closed) fail("dialogs", `dlg-${name}: still open after close click`);
}

/* group 8: micro-sim walk — deterministic mine sequence */
await page.click('[data-chip="mine"]');
await settleScroll();
const simBefore = await page.evaluate(() => ({
  offset: document.querySelector(".ring-fill").getAttribute("stroke-dashoffset"),
  channel: document.querySelector('[data-vein-channel="chalcopyrite"]').textContent,
  pack: document.querySelector('[data-shell="backpack"]').textContent
}));
await page.click('[data-action="mine"]');
await page.waitForTimeout(120);
const simAfter = await page.evaluate(() => ({
  pops: document.querySelectorAll("[data-pops] .pop").length,
  offset: document.querySelector(".ring-fill").getAttribute("stroke-dashoffset"),
  channel: document.querySelector('[data-vein-channel="chalcopyrite"]').textContent,
  pack: document.querySelector('[data-shell="backpack"]').textContent
}));
if (simAfter.pops < 1) fail("micro-sim", "no ore pop in [data-pops] after MINE click");
if (simAfter.offset === simBefore.offset) fail("micro-sim", `ring dashoffset unchanged (${simBefore.offset})`);
if (simAfter.channel === simBefore.channel) fail("micro-sim", `vein channel unchanged (${simBefore.channel})`);
if (simAfter.pack === simBefore.pack) fail("micro-sim", `backpack unchanged (${simBefore.pack})`);
console.log("checked index.html: dialogs, micro-sim");

await checkUnslop("index.html");

/* ---- logo.html (unchanged sheet, R17) ------------------------------------- */
await load("logo.html");
await checkLayout("logo.html");
const logo = await page.evaluate(() => ({
  concepts: document.querySelectorAll(".concept").length,
  marks: document.querySelectorAll(".concept-mark svg").length,
  badge: (document.querySelector(".concept-badge") || {}).textContent || "",
  has64: !!document.querySelector(".s64"),
  has32: !!document.querySelector(".s32"),
  has16: !!document.querySelector(".s16")
}));
if (logo.concepts !== 3) fail("logo", `expected 3 concepts, got ${logo.concepts}`);
if (logo.marks !== 3) fail("logo", `expected 3 concept marks, got ${logo.marks}`);
if (!/recommended/i.test(logo.badge)) fail("logo", "recommendation badge missing");
if (!logo.has64 || !logo.has32 || !logo.has16) fail("logo", "size ladder 64/32/16 incomplete");
await checkUnslop("logo.html");
console.log("checked logo.html: layout, concepts, size ladder, badge");

await browser.close();

/* ---- report ---------------------------------------------------------------- */
if (failures.length) {
  console.error(`\n${failures.length} failure(s):`);
  for (const f of failures) console.error("  " + f);
  process.exit(1);
}
console.log("\nALL PASS — one-scroll canvas + logo sheet, contract §6 groups 1-10, 0 failures, 0 screenshots.");