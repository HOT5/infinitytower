# Phase 0 Research: Export/Import Save Format Mismatch (154)

**Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md) | **Branch**: `HOT5/154-export-import-format`

All findings below were re-verified against the working tree at commit `31cfdf6` (specify commit) on the plan date. No NEEDS CLARIFICATION items remained from the spec; this file records the verification, the sweep results, and the harness decisions the plan rests on.

## R1. Fix direction — recorded spec decision, re-verified (not re-litigated)

**Decision**: Change the export side — `handleExport` downloads the base64 transfer string as-is.

**Verification at 31cfdf6**:

- `src/ui/screens/SteamMvpScreen.tsx:552-556` — `handleExport` calls `store.exportSteam()` (returns the base64 save-code from `exportSteamSave`, `src/engine/save/storage.ts:142-145`) and then applies `atob(code)` before `downloadText("steam-save-v22.json", …)` at line 555. Raw-JSON download confirmed.
- Import path: `#import-save` input (`SteamMvpScreen.tsx:1629`, `accept=".json,application/json"`) → `handleImportFile` (`:563-577`, FileReader → text) → `store.importSteam` (`src/state/store.ts:199-210`) → `importSteamSave` (`src/engine/save/storage.ts:147-153`) which does `atob(text.trim())` and expects base64. Mismatch confirmed exactly as the spec's pinned trace describes.
- Engine contract is internally consistent: `startNewSteamProfile` (`store.ts:214`) feeds `exportSteamSave` output straight into `importSteamSave`.

**Rationale**: as recorded in the spec — export side has 1 caller and zero tests encoding the broken behavior; import side has 2 callers plus contract tests. One-line diff, no engine change.

**Alternatives considered**: rejected in the spec (import side accepting raw JSON would change the shared engine function plus its contract tests — larger diff, weaker contract).

## R2. Exact edit pinned

**Decision**: one-line change at `src/ui/screens/SteamMvpScreen.tsx:555`:

```
- downloadText("steam-save-v22.json", atob(code));
+ downloadText("steam-save-v22.json", code);
```

- `handleExport`'s null guard (`:554`) and everything else in the handler stay.
- `atob` is a browser global, not an import — grep confirms line 555 is the **only** `atob` occurrence in `SteamMvpScreen.tsx`; no import cleanup needed. (`btoa`/`atob` elsewhere live in `src/engine/save/storage.ts:82,86,144,150` — engine, untouched.)
- `downloadText` (`:151-163`) unchanged: Blob MIME `application/json` is shared with the original-data export (which genuinely downloads raw JSON bytes) and has no effect on file content or on the importer; filename stays `steam-save-v22.json` so the import picker's `.json` filter still matches the file.
- No production change anywhere else. No save-schema change → no version bump, no migration (FR-003).

## R3. Stale-expectation sweep (tests + UI copy)

**Decision**: nothing encodes "export downloads raw JSON" — no sweep edits required. SC-003 (0% of existing tests modified) holds.

Evidence (grep over `tests/` and `src/ui/` at 31cfdf6):

| Candidate | Finding | Verdict |
|---|---|---|
| `tests/unit/ui/SteamMvpScreen.test.tsx:618` | `fireEvent.pointerDown(#export-save)` used only for popover focus behavior; no download assertion | No change |
| `tests/unit/steam/persistence.test.ts:33-34, 222, 244-245, 261-264, 274` | Pins the **engine** base64 contract (`btoa`-encoded input to `importSteamSave`, base64 envelope decode, non-base64 rejection) — all still true after the fix | No change |
| `tests/smoke/steam-mvp.test.tsx` | No export/import references | No change |
| Any test stubbing `URL.createObjectURL` / `Blob` / anchor click | Grep over `tests/`: zero hits | No change |
| UI copy: "Export save" / "Import save" labels (`SteamMvpScreen.tsx:1617-1629`) | No text promises a JSON-content file | No change |
| Storage-problem message "Browser storage unavailable. Export to save this session." (asserted at `SteamMvpScreen.test.tsx:167`) | Still true post-fix | No change |
| "Export original data" (`steam-original.json`, raw localStorage bytes, `:558-561`) | Separate feature; spec edge case explicitly excludes it | No change |
| Coal-era screens | Expose no export/import UI (grep over `src/ui/` finds the only surface in `SteamMvpScreen.tsx`) | Out of scope |

## R4. Round-trip verification harness

**Decision**: one new headless DOM-only test file, `tests/unit/ui/export-import-roundtrip.test.tsx`, reusing the existing Vitest + jsdom + Testing Library harness. No dev server, no browser, no vision, no new dependencies (ladder rung 4: everything installed).

Harness facts verified at 31cfdf6:

- Vitest 2 + jsdom 24 + `@testing-library/react` 16 + `@testing-library/jest-dom`; `environment: "jsdom"`, include glob `tests/**/*.test.{ts,tsx}` (`vite.config.ts`).
- Existing UI-test isolation pattern to copy (`SteamMvpScreen.test.tsx:18-29`): `vi.useFakeTimers` + `vi.setSystemTime(0)`, `localStorage.clear()`, `store.reinitSteam(0)`, `store.reinitVein(0)`; `afterEach` restores timers and mocks.
- Progress seeding to reuse (`SteamMvpScreen.test.tsx:536-546` `seedProgress`, fixtures `runSteamWalkthrough`/`lvMvSetup` from `tests/unit/steam/fixtures.ts`): `runSteamWalkthrough(steamContent, 87000)` → `saveSteamGame(state, 87000)` → `store.reinitSteam(87000)`.
- Store surface: `store.exportSteam()` (`store.ts:277`), `store.importSteam(text)` (`:199`), `store.getSteam().state` for assertions; inventory Decimals compared via `.toString()` (existing `inventoryAllZero` pattern, `:559-560`).

Mechanism notes (jsdom 24 gaps and their workarounds):

1. **Download capture**: jsdom does not implement `URL.createObjectURL`. Stub `URL.createObjectURL`/`URL.revokeObjectURL` with `vi.fn()` capturing the Blob argument, then read the content with `await blob.text()` (supported by jsdom 24's Blob). Fallback if `blob.text()` is unavailable in the resolved jsdom: capture the first `Blob` constructor argument (the string passed to `downloadText`) via a constructor spy. Assert the captured text is the base64 save-code (decodes to the v22 envelope JSON), i.e. it does **not** start with `{`.
2. **File-input feed**: jsdom has no `DataTransfer`. Set `Object.defineProperty(input, "files", { value: [new File([capturedText], "steam-save-v22.json", { type: "application/json" })], configurable: true })`, then `fireEvent.change(input)` — the handler reads `event.target.files?.[0]` (index access on the array works) and goes through the real FileReader path.
3. **State identity (FR-002/SC-001)**: snapshot gameplay-bearing fields of `store.getSteam().state` before export (inventory map via `toString()`, machine run state, goal/ledger progress) and assert identical values after import. Timestamp fields re-stamped by `resumeSteamSave` (`nowMs`) are excluded — identity covers gameplay values, not clock stamps.
4. **Zero console errors (FR-005/SC-002)**: `vi.spyOn(console, "error")` and `console.warn`; assert neither called across the export→import window. (Success paths warn nothing; failure paths in `storage.ts` do — which is exactly what US2 asserts for bad files.)
5. **Invalid-file rejection (US2/FR-004/SC-004)**: feed a non-save text file and a valid-JSON-but-not-save-envelope file through the same input; assert rejection announcement carries a reason and `localStorage` `STEAM_SAVE_KEY` still holds the pre-import active save.

**Where it runs**: CI only, per owner rule ("tests run in CI only; workers never run the suite locally"). Local gates for this feature: `npm run typecheck`, `npm run lint`, `npm run build`. The brief's dev-server contingency is not needed — the vitest harness covers the round-trip headlessly.

**Alternatives considered**:

- *Engine-level round-trip only* (no UI test): rejected — it cannot catch the actual regression (someone re-adding a decode in `handleExport`); the engine contract is already pinned by `persistence.test.ts`.
- *Dev server + headless browser via Playwright* (installed, `^1.61.1`): rejected — heavier than a jsdom test for a one-line handler fix, needs a detached server + teardown, and the owner rule limits local runtime to typecheck/lint/build anyway.
- *No test at all* (reason the one-liner is provably transparent): rejected — the spec's independent test mandates a programmatic round-trip check, and save export/import is a data-loss-adjacent path (Constitution X: never lazy about it).

## R5. Phase 1 artifacts intentionally omitted

**Decision**: no `data-model.md`, no `contracts/` directory.

**Rationale**: the feature changes no entities and no schema — the v22 steam envelope is untouched (FR-003), and the export↔import transfer-format contract already exists as engine code pinned by `persistence.test.ts` (documented in R1/R2 above). Creating empty-form artifacts would violate ponytail (YAGNI). `quickstart.md` carries the validation guide instead.

## R6. Frontend-design gate scope

**Decision**: the `/frontend-design` gate is not required for this change.

**Rationale**: the gate applies when the outcome changes what the player sees or interacts with (Constitution XII scope). The diff changes zero visual or interaction surface — same button, same label, same popover flow, same file input; only the encoding of the downloaded file's content changes. FR-006 forbids new UI. Recorded in the plan's Constitution Check; if implementation ever touches layout or copy, the gate must run first.