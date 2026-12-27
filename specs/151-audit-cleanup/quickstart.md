# Quickstart Validation: Audit Cleanup (151)

Prerequisites: branch `HOT5/151-audit-cleanup` with the implementation applied; `npm install` done (npm only). No test-suite runs locally (CI-only owner policy); all checks below are programmatic — no screenshots, no image reads.

## 1. Copy sweep (SC-001)

```sh
grep -rn "Alloy bronze to unlock water.\|Alloy bronze to unlock this." src/ tests/   # expect: no output
grep -rn "Alloy bronze to unlock the bucket." src/                                   # expect: exactly one definition (SteamMvpScreen.tsx LOCKED_TEXT)
```

## 2. Clock sweep (SC-002)

```sh
grep -rn "Date.now(" src/engine/   # expect: zero call sites (any surviving prose mention must be pre-existing comment text, not a call)
```

## 3. Local gates (SC-003)

```sh
npm run typecheck
npm run lint
npm run build
```

All three must be green.

## 4. Save safety (FR-004)

- `git diff --stat` shows zero changes under `src/engine/save/schema.ts` and `src/engine/save/migrate.ts`.
- No `*_SAVE_VERSION` / `CURRENT_SAVE_VERSION` constant touched.
- CI: the existing steam persistence + save-migration suites pass unmodified except the one `exportSteamSave` call-site update (`tests/unit/steam/persistence.test.ts`).

## 5. Runtime check (DOM/programmatic only, no vision)

- Boot the dev server on a fresh profile; open the Forest tab; press the locked water row.
- Assert via DOM (e.g. `document.getElementById("forest-water-reason").textContent`) that the reason and the `#feedback` announcement both read "Alloy bronze to unlock the bucket."
- Reload / trigger an autosave or export; confirm no console errors and the save round-trip loads identically.

## 6. Docs checks (SC-004/005/006)

- Roadmap header names 150 with the current date; decision log contains rows for every shipped feature 136–150 (140 retroactive), the 148-supersedes row, and the annotation-pass row.
- CLAUDE.md references no deleted engine file (spot-check `src/engine/` listing: `state.ts`, `steam.ts`, `vein.ts`, `power.ts`, `model.ts`, `rng.ts`, `legacy.ts`, `utility.ts`, `save/`) and describes the Steam-only playable state.
- 142/145 contract docs and 136/137 spec docs carry the supersession annotations; zero code diff comes from the docs pass.