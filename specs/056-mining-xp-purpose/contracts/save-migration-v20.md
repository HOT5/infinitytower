# Contract: Save Migration v19 → v20

## §1 Scope

Adds the prestige slice (`mine.prestige`) to the save. No other field
changes. `CURRENT_SAVE_VERSION` becomes 20.

## §2 `migrateV19toV20(env: RawEnvelope): RawEnvelope`

- Throws if `env.version !== 19`.
- Returns the envelope with `version: 20` and
  `mine.prestige = { points: 0, ownedUpgradeIds: [], hasPrestiged: false }`,
  preserving every other field verbatim.
- Registered in `MIGRATIONS` as `19: migrateV19toV20`.

## §3 Deserialize / fresh state

- `SerializedMineState.prestige` is optional. Absent or malformed →
  seeded empty slice + `console.warn`, never throws (bars/furnace/research
  precedent).
- Fresh state seeds `prestige` explicitly.

## §4 Tests (CI-only)

- v19 envelope → v20 with zero prestige state; all other fields preserved.
- v19 save loads via `loadGame()` without error; player progress intact.
- Malformed `prestige` input degrades to empty slice, no throw.
