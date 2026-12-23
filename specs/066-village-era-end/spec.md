# Feature Specification: Village & Era End (MVP Step 5 — coal era)

**Feature Branch**: `coal-era` — experimental sandbox branch; spec artifacts commit directly to it (no per-row feature branch, no PR for the specify step, per the dispatch task). The implement step follows the row shape: feature branch **`HOT5/066-village-era-end`** (slug confirmed here, matching the prior rows' `HOT5/0NN-<slug>` convention) + PR into `coal-era`, auto-merge on green.

**Created**: 2026-12-23

**Status**: Draft

**Input**: Owner's roadmap v2 document "Infinity Miner roadmap: power to the stars" (Dec 22, 2026, posted verbatim in the coordinator chat 2026-12-23) — MVP Step 5 "The village" + "Next after the MVP: deeper shafts" + "Later eras" table; Feature Ledger row **066** (Orca item **67**). Rows 062 (Coal and power, PR #59 `aa92678`), 063 (Drills, PR #60 `30d058b`), 064 (Labs + power split, PR #61 `f729398`) and 065 (Research trio, PR #62 `45a48a2`) are **merged** into `coal-era` — this row is the MVP's presentation capstone: it turns the shipped power loop into visible growth (the village) and a visible finish (the era end). Binding owner decisions (roadmap v2 approval, 2026-12-23): (1) the `coal-era` branch is an experimental sandbox — old systems may be replaced freely; (2) one currency for purchases — coal; (3) **the era-end goal is named "Steelworks"** — never "blast furnace" in UI copy (the Furnace screen keeps its name); (4) **no save migration while experimenting** (fresh `SAVE_KEY`, cloud save off); (5) Orca Items only, no Linear; (6) row shape: feature branch + PR into `coal-era`, auto-merge on green, items close at the final coal-era-to-main merge. **NO QUESTIONS RULE (owner, 2026-12-23)**: no owner questions on this row — every genuinely ambiguous scope point takes a coherent minimal choice recorded under "Scope decisions" and flagged in the specify report; the owner may redirect at the report.

## Background

Roadmap v2 reframes the game around power: "You grow a civilization's power, from one coal stove to the energy of a star." MVP Step 5 is **"The village"**: (1) **light more houses when total power reaches 25, 50 and 100**; (2) **show the blast furnace as the goal from the start** — the goal this branch names **Steelworks**. Done when: **building the furnace ends the era with a clear preview of the next one** (on the `coal-era` branch). Improve later: "village needs that unlock bonuses" — OUT of this row (noted only, per the dispatch). The next era per the owner's document is **Industry**: "The blast furnace lets you make better equipment, which lets you dig deeper and discover new resources. This starts the Industry era." (on this branch that sentence names Steelworks), with the deeper-shaft discoveries (iron, copper, tin, nickel at 50/150/300/500 m — unsimulated first guesses) and the later-eras table ("Industry | Blast furnace, automated factories | A city"). Constitution XIII is binding and this row IS its presentation clause: "An era ends through research and opens the next"; "**the current era's goal and a preview of the next are shown from the start**" — no countdown timers, no hidden deadlines, no buried objectives.

### Branch state (verified against `coal-era` @ `45a48a2`)

- **062 shipped**: the generator (`content.generators[0]` — burns 1 coal/s, makes `powerPerSec` 2/s, `src/content/mining.ts:1151-1162`); `powerMadePerSec` (`src/engine/power.ts:110-116`) = count × effective rate, ZERO when starved; `buyGenerator` (`power.ts:141-158`) increments `generatorCount` **purchase-only** — the count is monotone by construction (no sell path exists on the branch).
- **063 shipped**: drills (`content.drills[0]`, draw 1 power/s, dig 3 coal/s) with purchase-order floor rationing and derived stop reasons (`power.ts:160-264`).
- **064 shipped**: labs (`content.labs[0]`, draw 2 power/s, 1 science/s) and the persisted 0–100% slider (`labSharePercent`, `power.ts:266-389`) — the split allocates the MADE supply between drills and labs; **generation is slider-independent** (the slider redistributes consumption, never production).
- **065 shipped**: the coal-era research trio (`content.coalResearch`, `mining.ts:1186-1211` — Better engine 200 → generator 3 power/s; Better drill bit 2 000 → drill 5 coal/s; **Steelworks 40 000 science, prereqs `[better-engine, better-drill-bit]`, `effect: { kind: "eraGoal" }`**); completion flags on the OPTIONAL power slice (`mine.power.researchedIds`, `src/engine/model.ts:153-162`, default `[]`); `buyCoalResearch` (`power.ts:409-431`, one-time, exact deduction, gate-visible reject); `coalResearchViews` (`power.ts:439-451`); the effective-rate read seam `rateOverrideValue` (`power.ts:395-407`); `CoalResearchPanel` (`src/ui/components/CoalResearchPanel.tsx`) renders **all three items from a fresh game** — including the Steelworks row with its "Requires Better engine + Better drill bit" copy (verified by the 065 fresh-render test, `tests/unit/ui/CoalResearchPanel.test.tsx:45-64`) — and flips the era row to "Coal era complete" once researched (`CoalResearchPanel.tsx:48-55`; the 065 suite also proves the marker rides a save/export/import round-trip, test lines 104-139). **065's marker copy deliberately promises nothing**: the suite asserts the research panel contains no `/village/i` and no `/next era/i` text (test lines 125-126) — that scope boundary is 066's opening.
- **The power slice**: `PowerState` is OPTIONAL on `MineState`, seeded on every runtime path, read through the graceful-default idiom; the normalizer `powerSlice()` (`power.ts:278-288`) fills every absent field; `parsePower` (`src/engine/save/schema.ts:494+`) defaults missing/malformed fields with per-entry warnings (unknown ids dropped, `schema.ts:563-588`); serialization maps the slice explicitly (`schema.ts:744`). `CURRENT_SAVE_VERSION` stays **20** — 062–065's optional fields rode it without a bump.
- **Mine screen layout**: the bottom action zone stacks the first-run hint, `CoalResearchPanel`, `PowerPanel` (the status strip + buy controls), the Mine button and Resurvey (`src/ui/screens/MineScreen.tsx:178-218`). The village surface joins this zone (Scope decision 6).
- **Standing gates**: the combat-regex smoke gate (`tests/smoke/app.test.tsx:22`) fails the build on the whole words `HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit stones?|tower|floor|zone` — the new copy (village, houses, Industry, preview lines) must pass it; the buy-label uniqueness lesson (063/064/065) applies to any new control.
- **The do-not-touch list is absolute**: `autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`. The legacy research machinery (`research.ts`, `ResearchScreen.tsx`, `parseResearch`, `content.researchNodes`) stays zero-diff per the 065 precedent.

### Owner numbers (roadmap v2 — first guesses, not simulated)

| Milestone | Total power | Generators needed (base 2/s) | Generators needed (Better engine, 3/s) |
|---|---|---|---|
| Houses light, step 1 | 25 | 13 | 9 |
| Houses light, step 2 | 50 | 25 | 17 |
| Houses light, step 3 (village fully lit) | 100 | 50 | 34 |

The era goal: Steelworks — 40 000 science (065), gated behind the two rate items. The roadmap's 24–38-minute blast-furnace calibration assumes the full trio; the village thresholds sit inside that same play curve (the generator counts above are reachable within it). Numbers are adopted UNCHANGED as explicit content knobs — a tuning pass is later work if the owner asks (065 Scope decision 8 posture).

## Scope decisions (minimal honest choices — flagged for owner visibility)

Resolved here, not left as clarification markers (NO QUESTIONS RULE — the owner may redirect any of these at the specify report; none conflicts with a binding owner decision).

1. **"Total power" = the power-MAKING CAPACITY — generators owned × the effective power rate per generator** (Better engine researched → 3/s, else the base 2/s, read through 065's existing effective-rate seam). NOT the Made/s flow (`powerMadePerSec`): that flow is ZERO when the generators are starved (062's headline behaviour is "you can see the generators running out of coal and fix it") — a flow reading would make the village flicker dark every time coal ran out, and "reaches 25/50/100" reads as a once-crossed achievement ("grow a civilization's power" = what the player has BUILT, not what the wires are carrying this instant). Capacity is **monotone** — `generatorCount` is purchase-only (no sell path on the branch) and the rate override only improves — so houses light once and NEVER darken, with **no persisted lit-house flag needed** (Scope decision 2). The 064 slider is irrelevant to the thresholds by construction: it redistributes the made supply between drills and labs, never generation — village progress must not depend on allocation choices (Constitution XIII keeps the slider a pure allocation instrument). Thresholds 25/50/100 adopted unchanged as authored content.
2. **ZERO new persisted state — everything this row shows is DERIVED.** Houses lit = a pure function of (capacity vs the authored thresholds); the goal presentation = a pure function of (content + science balance); era end = `researchedIds` contains the Steelworks id (065's flag). No new `PowerState` fields, no schema-version change (stays v20), no migration, no `parsePower`/serializer diffs, no new store actions. This is the ponytail rung-1 answer to "new village/era state rides existing slices": the strongest form of riding — no new field can go malformed, wipe a save or need a parse branch, because no new field exists. The derivation's only assumption is the monotonicity of Scope decision 1 (recorded; a future row that adds a sell path must revisit it).
3. **"Shown as the goal from the start" = an era-level goal presentation, added to 065's research row.** Verified state: 065's panel ALREADY renders the Steelworks row from a fresh game (requirement copy visible, test lines 45-64) — the dispatch's premise ("shows it once researched-state exists") does not match the shipped code; what genuinely does NOT exist at frame one is the goal AS THE GOAL: Steelworks named as the coal era's objective with its cost and progress, visible from the first frame of a fresh game before any science exists, per roadmap item 2 and Constitution XIII ("the current era's goal **and a preview of the next** are shown from the start"). This row adds that presentation — name, 40 000-science cost, current science progress, and a one-line teaser of what it opens (the Industry era). The research list stays the buy mechanism (065's surface, zero re-point unless the gate dictates); the goal presentation is a separate surface. The teaser reading of XIII's "a preview of the next" is the coherent minimal choice: a from-the-start naming of the next era satisfies the Constitution, while the roadmap's done-when "clear preview of the next one" arrives in full at the era end (Scope decision 4).
4. **"Ends the era" = a persistent, reload-safe era-end PRESENTATION; everything remains playable.** On this sandbox branch the minimal honest mechanic: researching Steelworks (065's existing purchase — no new buy path, cost or gate) flips the game into a visible era-end state — the coal era marked complete AND the clear Industry preview (name + what the next era opens: better equipment → deeper shafts → new resources, authored from the owner's roadmap wording, re-phrased to name Steelworks, never "blast furnace", per the owner's naming decision). It is derived from the persisted flag → survives save/import round-trips by construction (065's marker machinery carries it). **No reset, no lockout, no production stop**: the Industry era does not exist on this branch (deferred row — "add one era at a time"; the ledger defers Industry until 068's tester feedback), a reset would destroy progress with nowhere to go, and the done-when ("ends the era with a clear preview of the next one") is satisfied by the presentation. A one-shot celebration moment at the purchase instant is optional garnish (the gate's call); the persistent derived state is the requirement. FLAGGED — the most consequential choice in this row.
5. **"Building Steelworks" = purchasing the 40 000-science research item.** The coal era on this branch has no construction mechanic; the roadmap's "building the furnace" maps onto 065's `buyCoalResearch("steelworks")` — the era trigger is that existing one-time purchase. Nothing new is bought, priced or gated this row.
6. **The village lives on the Mine screen as a dedicated new surface; the exact placement and visuals are the `/frontend-design` gate's call.** The Mine screen is where the power loop lives (status strip + research panel, `MineScreen.tsx:178-218`); the village surface joins that zone as its own component (name is the plan step's call). The spec fixes the INFORMATION CONTENT: the houses (lit vs unlit), the current total power against the next threshold, the era-goal line, and the era-end presentation once complete. The era-end presentation renders OUTSIDE the research panel's `.coal-research` scope — 065's suite asserts that panel carries no village/next-era copy, and that boundary test stays meaningful (re-pointing it is a last resort, named in the stale-test audit). The village is NOT a power consumer: allocation math takes zero diff, and "village needs that unlock bonuses" (the roadmap's improve-later) is out of scope.
7. **Declarative content (Principle II)**: the village milestones (thresholds 25/50/100 + houses per milestone) and the era-end preview (next-era display name + preview lines) are authored data entries with load-time validation (strictly ascending thresholds, ≥ 1 house per milestone, exactly one era-end preview entry). Re-tuning a threshold or re-wording the preview is a data edit, never an engine edit; the engine interprets the milestones generically (compare capacity, count lit houses).
8. **Houses per milestone: minimal authored default — one house per milestone (three houses total; the village is fully lit at 100).** The spec fixes the RULE (each milestone lights at least one more house; the lit count is cumulative and monotone; full lighting at the final threshold completes "light a village"); the group sizes are authored content the gate may enlarge (a bigger skyline is a content/visual decision, not an engine change). FLAGGED.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The village lights up as the civilization's power grows (Priority: P1)

The player watches the mine screen as they buy generators: the village surface shows the houses — dark at first — and the current total power against the next milestone. At 13 generators (26 capacity at the base 2/s) the first house group lights; at 25 generators the second; at 50 the third — the village fully lit. Buying Better engine mid-climb raises the capacity per generator (2 → 3), so nine generators (27 capacity) now light the first milestone — the village follows the EFFECTIVE rate, and any milestone crossed in the jump lights at once. The village never darkens: a coal run-out that stops the generators (Made/s reads 0) leaves the lit houses lit, and moving the power-split slider never changes a single house.

**Why this priority**: The row's namesake and the roadmap's first MVP goal ("light a village"); the largest new surface and the visible proof that the power loop grows something.

**Independent Test**: A seeded engine run (no browser): step the generator count across the boundaries — capacity 24 → zero houses lit, 25 → first group lit (at-equality), 49/50 and 99/100 likewise; with Better engine researched, 8 × 3 = 24 stays dark and 9 × 3 = 27 lights the first group; a jump crossing two milestones lights both groups. UI test: fresh render shows the village with zero houses lit and the next-threshold progress; a seeded purchase run lights the groups. Delivers the roadmap item on its own.

**Acceptance Scenarios**:

1. **Given** a fresh game (1 generator, capacity 2), **When** the mine screen renders, **Then** the village shows its houses unlit and the total-power progress toward the 25 milestone.
2. **Given** capacity exactly 25 (e.g. 13 generators at base rate), **When** the screen renders, **Then** the first house group is lit (thresholds light AT equality — the purchase-affordability precedent) and the progress reads toward 50.
3. **Given** capacity 99, **When** the player buys the generator that reaches 100, **Then** the final group lights and the village reads fully lit.
4. **Given** 9 generators with Better engine researched (27 capacity), **When** the screen renders, **Then** the first group is lit (the effective rate 3/s counts) — and with the engine UNresearched at 8 generators (24 capacity), nothing is lit.
5. **Given** the village fully or partially lit, **When** the generators starve (coal runs out, Made/s reads 0) or the slider moves, **Then** no house darkens — the lighting tracks capacity, not the flow or the allocation.
6. **Given** a save/export/import round-trip mid-climb, **When** the game reloads, **Then** the lit state is identical (derived from the persisted generator count — nothing new to corrupt).

---

### User Story 2 - Steelworks ends the coal era with a clear preview of Industry (Priority: P1)

Late game: the player has researched Better engine and Better drill bit (065's gate) and banks 40 000 science. They buy Steelworks — and the era ENDS, visibly: the coal era is marked complete and the game shows a clear preview of the next one — the **Industry** era: Steelworks lets them make better equipment, dig deeper shafts and discover new resources. The presentation persists across a reload (it rides 065's flag). Everything stays playable: the generators keep burning, the drills keep digging, purchases and taps keep working, the village stays lit — the era end is an achievement presentation, not a reset or a lockout.

**Why this priority**: The done-when headline ("building the furnace ends the era with a clear preview of the next one") and Constitution XIII's "an era ends through research and opens the next" — the row's capstone.

**Independent Test**: A seeded engine run: with the two prereqs researched and 40 000+ science, buy Steelworks; assert the era-end state reads complete and is derived purely from the flag (a second purchase is rejected — 065 — and changes nothing); assert production helpers keep returning their post-purchase values (no stop, no reset). UI test: the era-end presentation appears on purchase, names Industry with its preview lines, survives a save/import round-trip, and carries no combat-forbidden word. Delivers the done-when on its own.

**Acceptance Scenarios**:

1. **Given** the prereqs researched and 40 000+ science, **When** the player buys Steelworks, **Then** the era-end presentation appears on the Mine screen: the coal era marked complete plus the Industry preview (name + what it opens), and the goal line flips from "the goal" to achieved.
2. **Given** the era ended, **When** the game reloads (or a save is imported), **Then** the era-end presentation is still shown (derived from the persisted Steelworks flag — no new state).
3. **Given** the era ended, **When** the player keeps playing, **Then** production, purchases, taps and navigation all continue unchanged — nothing is reset, locked or halted; no countdown or timer appears.
4. **Given** the era-end preview copy, **When** the smoke gate renders the app, **Then** no combat-forbidden whole word appears (the standing regex gate), and the copy names Steelworks — never "blast furnace".
5. **Given** a second Steelworks purchase attempt, **When** it is rejected (065's one-time rule), **Then** the era-end state is unchanged and nothing is consumed.

---

### User Story 3 - The goal is visible from the very first frame (Priority: P2)

A fresh player taps Mine for the first coal and sees, beside the power strip, the coal era's goal presented AS the goal: **Steelworks** — 40 000 science — with the current science progress (0 at first) and a one-line teaser of what it opens (the Industry era), per Constitution XIII's "the current era's goal and a preview of the next are shown from the start". The research list below still carries the buyable row with its prereq copy (065); the goal presentation is what makes the era's destination legible before any science exists — no buried goal, no countdown.

**Why this priority**: Constitution XIII's baseline and roadmap item 2 — but the smallest new surface, and 065's research row already carries the row-level visibility; this story adds the era-level presentation.

**Independent Test**: A fresh-render UI test (no engine run): at science 0 on a reset store, the goal presentation is present and readable — Steelworks named, its 40 000-science cost, the zero progress, the Industry teaser — and it is not gated on any research state. After seeding science, the progress reads the balance. Delivers the roadmap item on its own.

**Acceptance Scenarios**:

1. **Given** a fresh game (0 science, nothing researched), **When** the mine screen renders, **Then** the goal presentation shows Steelworks as the coal era's goal with its cost and the Industry teaser — visible before any science accumulates.
2. **Given** science accumulating from labs, **When** the screen renders, **Then** the goal's progress reads the current science balance against the 40 000 cost.
3. **Given** the goal presentation and 065's research row both rendered, **When** the buy-label uniqueness check runs, **Then** no accessible name collides with the existing controls (generator/drill/lab buys, the research buys, the nav pills).

---

### Edge Cases

- **Threshold at exact equality**: capacity 25/50/100 lights (≥ comparison — the repo-wide "affordable at equality" precedent, Decimal comparison, no float drift).
- **Multiple milestones crossed in one step**: a generator bulk-buy or the Better engine jump (2 → 3 per generator) can cross two thresholds at once — every crossed group lights simultaneously; the lit count is cumulative.
- **Rate override interplay**: the capacity read uses the EFFECTIVE generator rate (065's seam) — research mid-climb re-derives the lit state immediately, with no transition state.
- **Starvation never darkens the village**: capacity ≠ Made/s; a fuel run-out zeroes the flow readout but leaves the houses lit (Scope decision 1's whole point).
- **Slider independence**: moving `labSharePercent` cannot change the village — generation is allocation-independent (064's split math takes zero diff).
- **Reload / import**: the lit state and the era-end state are derived from persisted values (`generatorCount`, `researchedIds`) — a save missing them loads the existing graceful defaults (`schema.ts` warnings) exactly as 062–065 behave; no new parse branch exists to corrupt.
- **Zero new fields = zero schema surface**: `PowerState`'s shape is untouched; the save-migration suites (v20 included) must not be re-pointed.
- **Content invalid at load**: the village/preview entries are load-time validated (ascending thresholds, ≥ 1 house per milestone, exactly one preview entry); invalid content fails the validator, and the engine's defensive reads return the same-reference no-op per the repo convention.
- **Era end after everything is researched**: all three items researched is the terminal state — the goal line reads achieved, the preview shows, and there is nothing left to buy; the game simply continues (no soft-lock: taps and machine purchases still work).
- **One-shot celebration (if the gate adds it)**: transient UI state only (the level-up-toast ref pattern, `MineScreen.tsx:116-122`) — never persisted, never required; the persistent derived presentation is the requirement.
- **Combat-regex gate**: the new copy ("Village", "houses", "Industry", "deeper shafts", "better equipment", "new resources", preview lines) must pass the standing whole-word gate — notably avoiding `floor`, `zone`, `skill`, `tower`, `HP` in any phrasing.
- **Label uniqueness**: any new control (e.g. a celebration dismiss button) gets an accessible name that collides with nothing existing (063/064/065 lesson; the smoke test's `/Buy a generator/i` and the nav pills).
- **Legacy isolation**: the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) takes zero diff; the legacy research machinery takes zero diff; the village is not a power consumer — no allocation, rationing, stop-reason or price change anywhere.
- **No era-end mechanics creep**: no reset, no prestige interaction, no Industry content beyond the preview copy (Industry is a deferred row gated on 068's tester feedback); the preview promises the roadmap's next era, it does not build it.
- **Tests use fake timers + store reset** (the 065 fixture shape): new suites follow it; `store.dispatch({ type: "reset" })` in `beforeEach` keeps runs seeded.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The player MUST see the village's houses light up as the total power reaches the authored milestones **25, 50 and 100** — total power = generators owned × the EFFECTIVE power rate per generator (Better engine override respected; Scope decision 1) — with lighting at equality (≥), cumulative across milestones, and monotone (a lit house NEVER darkens: starvation, slider movement and reload cannot un-light it).
- **FR-002**: The village surface MUST show the houses' lit/unlit state and the progress of the current total power against the next milestone (the information content is fixed here); placement, visuals and the house-skyline design are the `/frontend-design` gate's call within the Mine screen's power-loop zone (Scope decision 6). The village is NOT a power consumer — it reads derived values only.
- **FR-003**: Steelworks MUST be presented as the coal era's goal **from the first frame of a fresh game** — name, its 40 000-science cost, the current science progress, and the one-line teaser of what it opens (the Industry era, per Constitution XIII's "a preview of the next … shown from the start") — visible before any science accumulates and never gated on research state (Scope decision 3). 065's research row keeps its existing prereq copy and buy control (zero re-point unless the gate dictates).
- **FR-004**: Researching Steelworks MUST end the era with a **persistent, reload-safe era-end presentation**: the coal era marked complete + the clear Industry preview (name + what the next era opens — better equipment, deeper shafts, new resources — authored from the owner's roadmap wording, naming Steelworks, never "blast furnace"); a one-shot celebration moment at the purchase is optional (gate's call), the persistent derived state is required (Scope decision 4).
- **FR-005**: The era end MUST NOT reset, lock out or halt anything: production (taps, generators, drills, labs), purchases, research and navigation all continue; the village stays lit; no countdown, timer or buried state appears (Scope decision 4; Constitution XIII/VII).
- **FR-006**: This row MUST add ZERO new persisted state: houses lit, the goal presentation and the era end are pure derivations of existing state (the capacity inputs, the `coalResearch` content, `researchedIds`); no `PowerState` field changes, no schema-version bump (stays v20), no migration, no `parsePower`/serializer diffs, no new store actions (Scope decision 2).
- **FR-007**: Allocation and economy math MUST be unchanged: the 064 supply split, the 063/064 floor rule, purchase order, stop-reason taxonomy, slider semantics and all prices take zero diff; the village/era reads are read-only consumers of pure derived helpers beside the power engine (Principle XI — the resolver is not forked); the do-not-touch list (`autoMiner.ts`, `resolver/stages`, shafts/veins/backpacks, `migrate.ts`) and the legacy research machinery take zero diff.
- **FR-008**: The village milestones and the era-end preview MUST be declarative content (Principle II): thresholds, houses per milestone, the next-era display name and the preview lines are authored data with load-time validation (strictly ascending thresholds, ≥ 1 house per milestone, exactly one era-end preview entry); re-tuning or re-wording is a data edit, never an engine edit.
- **FR-009**: All quantities compared or displayed (total power, thresholds, the science progress against the 40 000 cost) MUST be `Decimal` via the project wrapper — no native float arithmetic on unbounded quantities; house counts and milestone indices are bounded native integers (the R9 identity/count precedent), not quantities.
- **FR-010**: The derivations MUST be pure and deterministic — no `Math.random()`, no `Date.now()` under `src/engine/`; seeded tests reproduce the exact lighting boundaries (24/25, 49/50, 99/100 at both rates) and the era-end trigger (Constitution IV).
- **FR-011**: No offline-settlement change: the derivations are time-independent (nothing accumulates that could exceed a cap); row 067 owns offline rules for the power loop, and this row adds nothing for it to handle (065 Scope decision 8 posture continues).
- **FR-012**: The era-end trigger MUST be 065's existing one-time purchase — no new buy path, cost, gate or currency; the second-purchase reject and the prereq gate are 065's, unchanged.
- **FR-013**: This row touches the visual/interactive surface (the village, the goal presentation, the era-end preview), so the Principle XII `/frontend-design` gate MUST be cleared before any UI edit at implement time; data/engine-only parts are exempt.
- **FR-014**: No code comments in any code this row writes or any code example in its artifacts (owner rule) — self-documenting code only; the combat-regex smoke gate passes with the new copy, and any new control's accessible name collides with nothing existing.

### Key Entities

- **Village milestone** (content): one authored entry — a total-power threshold (25/50/100, Decimal) and the houses it lights (≥ 1, bounded native count); strictly ascending; the final milestone fully lights the village.
- **Houses** (derived): the lit/unlit display state — cumulative count of milestones reached at the current capacity; never persisted, never darkening.
- **Total power** (derived): generators owned × the effective power rate per generator (Scope decision 1) — the capacity the milestones compare against; distinct from the Made/s flow.
- **Era-goal state** (derived): Steelworks as the coal era's goal — the from-the-start presentation (name, cost, science progress, Industry teaser) and its achieved flip once researched.
- **Era-end preview** (content + derived state): the authored next-era entry (display name "Industry" + preview lines from the owner's roadmap wording) and the derived completed/uncompleted era state riding 065's `researchedIds` flag.
- **Researched flags** (state, from 065): `mine.power.researchedIds` — the persisted identity this row derives from; zero new fields.

#### Non-goals / Scope boundaries

- **No village unlock bonuses** — the roadmap's "improve later" for this step (houses as pure presentation; the village consumes no power and grants no production effect).
- **No Industry era content** — the preview COPY only; deeper shafts, iron/copper, supports, pumps and ventilation are deferred rows gated on 068's tester feedback.
- **No reset, prestige interaction or era transition mechanic** — the era end is a presentation state (Scope decision 4); Ascension replaces the shipped prestige only when built (ledger decision), never here.
- **No balance tuning** — the owner's thresholds adopted unchanged as content knobs; the 24–38-min calibration stays the target for a later pass.
- **No offline change** — FR-011; row 067.
- **No allocation/economy change** — FR-007; the slider, split, floor rule, prices and stop reasons take zero diff.
- **No save migration / version bump** — FR-006; the migration decision stays deferred to merge time.
- **No legacy-system change** — do-not-touch list and legacy research machinery zero-diff (FR-007).
- **No new currency, sink or purchase** — coal stays the one currency and fuel-bound; science's only sink remains the trio (FR-012).
- **No combat vocabulary anywhere** — standing smoke gate (FR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001 (done-when, item 67)**: Houses light as the total power reaches 25, 50 and 100 (boundary-exact: 24→0 lit groups, 25→1, 49→1, 50→2, 99→2, 100→3 at the base rate; the engine rate shifts the counts per the Scope-decision-1 table), Steelworks is shown as the goal from the first frame of a fresh game, and buying it ends the era with a clear Industry preview — on the `coal-era` branch.
- **SC-002 (monotonicity)**: Across a starvation cycle, slider movement, research mid-climb and a save/import round-trip, no lit house ever darkens and the era-end state never disappears once achieved.
- **SC-003 (zero-state diff)**: `PowerState`'s shape is unchanged; the schema stays v20; the save-migration and storage suites pass unmodified; the era-end and village states survive a reload purely through existing persisted values.
- **SC-004 (regression safety)**: The 062–065 suites pass unmodified except the re-points named in the stale-test audit (expected: none under the preferred shape); allocation math, prices, stop reasons and the research gate take zero diff.
- **SC-005 (determinism + gates)**: Seeded engine tests reproduce the exact lighting boundaries and the era-end trigger; typecheck, lint and the CI test suite are green on the implement commit (tests CI-only per owner policy).
- **SC-006 (legacy isolation)**: Zero diff under the do-not-touch list and the legacy research files; the combat-regex smoke gate passes with the new copy; no accessible-name collision.
- **SC-007 (row shape)**: The row ships on `coal-era` via the feature branch `HOT5/066-village-era-end` + PR into `coal-era` (auto-merge on green; the specify step commits directly), with the `/frontend-design` gate cleared before any UI edit and Feature Ledger row 066 updated at implement time.

## Constitution Check (v3.1.0 — as it exists on `coal-era`)

Checked against `.specify/memory/constitution.md` on this branch (v3.1.0 — Principles I–XIII).

| Principle | Status | How this spec complies |
|-----------|--------|------------------------|
| I. Spec-Driven Development | ✅ | This spec IS the SDD entry for row 066 (Orca item 67); flow continues plan → tasks → implement on the row's branch shape. |
| II. Data-Driven Content | ✅ | FR-008 — the village milestones and the era-end preview are declarative data with load-time validation; re-tuning/re-wording is a data edit; the engine interprets the milestones generically. |
| III. Decimal Everywhere | ✅ | FR-009 — total power, thresholds and the science progress are `Decimal` via the wrapper; house counts are bounded native integers (the R9 precedent), not unbounded quantities. |
| IV. Deterministic Engine | ✅ | FR-010 — the derivations are pure; no `Math.random()`/`Date.now()` under `src/engine/`; seeded tests assert the exact boundaries (SC-001/SC-005). |
| V. Save Versioning | ✅ | FR-006 — ZERO new persisted state: no field changes, no version bump (stays v20), no migration, no new parse/serialize branches; the derived states ride existing persisted values with their shipped graceful defaults; `loadGame` never throws. |
| VI. Incremental Slices | ✅ | US1 (village), US2 (era end) and US3 (goal from start) are independently testable surfaces; each ships the row's value alone (the done-when's three clauses map 1:1). |
| VII. Player-Respecting Design | ✅ | FR-005 — the era end halts nothing: no reset, no lockout, no countdown, no buried state; the village lighting is honest progress feedback; the player's flags are never silently reset (derived from persisted state). |
| VIII. (RETIRED 2026-12-17) | ➖ | Not applicable — claude-mem capture retired; durable knowledge lives in the Feature Ledger and this spec. |
| IX. Model-Tiered Delegation | ✅ | Process principle — specify runs on the orchestrator tier; implement routes code/tests per the matrix (no spec impact). |
| X. Ponytail Minimalism | ✅ | FR-006/Scope decision 2 — zero new state (rung 1: the state does not need to exist); reuses the effective-rate seam, the 065 flag machinery, the derived-helper pattern and the toast-ref pattern; no new store actions, no new purchases; village bonuses, Industry content and tuning all explicitly deferred. |
| XI. Composable Extraction Resolver | ✅ | FR-007 — the resolver is not forked; the village/era reads are pure helpers beside the power engine; the village is not a power consumer; the do-not-touch list takes zero diff; no combat code anywhere (standing smoke gate). |
| XII. Frontend-Design Gate | ✅ | FR-013 — this row touches the UI surface (village, goal presentation, era-end preview); the gate MUST be cleared before implementation begins (data/engine-only parts exempt). |
| XIII. Power Allocation, Era Progression, Always-Visible Goals | ✅ | The row IS this principle's presentation clause: the current era's goal (Steelworks) AND a preview of the next (the Industry teaser from frame one; the full preview at the era end) are shown from the start (FR-003/FR-004); the era ends through research (FR-012 — 065's purchase); power stays allocated, not accumulated — the thresholds read the BUILT capacity, the 064 slider's allocation instrument is untouched, and the village consumes no power. |

## Assumptions

- **Owner numbers adopted unchanged**: the roadmap says its numbers are unsimulated first guesses; the 25/50/100 thresholds and the 24–38-min calibration stay the target for a later tuning pass, not this row's work (065 Scope decision 8 posture). The owner may redirect at the specify report.
- **"Total power" = the capacity reading** (Scope decision 1): what the player has built (generators × effective rate), not the instantaneous Made/s flow — fuel-independent, monotone, slider-independent. The alternative readings are named and rejected there with reasons; a redirect is a spec amendment before the plan step.
- **"Building Steelworks" = the research purchase** (Scope decision 5): the branch has no construction mechanic; the era trigger is 065's one-time 40 000-science buy.
- **Era end = presentation, not transition** (Scope decision 4): no reset/lockout because the Industry era does not exist on the branch and a reset would destroy progress with nowhere to go; the done-when's "ends the era with a clear preview" is read as the persistent era-end state + preview.
- **Constitution XIII's "a preview of the next … from the start"** is satisfied by the goal line's one-line Industry teaser (Scope decision 3); the roadmap's "clear preview" arrives in full at the era end — both readings hold at once.
- **Steelworks naming everywhere** (owner decision): the preview copy says "Steelworks", never "blast furnace" — the roadmap sentence is re-phrased, not quoted verbatim into UI copy.
- **Default houses per milestone = 1** (Scope decision 8): three houses total, fully lit at 100 — the minimal honest skyline; the gate may author more (content/visual decision).
- **Placement**: the village/goal/era-end surfaces live on the Mine screen's power-loop zone; the exact layout is the frontend-design gate's decision — the information content is fixed by FR-002/FR-003/FR-004.
- **Monotonicity assumption**: `generatorCount` is purchase-only on this branch (no sell path) — recorded; a future row adding generation removal must revisit Scope decision 1.
- **065's marker copy stays as shipped** ("Coal era complete") unless the gate re-points it — the panel's negative scope assertions (no village/next-era copy inside `.coal-research`) stay meaningful in the preferred shape.
- **Settlement order unchanged**: generators → drills → labs in the store tick; this row adds no settlement step — every read is a pure derivation off current state.
- **Test fixture shape**: new suites follow 065's (fake timers, `store.dispatch({ type: "reset" })`, seeded engine runs); new suite names are the plan step's call.

## Owner-visibility flags (NO QUESTIONS RULE — nothing is asked; each is a recorded choice)

Per the owner's NO QUESTIONS RULE (2026-12-23) no questions are put to the owner. The four choices below are the row's consequential ambiguities, resolved minimally and recorded under "Scope decisions"; each is flagged here so the owner can redirect at the specify report — a redirect amends the spec before the plan step.

- **Flag 1 — the capacity reading of "total power"** (Scope decision 1): thresholds compare the BUILT capacity (generators × effective rate), not the Made/s flow — houses never flicker with fuel cycles and never need a persisted ratchet. Alternative: the flow reading (would require persisted lit-state to avoid darkening, and flickers when coal runs out).
- **Flag 2 — zero new persisted state** (Scope decision 2): houses lit, goal state and era end are all derived from existing slices; no new `PowerState` field, no schema surface. This goes beyond the dispatch's "rides existing slices" wording — nothing new rides, because nothing new needs to exist (ponytail rung 1). Alternative: a persisted lit-house counter (more state, more parse/serialize surface, no behaviour gain on this branch).
- **Flag 3 — the era end is a presentation; everything stays playable** (Scope decisions 4/5): buying Steelworks ends the era as a visible achievement + Industry preview — no reset, no lockout, no production stop, because the Industry era does not exist on the branch and progress is sacred. Alternative: a functional transition (would need Industry content this row must not build).
- **Flag 4 — the from-the-start goal presentation carries a one-line Industry teaser** (Scope decision 3): Constitution XIII requires "the current era's goal AND a preview of the next … shown from the start"; the roadmap's done-when puts the clear preview at the era end — both hold with the teaser at frame one and the full preview at completion. Alternative: the teaser only at era end (would read a narrow "from the start" onto the goal alone, against the Constitution's text).

No genuine conflict with any binding owner decision was found: coal stays the one currency and stays fuel-bound; the goal is named Steelworks; no save migration and no schema bump; the do-not-touch list and the 063/064/065 confirmed decisions take zero diff; the row shape (feature branch + PR into `coal-era`) is confirmed as `HOT5/066-village-era-end`.