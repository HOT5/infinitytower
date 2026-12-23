# Contract: Integrated Save Round-Trip (067 Saving & Offline — FR-001)

**Binding** — the implement step's spec for the save-completeness proof. Backing research:
[R7](../research.md) (zero new state), [R8](../research.md) (inert-clock fixture), [R9](../research.md)
(stale audit). Spec: FR-001, US1, SD5, SC-001/SC-006. The data model + field audit live in
[data-model.md](../data-model.md) §1/§5.

---

## §1 — The requirement (FR-001 / US1)

ONE integrated close/reopen cycle exercising the WHOLE new slice set TOGETHER — written through the
save envelope, `loadGame`-restored, every field exact (byte-for-byte, Decimal strings identical).
The per-field proofs (062–065 SC-004/SC-005 suites) stay green UNMODIFIED; the row ADDS the
consolidated cycle the fragmented suites do not provide. This proves the done-when's first clause:
"closing and reopening loses nothing."

**Fields that MUST survive** (FR-001): coal + every inventory channel, `credits`, `generatorCount`,
`drillCount`, `labCount`, `labSharePercent` (the slider), `science`, `researchedIds`, `rng`,
`lastTick`. ZERO new persisted state (SD5 / SC-006) — every field above is EXISTING and already
mapped (data-model §5); no schema bump (stays v20), no migration, no serializer/parser diffs.

## §2 — The fixture (inert clocks — R8)

The test sets EVERY load-chain clock to `nowMs` so the whole settle chain is INERT at zero elapsed,
isolating save completeness (the serialize/deserialize identity) from offline settlement (tested
separately — [offline-settlement.md](./offline-settlement.md) §6):

- saved `lastTick = nowMs` → `awayMs = 0` → `settleProducers` no-ops (`elapsedMs <= 0` same-reference,
  `power.ts:54/173/305`); the load pass's consumption `lastTick: nowMs` is a no-op (saved === nowMs).
- saved `market.lastTickMs = nowMs` → `settleMarket` advances 0 whole ticks (inert — `market.ts:50`).
- `ownedMiners = []` → no miner catch-up; no furnace batches → `settleFurnace` inert.
- `researchedIds` uses a REAL coal-research id from `content.coalResearch` (parsePower drops unknown
  ids — `schema.ts:571-573`).

The fixture builder follows the repo shape (the SC-008 `buildSavedV6` precedent —
`save.storage.test.ts:19-43`): seed prices/inventory via the engine's own init, set non-default
values in EVERY audited field, `beforeEach(() => localStorage.clear())`, write
`toEnvelope(state, nowMs)` under `SAVE_KEY`, call the real `loadGame(content, nowMs)`.

## §3 — The assertions

After `loadGame`, assert byte-identity for every FR-001 field (Decimal via `.toString()`, integers
via `toBe`, id lists via deep equality):

| Field | Assertion |
|-------|-----------|
| `generatorCount` / `drillCount` / `labCount` | `loaded.mine.power?.<field> === saved value` (no default fallback) |
| `labSharePercent` | `=== saved value` (≠ `defaultLabSharePercent` — the slider moved) |
| `science` | `loaded...science.toString() === saved...science.toString()` (Decimal string identical, no leak) |
| `researchedIds` | deep-equal to the saved list (a real coal-research id survives) |
| coal + every inventory channel | each channel `.toString()` identical (the v6 completeness invariant — `schema.ts:223-229`) |
| `credits` | `.toString()` identical |
| `rng` | `{ seed, counter }` identical — NOT advanced by any settle (R8; `market.ts:23-25,60`) |
| `lastTick` | `loaded.lastTick === nowMs === saved.lastTick` (the field round-trips; consumption is a no-op at inert clocks — R8 nuance) |

## §4 — Degradation is NOT this test (US1 scenario 3)

The malformed/absent-power-slice degradation (`parsePower` seeds defaults + warns, `loadGame` never
throws) is ALREADY proven per-field by 062–065 (`power.test.ts:245-268`, `drills.test.ts:255-288`,
`coal-research.test.ts:317-368`). The integrated round-trip asserts the HAPPY path (every field
restored exactly); it does NOT re-prove degradation. A corrupt-slice load case, if added, lives in
the per-field suites (zero diff — R9).

## §5 — The autosave lifecycle is the close-time proof (US1 scenario 4)

The done-when's "loses nothing" rests on the EXISTING autosave-on-hide lifecycle
(`storage.ts:94-128`: persists every 30 s AND on `visibilitychange` (hidden) / `pagehide`). The row
introduces NO new persistence mechanism — the lifecycle is the proof that the close-time write
exists. The round-trip test exercises the serialize/envelope side (`toEnvelope` → `loadGame`); the
lifecycle side is unchanged and untouched (FR-006).

## §6 — Test placement (R9)

The integrated round-trip goes in `tests/unit/mining/save.storage.test.ts` (EXTENDED) in a new
`describe` block + a new producer-state fixture builder. The existing FR-014.a (`:48`) and SC-008
(`:59`) market tests stay UNMODIFIED (legacy isolation — FR-007). If the implement step prefers a
dedicated file for the consolidated cycle (the spec's Assumptions leave "new suite names and file
placement" to the plan step), that is acceptable — but the spec's stale audit names
`save.storage.test.ts` as the extension point, so the default is to extend it.

## §7 — Zero-state contract (SC-006 — proven by audit, not just tests)

`model.ts` (`PowerState:153-162`), `schema.ts` (`CURRENT_SAVE_VERSION:42`, `parsePower:494-590`,
`serialize:666-755`, `deserialize:758-766`), `migrate.ts` and `state.ts` take ZERO diff. The row's
diff contains NO new persisted field anywhere (data-model §1–§3). The save-migration suites
(`save-migration-v7..v20`, `migrate.v4tov5/v5tov6`) are NOT re-pointed (no migration ships). If
implementation feels the need for a new persisted field or a schema bump, the derivation design is
wrong — stop and record it (SD5 is binding).