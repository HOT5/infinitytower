# Implementation Plan: UI Mock Redesign, Three Independent Design Directions

**Branch**: `HOT5/038-ui-mock-designs` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Deliver three mutually independent, full-app UI design directions for the incremental mining game as static mock artifacts: one standalone HTML page per direction under `docs/mocks/038/`, each covering every app screen and surface (seven player screens plus top bar, settings overlay, dialogs, dev admin screen), each carrying its own logo concept (logo-design), its own token plan built through the frontend-design process, a pixelfx-informed effects note, and unslop-passed copy, plus PNG renders for quick review. No file under `src/` changes; the feature is deliverable-only. Research decisions R1-R10 in [research.md](./research.md) fix the approach: token-plan-first independence, one HTML per direction with hash navigation, Playwright PNG renders, fast-track logo concepts, light CSS motion only, CDN fonts with fallbacks, 1280×720 presentation stage.

## Technical Context

**Language/Version**: HTML5 + CSS3 + a few lines of vanilla JS (hash navigation, optional CSS keyframe motion). No TypeScript, no React, no build step.

**Primary Dependencies**: None added. Existing repo tooling only: Playwright ^1.61.1 (devDependency) for PNG renders; logo-design skill Python scripts (`python` on Windows) for mark testing.

**Storage**: Files in the repository: `docs/mocks/038/` (deliverable) and `specs/038-ui-mock-designs/` (spec artifacts). No game state, no save schema changes.

**Testing**: No local tests (CI-only rule). Validation is the quickstart guide: open each mock in a browser, walk the checklist, scan copy against unslop rules, confirm `git diff` touches nothing under `src/`.

**Target Platform**: Desktop browser (any modern one), 1280×720 landscape stage scaled to fit; PNG renders at a 1280×720 viewport.

**Project Type**: Static documentation/deliverable feature inside an existing web game repo. Zero runtime integration with `src/`.

**Performance Goals**: N/A for mocks (static pages). Render and open instantly from the filesystem.

**Constraints**: FR-010: nothing under `src/` changes. FR-005: no build step to open a mock. FR-003: no combat content. FR-008/SC-005: zero unslop violations. Ponytail (Principle X): fewest files, no new dependencies.

**Scale/Scope**: 3 directions × 11 surfaces (7 player screens + top bar/shell + settings overlay + dialogs + admin screen) + 3 logo concepts + 3 effects notes + PNG renders.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design. Constitution v3.0.0 (Principle VIII retired; claude-mem not used).*

| Principle | Status | Note |
| --------- | ------ | ---- |
| I. Spec-Driven Development | PASS | Spec committed (00c518f) with owner answers from item 50; this plan follows the SDD flow. |
| II. Data-Driven Content | PASS (N/A) | No game content is added or changed; mocks are static artifacts, not content entries. |
| III. Decimal Everywhere | PASS (N/A) | No gameplay quantities are computed; mock numbers are display strings in compact notation (FR-011). |
| IV. Deterministic Engine | PASS (N/A) | `src/engine/` untouched; no `Math.random()`/`Date.now()` concerns under engine. |
| V. Save Versioning | PASS (N/A) | No save schema or migration changes. |
| VI. Independently-Shippable Slices | PASS | Each direction is an independently reviewable deliverable (spec user stories P1/P2/P3 map to direction, branding, copy/juice). No combat anywhere (FR-003) honours the no-combat rule. |
| VII. Player-Respecting Design | PASS | Mock copy follows unslop rules; mocks never imply features the player-facing app lacks (edge case in spec). |
| VIII. Project Knowledge Capture | RETIRED | claude-mem not used; no memory_add requirements anywhere in spec/plan/tasks. |
| IX. Model-Tiered Agent Delegation | PASS | Owner rule 2026-12-20: one task = one chat; this cycle runs sequentially in a single session, no sub-workers. |
| X. Ponytail Minimalism | PASS | One HTML file per direction, vanilla hash nav, no new dependencies, Playwright already installed for renders, CDN fonts with fallbacks (research R3, R4, R8). |
| XI. Composable Extraction Resolver | PASS (N/A) | Resolver and mining loop untouched; mocks present existing screens only. |
| XII. Frontend-Design Skill Gate | PASS (binding) | The gate IS the process: each direction gets a frontend-design token plan (colours, type, layout, signature) written and self-critiqued before its HTML is built (research R1/R2). Implementation of any mock must not start before that direction's plan passes its own critique. |

Post-design re-check (after Phase 1 artifacts below): all gates still pass; no violations, no complexity tracking entries needed.

## Project Structure

### Documentation (this feature)

```text
specs/038-ui-mock-designs/
├── spec.md              # committed (00c518f)
├── plan.md              # this file
├── research.md          # Phase 0 output (R1-R10)
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output (validation guide)
├── contracts/
│   └── ui-mock-contract.md  # Phase 1 output (deliverable contract)
└── tasks.md             # Phase 2 output (/speckit-tasks, NOT this command)
```

### Deliverable (repository root)

```text
docs/mocks/038/
├── index.html                    # entry page: three direction cards, links below
├── <direction-a-slug>/
│   ├── index.html                # all 11 surfaces, hash navigation, tokens inline
│   ├── brand/
│   │   ├── symbol.svg            # logo concept, viewBox 0 0 256 256
│   │   └── lockup.svg            # horizontal wordmark lockup
│   └── renders/
│       └── *.png                 # 1280×720 renders per surface (side deliverable)
├── <direction-b-slug>/           # same shape
└── <direction-c-slug>/           # same shape
```

**Structure Decision**: Deliverable lives entirely under `docs/mocks/038/` (owner decision, item 50: location left to the work; recommended default stands). `src/`, `tests/`, and build config are untouched (FR-010). Slugs are named after each direction's chosen identity during implementation, e.g. `pixel-rig`, `machine-room`, `orbital-survey` per the research R10 seeds; the final names come from the token plans.

## Complexity Tracking

No Constitution Check violations; table intentionally empty.