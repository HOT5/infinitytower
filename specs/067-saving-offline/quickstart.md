# Quickstart: Saving & Offline (MVP Step 6) — verification guide

**Feature**: 067 · **Branch**: `coal-era` · **Date**: 2026-12-23
Validation path for the implement step. References
[contracts/offline-settlement.md](./contracts/offline-settlement.md) (§§1–6),
[contracts/cap-guard.md](./contracts/cap-guard.md) (§§1–6),
[contracts/save-roundtrip.md](./contracts/save-roundtrip.md) (§§1–7) and
[data-model.md](./data-model.md) (§§1–5) instead of duplicating them.

## Owner test policy (binding)

- The Vitest suite runs **in CI only — never locally**. `npm run test` / `npx vitest` are NOT
  part of local verification on this row.
- Local gates that ARE allowed: `npm run typecheck`, `npm run lint`, `npm run build`
  (tsc + bundle), and optional dev-server observation (§3).
- CI carries the suite; the implement commit is green when CI's typecheck/lint/test all pass
  (SC-005).

## §1. Prerequisites

- Worktree on `coal-era` at or after the plan commit; clean tree otherwise. The implement
  step cuts the row branch `HOT5/067-saving-offline` per the row shape (SC-008); the plan
  artifacts stay on `coal-era`.
- `npm install` if `node_modules` is absent. No new dependencies are added by this row
  (Ponytail rung 4 — nothing to install beyond the existing tree).
- Ponytail skill engaged before any code task (Principle X); `/frontend-design` gate is NOT
  triggered (FR-011 — data/engine/save-only row, no visual surface).

## §2. Scenario → verification map

| Spec scenario / requirement | Where it is proven |
|---|---|
| SC-001 + US1 — closing and reopening loses nothing: every audited field restores exactly | `save.storage.test.ts` integrated round-trip (save-roundtrip §2–3): counts, slider, science, researchedIds, coal + channels, credits, rng, lastTick byte-identical after `loadGame` |
| SC-001 + US2 — adds no more than 8 hours of production | cap-guard §6 cases 1/3 (10-h load credits exactly 8 h; hidden-tab gap credits the cap) + offline-settlement §6 case 4 |
| SC-002 — 4-h offline window byte-identical to step-by-step; 10-h credits exactly 8 h | `save.storage.test.ts` equivalence case (offline-settlement §6 case 1 — eight 30-min chunks, `.toString()` equal) + cap case (case 4 — 8-h totals pinned) |
| SC-002 + US2 scenario 2 — the persisted slider split applies offline | `save.storage.test.ts` split case (offline-settlement §6 case 2 — p = 0 → drills, p = 100 → labs) |
| SC-003 — exhaustion: generators starve, drills/labs zero (post-burn read), coal exactly 0 | `save.storage.test.ts` exhaustion case (offline-settlement §6 case 3 + §4 semantics; `drills.test.ts:132` is the 063 anchor) |
| SC-004 — no double credit: first tick after load adds zero; hidden-tab gap credits the cap | `save.storage.test.ts` no-double-credit + hidden-tab cases (cap-guard §6 cases 2/3; offline-settlement §6 cases 5/6) |
| SC-005 — regression safety: legacy suites pass unmodified except named re-points (expected: NONE) | the stale-audit verdict table (research R9) — every row's "why" verified against the shipped files |
| SC-006 — zero-state diff: `PowerState` unchanged, schema stays v20, no migration, no new persisted field | data-model §1–§3 + save-roundtrip §7 (zero-diff sweep: `model.ts`/`schema.ts`/`migrate.ts`/`state.ts` untouched) |
| SC-007 — legacy isolation: do-not-touch list zero diff; robot/market/furnace byte-identical | cap-guard §5 + research R9 (`autoMiner.ts` untouched; storage SC-008 `:59` + FR-014.a `:48` unmodified) |
| SC-008 — row shape: `HOT5/067-saving-offline` + PR into `coal-era`; ledger updated; gates cleared | implement-step checklist (§4) |
| US2 scenario 5 — a fresh (never-saved) game loads with no settlement, starter state seeded as today | `save.storage.test.ts` fresh-boot case (offline-settlement §6 case 7; the no-save path `storage.ts:41` untouched — R3 §4) |
| US3 scenario 3 — robot fill + market catch-up byte-identical to pre-row behavior | cap-guard §5/§6 case 4 (the SC-008 market test unmodified; `autoMiner.ts` zero diff) |
| FR-002 — the settlement reuses the live settle functions; no second arithmetic | offline-settlement §1 (the helper adds only `min(elapsed, cap)`; the three settle functions zero diff) |
| FR-006 — zero new persisted state; no schema bump; no new store actions | data-model §1–§3 + save-roundtrip §7 |
| FR-008 — pure + clock-free settlement; seeded tests reproduce the boundaries bit-for-bit | offline-settlement §1.5/§5 + research R2/R6 (windows ride in as parameters; `state.rng` untouched) |
| FR-009 — Decimal everywhere through the settlement | offline-settlement §1.6 (coal/burn/dig/science are `Decimal`; counts/slider bounded native — R9) |
| FR-010 — `loadGame` never throws; a malformed power slice degrades to defaults | offline-settlement §2.5 (`parsePower` `schema.ts:494-590`; the per-field degradation suites stay green — save-roundtrip §4) |
| FR-011 — no UI surface; the `/frontend-design` gate is exempt | plan Constitution XII row (data/engine/save-only; if any visual element appears at implement, the gate fires and SD6 is revisited) |

## §3. Optional dev-server observation (no test suite)

```bash
npm run dev
```

Manual pass (fresh save — the branch's `SAVE_KEY` starts empty). The capped-8-hour behavior is
proven by CI (SC-002/SC-004), NOT by waiting hours; the dev-server pass verifies the observable
close/reopen and no-double-credit shape:

1. Play a little: tap coal, buy a generator + a drill + a lab, move the power-split slider off
   default, bank some science. Note the coal stock, science and slider position.
2. Close the tab (or switch away — the autosave-on-hide lifecycle, `storage.ts:108-117`, fires),
   then reopen. Every value comes back exactly: counts, slider, science, coal (US1 — the
   close/reopen loses nothing).
3. After reopen, watch the first frames: production continues from the restored state and the
   numbers do NOT jump by a large away-window credit on the first tick (the load chain consumed
   `lastTick` — no double credit, SC-004). A short reload credits ~the reload gap, capped.
4. To observe the cap without waiting: in devtools, edit the saved `state.lastTick` under
   `SAVE_KEY` to ~10 hours before `Date.now()`, then reload — the producer credit equals exactly
   8 hours of burn/dig/science, and the first live tick adds nothing (cap-guard §6). (This is a
   manual aid; the CI tests pass explicit window parameters — the engine is clock-free.)
5. Confirm no UI change: the screens render the same numbers as before (FR-011 — the away credit
   lands in the existing readouts; no "while you were away" summary, which is improve-later).

## §4. Implement-step done checklist (beyond code)

- [ ] Order of work: `power.ts` (the cap constant + `settleProducers`) → `store.ts` (route the
      fan-out through the helper) → `storage.ts` (the load-chain producer pass + clock consumption)
      → tests (`save.storage.test.ts` extended) → gates. Engine/save-only; NO `/frontend-design`
      gate (FR-011 exemption).
- [ ] Ponytail engaged while coding; `/ponytail-debt` run before "done" (no `ponytail:` markers
      are expected to be INTRODUCED this row — the helper and the constant are complete as
      specified; the cap mirror's upgrade path lives in research R1 + the Feature Ledger, not a
      code comment; any marker added must be resolved).
- [ ] Binding contracts honored: offline-settlement.md (§§1–6), cap-guard.md (§§1–6) and
      save-roundtrip.md (§§1–7) are the implement step's spec — the helper signature, the cap
      location, the load/live wiring, the exhaustion semantics, the equivalence requirements and
      the round-trip field table are decided there; do not re-litigate without an owner decision.
      The 062–066 contracts stay binding for their surfaces (the settle functions, the split, the
      rate seam, the village take zero diff).
- [ ] The settlement pass reuses, never forks (FR-002): `settleProducers` runs the THREE shipped
      settle functions in fan-out order over the capped window; the three functions, the split,
      the floor rule, the rate seam and every 065/066 helper take zero diff. A second settlement
      formula or a settle-signature change means the design is wrong — stop and record it.
- [ ] The cap lives in ONE place (the 061 lesson): `PRODUCER_OFFLINE_CAP_MS` applied inside
      `settleProducers`; both producer paths route through the helper; the clock consumes the FULL
      elapsed on both paths (load advances `lastTick` to `nowMs`; live `store.ts:479` unchanged).
      `autoMiner.ts` takes zero diff.
- [ ] The load chain consumes the clock (no double credit): `loadGame` settles the away window
      after the furnace settle, then advances `lastTick`; the no-save path and `importSave` are
      untouched.
- [ ] Zero new persisted state (FR-006/SC-006): `model.ts`, `schema.ts`, `migrate.ts`, `state.ts`
      take ZERO diff — no field, no seed, no parse branch, no serialize change, no version bump
      (stays 20). The save-migration suites are NOT re-pointed.
- [ ] Stale audit verdicts held (research R9): every named suite green per its verdict; the ONLY
      sanctioned re-point is if the fan-out refactor changes an observable value a suite asserts
      for a ≤ 8 h window (none expected). `save.storage.test.ts`'s FR-014.a (`:48`) + SC-008
      (`:59`) market tests are UNMODIFIED.
- [ ] Zero-diff sweep clean: the do-not-touch list (`autoMiner.ts`, resolver/stages,
      shafts/veins/backpacks, `migrate.ts`, `CURRENT_SAVE_VERSION`), `content/mining.ts`, every
      UI component, and the 062–066 engine surfaces.
- [ ] No code comments anywhere in this row's code or artifact examples (FR-012 — owner rule);
      the cap constant's "mirrors the legacy value" documentation lives in research R1 + the
      contracts, never in a code comment; no combat-regex token introduced (no new copy).
- [ ] CI-only policy: never run the Vitest suite locally; local gates are typecheck/lint/build
      (+ optional dev-server observation, §3). CI carries SC-001…SC-008.
- [ ] Feature Ledger row 067 updated (`.specify/memory/roadmap.md` — 🧭 Planned → delivered,
      per branch convention) at implement time; the cap-mirror upgrade path recorded in the
      decision log for merge time.
- [ ] Row shape: commits on `HOT5/067-saving-offline`, PR into `coal-era`, auto-merge on green
      (SC-008); CI green on the implement commit.