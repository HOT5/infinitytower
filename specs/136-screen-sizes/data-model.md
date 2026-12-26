# Phase 1 Data Model: Screen Sizes — Uniform Scene Surface

**N/A — no data model changes.** This feature is purely presentational (FR-005): no state shape change, no save-schema or migration change, no content/palette data change. `MiningState`, save schema v21/v22, and `mine-ore-palettes.json` are untouched; every existing profile sees the fix on load.

The only "entities" in play are the layout boxes described in plan.md (scene surface, three frozen canvas aspects, four breakpoints) — CSS-level concepts, not repository entities.