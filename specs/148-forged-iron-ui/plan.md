# Implementation plan

On main, `App` always mounts `SteamMvpScreen`. Its worksites are Forest, Mine, Workshop, Power, Tower and Inventory. Forest and Mine have dedicated canvases, and the remaining worksites use the outpost map. The shell also renders settings, offline and recovery notices, and the Quest Book dialog. Older standalone screen modules have no runtime route.

Use the Forged Iron CSS tokens and control states. Use the original Compact action list for Forest and Workshop: one constrained column, live stock and feedback, worksite heading, Forest scene above the rows, and Workshop categories above the recipes. Share the row layout with Mine, Power and Tower actions. The Inventory keeps its ledger columns.

The live app keeps six routes, settings, Quest Book, a Forest-to-Workshop shortcut, and its procedural scenes. Crop the Forest canvas to the reference frame through CSS and keep the live Workshop outpost below the list. Include all authored smelting groups and use the actual resource balances, prices and yields. The reference's layout selector, simulated balances and status message are review tooling.

Scope the worksite grid to the outer screen. The Quest Book already defines a chapter, ledger and detail grid, and the outer grid was forcing its header and content into separate columns on desktop.

## Constitution check

- I. Spec, plan, tasks and verification recorded.
- II. Workshop panels use the authored recipe groups.
- III–V. Quantities, deterministic engine and save formats stay in their existing layers.
- VI–VII. One independently shippable change. Current costs, goals, feedback and keyboard behavior remain available.
- VIII. Record delivery and validation in the Feature Ledger.
- IX. This item explicitly calls for one worker.
- X. Reuse existing CSS and React components. Add no dependencies or theme settings.
- XI. Extraction remains in the current pipeline.
- XII. Frontend-design gate applied against the pinned HTML and matching PXO.
- XIII. Power allocation remains in the current engine.
