# Feature Specification: Research Trio with the Steelworks Era Goal (MVP Step 4 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task). The implement step follows the row shape: feature branch **`HOT5/065-research-steelworks`** (slug confirmed here, matching the prior rows' `HOT5/0NN-<slug>` convention) + PR into `coal-era`, auto-merge on green.

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 4 "Research" + the research table in "Coal era numbers"; Feature Ledger row **065** (Orca item **66**). Rows 062 (Coal and power, PR #59 `aa92678`), 063 (Drills, PR #60 `30d058b`) and 064 (Labs + power split, PR #61 `f729398`) are **merged** into `coal-era` — this row spends the science those rows accumulate. Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) **one currency for machine purchases: coal replaces credits** (research is the documented exception the owner's own table defines — research costs SCIENCE, not coal); (3) **the era-end research goal is named "Steelworks"** — the roadmap's "Blast furnace" table row is the era goal, renamed on this branch (the Furnace screen keeps its name; no collision); (4) **no save migration while experimenting** (fresh `SAVE_KEY`, cloud save off); (5) Orca Items only, no Linear; (6) row shape: feature branch + PR into `coal-era`, auto-merge on green, items close at the final coal-era-to-main merge. The village / era-end presentation (houses lighting, next-era preview, era-end mechanic) is row **066**, NOT this row.

## Background

Roadmap v2 reframes the game around power: mine coal → burn it for power → split power between drills and labs → **spend science on a new production method** → reach the next era. MVP Step 4 is the fourth rung: **add the three research items, and show what each does before buying it**. Done when: **every research item visibly changes your production** (on the `coal-era` branch). The roadmap's loop context: step 4 of the loop is "spend science on a new production method. Use it to reach the next era" — this row is the first time science leaves the ledger and becomes production. The owner's own calibration test ("a simple script reached the blast furnace in about 24 to 38 minutes when labs got 40 to 60% of the power") **assumes this trio exists** — row 064 shipped the instrument; row 065 ships the target it aims at.

### Branch state (verified against `coal-era` @ `f729398`)

- **062 shipped**: generators (declarative `content.generators[0]` — burns coal at `burnPerSec` 1/s, makes `powerPerSec` 2/s, `src/content/mining.ts:1135-1146`) settle in `settleGenerators` (`src/engine/power.ts:46-67`); `powerMadePerSec` (`power.ts:110-114`) = count × `powerPerSec`, ZERO when starved; fuel-bound coal protected at every sell path.
- **063 shipped**: drills (`content.drills[0]` — draws 1 power/s, digs `digPerSec` 3 coal/s, `mining.ts:1147-1158`) settle in `settleDrills` (`power.ts:166-188`) with **purchase-order floor rationing** `min(owned, floor(drillPower ÷ draw))`; derived stopped states with reasons (`drillStopReason`, `power.ts:206-213`); `drillDigPerSec` display helper (`power.ts:227-231`).
- **064 shipped**: labs (`content.labs[0]` — draws 2 power/s, makes 1 science/s, `mining.ts:1159-1170`) settle in `settleLabs` (`power.ts:292-310`) into **`mine.power.science`** (Decimal, `model.ts:153-163`); the supply-split allocation (`labPower = supply × p/100`, `drillPower = supply − labPower`, `power.ts:282-290`) with the per-side floor rule; the persisted 0–100% slider (`labSharePercent`, default 0); extended stop-reason taxonomy (`power.ts:327-334`).
- **The power slice**: `PowerState` is OPTIONAL on `MineState` (`model.ts:216`), seeded on every runtime path, read through the graceful-default idiom; the normalizer `powerSlice()` (`power.ts:271-280`) fills every absent field; `parsePower` (`src/engine/save/schema.ts:493+`) defaults missing/malformed fields with a console warning; serialization maps the slice explicitly (024 Decimal-leak lesson). `CURRENT_SAVE_VERSION` stays **20** — 064's three new optional fields rode it without a bump; this row follows the same pattern.
- **Tick chain**: the store settles generators → drills → labs in one elapsed window (`src/state/store.ts:499-501`).
- **Legacy research machinery (030) runs alongside, on a DIFFERENT economy**: `ResearchState { points, researchedNodeIds }` (`model.ts:129-136`) — research POINTS bought from **credits** at the fixed bundle 10 000 cr → 25 RP (`mining.ts:504`); `buyResearchNode` (`src/engine/research.ts`) rejects on unknown id, already-researched, unmet prereqs, mining level below `minMiningLevel`, or unaffordable RP cost; the authored tree (`content.researchNodes`, `mining.ts:1063-1101`) carries legacy effect kinds (`extractionBonus` folded via the resolver's `researchBonus` stage — **do-not-touch**, `unlockRecipe`, `unlockToolTier`); `ResearchScreen.tsx` renders the credits→RP conversion + the legacy tree; `parseResearch` (`schema.ts:416-455`) drops ids not in `content.researchNodes` with a warning.
- **The do-not-touch list is absolute**: `autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`. The legacy research files (`research.ts`, `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`) are NOT on that list — but this row has zero reason to touch them (Scope decision 1).

### Owner numbers (roadmap v2 — first guesses, not simulated)

| Research item | Science cost | Effect (owner's table) | Base rate it overrides |
|---|---|---|---|
| **Better engine** | 200 | each generator makes **3 power** (per second) | generator `powerPerSec` 2 (burn 1 coal/s unchanged) |
| **Better drill bit** | 2 000 | each drill digs **5 coal per second** | drill `digPerSec` 3 (power draw 1/s unchanged) |
| **Steelworks** (owner-named; the roadmap's "Blast furnace" row) | 40 000 | **ends the coal era** | — (era goal; the era-end presentation is row 066) |

Machine prices (coal, from rows 062–064, unchanged by this row): generator 15 × 1.15^k, drill 10 × 1.15^k, lab 50 × 1.15^k.

## Scope decisions (minimal honest choices — flagged for the owner)

These were resolved here rather than left as clarification markers; each is listed under Open Questions for owner confirmation (062/063/064 precedent: recorded choice + mirrored question).

1. **The trio rides NEW declarative coal-era research content — NOT the existing 030 research slice or screen.** The ledger row delegates this explicitly ("Extends the 030 research tree or a new science currency — decide in the spec"). Rationale, all structural: (a) **currency mismatch** — legacy nodes cost research POINTS bought from credits (10 000 cr → 25 RP); the trio costs SCIENCE (`mine.power.science`, 064) — one `buyResearchNode` cannot serve both without branching a shared legacy reducer on node identity; (b) **effect semantics mismatch** — legacy effects unlock extraction bonuses / smelting recipes / tool tiers on the legacy economy; the trio overrides machine rates and marks an era goal; (c) **UI mismatch** — `ResearchScreen` renders the credits→RP conversion and the legacy tree; the coal-era trio belongs to the power loop's surface; (d) **validator entanglement** — `parseResearch` drops ids absent from `content.researchNodes`, so adding coal-era ids there would mix two id spaces in one validated slice and one screen. Implementation shape (the plan step's call, the contract fixed here): a new authored content array of coal-era research items + completion flags as a new OPTIONAL field on the power slice (Scope decision 2) + pure buy/effect helpers beside the power engine. Legacy research files take zero diff. **Flagged as Q1.**
2. **Completion flags ride the OPTIONAL power slice as a new field** (`mine.power.researchedIds` — bounded native string ids, graceful default `[]`), following the 062/063/064 optional-field pattern exactly: seeded on every runtime path, parsed with per-field warning + default, unknown ids dropped (the `parseResearch` precedent — an id no longer in content must not wipe the save), serialization mapped explicitly. **NO schema-version bump (stays v20), NO migration** (owner sandbox decision; the migration decision is deferred to merge time, as in 062–064). The flags are identity, not quantity — the bounded-native-counter precedent (R9) applies, not the Decimal rule.
3. **Steelworks' observable effect in THIS row is the era-goal completion marker, not a production change.** The owner's table gives Steelworks no production effect ("ends the coal era"); the era-end presentation — village lights, next-era preview, the era-end mechanic itself — is row 066's scope, and the dispatch forbids pulling it forward. On 065, buying Steelworks MUST still visibly change something on screen: the era goal (always visible per Constitution XIII) flips from "the goal" to "achieved" — a visible state/copy change stating the coal era is complete, with the next-era preview explicitly deferred to 066. Reading of the done-when ("every research item visibly changes your production"): the two rate items satisfy the production half literally (power made/s and coal/s visibly jump); Steelworks satisfies "shows its effect before buying it" + "visibly changes" via the era-goal marker — its production consequence (what the era end DOES to production) is 066's mechanic. **Flagged as Q2.**
4. **Flat, one-time science costs; exact deduction.** The owner's table gives FIXED science costs (200 / 2 000 / 40 000) — no scaling curve: the ×1.15^k exponent pattern of 062–064 exists because those machines have an owned count; a research item is bought at most once, so there is no count to exponentiate. Each purchase deducts its cost EXACTLY from `mine.power.science` (affordable at equality — Decimal comparison, no float drift; 062 precedent); a purchase of an already-researched item is rejected with nothing consumed (same state reference — `buyGenerator`/`buyResearchNode` precedent).
5. **Steelworks is gated behind the other two; the rate items are not gated.** Recorded choice: Steelworks requires Better engine AND Better drill bit to be researched first (prereq ids as data — the 030-proven shape, one field); Better engine and Better drill bit carry no prereqs (the cost ladder self-orders them: 200 ≪ 2 000 — a player cannot rationally reach 2 000 science without having banked past 200). Rationale: the era goal is the trio's CULMINATION — the roadmap's own 24–38-min calibration assumes the full trio was bought, and ungated Steelworks allows the degenerate skip (hoard 40 000 science, end the era without ever buying a production method, never seeing the two rate effects). The gate is DATA + one membership check, stated on screen — no buried goal (Constitution XIII: the requirement is always visible, never hidden). **Flagged as Q3.**
6. **Effects are live rate overrides with ABSOLUTE authored values, read at derivation time.** "Each generator makes 3 power" / "each drill digs 5 coal per second" are read as REPLACEMENTS of the base rates (generator 2 → 3 power/s; drill 3 → 5 coal/s), not multipliers or additions — the table states absolute outcomes. Burn (1 coal/s) and power draw (1 power/s) are UNCHANGED — the owner's table does not touch them, and inventing a cost change would fabricate content. Effects take hold IMMEDIATELY (030's precedent): the engine derives effective rates by reading the completion flags at every rate derivation — nothing derived is stored, so flags, rates and the panel can never disagree.
7. **How upgraded rates flow through the existing settles — no allocation change, no do-not-touch diff.** Research changes RATE INPUTS, not allocation math: `powerMadePerSec` reads the effective generator power rate (flag researched → 3, else 2), so the supply the 064 split divides grows; `settleDrills`/`drillDigPerSec` read the effective dig rate (flag researched → 5, else 3), while the floor-rationing capacity math still divides the unchanged 1-power draw. `settleLabs`, the split, the floor rule, the purchase order, the stop-reason taxonomy and the slider are UNTOUCHED — they consume the derived rates without knowing research exists (the 063/064 composition seam holds: Principle XI — pure helpers beside the power engine, the resolver is not forked; the legacy `researchBonus` resolver stage is not involved). The observable consequence: a supply jump starts previously-stopped machines at the SAME slider position (floor rule re-derives; auto-restart by construction — no persisted enable flag), and `unused/s` recomputes honestly.
8. **No offline settlement change, no balance tuning in this row.** Science is still produced only while the app runs (062 FR-013 / 063 FR-010 / 064 FR-011 precedent; row 067 owns offline rules for the power loop). The owner's numbers are adopted UNCHANGED as explicit declarative knobs — the document says they are unsimulated first guesses, and the roadmap's 24–38-min test is the calibration target for a later tuning pass, not this row's work (064 Scope decision 6 posture continues; the plan step may propose a simulation pass if the owner wants one).
9. **Pre-purchase preview: the information content is fixed here; the layout is the `/frontend-design` gate's call.** Every item shows what it does BEFORE it is bought — the authored effect description plus the derived current-rate context (e.g. "each generator makes 3 power — currently 2" becoming "researched" after purchase), and the science balance next to the costs. This row touches the visual/interactive surface (research list, preview copy, buy controls, era-goal marker), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time (063/064 precedent); data/engine-only parts are exempt.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The first research: Better engine turns science into power (Priority: P1)

The player has banks of science from running labs (064) and sees the research list: Better engine — 200 science, with its preview already stating what it does ("each generator makes 3 power — currently 2"). They buy it: science deducts exactly 200, the item shows as researched, and the effect is IMMEDIATE and VISIBLE — power made/s climbs from 2 × generators to 3 × generators; at the same slider position, previously-stopped drills or labs now fit the allocation and start (floor rule re-derives); coal/s and science/s climb with the freed supply. This is the done-when's first item, end to end: preview before buying, visible production change after.

**Why this priority**: The core of the row — science becomes production, and the first rate item proves the loop the roadmap describes ("spend science on a new production method").

**Independent Test**: A seeded engine run (no browser) from a funded state: buy Better engine at exactly 200 science, assert the deduction is exact, assert the effective generator power rate reads 3, assert `powerMadePerSec` becomes 3 × count, assert running machine counts and coal/s rise at a fixed slider position, and assert a second purchase is rejected with science untouched. Delivers the core value on its own.

**Acceptance Scenarios**:

1. **Given** 200+ science and 2 fueled generators (4 power/s at base), **When** the player buys Better engine, **Then** science deducts exactly 200, the item shows as researched, and power made/s becomes 6 (3 × 2) with the burn rate unchanged (2 coal/s).
2. **Given** the purchase with the slider at 0% and 1 owned drill that was stopped for supply, **When** the next window settles, **Then** the drill's allocation grew enough to run it (it restarts with no player action — auto-restart by construction) and coal/s reflects 3 base dig rate × running drills.
3. **Given** Better engine already researched, **When** a second purchase is attempted, **Then** nothing is consumed — science is untouched and the state is unchanged (reject path).
4. **Given** fewer than 200 science, **When** the buy control renders, **Then** it is disabled and the player can still read the item's effect preview (the preview is never gated on affordability).
5. **Given** the generators are starved, **When** Better engine is researched, **Then** power made/s stays 0 (starved wins over rate) and the starved reason persists until fuel returns — the research does not resurrect supply from nothing.

---

### User Story 2 - The drill ladder: Better drill bit makes every running drill dig faster (Priority: P1)

Mid game: the player watches science climb toward 2 000. The research list shows Better drill bit with its preview ("each drill digs 5 coal per second — currently 3"). They buy it: science deducts exactly 2 000, and every RUNNING drill's dig rate jumps 3 → 5 — the coal/s readout climbs immediately at the same slider position and the same running-drill count (the power draw per drill is unchanged, so the allocation math and the stopped counts do not move from the purchase itself). The player reads the two rate items side by side before buying either — that reading IS the pre-purchase preview requirement.

**Why this priority**: The done-when demands every research item visibly change production; the bit is the second item and the one that changes the coal side of the loop directly.

**Independent Test**: Seeded engine run: buy Better drill bit at exactly 2 000 science; assert the deduction is exact; assert `drillDigPerSec` becomes 5 × running count while `drillsRunning` and the power allocation are unchanged by the purchase; assert a re-purchase is rejected with nothing consumed. UI test asserts the preview text is present before purchase and the researched state after.

**Acceptance Scenarios**:

1. **Given** 2 000+ science and 3 running drills (9 coal/s at base), **When** the player buys Better drill bit, **Then** science deducts exactly 2 000 and coal/s becomes 15 (5 × 3) with the same 3 drills running and the same power allocation.
2. **Given** the bit purchased while some drills are stopped (diverted or supply), **When** time settles, **Then** the stopped counts are whatever the unchanged allocation yields (the purchase itself moves no machine) and each running drill digs 5/s.
3. **Given** Better drill bit already researched, **When** a second purchase is attempted, **Then** nothing is consumed.
4. **Given** science below 2 000, **When** the list renders, **Then** the buy control is disabled and the preview (effect + current rate) is fully readable.

---

### User Story 3 - The era goal: Steelworks completes the coal era (Priority: P2)

Late game: 40 000 science banked. Steelworks sits at the end of the research list — always visible as the era's goal (Constitution XIII: no buried goal, no countdown) — with its preview ("ends the coal era"), its cost, and, until the other two are researched, its requirement stated on screen. Once Better engine and Better drill bit are researched, Steelworks becomes buyable: the player buys it for exactly 40 000 science, and the era-goal state flips visibly on screen — the coal era is marked complete. What the era end DOES next (village, next-era preview, production consequences) is row 066; this row's obligation is the purchase, the gate, and the visible marker.

**Why this priority**: The era goal is the row's headline, but its 065-visible effect (the marker) is the smallest of the three items', and the done-when's production-change clause is fully carried by US1+US2 — Steelworks can ship last within the row.

**Independent Test**: Seeded engine run: with the other two unresearched, assert a Steelworks purchase is rejected with science untouched; research the two items, assert the purchase succeeds at exactly 40 000 science deducted and the era-goal state reads achieved; UI test asserts the requirement is visible while gated and the marker flips after purchase.

**Acceptance Scenarios**:

1. **Given** Better engine or Better drill bit unresearched, **When** a Steelworks purchase is attempted (even with 40 000+ science), **Then** nothing is consumed and the screen states the requirement — the gate is visible, never silent.
2. **Given** both rate items researched and 40 000+ science, **When** the player buys Steelworks, **Then** science deducts exactly 40 000 and the era-goal state flips to achieved with a visible marker on screen.
3. **Given** Steelworks researched, **When** the list renders, **Then** it shows as researched (the goal state persists across reload — the flags ride the save).
4. **Given** the era-goal marker rendered, **When** row 066 later builds the era-end presentation, **Then** 065's marker is a state flip the 066 presentation builds on — 065 ships no village, no next-era preview, no era-end ceremony (scope boundary).

---

### Edge Cases

- **Buy at exactly the price**: affordable at equality (200 / 2 000 / 40 000 science exactly) — Decimal comparison, no float drift (062 precedent).
- **Double purchase / double dispatch**: already-researched item rejects with the SAME state reference and nothing consumed (the repo-wide reject convention; `buyResearchNode` precedent).
- **Steelworks gate**: prereq unmet → reject, nothing consumed; the requirement copy is always visible while gated (no buried goal). After the gate opens it behaves like any other item.
- **Science spent while labs run**: settlement adds and purchases deduct in the same state chain — the next settle adds to the post-purchase balance; science never goes negative (the affordability check gates the deduct).
- **Supply jump re-derives allocation at the same slider position**: floor rule + purchase order unchanged; previously-stopped machines restart without player action; `unused/s` recomputes; stop reasons clear by construction (derived, never persisted).
- **Research while starved**: effective rates change but supply is 0 — starved reason wins (precedence unchanged from 064); the research becomes visible the moment fuel returns.
- **Slider at the recorded default (0%)**: the engine purchase's extra supply goes entirely to drills — production still visibly changes (coal/s rises); labs stay stopped with the no-allocation reason until the player moves the slider (064's decision instrument is untouched).
- **Reload**: researched flags persist (they ride the save); rates stay upgraded across restart; a save missing the field loads the `[]` default with a console warning — never an error (`loadGame` boundary invariant).
- **Malformed `researchedIds`**: non-array, non-string entries, or ids no longer in content → entry dropped / field defaulted to `[]` with a console warning (`parseResearch` precedent — a bad field must not wipe the rest of the save).
- **Serialize must map the slice explicitly**: the 024 lesson — the power-slice serializer maps every field by hand; the flags field is added to that map (a spread would leak the new field or, worse, a Decimal sibling).
- **Large science amounts**: 40 000+ accumulation and costs are Decimal through the wrapper — no native float arithmetic on the science channel (Constitution III).
- **Id-space separation**: coal-era item ids are their own space — they never appear in `content.researchNodes`, never reach the legacy `ResearchScreen` or `parseResearch`, and the legacy validator's uniqueness rules are not re-pointed; the new content array carries its own load-time uniqueness validation.
- **Combat-regex smoke gate**: the new UI copy ("Better engine", "Better drill bit", "Steelworks", "researched", preview strings) must pass the standing combat-vocabulary gate — no regression.
- **Label uniqueness**: the research buy controls' accessible names must not collide with the existing generator/drill/lab buy labels or the smoke test's `/Buy a generator/i` (063/064 lesson).
- **Robots/legacy untouched**: research never touches robot, vein, backpack, site, shaft, resolver or inventory state; the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) takes zero diff; the legacy research machinery takes zero diff too.
- **No era-end mechanics creep**: 065 ships the marker only — no village lights, no next-era preview, no production consequence of the era ending (066's scope); the marker's copy must not promise 066's presentation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The player MUST be able to buy each of the three research items ONCE for its authored FLAT science cost — Better engine 200, Better drill bit 2 000, Steelworks 40 000 (`mine.power.science`) — with the buy control disabled below cost; a purchase MUST deduct the cost exactly (affordable at equality, Decimal comparison); a purchase of an already-researched item MUST be rejected with nothing consumed (same state reference).
- **FR-002**: Effects MUST take hold immediately and be derived live — nothing derived is stored: Better engine researched ⇒ the effective generator power rate is 3/s (burn stays 1 coal/s); Better drill bit researched ⇒ the effective drill dig rate is 5 coal/s (power draw stays 1/s); Steelworks researched ⇒ the era goal reads achieved. The base content values (2 / 3) are NOT edited — overrides compose over them.
- **FR-003**: Every item MUST show what it does BEFORE it is bought — the authored effect description plus the current-rate context — and MUST show a researched state after purchase; the preview MUST be readable regardless of affordability (never gated).
- **FR-004**: Production change MUST be visible on screen: after Better engine, the power-made readout reflects 3 per generator and the downstream coal/s / science/s reflect the grown supply; after Better drill bit, the coal/s and drill-rate readouts reflect 5 per running drill; after Steelworks, the era-goal state flips visibly (marker/copy change). Exact placement and presentation are the `/frontend-design` gate's call; the required information content is fixed here.
- **FR-005**: Steelworks MUST be gated behind Better engine AND Better drill bit being researched (Scope decision 5); the gate MUST be visible on screen while unmet (requirement copy, not a silent disable) and the reject MUST consume nothing.
- **FR-006**: Completion flags MUST ride the OPTIONAL power slice as a new field (bounded native string ids, graceful default `[]`, Scope decision 2): seeded on every runtime path, parsed per-field with warning + default, unknown ids dropped (never throws), serialization mapped explicitly; NO schema-version bump (stays v20) and NO migration on this branch (owner sandbox decision; deferred to merge time).
- **FR-007**: Allocation and rationing MUST be unchanged: the 064 supply split, the 063/064 floor rule, purchase order, stop-reason taxonomy and slider semantics take zero diff; research enters the settles ONLY as effective-rate reads inside `powerMadePerSec` / `settleDrills` / `drillDigPerSec` (Scope decision 7); the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) takes zero diff, and the legacy research machinery (`research.ts`, `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`) takes zero diff.
- **FR-008**: The trio MUST be declarative content (Principle II): each item is one data entry (id, display name, player-facing effect description, science cost, effect descriptor, prereq ids) in a new coal-era content array with load-time validation (unique ids, positive Decimal costs, valid effect targets, exactly one era-goal item); adding or rebalancing an item is a data edit, never an engine edit; the engine interprets the effect kinds generically (rate override target + value; era goal).
- **FR-009**: All science quantities (costs, balance, deductions) and the override rate values MUST be `Decimal` via the project wrapper — no native float arithmetic on unbounded quantities; the flags are bounded identity strings (R9 precedent), not quantities.
- **FR-010**: The purchase and the effect reads MUST be pure and deterministic — elapsed supplied by the caller, no `Math.random()`, no `Date.now()` under `src/engine/`; seeded tests reproduce exact science/rate outcomes (Constitution IV).
- **FR-011**: Research purchases are the ONLY sink science gains this row: science stays un-sellable, un-transferable, never in an inventory channel; coal stays fuel-bound and never sellable (062/063/064 bindings stand); no storage cap on science.
- **FR-012**: Labs MUST NOT settle offline in this row — research effects apply to on-screen production only; row 067 owns offline rules for the power loop (062/063/064 precedent).
- **FR-013**: This row touches the visual/interactive surface (research list, previews, buy controls, researched states, era-goal marker), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time (Scope decision 9); data/engine-only parts are exempt.
- **FR-014**: No code comments in any code this row writes or any code example in its artifacts (owner rule) — self-documenting code only; the standing combat-regex smoke gate passes with the new copy.

### Key Entities

- **Research item** (content): one authored data entry — id, display name, player-facing effect description (doubles as the pre-purchase preview copy), flat science cost (Decimal), effect descriptor (rate override: target + absolute value | era goal), prereq ids (Steelworks only, Scope decision 5). Display order = the owner's table order.
- **Researched flags** (state): the bounded string-id list on the power slice — which items are bought; default `[]`; persists across save/reload; identity, not quantity.
- **Science** (state, from 064): the Decimal balance on the power slice — for the first time SPENT this row (FR-001); still never sellable or in inventory (FR-011).
- **Effective rates** (derived): base content rates overridden by researched flags — generator power/s (2 → 3), drill dig/s (3 → 5); burn (1 coal/s) and draw (1 power/s) unchanged; read at every derivation, never stored (FR-002).
- **Era-goal state** (derived): the coal era's goal is Steelworks — unmet / gated (requirement visible) / achieved; drives the on-screen marker (FR-004/FR-005); never persisted beyond the flags.
- **Allocation** (derived, unchanged from 064): the supply split + per-side floor rule — consumes the effective rates without knowing research exists (FR-007).

#### Non-goals / Scope boundaries

- **No village, no next-era preview, no era-end ceremony** — row 066 owns the era-end presentation; 065 ships the purchase, the gate and the visible marker only (Scope decision 3).
- **No research paths or choices between branches** — the owner's "improve later"; the trio is one linear ladder this row.
- **No balance tuning** — the owner's numbers are adopted unchanged as explicit knobs (Scope decision 8); a tuning pass is later work if the owner asks.
- **No legacy research change** — the 030 tree, screen, RP conversion and validators take zero diff (Scope decision 1).
- **No save migration / version bump** — FR-006; the migration decision is deferred to merge time.
- **No offline settlement** — row 067 (FR-012).
- **No research effect on costs** — burn, draw and machine prices are unchanged by research (Scope decision 6).
- **No science storage cap, no other science sinks** — FR-011.
- **No coal sellability change** — 062/063/064 bindings stand.
- **No removal or repurposing of legacy systems** — do-not-touch list absolute (FR-007).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, item 66)**: Each of the three items shows its effect BEFORE purchase (description + current-rate context), and each purchase visibly changes the on-screen state: Better engine → power made/s reads 3 per generator (2 × N → 3 × N) with downstream coal/s and science/s rising; Better drill bit → coal/s reads 5 per running drill (9 → 15 at 3 running drills); Steelworks → the era-goal state flips visibly to achieved. On the `coal-era` branch.
- **SC-002 (cost exactness)**: Purchases deduct exactly 200 / 2 000 / 40 000 science; the buy control is disabled below cost; a re-purchase deducts nothing; a gated Steelworks purchase deducts nothing.
- **SC-003 (regression safety)**: With the flags at their default `[]`, every shipped 062/063/064 outcome is unchanged — the drills and labs suites pass unmodified; the split, floor rule, prices and reasons take zero diff.
- **SC-004 (persistence)**: Researched flags survive a save/reload round-trip; a save with a missing or malformed field loads the `[]` default (unknown ids dropped) with a console warning, never an error; `loadGame` never throws; schema stays v20.
- **SC-005 (determinism + gates)**: Seeded engine tests reproduce exact science/rate outcomes; typecheck, lint and the CI test suite are green on the implement commit (tests CI-only per owner policy).
- **SC-006 (legacy isolation)**: Zero diff under the do-not-touch list AND the legacy research files (`research.ts`, `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`); the combat-regex smoke gate passes with the new copy.
- **SC-007 (science isolation)**: Science is spendable only on research purchases; no sell/transfer path reaches it; it never appears in any inventory channel.
- **SC-008 (gating visible)**: Steelworks is unbuyable until both rate items are researched; the requirement is stated on screen while gated; after the gate opens the purchase succeeds at exactly 40 000.
- **SC-009 (row shape)**: The row ships on `coal-era` via the feature branch `HOT5/065-research-steelworks` + PR into `coal-era` (auto-merge on green; the specify step commits directly), with the `/frontend-design` gate cleared before any UI edit and Feature Ledger row 065 updated at implement time.

## Constitution Check (v3.1.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.1.0 — Principles I–XIII).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 065 (Orca item 66); flow continues plan → tasks → implement on the row's branch shape. |
| II. Data-Driven Content | ✅ | FR-008 — the trio is declarative data (id, name, description, cost, effect, prereqs); adding/rebalancing = data edit; the engine interprets effect kinds generically; new items never require an engine edit. |
| III. Decimal Everywhere | ✅ | FR-009 — science costs, the balance and override rate values are `Decimal` via the wrapper; the flags are bounded identity strings (the documented bounded-native precedent), not unbounded quantities. |
| IV. Deterministic Engine | ✅ | FR-010 — purchase and effect reads are pure; elapsed is an input; no `Math.random()`/`Date.now()` under `src/engine/`; seeded tests assert exact outcomes (SC-005). |
| V. Save Versioning | ✅ | FR-006 — a new OPTIONAL field with graceful defaults is non-breaking (the 062/063/064 pattern); no migration while experimenting is the owner's binding sandbox decision; unknown ids drop with a warning; `loadGame` never throws; the migration decision is made at merge time. |
| VI. Incremental Slices | ✅ | US1 alone is the MVP core (science becomes production); US2 adds the second rate item; US3 adds the era goal. Each independently testable and shippable. |
| VII. Player-Respecting Design | ✅ | FR-003/FR-004/FR-005 — every effect is shown BEFORE purchase; every purchase's production change is visible; the Steelworks gate is stated on screen, never silent; the player's researched flags are never silently reset (persisted). |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | Reuses the power slice, the optional-field/parse/serialize pattern, the reject-path convention, the 030 prereq shape, and the effective-rate read seam; flat one-time costs mean no curve machinery; no derived state stored; era-end presentation, research branches, tuning, offline rules and any legacy change all explicitly deferred to their own rows/owners. |
| XI. Composable Extraction Resolver | ✅ | FR-007 — the resolver is not forked; research never touches the extraction pipeline (the legacy `researchBonus` stage is not involved); the settle functions gain effective-rate reads only; the do-not-touch list takes zero diff; no combat code anywhere (standing combat-regex gate). |
| XII. Frontend-Design Gate | ✅ | FR-013 — this row touches the UI surface (research list, previews, buy controls, era-goal marker); the gate MUST be cleared before implementation begins (data/engine-only parts exempt). |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | The era's goal (Steelworks) is always visible — shown from the start, gate stated, no countdown, no buried mechanic; research is the era's progression lever; the allocation decisions of 064 keep working untouched and their trade-offs stay visible while research changes the rates behind them. |

## Assumptions

- **Owner numbers adopted unchanged**: the roadmap says the numbers are unsimulated first guesses; the 24–38-min blast-furnace test assumes this trio + instant buying, so it is the calibration target for a later tuning pass, not this row's work (Scope decision 8). The owner may redirect at the specify report.
- **Override reading — absolute replacement values**: "each generator makes 3 power" / "each drill digs 5 coal per second" replace the base rates (2 → 3, 3 → 5); they are not multipliers (×1.5 / ×1.67 would give different numbers) and not additions. The table states absolute outcomes, and the base content stays untouched so an unbought game is byte-identical to shipped behavior.
- **Burn and draw unchanged**: the owner's table does not mention generator fuel cost or drill power draw changing — inventing a cost change would fabricate content; research only raises output per unit.
- **Flat science costs**: the research table gives fixed costs with no exponent pattern (unlike the machine tables) — one-time items have no owned count to scale by.
- **Steelworks naming**: "Steelworks" everywhere on this branch (owner decision 2026-12-23) — never "blast furnace" in UI copy; the Furnace screen (029 smelting) keeps its name.
- **Effects take hold immediately** (030 precedent) — live reads at every rate derivation; no transition animation or delayed application is required.
- **Display order = the owner's table order** (engine, bit, Steelworks); the list shows all three from game start (always-visible goal).
- **Preview copy**: authored description + derived current-rate context ("currently 2" → "currently 3" after the sibling purchase); exact layout/placement is the frontend-design gate's decision — the information content is fixed by FR-003/FR-004.
- **The 065 era marker is minimal**: a visible state flip (goal → achieved) with copy that does not promise row 066's presentation (village, next-era preview); 066 builds the ceremony on the persisted flag.
- **Settlement order unchanged**: generators → drills → labs within the tick (`store.ts:499-501`); research changes rate inputs only, so the composition seam and the same-elapsed-window contract hold as shipped.
- **Power remains a flow**: no power stock is stored; the supply jump from Better engine propagates through the existing derived helpers with no new state.
- **Id spaces**: coal-era research item ids are authored in the new content array and validated there; they share no id space with `content.researchNodes` (FR-007/Edge Cases keep the separation).

## Open Questions

Three questions are put to the owner NOW (per the dispatch: ask ALL now; there are no questions later in this flow). Each mirrors a recorded Scope decision — an answer confirming it leaves the spec as written; a different answer amends the recorded decision before the plan step.

- **Q1 — trio placement and mechanism (Scope decisions 1/2)**: **Recorded choice**: NEW declarative coal-era research content (its own content array: id, name, effect description, science cost, effect descriptor, prereqs) with completion flags as a new OPTIONAL field on the power slice (`mine.power.researchedIds`, default `[]`, no schema bump, no migration) — the legacy 030 research tree, screen, RP conversion and validators take zero diff. Rationale: different currency (science vs credits-bought RP), different effect semantics (machine rate overrides + era goal vs extraction/smelting/tool unlocks), different screen, and the legacy id validator would entangle the two loops. **Owner: confirm the new-content choice, or do you want the trio to ride the existing 030 research slice/screen instead (which would mean re-pointing the legacy buy path, screen and validators to two currencies)?**
- **Q2 — Steelworks' observable effect in this row (Scope decision 3)**: **Recorded choice**: Steelworks' 065-visible effect is the ERA-GOAL MARKER — buying it flips the always-visible coal-era goal to "achieved" on screen; it carries no production change, because the owner's table gives it none and the era-end presentation (village, next-era preview, production consequences) is row 066. The done-when's "visibly changes your production" is carried literally by the two rate items. **Owner: confirm marker-only for 065, or do you want Steelworks to also carry a production effect (which would be inventing a number the owner's table does not state)?**
- **Q3 — Steelworks gating (Scope decision 5)**: **Recorded choice**: Steelworks requires Better engine AND Better drill bit researched first (prereq ids as data; requirement stated on screen while gated); the two rate items are ungated (the cost ladder self-orders them). Rationale: the era goal is the trio's culmination — the roadmap's own calibration assumes the full trio — and ungated Steelworks allows ending the era without ever seeing the two production effects. **Owner: confirm the gate, or should all three be buyable in any order once affordable (a player could end the era first)?**