/* ============================================================================
   mocks-walk.mjs — Playwright validation walk for the feature 040 mock pages.
   Run: node docs/mocks/040/mocks-walk.mjs   (from the repo root)
   Opens each page from file:// at 390x844 and asserts contract §6:
   no horizontal scroll, zero http(s) requests, zero relative subresource
   refs, shell hooks, >=44px tap targets, body backdrop, navigation, per-page
   content strings, logo sheet, and the unslop banned-filler scan.
   Exit 0 = all pass; any failure prints "page [assertion-id] message".
   ============================================================================ */
import { chromium } from "playwright";
import { pathToFileURL, fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const DIR = dirname(fileURLToPath(import.meta.url));
const urlFor = (name) => pathToFileURL(join(DIR, name)).href;

const VIEWPORT = { width: 390, height: 844 };
const NAV_PAGES = [
  "index.html", "haul.html", "tools.html", "furnace.html",
  "research.html", "settings.html", "dialogs.html", "admin.html"
];
const PAGE_FOR_FILE = {
  "index.html": "mine", "haul.html": "haul", "tools.html": "tools",
  "furnace.html": "furnace", "research.html": "research", "settings.html": "settings",
  "dialogs.html": "dialogs", "admin.html": "admin"
};
const TABS = [
  ["mine", "index.html"], ["haul", "haul.html"], ["tools", "tools.html"],
  ["furnace", "furnace.html"], ["research", "research.html"]
];
const TAB_IDS = TABS.map((t) => t[0]);
const BANNED = [
  "delve", "enhance", "foster", "landscape", "pivotal", "showcase",
  "testament", "underscore", "vibrant", "welcome to"
];

/* content strings asserted per page (contract §6) */
const CONTENT = {
  "index.html": ["MINE", "Chalcopyrite", "Pyrite", "Surface Shafts", "Iron Shafts", "Gold Shafts", "Earn 2500 cr", "Resurvey"],
  "haul.html": ["Copper", "Iron", "Coal", "@ 1.6", "@ 2.4", "@ 0.8", "Copper Bar", "@ 30", "95 / 100", "Backpack Capacity"],
  "tools.html": ["Iron Pickaxe", "Steel Pickaxe", "41 / 40", "30 / 25", "Crawler Drone", "Mining Bot", "500", "Requires Mining Bot"],
  "furnace.html": ["Basic Furnace", "23s", "Copper Bar", "Requires Gold Smelting", "Requires Redstone Smelting", "500"],
  "research.html": ["Efficient Mining", "Gold Smelting", "Deep Drilling", "Redstone Smelting", "Neutronium Forging", "10,000", "Researched", "Available", "Locked"],
  "settings.html": ["Display", "Save", "Danger", "Dev"],
  "dialogs.html": ["This erases all progress. There is no undo.", "Save code is not valid. Check for typos."],
  "admin.html": ["Currency", "Ores", "Equipment", "Backpack", "Robots", "Shafts", "dev"],
  "logo.html": ["64", "32", "16", "Recommended"]
};

const failures = [];
function fail(page, id, message) {
  failures.push(`${page} [${id}] ${message}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT });

let requests = [];
page.on("request", (req) => requests.push(req.url()));

async function loadPage(url) {
  requests.length = 0;
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(80);
}

async function pageText() {
  return page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll("script, style").forEach((el) => el.remove());
    return clone.textContent;
  });
}

/* ---- shared layout / self-containment / tap-target checks ---------------- */
async function checkLayout(name) {
  const geo = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    bg: getComputedStyle(document.body).backgroundColor
  }));
  if (geo.scrollW > geo.innerW) {
    fail(name, "SC-003", `horizontal scroll: scrollWidth ${geo.scrollW} > innerWidth ${geo.innerW}`);
  }
  if (geo.bg !== "rgb(10, 14, 24)") {
    fail(name, "SC-006", `body background ${geo.bg} !== rgb(10, 14, 24)`);
  }

  const subs = await page.evaluate(() => {
    const sel = 'link[href], script[src], img[src], iframe[src], video[src], audio[src], source[src], embed[src], object[data]';
    const bad = [];
    document.querySelectorAll(sel).forEach((el) => {
      const ref = el.getAttribute("href") || el.getAttribute("src") || el.getAttribute("data") || "";
      if (ref && !ref.startsWith("data:") && !ref.startsWith("#")) {
        bad.push(el.tagName.toLowerCase() + " " + ref);
      }
    });
    return bad;
  });
  if (subs.length) fail(name, "SC-002", `relative subresource refs: ${subs.join(", ")}`);

  const http = requests.filter((u) => /^https?:/i.test(u));
  if (http.length) fail(name, "SC-002", `http(s) requests: ${http.join(", ")}`);

  const small = await page.evaluate(() => {
    const sel = 'a, button, input, textarea, select, [role="tab"], [role="button"]';
    const out = [];
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return; // hidden, not tappable
      const min = Math.min(r.width, r.height);
      if (min < 44) {
        const cls = String(el.className || "").split(" ")[0] || el.tagName.toLowerCase();
        out.push(`${el.tagName.toLowerCase()}.${cls} ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    });
    return out;
  });
  if (small.length) fail(name, "SC-003", `tap targets < 44px: ${small.join(", ")}`);
}

/* ---- shell hook checks (nav pages only) ---------------------------------- */
async function checkShell(name) {
  const r = await page.evaluate(() => {
    const active = document.querySelector("[data-tab].is-active");
    return {
      brand: !!document.querySelector('[data-shell="brand"]'),
      credits: !!document.querySelector('[data-shell="credits"]'),
      rp: !!document.querySelector('[data-shell="rp"]'),
      backpack: !!document.querySelector('[data-shell="backpack"]'),
      gear: !!document.querySelector('[data-shell="settings-gear"]'),
      nav: !!document.querySelector("[data-nav]"),
      tabs: document.querySelectorAll("[data-tab]").length,
      activeCount: document.querySelectorAll("[data-tab].is-active").length,
      activeTab: active ? active.getAttribute("data-tab") : null,
      bodyPage: document.body.getAttribute("data-page")
    };
  });
  if (!r.brand) fail(name, "shell", "missing brand slot");
  if (!r.credits) fail(name, "shell", "missing credits counter");
  if (!r.rp) fail(name, "shell", "missing rp counter");
  if (!r.backpack) fail(name, "shell", "missing backpack counter");
  if (!r.gear) fail(name, "shell", "missing settings gear");
  if (!r.nav) fail(name, "shell", "missing nav container");
  if (r.tabs !== 5) fail(name, "shell", `expected 5 tabs, got ${r.tabs}`);
  // The active tab matches body[data-page]; secondary surfaces (settings /
  // dialogs / admin) are not one of the five tabs, so no tab is active there.
  if (TAB_IDS.indexOf(r.bodyPage) !== -1) {
    if (r.activeCount !== 1) fail(name, "shell", `expected 1 active tab on "${r.bodyPage}", got ${r.activeCount}`);
    if (r.activeTab !== r.bodyPage) fail(name, "shell", `active tab "${r.activeTab}" !== body page "${r.bodyPage}"`);
  } else if (r.activeCount !== 0) {
    fail(name, "shell", `expected 0 active tabs on non-tab page "${r.bodyPage}", got ${r.activeCount}`);
  }
  if (r.bodyPage !== PAGE_FOR_FILE[name]) fail(name, "shell", `body data-page "${r.bodyPage}" !== expected "${PAGE_FOR_FILE[name]}"`);
}

/* ---- per-page structural assertions -------------------------------------- */
async function checkStructural(name) {
  if (name === "index.html") {
    const mine = await page.evaluate(() => {
      const btn = document.querySelector('[data-action="mine"]');
      return {
        hasButton: !!btn,
        hasLabel: !!btn && /MINE/.test(btn.textContent),
        hasRing: !!document.querySelector(".ring-fill")
      };
    });
    if (!mine.hasButton) fail(name, "content", "missing [data-action=mine] button");
    if (!mine.hasLabel) fail(name, "content", "MINE button missing label");
    if (!mine.hasRing) fail(name, "content", "missing ring-gauge element");
    const level = await page.$$eval(".progress-strip .stat b", (els) => els.map((e) => e.textContent.trim()));
    if (level[0] !== "2") fail(name, "content", `mining level expected "2", got "${level[0]}"`);
  }

  if (name === "settings.html") {
    const hasDanger = await page.evaluate(() => !!document.querySelector("a.danger, .danger-item, [class~='danger']"));
    if (!hasDanger) fail(name, "content", "danger item missing danger class");
  }

  if (name === "dialogs.html") {
    const panels = await page.evaluate(() => ({
      reset: !!document.getElementById("reset"),
      export: !!document.getElementById("export"),
      import: !!document.getElementById("import"),
      errorVisible: (() => {
        const el = document.querySelector(".error-text");
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      })()
    }));
    if (!panels.reset || !panels.export || !panels.import) {
      fail(name, "content", "missing one of #reset/#export/#import panels");
    }
    if (!panels.errorVisible) fail(name, "content", "import error state not visible");
  }

  if (name === "admin.html") {
    const hasDev = await page.evaluate(() => !!document.querySelector(".tag.dev"));
    if (!hasDev) fail(name, "content", "missing dev badge");
  }

  if (name === "logo.html") {
    const logo = await page.evaluate(() => ({
      concepts: document.querySelectorAll(".concept").length,
      marks: document.querySelectorAll(".concept-mark svg").length,
      badge: (document.querySelector(".concept-badge") || {}).textContent || "",
      has64: !!document.querySelector(".s64"),
      has32: !!document.querySelector(".s32"),
      has16: !!document.querySelector(".s16")
    }));
    if (logo.concepts !== 3) fail(name, "logo", `expected 3 concepts, got ${logo.concepts}`);
    if (logo.marks !== 3) fail(name, "logo", `expected 3 concept marks, got ${logo.marks}`);
    if (!/recommended/i.test(logo.badge)) fail(name, "logo", "recommendation marker missing");
    if (!logo.has64 || !logo.has32 || !logo.has16) fail(name, "logo", "size ladder 64/32/16 incomplete");
  }
}

/* ---- banned-filler (unslop) scan ----------------------------------------- */
async function checkUnslop(name) {
  const text = await pageText();
  const lower = text.toLowerCase();
  for (const word of BANNED) {
    if (lower.includes(word)) fail(name, "unslop", `banned filler "${word}" found`);
  }
  if (text.includes("!")) fail(name, "unslop", "exclamation mark in UI copy");
}

/* ---- content strings ------------------------------------------------------ */
async function checkContent(name) {
  const text = await pageText();
  for (const s of CONTENT[name] || []) {
    if (!text.includes(s)) fail(name, "content", `missing string "${s}"`);
  }
}

/* ---- per-page driver ------------------------------------------------------ */
for (const name of NAV_PAGES) {
  await loadPage(urlFor(name));
  await checkLayout(name);
  await checkShell(name);
  await checkContent(name);
  await checkStructural(name);
  await checkUnslop(name);
  console.log(`checked ${name}`);
}

await loadPage(urlFor("logo.html"));
await checkLayout("logo.html");
await checkContent("logo.html");
await checkStructural("logo.html");
await checkUnslop("logo.html");
console.log("checked logo.html");

/* ---- navigation walk ----------------------------------------------------- */
for (const [tab, file] of TABS) {
  await loadPage(urlFor("index.html"));
  await page.click(`[data-tab="${tab}"]`);
  await page.waitForLoadState("load");
  await page.waitForTimeout(60);
  const cur = page.url();
  if (!cur.endsWith(file)) fail("nav", "tab", `tab "${tab}" -> expected ${file}, got ${decodeURIComponent(cur)}`);
  const active = await page.$eval("[data-tab].is-active", (el) => el.getAttribute("data-tab")).catch(() => null);
  if (active !== tab) fail("nav", "tab", `after clicking "${tab}", active tab is "${active}"`);
}
console.log("checked navigation (5 tabs)");

/* ---- inner-tab walk ------------------------------------------------------ */
async function panelDisplay(panel) {
  return page.$eval(`[data-panel="${panel}"]`, (el) => getComputedStyle(el).display).catch(() => "missing");
}
async function assertPanel(panel, shouldVisible) {
  const disp = await panelDisplay(panel);
  const visible = disp !== "none" && disp !== "missing";
  if (visible !== shouldVisible) {
    fail("nav", "inner-tab", `panel "${panel}" visible=${visible}, expected ${shouldVisible}`);
  }
}

await loadPage(urlFor("haul.html"));
await page.click('[data-inner-tab="bars"]');
await page.waitForTimeout(60);
await assertPanel("bars", true);
await assertPanel("ores", false);
await assertPanel("storage", false);
await page.click('[data-inner-tab="storage"]');
await page.waitForTimeout(60);
await assertPanel("storage", true);
await assertPanel("ores", false);
await assertPanel("bars", false);

await loadPage(urlFor("tools.html"));
await page.click('[data-inner-tab="rigs"]');
await page.waitForTimeout(60);
await assertPanel("rigs", true);
await assertPanel("pickaxes", false);
console.log("checked inner tabs (haul, tools)");

await browser.close();

/* ---- report -------------------------------------------------------------- */
if (failures.length) {
  console.error(`\n${failures.length} failure(s):`);
  for (const f of failures) console.error("  " + f);
  process.exit(1);
}
console.log(`\nALL PASS — ${NAV_PAGES.length + 1} pages, navigation + inner tabs, 0 failures.`);
process.exit(0);