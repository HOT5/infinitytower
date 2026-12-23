# Quickstart: Village & Era End (MVP Step 5) — verification guide

**Feature**: 066 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References
[contracts/village-content.md](./contracts/village-content.md) (§§1–4),
[contracts/village-engine.md](./contracts/village-engine.md) (§§1–6) and
[data-model.md](./data-model.md) (§§1–4) instead of duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-005).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise. The implement
  step cuts the row branch `HOT5/066-village-era-end` per the row shape (SC-007); the plan
  artifacts stay on `coal-era`.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).

## §2. Scenario → verification map

| Spec scenario / requirement | Where it is proven |
|---|---|
| SC-001 + US1 — houses light at total power 25/50/100 on the built-capacity reading; boundary-exact lighting at equality; cumulative; the effective rate shifts the counts | `tests/unit/mining/village.test.ts` cases 1–4 (village-engine §6.1) + UI fresh-render/lighting cases (§6.2 cases 1–2) |
| SC-001 + US3 — Steelworks shown as the goal from the first frame (name, 40K cost, science progress, Industry teaser), never gated on research state | UI case §6.2.1 (goal presentation at science 0, outside both panel scopes) |
| SC-002 — monotonicity: starvation, slider movement, research mid-climb and reload never un-light a house; the era end never disappears once achieved | `village.test.ts` cases 2/5 (override re-derivation, starved + slider identity) + UI cases §6.2.3–4 (reload survival, starved UI, slider UI) |
| SC-003 — zero-state diff: `PowerState` shape unchanged, schema stays v20, save-migration and storage suites pass unmodified | zero-diff sweep at implement (model/state/schema/store untouched — village-engine §4) + the save suites in the audit table (§6.3) + the delegation identity case (`village.test.ts` §6.1.6) |
| SC-004 — regression safety: the 062–065 suites pass unmodified except the named re-points (expected: none under the preferred shape) | the stale-audit verdict table (village-engine §6.3) — every row's "why" is verified against the shipped files |
| SC-005 — determinism + CI gates green | `village.test.ts` case 6 (`state.rng` byte-identical); CI run on the implement commit |
| SC-006 — legacy isolation: do-not-touch list + legacy research files zero diff; combat-regex gate passes with the new copy; no accessible-name collision | `git diff` sweep at implement (FR-007 list) + the standing smoke test + copy/label audit (village-content §2, village-engine §6.2.5) |
| SC-007 — row shape: ships via `HOT5/066-village-era-end` + PR into `coal-era`; ledger updated; gates cleared | implement-step checklist (§4) |
| US2 scenarios 1–5 — era end: the achieved flip + Industry preview appear on purchase; survive reload; nothing halts; no combat word; a second purchase changes nothing | UI cases §6.2.3 + the smoke/copy audit; the second-purchase reject is 065's (zero diff to `buyCoalResearch` — village-engine §3 do-not-diff list) |
| FR-005 — the era end resets/locks/halts nothing; no countdown or timer | UI case §6.2.3 (a settle window still moves production after the purchase); the presentation is derived chrome only — no state transition exists (data-model §3.3) |
| FR-006 — zero new persisted state | village-engine §4 (zero store/schema surface) + the save suites unmodified |
| FR-008 — re-tuning a threshold or re-wording the preview is a data edit | village-content §1–§3 (the authored entries + the generic validator); the engine reads the milestones generically (village-engine §2) |
| FR-012 — the era trigger is 065's existing purchase; no new buy path/cost/gate | zero diff to `buyCoalResearch` (village-engine §3); the UI dispatches nothing new (§4) |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty):

1. Mine screen, frame one: the village surface shows its houses DARK with the progress read
   toward 25 (capacity 2 = the starter generator × 2/s); beside it the goal line reads
   **Steelworks — 40K science — 0 progress — "Opens the Industry era — better equipment,
   deeper shafts, new resources."** (FR-003 — the goal is visible before any science exists;
   the 065 research row below still carries its own buyable Steelworks row with prereq copy).
2. Buy generators to 13 (capacity 26): the first house lights; the progress reads toward 50.
   Buy to 12 (capacity 24) first if you want to watch the boundary: 24 stays dark, the 13th
   lights it (equality semantics are proven at 50/100 in the suite — 25 is unreachable at
   integer counts, research R3).
3. Research Better engine mid-climb (bank 200 science — labs + slider, 064 machinery): the
   capacity re-derives at 3/generator immediately — a count that sat below a threshold jumps
   above it and lights at once (no transition state).
4. Let the coal run out: Made/s reads 0 (the starved strip shows) and the houses STAY lit —
   the village tracks capacity, not the flow. Move the lab-share slider 0 ↔ 100: no house
   moves (Scope decision 1).
5. Era end: bank 40 000 science (labs + slider; the admin panel's grant path if it covers
   science) with both rate items researched, then buy Steelworks — the goal line flips to
   achieved and the Industry preview appears (name + the Steelworks wording). Reload: the
   presentation persists (it rides 065's flag). Keep playing: taps, purchases, production
   and navigation all continue — nothing resets, locks or halts; no countdown appears.
6. Copy + labels: the new copy passes the combat-regex gate (no `skill`/`tower`/`floor`/…
   tokens — village-content §2); no accessible-name collisions (the required design adds no
   buttons; a gate-added celebration dismiss is unique); `npm run build` + the CI smoke test
   cover the gate.

## §4. Implement-step done checklist (beyond code)

- [ ] `/frontend-design` gate run BEFORE any UI edit (FR-013) — the VillagePanel's final
      name/composition/placement order in the bottom zone, the skyline visuals, the goal-line
      layout, the era-end presentation treatment, and the optional celebration (toast-ref
      pattern, `MineScreen.tsx:116-122`; never persisted). The information content is fixed
      (village-engine §5); the pixels are the gate's.
- [ ] Order of work: content (types + entries + validator block) → engine (`power.ts`:
      capacity helper, village view, delegation) → UI (component + mount + styles) → tests →
      gates. Engine/content-only tasks may precede the gate result; UI tasks may not.
- [ ] Ponytail engaged while coding; `/ponytail-debt` run before "done" (no `ponytail:`
      markers are expected to be INTRODUCED this row — the derivation and the content seam
      are complete as specified; any marker added must be resolved).
- [ ] Binding contracts honored: village-content.md (§§1–4) and village-engine.md (§§1–6)
      are the implement step's spec — the type shapes, authored entries, validator branches,
      derivation semantics, delegation, zero-store surface, UI information content and the
      test lists are decided there; do not re-litigate without an owner decision. The
      062–065 contracts stay binding for their surfaces, amended ONLY where village-engine
      §3 says so (the `powerMadePerSec` expression — behavior identical).
- [ ] Stale audit verdicts held: every suite in village-engine §6.3 green per its verdict;
      the ONLY sanctioned re-point is `PowerPanel.test.tsx` if (and only if) the gate folds
      the surface into the strip markup — the preferred shape keeps it unmodified. The save
      suites are never re-pointed.
- [ ] Zero-diff sweep clean: `model.ts`, `state.ts`, `schema.ts`, `store.ts`,
      `CoalResearchPanel.tsx`, `PowerPanel.tsx`, the coalResearch content + validator block,
      the do-not-touch list (`autoMiner.ts`, resolver/stages, shafts/veins/backpacks,
      `migrate.ts`, `CURRENT_SAVE_VERSION`) and the legacy research machinery.
- [ ] No code comments anywhere in this row's code or artifact examples (FR-014 — owner
      rule); the combat-regex gate passes with the new copy; any new control's accessible
      name collides with nothing existing.
- [ ] CI-only policy: never run the Vitest suite locally; local gates are typecheck/lint/
      build (+ optional dev-server observation, §3). CI carries SC-001…SC-007.
- [ ] Feature Ledger row 066 updated (`.specify/memory/roadmap.md` — 🧭 Planned → delivered,
      per branch convention) at implement time.
- [ ] Row shape: commits on `HOT5/066-village-era-end`, PR into `coal-era`, auto-merge on
      green (SC-007); CI green on the implement commit.