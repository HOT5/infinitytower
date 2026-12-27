# Quickstart: Validating Feature 154 (Export/Import Round-Trip)

Validation guide for the one-line export fix. Headless and DOM-only throughout — no vision, no screenshots, no dev server needed.

## Prerequisites

- Repo checkout on branch `HOT5/154-export-import-format` with `node_modules` installed.
- **npm only** — never pnpm.
- Tests run in **CI only** (owner rule). Locally, run the static gates below; the round-trip test executes in CI (or locally only if the owner explicitly lifts the CI-only rule).

## 1. Static gates (local, required)

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # tsc --noEmit + vite build
```

Expected: all green. The production diff must be exactly one line in `src/ui/screens/SteamMvpScreen.tsx` (`:555`, `atob(code)` → `code`) plus the new test file.

## 2. Diff hygiene checks (local)

```bash
git diff --stat                                   # expect: 1 modified prod file (1 line), 1 new test file
git diff src/ui/screens/SteamMvpScreen.tsx         # expect: only line 555 changed
grep -n "atob" src/ui/screens/SteamMvpScreen.tsx   # expect: no matches (was line 555 only)
grep -rn "export-save\|import-save\|handleExport" tests/   # expect: only the popover-focus use (SteamMvpScreen.test.tsx:618) and the new round-trip file
```

Any existing test file appearing in `git diff` fails SC-003 (0% of existing tests modified).

## 3. Round-trip acceptance (CI, or owner-permitted local run)

```bash
npx vitest run tests/unit/ui/export-import-roundtrip.test.tsx
```

Expected outcomes, mapped to the spec:

| Check | Spec reference | Expected |
|---|---|---|
| Progressed save: export → captured download is base64 (not `{`-prefixed JSON) → fed through `#import-save` | FR-001, US1 scenario 1 | Import succeeds; announcement "Save imported." |
| Restored state vs pre-export snapshot (inventory Decimals, machine/goal progress; timestamp re-stamps excluded) | FR-002, SC-001 | Identical, 100% of attempts |
| `console.error` / `console.warn` spies across the export→import window | FR-005, SC-002 | Zero calls |
| Fresh-game round-trip | US1 scenario 3 | Imports cleanly |
| Non-save text file / valid-JSON-non-envelope file through the same input | FR-004, US2, SC-004 | Rejected with a reason; `STEAM_SAVE_KEY` still holds the pre-import active save |
| Edge: trailing whitespace in file content | Spec edge cases | Tolerated by existing `trim()` (no new code) |

Regression companions (also CI):

```bash
npx vitest run tests/unit/steam/persistence.test.ts tests/unit/ui/SteamMvpScreen.test.tsx tests/smoke/steam-mvp.test.tsx
```

Expected: green unchanged — `persistence.test.ts` still pins the engine base64 contract (`:33-34, 222, 244-245, 261-264, 274`), which the fix does not touch.

## 4. Test-mechanism reference (if the test needs debugging)

Pinned in [research.md](./research.md) R4: jsdom 24 lacks `URL.createObjectURL` (stub with `vi.fn()` capturing the Blob; read content via `await blob.text()`) and lacks `DataTransfer` (feed the file via `Object.defineProperty(input, "files", { value: [new File([text], "steam-save-v22.json")] })` + `fireEvent.change`). Harness isolation pattern: `SteamMvpScreen.test.tsx:18-29`. Seeding: `runSteamWalkthrough(steamContent, 87000)` from `tests/unit/steam/fixtures.ts` + the `seedProgress` pattern (`:536-546`).

## 5. Manual spot-check (optional, owner-permitted only)

If the owner allows a local runtime check: start the dev server on a non-5173 port, load the Steam Age screen, open Settings → Export save, then choose the downloaded file in Import save. Expected: "Save imported." announcement and unchanged progress. This is supplementary — the CI test above is the acceptance authority. No screenshots; DOM state and console only.