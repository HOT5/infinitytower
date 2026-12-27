# Implementation plan

On main, `App` always mounts `SteamMvpScreen`. Its worksites are Forest, Mine, Workshop, Power, Tower and Inventory. Forest and Mine have dedicated canvases, and the remaining worksites use the outpost map. The shell also renders settings, offline and recovery notices, and the Quest Book dialog. Older standalone screen modules have no runtime route.

Use shared tokens in the existing game stylesheet: charcoal #151b20, panel #222b31, edge #64757d, steel #c0c9cc, amber #eab779 and ink #f6ead7. Use the approved system sans control labels and monospace headings and measurements. Apply the stepped CSS silhouette to live buttons and retain the existing grids, side scene and mobile stacking. Use the existing recipe loops as the two Workshop panels.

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
