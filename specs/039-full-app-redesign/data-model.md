# Phase 1 Data Model: Full App Redesign (Mock Set)

Entities below describe the mock artifact's internal structure — no app state,
no save schema, no engine types are touched (FR-015). Every gameplay value is
a **transcription** of `src/content/mining.ts` (read-only source of truth,
research R7); display snapshots are authored once, here, and copied verbatim
into markup.

## 1. DesignTokens

The binding token system lives in [contracts/design-tokens.md](./contracts/design-tokens.md)
(research R2 — frontend-design gate record). Sections consume it exclusively
through CSS custom properties; no section invents colors, type, or geometry.

## 2. NavMap

12 hashes covering the 11 surfaces of the spec (dialogs = one surface, three
hashes). Full table + walk assertions: [contracts/hash-navigation.md](./contracts/hash-navigation.md).

Summary: 7 game screens (`#mine` default, `#inventory`, `#equipment`, `#shop`,
`#market`, `#furnace`, `#research`), shell chrome (always visible, surface 8),
settings overlay (`#settings`), dialogs (`#dialog-reset`, `#dialog-export`,
`#dialog-import`), admin (`#admin`). Overlays layer over the last game
surface; closing returns to it.

## 3. MockState (live subset)

One in-page object backing the swing micro-loop (research R5). Everything
else in the mocks is static markup.

| Field | Type | Initial | Notes |
|---|---|---|---|
| `veinRemainingPct` | int 0–100 | `62` | ring gauge fill share (FR-003) |
| `veinStepPct` | int | `2` | % lost per swing tap |
| `activeShaftId` | string | `"tier-2"` | shaft selector highlight + ring re-label |
| `sessionCarried` | `{oreId, qty}[]` | `[]` | "+N Ore" float log for the Mine section's carried-this-session chip |

Rules: no persistence (spec edge case — `file://`), no `Math.random()`,
no `Date.now()` (the loop steps fixed values). At `veinRemainingPct === 0`:
ring empties, copy switches to the depleted-vein direction state ("Vein
depleted — pick another shaft or wait for regen"), button stays enabled but
floats stop (mock ceiling, `ponytail:` comment).

## 4. SurfaceData (static representative rows)

Snapshot identity (research R7): **early-mid run** — balance **1,240 cr**,
lifetime earned **2,380 cr** (tier-2 unlocked, tier-5 locked with 120 cr to
go), RP **30** unspent, mining **level 12** at ~42% XP (thresholds from the
`engine/mining/xp.ts` curve table — implement transcribes level 12→13
values), active shaft **tier-2 "Iron Shafts"**, active vein **62%**
remaining, Iron Pickaxe equipped at durability 272/400 (68%).

Internal consistency rules the numbers must satisfy (walk-adjacent
self-check during drafting): balance ≤ lifetime earned; every affordable /
locked / not-affordable row below is consistent with those two totals.

### 4.1 Mine (`#mine`)

- Hero: swing button ("Swing"), ring gauge 62%, readout "Vein 62%",
  orbit-ring field behind (R2 signature).
- Shaft selector (3 rows, unlock order from content `mines`):
  | Shaft | Richness | Dominant ores | Tool band | State |
  |---|---|---|---|---|
  | Surface Shafts | Surface | Copper, Chalcopyrite, Coal, Lignite | T1–2 | unlocked · free refresh |
  | Iron Shafts | Rich | Magnetite, Brown Limonite, Banded Iron | T2–4 | **active** · unlocked (75 cr earned) |
  | Gold Shafts | Deep Rich | Gold, Redstone | T2–6 | locked · "Earn 2,500 cr — 120 to go" |
- Vein rows (tier-2 pool excerpt): Iron 62% (active), Magnetite 88%,
  Banded Iron 41%, plus one depleted row: Chalcopyrite 0% — "Regrowing".
- Tool strip row: Iron Pickaxe · 272/400 durability · yield 3–5 · 2 hits/swing.
- XP row: Level 12 · XP bar 42%.

### 4.2 Inventory / Ore (`#inventory`)

- Backpack capacity row: **385 / 400** (starter 100 + Backpack Capacity ×2
  levels × 150), fill bar 96%.
- Ore rows: Copper 240 · Iron 85 · Cassiterite 12 · Coal 30 · Lignite 18.
- Depleted row (edge case — direction, not dead space): Chalcopyrite 0 —
  "Vein depleted — it regrows on its own; switch shafts meanwhile."
- Bars row: Copper Bar 4 (carried).
- Robot capacity note row: Crawler Drone backpack 50 base (content) — read-only info line.

### 4.3 Equipment / Tools (`#equipment`) — sub-tabs: Tools · Materials · Automation

- **Tools**: equipped hero row (Iron Pickaxe, durability 272/400 = 68%,
  repair cost Copper 10 + Coal 5, H3/D3, yield 3–5, 2 hits/swing); ladder
  rows Wooden (owned) → Iron (equipped) → **Steel (craftable — recipe Iron 40
  + Coal 25; carried 85/30 covers it)** → Tungsten (locked · needs Steel) →
  Diamond, Plasma, Quantum (locked chain) → Neutronium (locked · "Research
  Neutronium Forging").
- **Materials**: carried-ore rows reused from §4.2 with have/need columns
  against the Steel recipe and the Iron repair cost.
- **Automation**: owned miners — Crawler Drone ×2 (running · tool Wooden ·
  backpack 50), upgrade level rows per owned miner (Faster Drill 0/5,
  Power Strike 0/3, Deep Scoop 0/3, Backpack 0/10 — costs from content).

### 4.4 Shop (`#shop`)

- Miner rows (costs + prereqs from content `autoMiners`):
  | Miner | Cost | Interval | State |
  |---|---|---|---|
  | Crawler Drone | 50 | 10 s | owned ×2 |
  | Mining Bot | 500 | 6 s | **affordable** (1,240 cr) |
  | Industrial Rig | 6,000 | 3 s | locked · needs Mining Bot |
  | Quantum Array | 100,000 | 1.5 s | locked · needs Industrial Rig |
- Owned Crawler upgrade rows: Faster Drill 25 cr (0/5), Power Strike 50
  (0/3), Deep Scoop 75 (0/3), Backpack 40 (0/10, +25 cap/level).
- Backpack Capacity row: +150/level, next level 469 cr (75 × 2.5²),
  **affordable**, owned Lv2.
- Not-affordable state example (edge case): none required here — locked rows
  carry prereq direction copy instead.

### 4.5 Market (`#market`) — sub-tabs: Prices · Bars

- **Prices**: rows inside authored bands — Copper 1.6 ▲, Iron 2.4 ▲,
  Cassiterite 1.8 ▼, Coal 0.8, Lignite 0.7; Gold 142 and Redstone 64 shown
  as locked-ore hints ("Mine Gold Shafts to reach" / "…Redstone Shafts" —
  copy: "Reachable in Gold Shafts (locked)"). Sell-all row: Σ carried ×
  price = 240×1.6 + 85×2.4 + 12×1.8 + 30×0.8 + 18×0.7 = **646 cr** with a
  "Sell all" action row. Cycle note: "Prices re-roll every 30 min"
  (`marketTuning.tickIntervalMs` = 1,800,000).
- **Bars**: flat sell prices from content `bars` — Copper Bar 30 (carried 4
  → 120 cr), Iron Bar 45, Cassiterite Bar 45, Cinnabar Bar 70, Sulfur Bar 70,
  Ruby Bar 130, Gold Bar 1,700, Redstone Bar 850 (unowned rows show price
  + "smelt to obtain" direction).

### 4.6 Furnace (`#furnace`) — sub-tabs: Recipes · Queue · Rungs

- **Recipes** (icon-flow rows per content `iconFlow: true`): Copper 10 ore →
  1 bar · 60 s; Iron 12 → 1 · 90 s; Cassiterite 12 → 1 · 90 s; Cinnabar 10 →
  1 · 120 s; Sulfur 10 → 1 · 120 s; Ruby 10 → 1 · 150 s; Gold 10 → 1 · 150 s
  (**research-locked** — "Research Gold Smelting"); Redstone likewise.
- **Queue**: rung = Improved (500 cr spent — consistent with lifetime 2,380);
  slot 1/2 Copper batch running (progress 45 s / 60 s bar), slot 2/2 Iron
  running (20 s / 90 s).
- **Rungs**: Basic (owned history), **Improved (current** · 2 slots · ×0.8
  speed), Industrial 5,000 cr (not affordable at 1,240 — direction copy
  "Keep earning — 5,000 cr").

### 4.7 Research (`#research`) — sub-tabs: Nodes · Convert

- **Nodes** (all 5 from content, display order, prereq edges):
  | Node | Cost | Prereq | State at RP 30 |
  |---|---|---|---|
  | Efficient Mining | 25 RP | — | **affordable** |
  | Gold Smelting | 50 RP | Efficient Mining | locked · prereq |
  | Deep Drilling | 60 RP | Efficient Mining | not affordable · 30 RP short |
  | Redstone Smelting | 80 RP | Gold Smelting | locked · prereq |
  | Neutronium Forging | 150 RP | Deep Drilling + Gold Smelting | locked · prereqs |
- **Convert**: bundle row 10,000 cr → 25 RP (`tuning.researchConversion`);
  balance 1,240 → not-affordable direction copy.

### 4.8 Shell / top bar (surface 8 — chrome, always visible)

- Strip: logo mark left (R4 fallback concept) · chips: Credits **1.24K**,
  RP **30**, **Lv 12** + XP bar 42%, shaft **Iron Shafts** · gear button right.
- Nav: bottom thumb bar < 720px (7 slots: Mine, Ore, Tools, Shop, Market,
  Smelt, Research — icon 20px + label 9px, ≥ 44px targets); horizontal tab
  rail ≥ 720px.
- FR-002 satisfied structurally: one strip instance over every section.

### 4.9 Settings overlay (`#settings`)

Rows: **UI size** (3 presets — implement transcribes names from
`UI_SIZE_PRESETS` in `src/lib/viewport.ts`); **Cloud save** ("Not connected —
saves stay on this device."); **Export save** → `#dialog-export`; **Import
save** → `#dialog-import`; **Reset progress** → `#dialog-reset`; **Admin**
("Developer tools") → `#admin`.

### 4.10 Dialogs (surface 10)

- `#dialog-reset` — confirm: "This deletes your mine, ores, and upgrades.
  It cannot be undone." Buttons: Cancel / Reset progress (destructive tint).
  Mock honesty line: "Preview only — nothing is deleted here."
- `#dialog-export` — read-only textarea with a representative save-JSON
  snippet (plausible v6 envelope subset: version, credits, lifetimeEarned,
  backpack, equipped pickaxe), Copy button + toast.
- `#dialog-import` — textarea ("Paste your save JSON"), Import button +
  toast "Import is disabled in this preview."

### 4.11 Dev admin (`#admin`)

- Banner: "Developer preview — not part of the player app." (clearly
  marked, US2 scenario 3).
- Grant rows mirroring the real AdminScreen's section-row structure:
  Currency (set credits), Vein (refill active vein), Research (grant RP) —
  buttons are no-ops with toast, per FR-013 honest copy.
- Visual language identical to the rest of the set (no separate styling).

## 5. OverlayModel

`openOverlay ∈ {null, "settings", "dialog-reset", "dialog-export",
"dialog-import"}`; `lastGameSection` remembers the surface under the overlay;
close → restore. Only one overlay open at a time; opening a dialog from
settings replaces settings (stack depth 1, ponytail ceiling — a real stack
is not needed for 3 dialogs).

## 6. WalkReport

Per hash: `{ hash, surfaceName, sectionVisible, chromeVisible, noHScroll360,
tapTargetsOk, consoleClean, offlineClean, combatClean }`. Summary line per
check + non-zero exit on any failure (research R6). Font/color audit results
are reported as pass/fail rows (SC-006), computed-style checks + source grep.