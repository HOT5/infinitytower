# Quickstart: Validating Forest Resource Row Cleanup

Validation guide for the implement step. See `contracts/ui-row-strings.md` for the string contract and `data-model.md` for the exact edits.

## Prerequisites

- Node dependencies installed (`npm install` if `node_modules` is absent).
- Branch `155-forest-row-cleanup` checked out.

## Local gates (workers never run the test suite — CI owns unit tests)

```bash
npm run typecheck   # must pass
npm run lint        # must pass
```

## Static sweep (fastest verification)

From the repo root, confirm zero rendered-string hits:

```bash
grep -rn "By hand\|by hand" src/ui/ --include=*.tsx        # only the out-of-scope "Gather by hand" descriptor may remain (SteamMvpScreen.tsx rowDetail)
grep -rn '"Ready"' src/ui/                                  # zero hits
grep -rn "5 Water\|Collected 5\|Alloy bronze to unlock" tests/  # zero hits after the sweep
grep -n "d(1)" src/content/steam.ts                          # spring-water gain line reads d(1)
```

## Manual playthrough (`npm run dev`)

1. **Clean rows (US1)**: open the game → Forest screen. Wood/Flint/Dirt and Clay/Gravel rows show `1 <Resource>` with no green `Ready` line and no `By hand` prefix. Mine tab: Stone row reads `1 Stone`. Workshop smelting rows still read `1 Copper → 1 Copper ingot`.
2. **Water locked (US2)**: Riverbank Water row hint reads `Requires a bucket.`; clicking it gathers nothing.
3. **Water unlocked**: progress past the bronze milestone, click `Fill bucket` once → water +1, feedback `Collected 1 water.`, row reads `1 Water`.
4. **Blocked rows keep hints (FR-002)**: rows with missing requirements (e.g. furnace recipes) still show their reason text.
5. **Style preserved (FR-007/SC-005)**: pixel-art rows, icons, layout, and interactions look identical apart from the specified strings.

## CI

The PR's GitHub Actions run executes the full Vitest suite (swept tests per FR-008). CI is the counting authority.

## Post-implement obligations

- `/frontend-design` gate cleared **before** implementation starts (Constitution XII).
- `/ponytail-debt` run after implementation (Constitution X).
- Feature Ledger (`.specify/memory/roadmap.md`) updated; gates: typecheck + lint locally, tests in CI.