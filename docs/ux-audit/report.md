# 042 UX Improvement Pass — Audit of the Current App UI

**Date:** 2026-12-20 · **Branch:** `HOT5/042-ux-audit` · **App:** Infinity Miner dev server (`http://localhost:5173/`, Vite 5.4.21) · **Audit method:** `ux-audit` skill walkthrough (adapted — see Methodology) + `frontend-design` skill principles

```
═══════════════════════════════════════════════════════════
VERDICT: Fail (per ux-audit hard gates) — no Critical findings;
the Fail comes from axe Serious violations on every screen
(57 contrast nodes + 49 aria-prohibited nodes) and focusable
hidden-overlay controls. All are contained, low-effort fixes.

Persona: casual desktop player, mid tech comfort, plays the
mining loop for fun; plus mandatory first-time-user lens.
Surfaces audited: 11 / 11 (Mine, Inventory, Equipment, Shop,
Market, Furnace, Research, shell/top bar, settings overlay,
dialogs, dev admin).

Hard Gates: console errors 0 · warnings 1 (expected, by-design
save-parse warning on export→import round-trip — F-11) ·
network 5xx 0 · 403/404 0 · layout collapse 0 ·
axe Critical 0 · axe Serious 57+49 nodes across 7 screens.
Performance (Mine route): LCP 0.30s / CLS 0.0005 / INP 32ms
— thresholds 4.0s / 0.25 / 500ms — all green.

Findings: Critical 0 · High 3 · Medium 5 · Low 7

Self-critique pass (inline — sub-agents not permitted for this
worker): Drafted 17 · Kept 15 · Generic 0 · Duplicate/ruled-out
2 (a suspected "swing cooldown bug" and a "tooltip keyboard
access" candidate were both resolved as designed behavior and
moved to Keep-as-is).

Manifest: Script A 51 entries (span 34.3s, median gap 0.5s) ·
Script B ~40 entries (span 23.6s) · 3 focused probes.
Screenshots: 0 — owner hard limit; all evidence programmatic
(DOM state, computed styles, axe-core, console/network logs).
═══════════════════════════════════════════════════════════
```

## Methodology

- Dev server started WMI-detached (`cmd /c npm run dev`, log `%TEMP%\it-dev.log`), after `npm install` (deps were missing; npm only).
- Two Playwright scripts drove the app as a real user: **A** = gameplay walkthrough (15+ swings, every nav pill, admin grants via real clicks, craft/equip/assign/sell/smelting/research flows, 51-entry timestamped manifest); **B** = axe-core (CDN v4.10.2) on all 7 screens + dialogs, 25-stop keyboard walk, settings/dialog behavior, reset→export→import round-trip, UI-size presets, responsive scaling, reduced motion, INP/LCP/CLS. **C** = probes (reload persistence, rapid-click race, nav/settings persistence).
- Deviations from the skill, forced by owner rules: **no screenshots** (programmatic evidence only), **no sub-agents** (self-critique done inline), walkthrough spans shorter than the skill's exhaustive-audit minimum (single-page game, 7 screens; coverage is breadth-complete instead).
- Evidence artifacts: `docs/ux-audit/evidence/audit-a.json`, `docs/ux-audit/evidence/audit-b.json` (manifests + full DOM/axe captures).

## Summary

The current UI is in good shape: zero console errors, zero network failures, green performance budget (LCP 0.3s, INP 32ms), clean responsive scaling down to 900×600, working reduced-motion support, and a coherent dark "Charcoal Forge" identity the owner likes. The core loop (hit-based mining → sell → upgrade → smelt → research) is fully functional end-to-end with clear disabled-state reasons on Furnace/Research. The biggest wins available are: **(1)** keyboard accessibility of the settings overlay (hidden controls are tabbable; no Escape; no focus trap), **(2)** a one-token contrast fix (`--mut2`) that clears all 57 serious contrast violations app-wide, **(3)** copy/feedback fixes where the UI promises something it doesn't deliver ("Locked" for merely-unaffordable shop items, "Sell · +0 cr", wallet chips that don't visibly change when you earn). None of these require a redesign — every fix is localized and small.

## Findings by surface

### Cross-cutting / shell & top bar

**F-01 · High · Interaction/A11y — Closed settings overlay is fully tabbable**
- Reproduce: load app → press Tab repeatedly from the page body.
- Observed: 6 of 25 Tab stops land on **invisible** settings-overlay controls (`ui-size-option__input` radio, 4× `settings-menu__item` buttons, `settings-menu__close`). Keyboard users tab into a void; screen-reader users get an `aria-hidden` container that still receives focus.
- Expected: hidden overlay contributes no tab stops.
- Evidence: `audit-b.json` manifest 9.0s — `hidden-overlay controls focused: 6`. Cause: `.settings-overlay` closed state is `opacity:0; pointer-events:none` only (`styles.css:360-377`) — no `visibility:hidden`, no `inert`.
- Location: `src/ui/styles.css:360-377`, `src/ui/App.tsx:244-293`.
- Smallest patch: add `visibility: hidden;` to `.settings-overlay` and `visibility: visible;` to `.settings-overlay--open` (transition already exists; add `visibility 0.2s` so the fade-out isn't clipped). One line each.

**F-02 · High · Interaction/A11y — No Escape-to-close, no focus trap, no autofocus in overlay/dialogs**
- Reproduce: click gear → press Escape (overlay stays open) → press Tab ×4 (focus escapes the "modal" dialog onto background content: `shaft-selector__item`, `vein-channel`×3).
- Observed: `role="dialog" aria-modal="true"` with zero keyboard containment; focus remains on the gear button when the overlay opens.
- Evidence: `audit-b.json` manifest 10.2-10.5s (`Escape … closed=false`; `Focus-trap probe (4 Tabs inside open overlay): … ::OUTSIDE-DIALOG`).
- Location: `src/ui/App.tsx:244-328` (overlay + dialog blocks; no key handling anywhere).
- Smallest patch: one `useEffect` on `settingsOpen || dialog` — Escape closes topmost layer; on open, focus the first control inside the menu (Close button already restores gear focus on close, `App.tsx:291` — reuse that idiom). ~15 lines, one file.

**F-03 · High · Visual/A11y — `--mut2` fails contrast on every screen (57 nodes, axe Serious)**
- Reproduce: run axe-core on any screen; or read a 10px label (wallet "Credits"/"Research", panel eyebrows, header labels, card meta) in low light.
- Observed: `--mut2: #6b7385` = **3.59:1** on `#181c25` panels and **3.31:1** on `#1e232e` — below the 4.5:1 WCAG AA requirement for 10px text. axe: mine ×16, equipment ×15, research ×9, market ×6, furnace ×6, shop ×3, inventory ×2 (wallet-chip labels, eyebrows, `.mkt-head`, `.eq-ladder-card__meta`, header labels).
- Evidence: `audit-b.json` → `axeResults.*.color-contrast` with targets/html; computed-color probe (label `rgb(107,115,133)` on `rgb(24,28,37)`).
- Location: `src/ui/styles.css:26` (`--mut2`), used in ~19 rules (e.g. `:305`, `:810`).
- Smallest patch: `--mut2: #828a9c` — verified **4.92:1** on `#181c25`, **4.54:1** on `#1e232e`, **5.61:1** on page bg. One token change clears every contrast violation app-wide; hierarchy vs `--mut: #8b93a4` (5.10-5.53:1) is preserved.

**F-14 · Low · Feedback/First-time lens — no onboarding; jargon only explainable via hover tooltips**
- Reproduce: fresh profile → Mine screen. First-time user sees "Resurvey", "H3 D3", "richness", "RP" with no explanation; tooltips exist but are hover/keyboard-focus only (`styles.css:737-748`) — unreachable on touch, undiscoverable otherwise.
- Evidence: Script A fresh-state inventory (vein 118-130, shaft meta "Surface · Copper, Chalcopyrite, Coal, Lignite"); tooltip machinery verified working (`audit-b.json` 9.3s, keyboard focus opacity=1).
- Location: `src/ui/screens/MineScreen.tsx`, `src/ui/components/VeinPanel.tsx:135-141`.
- Smallest patch: `title` attributes mirroring key tooltips (Resurvey, RP chip) + one dismissible first-run hint line on Mine ("Swing to break blocks — each block needs N hits"). Per frontend-design skill: "empty screens are an invitation to act" — the haul panel already does this well (`OpsColumn.tsx:42`); extend the idiom.

### Mine

**F-08 · Medium · Feedback — Resurvey disabled at start reads "Free" with no reason**
- Reproduce: fresh save → look at Resurvey button.
- Observed: button disabled, label "Resurvey / Free" — cost is 0 and the disable reason ("vein not depleted", `store.ts:260` reason `"not-depleted"`) is never surfaced. Users can't tell whether it's broken, unavailable, or free-but-useless.
- Evidence: `audit-a.json` → `mine_initial.resurveyLabel: "ResurveyFree"`, `resurveyDisabled: true`.
- Location: `src/ui/screens/MineScreen.tsx:164-173`; reason available in `selectRefreshQuote` (`src/state/store.ts:254-263`).
- Smallest patch: render the reason under the label (`not-depleted` → "Vein healthy"; `insufficient-funds` → "Need N cr"), mirroring the Furnace "need N more cr" pattern the owner already approved.

Keep-as-is verified on Mine: 15 rapid swings = 15 hits = 2 block breaks (6 hits each) = 3 ore, vein −3 — the "slow yield" is the designed hit-based mechanic (spec 020), not a dropped-input bug; block-progress bar (`3 / 6 hits`) communicates it. Float pops, level toast (`aria-live`), backpack-full state (disabled + `role="status"` hint) all fire correctly.

### Inventory

**F-04 · Medium · A11y — 49 undiscovered-ore tiles carry `aria-label` on role-less spans (axe Serious)**
- Reproduce: Inventory screen with <49 ore types held → undiscovered strip renders one `<span aria-label="Undiscovered ore">` per undiscovered ore.
- Observed: axe `aria-prohibited-attr` ×49 — `aria-label` on a generic span is ignored by most AT; the tiles are effectively unnamed.
- Evidence: `audit-b.json` → `axeResults.inventory` targets.
- Location: `src/ui/components/Inventory.tsx:232`.
- Smallest patch: add `role="img"` to the span (one attribute), or wrap in visually-hidden text naming the ore once discovered.

### Equipment

No functional findings. Verified live: hero card stats, durability readout, Repair disabled-when-full with materials row visible, all 8 ladder tiers grant/equip correctly, miner `<select>` shaft assignment works, miner upgrade purchase works. F-07 lives here (miner Sell label):

**F-07 · Medium · Feedback — miner Sell button promises "Sell · +0 cr" and is enabled at sub-credit value**
- Reproduce: fresh save → Admin → grant a robot → Equipment → assign it a shaft → wait ~300ms.
- Observed: button flips from disabled "Sell" to **enabled "Sell · +0 cr"** — the robot accumulates fractional ore value continuously (`autoMiner.ts:189-197`), and `formatInt` (0 decimals, `format.ts:66-68`) renders 0.4 cr as "0". The CTA promises a zero payout.
- Evidence: `audit-b.json` → `minerSellProbe`: fresh `text="Sell" disabled=true` → assigned `text="Sell · +0 cr" disabled=false`.
- Location: `src/ui/components/AutoMinerCard.tsx:37-42, 68`.
- Smallest patch: `{canSell && formatInt(sellValue) !== "0" ? `Sell · +${...} cr` : "Sell"}` — or gate `canSell` on `sellValue.gte(1)`. One line.

### Shop

**F-05 · Medium · Copy — affordable-but-unaffordable rigs are labeled "Locked"**
- Reproduce: fresh save (0 credits) → Shop → Crawler Drone row.
- Observed: Crawler Drone has **no prereq** and costs 50 cr, but with 0 credits its button reads "Locked" (disabled) — indistinguishable from Mining Bot, which genuinely is prereq-locked. Implies "you must own something else" when the truth is "you need 50 cr".
- Evidence: `audit-a.json` → `shop.rows[0]`: `{"name":"Crawler Drone","price":"50 cr","buyText":"Locked","buyDisabled":true}` at 0 credits.
- Location: `src/ui/screens/ShopScreen.tsx:53-61` (`{canBuy ? "Buy" : "Locked"}`).
- Smallest patch: keep the button label "Buy" (disabled) when `isAvailable && !canBuy`, and optionally show the Furnace-style reason "Need 50 cr". `isAvailable` is already computed at `ShopScreen.tsx:26`.

### Market

**F-06 · Medium · Feedback — wallet chip doesn't visibly change when you earn (formatInt precision)**
- Reproduce: reach ~1M credits → sell a full backpack (~5K cr) → watch the Credits chip.
- Observed: chip reads "1M" before and after — `formatInt` = `formatDecimal(v, 0)` (`format.ts:66-68`), so any gain below 50K at the 1M scale is invisible. The player's primary reward feedback channel silently drops small gains.
- Evidence: `audit-a.json` → `sellAll: {before: "1M", after: "1M"}` while inventory (5K ore) sold.
- Location: `src/ui/App.tsx:200, 209`.
- Smallest patch: use `formatDecimal(state.mine.credits, 2)` in the chips (shows "1.01M"); optionally add a brief highlight/pulse on increase (the float-pop idiom already exists on Mine).

**F-15 · Low · Visual — Market trend column is a permanent em-dash placeholder**
- Reproduce: Market → Ores tab → look at the column between Price and Value.
- Observed: every row renders `—` in a styled trend cell (`mkt-row__trend--up` class, aria-hidden) — dead visual real estate that implies data the game doesn't have yet.
- Evidence: `audit-a.json` → market rows; `MarketPanel.tsx:114`.
- Location: `src/ui/components/MarketPanel.tsx:83-89, 114`.
- Smallest patch: when trend data doesn't exist, drop the column (header cell + row cell) rather than styling a placeholder; revisit when real price history lands. *(Design call — confirm with owner before removing; it may be reserved space.)*

### Furnace

No findings. Queue → progress bar → countdown → bars-in-Market flow all verified live (queued Copper smelt, progress advanced 5.19% in 2.5s, "Smelting" status, chip 1/1). The "need N more cr" upgrade button and per-recipe shortage reasons ("Need 10 more Copper") are the best disabled-state copy in the app — use as the pattern reference for F-05/F-08.

### Research

No findings. Conversion (cr→RP) and node purchase verified; locked nodes name their missing prereqs inline (`ResearchScreen.tsx:82-84`); badge/status system clear.

### Settings overlay & dialogs

**F-09 · Low · Feedback — "Save to cloud" permanently disabled outside Telegram, unexplained**
- Reproduce: open Settings in a desktop browser → "Save to cloud" is greyed out with no reason.
- Location: `src/ui/App.tsx:268-275` (`disabled={cloudSyncing || !tgId}`).
- Smallest patch: hint text under it ("Cloud sync works inside Telegram") or hide the row when `!tgId`.

**F-10 · Low · Interaction — Export dialog has no Copy button**
- Reproduce: Settings → Export save → 3,276-char code; recovery relies on focus-select + manual Ctrl+C.
- Observed: select-on-focus works (verified), readonly correct, but clipboard copy is one keystroke away from being one click.
- Location: `src/ui/App.tsx:310-316`.
- Smallest patch: a "Copy" button calling `navigator.clipboard.writeText(dialog.code)` next to Close.

**F-11 · Low · Feedback/Noise — fresh-save export→import always logs a console warning**
- Reproduce: Settings → Export save → close → Import → paste same code → Load.
- Observed: `console.warn("save: mine.pickaxeDurability missing/malformed; seeding full durability…")` on a perfectly valid round-trip. Current-version fresh saves legitimately omit the optional field (`schema.ts:78` marks it optional; serialize omits when undefined, `schema.ts:542-544`), but the parser warns on `undefined` (`schema.ts:284-288`). No data loss (seeding = full durability = correct), but it trains players/devs to ignore warnings — and the ux-audit hard gate counts any console warning.
- Evidence: `audit-b.json` → `consoleWarnings` (only warning in the entire audit, fired at 18.2s during the import step).
- Smallest patch: in `parsePickaxeDurability`, stay silent when `raw === undefined` (seed without warning) and warn only on malformed non-undefined input; or always serialize the map. Parser-side is smaller.

**Dialog positives (verified):** reset confirm copy is specific and honest ("Abandon the mine? … There's no going back"); import error message is plain ("That save code could not be loaded."); reset→export→import round-trip restored state with zero errors; backdrop click closes overlay; stacked dialogs (dialog over open settings) behave sanely.

### Dev admin

No findings. All grant paths exercised via real clicks (+1M credits, +100 × 49 ores, 11 tool/robot grants, unlock-all-shafts); effects immediately visible in wallet chips and ladder; Back returns to the originating screen. Dev-only gating is correct (not present in prod builds).

### Persistence & resilience (probes)

- Reload after 5 swings: vein 122 → 122, block progress preserved, 0 errors — autosave works.
- 3 rapid zero-delay clicks: resolved cleanly (vein −2 from one block break), no errors, no dropped-state corruption.
- Active screen resets to Mine on reload; settings/dialog state is transient (by design). Not a bug — noted as F-12 candidate only if the owner wants screen persistence; **ruled out as a finding** (nav position is session-transient in every comparable game UI).

## Improvement proposals (prioritized)

| # | Priority | What | Why (user impact) | Effort | Surfaces |
|---|----------|------|-------------------|--------|----------|
| F-03 | **P1** | `--mut2: #6b7385 → #828a9c` (one token) | Clears all 57 axe-Serious contrast violations; readable labels for everyone, esp. low-light/idle-game sessions | **S** (1 line) | All |
| F-01 | **P1** | `visibility: hidden` on closed `.settings-overlay` (+ transition) | Keyboard users stop tabbing into 6 invisible controls | **S** (2 lines) | Settings |
| F-02 | **P1** | Escape-to-close + focus-into-dialog + simple focus trap (one `useEffect`) | `aria-modal` dialogs that ignore Escape and leak focus break the most basic keyboard contract | **S/M** (~15 lines, App.tsx only) | Settings, dialogs |
| F-05 | **P2** | Shop: "Buy" (disabled) instead of "Locked" when prereq met but credits short; optional "Need N cr" | Removes a misleading lock signal on the first purchase players actually want | **S** | Shop |
| F-06 | **P2** | Wallet chips: `formatDecimal(…, 2)` (+ optional gain pulse) | Players must see earnings land; currently sub-50K gains at M-scale are invisible | **S** | Top bar |
| F-07 | **P2** | Miner Sell: suppress "+0 cr" label below 1 cr | A CTA that promises zero is worse than a plain "Sell" | **S** | Equipment |
| F-08 | **P2** | Resurvey: surface disable reason ("Vein healthy" / "Need N cr") | Disabled+​"Free" reads as broken; reason already exists in the selector | **S** | Mine |
| F-04 | **P2** | Undiscovered tiles: `role="img"` (or hidden text) | 49 screen-reader-invisible labels; trivial fix | **S** | Inventory |
| F-11 | **P3** | Save parser: silent seed on legitimately-absent optional field | Kills the only console warning in the app; keeps warnings meaningful | **S** | Settings/Import |
| F-09 | **P3** | Cloud-save row: explain or hide outside Telegram | Dead disabled control confuses desktop players | **S** | Settings |
| F-10 | **P3** | Export: "Copy" button | Save-code recovery is the safety net; make it one click | **S** | Dialogs |
| F-14 | **P3** | First-run hint on Mine + `title` attrs on jargon controls | First-time users currently need hover luck to understand Resurvey/H3/D3/RP | **M** | Mine, top bar |
| F-15 | **P3** | Market: drop the placeholder trend column (or fill it later) | Dead column implies missing data | **S** | Market |
| F-13 | **P3** | Delete dead `Sidebar.tsx` (unused legacy nav) | 109 lines of unused code mislead future contributors | **S** | code hygiene |

## Quick wins (<1h each, no design change)

1. **F-03 contrast token** — 1 line, clears every screen's serious violations. Highest impact/effort ratio in the app.
2. **F-01 overlay visibility** — 2 lines, fixes phantom tab stops.
3. **F-05 Shop label** — 1 expression (`isAvailable` already computed).
4. **F-07 "+0 cr" guard** — 1 line.
5. **F-04 `role="img"`** — 1 attribute.
6. **F-10 Copy button** — ~6 lines with existing `sketch-btn` idiom.
7. **F-13 dead Sidebar deletion** — delete file, done.

## Keep-as-is notes (owner likes the current design — do NOT touch)

- **Visual identity**: dark Charcoal-Forge palette, gold `--gold` accents, Excalifont display + Space Grotesk body, sketch-style borders, rarity-tinted cards. Every finding above is a token/copy/behavior fix — none asks for a restyle. (Contrast fix F-03 keeps the exact same grey family, one step lighter.)
- **Top-bar pill nav** with icons, `aria-current="page"`, active violet state — clear, fast, accessible.
- **Hit-based mining loop feedback**: block-progress bar ("3 / 6 hits"), float pops on gain, one-shot level toast — the "slow yield" confusion is designed tension, not a bug; the UI already communicates it.
- **Tooltip system**: hover + keyboard `:focus-visible` reveal, consistent row format across Mine/Inventory/Equipment/Market — genuinely good; keep.
- **Furnace/Research disabled-state copy** ("need N more cr", named missing prereqs) — the pattern to copy for F-05/F-08, not to change.
- **Backpack-full state**: disabled swing + `role="status"` hint + "sell ore to mine again" copy in Inventory — clear, actionable, accessible.
- **Reset-confirm copy** ("There's no going back") and import error wording — honest, specific.
- **Export select-on-focus**, UI-size presets (0.75/1/1.25) with fit-to-window scaling (verified no overflow at 900×600), reduced-motion support (animation-duration ~0 under `prefers-reduced-motion`), focus-visible outlines.
- **Performance profile**: LCP 0.30s, CLS 0.0005, INP 32ms — nothing to optimize.
- **Admin panel** dev-gating and grant UX; **autosave/offline persistence** (verified across reload).

## Hold this in your hands

If this app were a physical object, you'd want to hold it: it's a well-machined little mining rig — dark steel, brass readouts, every lever where your hand expects it, and the main lever (the swing) has exactly the right amount of resistance. The problems are the kind you find by running your fingers along the edges: a few labels are printed too faint to read in dim light, one drawer handle is stuck in "Locked" when it should say "need 50 more credits", and the keyboard — the tool a power user reaches for first — gets dropped into a hidden compartment twice. None of that argues with the design; all of it is polish on a thing that's already worth keeping.

## Appendix — evidence inventory

- `docs/ux-audit/evidence/audit-a.json` — gameplay walkthrough: 51-entry manifest, per-surface DOM evidence (initial/after-grant states, shop rows, ladder buttons, miner card, furnace queue, research nodes, sell-all round), console/network summary (0 errors, 0 warnings, 0 netBad), LCP/CLS.
- `docs/ux-audit/evidence/audit-b.json` — a11y/keyboard/dialogs: axe-core results per screen (all violations with targets + HTML snippets), 25-stop Tab order with hidden-overlay flags, Escape/focus-trap probes, export/import/reset round-trip, UI-size scale change, 900×600 responsive probe, reduced-motion probe, miner-sell probe, INP.
- Probe C (persistence/race/nav) results are summarized inline above; raw output reproduced in the manifest sections of audit-b.json where overlapping.