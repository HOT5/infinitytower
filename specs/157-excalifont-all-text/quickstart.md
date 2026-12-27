# Quickstart: Verifying Excalifont for ALL Game Text

Program-first verification per owner rule (FR-005): automated DOM computed-style checks
in real chromium — **no screenshots**. jsdom (the vitest environment) cannot resolve CSS
custom properties, so dynamic checks must run against the dev server with Playwright.

## Prerequisites

- `npm install` (repo root, branch `HOT5/165-excalifont-font`)
- Playwright chromium is already installed (`playwright@1.61.1` in devDependencies;
  chromium builds present under `%LOCALAPPDATA%/ms-playwright`)
- Terminal 1: `npm run dev` (vite dev server, note the printed port, default 5173)

## Scenario A — Baseline metrics (run BEFORE the CSS change)

Start the dev server on the unmodified tree and run the sweep script (Scenario C) once.
Record its JSON output as the baseline for SC-003 (`scrollWidth`/`scrollHeight`, bad-font
count). The pre-change sweep will report many non-Excalifont elements — that is expected;
only the overflow metrics are the baseline.

## Scenario B — Static audit (SC-002, FR-003, FR-004)

Run from the repo root after the change; every expectation is **zero hits** unless noted:

```bash
grep -rn "Space Grotesk\|Consolas" src/ index.html          # expect: no hits
grep -rn "var(--sans)\|var(--mono)\|var(--ink-font)" src/   # expect: no hits
grep -rn "ctx.font\|fillText\|strokeText\|measureText" src/ # expect: no hits (FR-004 record)
grep -nE "font(-family)?:" src/ui/styles.css
```

For the last command, review every printed line by hand: each must be `var(--excali)`
or inside the `@font-face` block. `system-ui`/`sans-serif` may appear only inside the
`--excali` fallback stack (styles.css:42) and nowhere as a primary choice.

Also confirm: `public/fonts/OFL.txt` exists (FR-007) and `public/fonts/README.md` no
longer lists vendoring as outstanding.

## Scenario C — Dynamic sweep (SC-001, SC-003, SC-005)

Save this as a scratch file **outside the repo** (e.g. `C:/Users/danii/orca/
chat-scratch/.../verify-font.mjs`) and run it against the dev server. It checks: font
loaded, every visible text element's first computed family, quest-book coverage,
horizontal overflow at 1280×720, external font requests, and console errors.

```js
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:5173/';
const origin = new URL(url).origin;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const fontReqs = [];
page.on('request', r => {
  if (/\.woff2?($|\?)|\.ttf($|\?)|\.otf($|\?)|fonts\.googleapis|fonts\.gstatic/i.test(r.url())) fontReqs.push(r.url());
});
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const sweep = () => page.evaluate(() => {
  const bad = [];
  let checked = 0;
  for (const el of document.querySelectorAll('body *')) {
    const hasOwnText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!hasOwnText) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    checked++;
    const first = cs.fontFamily.split(',')[0].trim().replace(/["']/g, '');
    if (first.toLowerCase() !== 'excalifont') bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), first });
  }
  return { checked, bad, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight };
});

const steam = await sweep();
await page.click('#open-quest-book');
await page.waitForTimeout(300);
const book = await sweep();
const fontLoaded = await page.evaluate(() => document.fonts.check('16px Excalifont'));

const report = {
  fontLoaded,
  steam,
  book,
  externalFontRequests: fontReqs.filter(u => !u.startsWith(origin)),
  localFontRequests: fontReqs.filter(u => u.startsWith(origin)),
  overflowX: steam.scrollWidth > 1280 || book.scrollWidth > 1280,
  errors,
};
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(report.bad.length || report.externalFontRequests.length || report.overflowX || report.errors.length || !report.fontLoaded ? 1 : 0);
```

Run: `node verify-font.mjs http://localhost:5173/`

### Expected outcomes (all must hold)

| Check | Expected |
|-------|----------|
| `fontLoaded` | `true` (`document.fonts.check('16px Excalifont')`) |
| `steam.bad` / `book.bad` | empty — every sampled element's first family is Excalifont (SC-001); quest-book sweep covers the repointed `--mono` sites |
| `externalFontRequests` | empty; `localFontRequests` contains exactly one same-origin `/fonts/excalifont.woff2` (SC-005) |
| `overflowX` | `false` at 1280×720 (SC-003); compare `scrollWidth`/`scrollHeight` against the Scenario A baseline — vertical growth on the steam screen is acceptable (it scrolls by design, `overflow: auto`), horizontal growth is not |
| `errors` | empty — no console/page errors |
| exit code | `0` |

Note: the routed screen is `SteamMvpScreen` (App.tsx routes every profile there);
`MineScreen` is dormant/unrouted, so the two sweeps (default view + quest book open)
cover all reachable text surfaces.

## Scenario D — Quality gates (SC-004)

```bash
npm run typecheck && npm run lint && npm test
```

All green. The vitest suite is unaffected by CSS-only changes; the smoke combat-regex
gate stays green (no combat words introduced).

## Scenario E — Playable-build confirmation

Invoke `/web-game-playtest` (Constitution XII gate discipline) for a real-input pass on
the running build: navigate screens, open the quest book, confirm no console errors and
text renders. Report results; screenshots only if a check proves impossible to express
programmatically (owner rule).