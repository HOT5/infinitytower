# Infinity Miner — design-sync notes

## Setup

- **Package location**: `ds-lib/` (a separate mini-package, NOT the game app root)
- **Build command**: `npm run build` from inside `ds-lib/` (runs `vite build --config vite.lib.config.ts && tsc -p tsconfig.build.json`)
- **Node modules**: `ds-lib/node_modules/`
- **dist entry**: `ds-lib/dist/index.es.js`
- **CSS entry**: `ds-lib/src/game-styles.css` — a copy of the game's `src/ui/styles.css` with `url("/fonts/excalifont.woff2")` changed to `url("../fonts/excalifont.woff2")` so the converter can resolve and copy the font
- **Font file**: `ds-lib/fonts/excalifont.woff2` — copy of `public/fonts/excalifont.woff2`

## Why ds-lib/ exists

The game is a Vite app (no dist/), not a publishable component library. `ds-lib/` wraps all game UI components as pure prop-based (no store imports), using plain `number` instead of `break_infinity.js` Decimal, so Claude Design can instantiate any visual state without running the game engine.

## Known render warns (non-blocking)

- `[TOKENS_MISSING]`: `--font-display`, `--text-secondary`, `--surface-1`, `--text-muted` — used in `.mine-block-progress` CSS but not defined in the shipped theme; residual from an older design pass. Components render correctly — these fall back to browser defaults.
- `[FONT_MISSING]`: "Virgil", "Segoe Print", "Comic Sans MS", "Comic Neue" — fallback stack after Excalifont. System substitutes render acceptably; Excalifont is always the primary and ships with the bundle.

## Re-sync risks

- **game-styles.css drift**: `ds-lib/src/game-styles.css` is a copy of `src/ui/styles.css` with one font-path substitution. If the game CSS changes (new components, new tokens), this file must be re-synced manually: `(Get-Content src/ui/styles.css -Raw) -replace 'url\("/fonts/excalifont.woff2"\)', 'url("../fonts/excalifont.woff2")' | Set-Content ds-lib/src/game-styles.css`.
- **New game components**: adding a component to `src/ui/` does NOT automatically add it to `ds-lib/`. The prop-based wrapper must be manually added to `ds-lib/src/`.
- **Decimal API changes**: if the game engine changes ore/credit types, the ds-lib's `number`-typed prop interfaces need parallel updates.
- **Previews reference game content IDs**: e.g. `id: "coal"`, `id: "shaft-1"`. If the game renames content IDs, previews still compile but won't represent real game data.

## Converter invocation

```powershell
cd C:\Users\danii\infinitytower
node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules ds-lib/node_modules --entry ds-lib/dist/index.es.js --out ds-bundle
node .ds-sync/package-validate.mjs ./ds-bundle
```

## Windows path note

Use PowerShell (not Bash) for running npm/node commands in this project — the Windows path `C:\Users\danii\...` breaks Bash `cd` on Windows.
