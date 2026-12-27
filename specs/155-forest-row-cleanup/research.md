# Phase 0 Research: Forest Resource Row Cleanup

All NEEDS CLARIFICATION from Technical Context resolved by direct code inspection (2026-12-27).

## R1 — Where "Ready" renders (FR-001)

**Decision**: Remove the literal at exactly two sites, both in `src/ui/screens/SteamMvpScreen.tsx`:

- `renderRow` compact branch, line 748: `stateText={reasonText || (complete ? "Complete" : "Ready")}` → `stateText={reasonText || (complete ? "Complete" : "")}`
- `renderVeinRow`, line 799: `stateText={reasonText || (showReady ? "Ready" : "")}` → `stateText={reasonText}`

**Rationale**: Repo-wide grep proves "Ready" is rendered nowhere else — QuestBook stamps use "Completed/Available/Locked", other screens render no such placeholder. `styles.css:1509` already hides empty reason paragraphs (`.compact-row :is(.compact-reason, .compact-ready):empty { display: none; }`), so an empty `stateText` leaves no visual residue and **no CSS change is needed**. The `data-state="ready"` attribute and `showReady` parameter stay (aria-label at line 806 still uses `showReady`); only the visible string goes. Block-reason text (`reasonText`) precedence is untouched (spec edge case).

**Alternatives considered**: Deleting the `<p>` element entirely — rejected; the existing `:empty` CSS rule already handles it and deletion would churn the component.

## R2 — "By hand" prefix removal (FR-003/FR-004)

**Decision**: The prefix lives only in hand-built `VeinRow` entries in `SteamMvpScreen.tsx` (lines 826, 835, 843, 867, 876, 885 `"By hand"`; line 908 `"by hand"`). Delete the `inputsText` field from all 7 hand-gathering rows (forest wood/flint/dirt, riverbank clay/gravel/water, mine stone), make `VeinRow.inputsText` optional, and change `renderVeinRow`'s measure (line 798) from `` `${row.inputsText} → ${row.outputsText}` `` to the filtered join already used at line 747: `[row.inputsText, row.outputsText].filter(Boolean).join(" → ")`. Also normalize the stone row's `outputsText` from `"+1 Stone"` to `"1 Stone"` (spec edge case).

**Rationale**: Smelting rows keep real `inputsText` (`"1 Copper"` → `"1 Copper ingot"`, FR-004 satisfied automatically since only empty inputs are filtered). Deletion over addition; no new helper. The compact action-row measure (line 747) already filters. The selector's gather `inputsText` (`"+N per action"`, `steam-selectors.ts:386`) derives from `source.gain`, so it self-updates with the yield change (R4) — no selector edit.

**Out of scope (per spec Assumptions)**: `rowDetail`'s `"Gather by hand"` descriptor (line 641) is an action descriptor, not the yield line.

## R3 — Water locked hint (FR-005)

**Decision**: Hard-code the Riverbank Water row's reason. In `riverbankVeinRows` (line 889), change
`reason: riverWater?.blocker == null ? "" : describeBlocker(riverWater.blocker)` to
`reason: riverWater?.blocker == null ? "" : "Requires a bucket."`.

**Rationale**: The current hint comes from `LOCKED_TEXT["recipe-alloy-bronze"]` (`"Alloy bronze to unlock the bucket."`, line 84), which is **shared** with the alloy-bronze recipe row and the compact Power-tab gather row — editing `LOCKED_TEXT` would corrupt those rows' hints. The water source's only requirement is fact `q-bronze`, so its blocker is always `null` or `"locked"`; a constant is exact. The blocked-click announcement (via `onActionClick` → `describeBlocker`, test line 302) keeps its existing text — the spec constrains the row hint and success feedback only.

**Alternatives considered**: Per-control-id hint map in `LOCKED_TEXT` — rejected; the water row's blocker carries the recipe's jump target, not its own id, so it can't be keyed without engine/selector changes.

## R4 — Water yield 5 → 1 (FR-006)

**Decision**: One content edit: `src/content/steam.ts:163` `gain: { water: d(5) }` → `d(1)`. Plus the Riverbank row's static label `outputsText: "5 Water"` → `"1 Water"` (line 886).

**Rationale**: Everything downstream derives from the content value — the selector's `+N per action` text, the success feedback (`onRiverbankPress` computes `gain.toString()`, so "Collected 5 water." becomes "Collected 1 water." with **no code change**), and the compact-row measure. Decimal preserved (Principle III). No save migration: stored water amounts are untouched; only future gathers change (Principle V — spec edge case confirms).

## R5 — Stale-test sweep inventory (FR-008)

Repo-wide grep of `tests/` for `Ready`, `By hand`, `5 Water`, water assertions. **No test asserts "Ready" or "By hand"** — the stale set is water-only:

| File | Line(s) | Stale encoding | Fix |
|---|---|---|---|
| `tests/unit/content/steam-content.test.ts` | 185 | `expect(water?.gain).toEqual({ water: d(5) })` | → `d(1)` |
| `tests/unit/ui/SteamMvpScreen.test.tsx` | 300 | hint `"Alloy bronze to unlock the bucket."` on `forest-water-reason` | → `"Requires a bucket."` |
| `tests/unit/ui/SteamMvpScreen.test.tsx` | 306, 314, 315 | "exactly five water", `before + 5`, `"Collected 5 water."` | → one water / `before + 1` / `"Collected 1 water."` |
| `tests/unit/steam/fixtures.ts` | 43 | walkthrough `gathers("spring-water", 75000, 7)` → 35 water supply feeding the boiler math | See strategy below |
| `tests/unit/steam/production.test.ts` | 70, 76, 241, 269, 278, 324, 366, 418, 483 (water stock assertions) and any batch-count assertion that depended on 35 water | water totals computed as gathers × 5 | See strategy below |

**Not stale**: `legacy.test.ts:188/211` and `production.test.ts:58/298`-style setups **seed** inventory (`water: d(5)` as starting stock) — seeded amounts are not yields and stay.

**Fixture strategy (decided now, executed in implement)**: keep the boiler water economics identical by raising the walkthrough's spring-water gathers from 7 to 35 (35 × 1 = 35, same supply the boiler math was tuned against), with gather steps spaced so they all still land before the first machine step at 82 000 ms (e.g. 100 ms spacing: 75 000…78 400) — verify gather has no cooldown constraint in `engine/steam.ts`; if a minimum spacing exists, use the smallest legal spacing or an alternate seeding approach that preserves the same totals. Then update only the **single-gather** assertions (test line 241: `"5"` → `"1"`, and any downstream batch-completion expectation in the dry-restart test that assumed 5 water funded more than one batch) to match the new per-gather amount while keeping the scenario's intent (batch pauses dry, resumes after a gather). If any batch-count assertion shifts despite the fixture adjustment, adjust the fixture counts — never weaken an assertion to make it pass.

## R6 — UI-wide claim verification

Grepped all of `src/` for `Ready`, `By hand`, `by hand`: every visible occurrence is in `SteamMvpScreen.tsx` (the routed screen for all profiles; the coal `MineScreen` shell is dormant and contains none). FR-001/FR-003 "UI-wide" is satisfied by the single-file sweep — no other screen needs edits.