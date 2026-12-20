# Feature Specification: UI Mock Redesign, Three Independent Design Directions

**Feature Branch**: `HOT5/038-ui-mock-designs`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Revisit the Infiniti Tower application UI COMPLETELY and come up with 3 mock designs. The three designs must be completely unrelated to each other: independent, divergent design directions with different visual languages, layouts, and branding, not variations of one idea. Every one must follow the game concept: Infiniti Tower is an incremental mining/clicker game (mine ores with pickaxes, smelt bars in the furnace, sell at market, research tree, tier-grouped shafts, upgrades/prestige). The owner explicitly asked to use these skills in the design work: frontend-design, logo-design, pixelfx, unslop."

## Current UI Baseline

The mocks revisit the application as it exists today (theme "Charcoal Forge", spec 022). The baseline surfaces:

- **App shell**: fixed 1280×720 landscape stage that scales to fit the window; top bar with brand mark, title, seven navigation pills, wallet chips (Credits, Research Points), and a gear button; settings overlay (UI size presets, Telegram cloud save, export/import save code, reset, dev-only admin entry); confirm and save-code dialogs.
- **Mine**: shaft selector with tier-grouped shafts, vein panels with richness tier, swing button, equipped pickaxe with durability, mining level and XP bar, resurvey action.
- **Inventory**: held ore and bars by rarity.
- **Equipment**: pickaxe ladder cards, craft cards with material have/need, repair control, automation grid (auto-miners).
- **Shop**: auto-miner purchase rows with buy controls and summaries.
- **Market**: price bars per ore/bar, held counts, estimated values, sell-all-bars action.
- **Furnace**: smelt flow from ore to bars, recipe chips, queue rows with progress.
- **Research**: research node rows with cost and state badges, conversion rows, tree progression.
- **Visual language today**: dark charcoal panels, gold and ember accents, Space Grotesk body with a handwritten display face, rarity as the only saturated colour family. No combat anywhere in the game or UI.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare three divergent directions (Priority: P1)

As the owner, I want to open the mock deliverables and see three complete, mutually unrelated design directions for the game UI, so I can judge each direction on its own and pick one (or none) without the directions bleeding into each other.

**Why this priority**: The core request is three independent directions. If the directions converge into one look with different colours, the request is not fulfilled.

**Independent Test**: Open each direction's deliverable in a plain browser. Each shows its own visual language, layout, typography, and brand, and covers the entire app. Delivering one direction already gives a reviewable, viable design proposal.

**Acceptance Scenarios**:

1. **Given** the deliverables are committed on the feature branch, **When** the owner opens a direction's entry page, **Then** that direction renders every app screen and surface with a visual language (palette, typography, layout skeleton, brand) that shares no defining element with the other two directions.
2. **Given** any two directions, **When** their screen designs are compared side by side, **Then** a reviewer can name at least three differences in visual language, layout, or branding between them, and neither reads as a palette swap of the other.
3. **Given** a direction's screens, **When** the reviewer walks the game loop (mine ore, smelt bars, sell at market, research, upgrade), **Then** each step of the loop is represented in that direction's screens and reads as an incremental mining/clicker game with no combat elements.

---

### User Story 2 - Judge each direction's brand (Priority: P2)

As the owner, I want each direction to carry its own logo/brand mark, so I can evaluate the branding, not just the screen chrome, when comparing directions.

**Why this priority**: Branding is one of the axes the owner named (different branding per direction), and the logo-design skill was explicitly requested.

**Independent Test**: Each direction includes one logo concept (symbol plus wordmark lockup). The concepts render legibly at small size and are distinguishable from each other and from the current brand mark.

**Acceptance Scenarios**:

1. **Given** a direction's deliverable, **When** the reviewer looks at its brand presentation, **Then** a logo concept appears that fits the direction's visual language and states the game concept in one sentence.
2. **Given** the three logo concepts, **When** rendered at 16 px in one colour, **Then** each remains readable and distinct from the others.

---

### User Story 3 - Trust the copy and the juice (Priority: P3)

As the owner, I want the mock copy free of AI tells and the effect/juice treatment considered per direction, so the mocks read like a real product and not a template.

**Why this priority**: Copy quality and effect polish shape the perceived quality of each direction, but they refine stories 1 and 2 rather than block them.

**Independent Test**: Run the unslop rule list over all user-facing copy in the mocks; zero violations. Each direction carries a short juice/effects note informed by pixelfx principles.

**Acceptance Scenarios**:

1. **Given** any user-facing string in a mock (button labels, headings, tooltips, empty states), **When** the unslop rules are applied, **Then** no rule violation remains (no AI vocabulary, no em dashes, sentence case, plain verbs, no filler).
2. **Given** each direction, **When** the reviewer reads its effects note, **Then** the note names which key game moments (swing hit, smelt glow, sale payoff) get what treatment in that direction's visual language.

### Edge Cases

- Two directions converge on a similar look during construction: the weaker one is reworked from its token plan before delivery; convergence is checked side by side.
- A direction cannot fill the full surface list within its effort budget: the gap is reported to the owner before commit instead of shipping a partial set silently.
- Mock screens show game state that does not exist in the real game (for example a prestige panel with no backing screen): the mock presents the progression loop through screens that exist today; a brand-new game screen is out of scope.
- The dev-only admin screen is mocked like any other surface, but its copy and layout must not imply features the player-facing app does not have.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The deliverable MUST contain exactly three design directions, and the three MUST be mutually independent: distinct visual language (palette and typography), distinct layout concept, distinct branding. None may be a variation, palette swap, or reskin of another.
- **FR-002**: Every direction MUST follow the game concept: an incremental mining/clicker loop of mining ore with pickaxes, smelting bars in the furnace, selling at market, a research tree, tier-grouped shafts, and upgrades/prestige progression.
- **FR-003**: No direction may introduce combat content: no enemies, HP, attack, or defence in any mock screen or copy (Constitution principle VI).
- **FR-004**: Each direction MUST cover the entire application (owner decision, item 50): all seven player screens (Mine, Inventory, Equipment, Shop, Market, Furnace, Research) plus the app-shell surfaces: the top bar with navigation and wallet chips, the settings overlay, the confirm and save-code dialogs, and the dev-only admin screen.
- **FR-005**: Deliverable format (owner decision, item 50): standalone static HTML pages per direction, committed to the repository under `docs/mocks/038/`, openable in any browser with no build step, plus PNG renders as a side deliverable for quick review. Nothing under `src/` may change.
- **FR-006**: Each direction MUST include one logo/brand concept built with the logo-design skill: a symbol plus a wordmark lockup, tested for legibility at 16 px and in one colour. The full logo kit (favicon set, presentation board, brand guidelines) is out of scope unless the owner later picks a direction.
- **FR-007**: Each direction MUST document its effects/juice pass informed by the pixelfx skill: which key moments (swing hit, smelt, sale, level-up) receive what treatment in that direction's visual language, and whether the mock carries light motion or stays static.
- **FR-008**: All user-facing copy in the mocks MUST pass the unslop rules: no AI vocabulary, no em dashes or dash-as-punctuation, sentence-case headings, plain active verbs, no filler phrases, no decorative emoji.
- **FR-009**: Each direction MUST be built with the frontend-design skill process: a token plan (4-6 named colours, type roles, layout concept with wireframe, one signature element) written and self-critiqued against generic AI-design defaults before the mock build, and the build MUST follow the revised plan.
- **FR-010**: The mocks MUST NOT change game logic, engine code, authored content, save schema, or any file under `src/`. The feature is deliverable-only; a diff that touches `src/` fails acceptance.
- **FR-011**: Mock screens MUST represent real game data shapes: ore types, bars, pickaxe tiers, shafts with richness tiers, research nodes, and currency values appear as they exist in the game today, using compact number notation consistent with the game's formatting conventions.

### Scope Decisions (owner answered item 50, 2026-12-20)

| Decision | Answer |
| -------- | ------ |
| Mock format | Standalone static HTML pages per direction, openable in a browser with no build step; PNG renders as a side deliverable (recommended default, confirmed) |
| Screen coverage | The entire application: every screen and app surface, not only the seven player screens (owner: "Все приложение покрывать", cover the whole app) |
| Mock file location | `docs/mocks/038/` in the repo (owner left the choice to the work; recommended default stands) |
| Branding per direction | One logo concept per direction, built with the logo-design skill (recommended default, confirmed) |

No further clarifications were needed; the answers are final for this feature.

### Key Entities

- **Design direction**: one of three; carries a name, a token plan (palette, type, layout, signature), a logo concept, an effects/juice note, and the set of mock screens.
- **Mock screen**: one app screen or surface of one direction; a static, self-contained presentation with mock data and unslop-passed copy.
- **Brand concept**: the logo/symbol plus wordmark lockup for one direction.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reviewer can state each direction's visual language in one sentence, and the three statements share no defining element (palette family, typeface role, or layout skeleton).
- **SC-002**: Every deliverable opens in a plain browser from the repository checkout with zero build steps, and a reviewer can walk one direction's full loop in under 10 minutes.
- **SC-003**: Every app screen and surface required by FR-004 renders for each direction without errors, shows the surface's real game shape (per FR-011), and 100% of the full-app coverage is present.
- **SC-004**: Each of the three logo concepts renders legibly at 16 px in one colour and is distinguishable from the other two and from the current brand mark.
- **SC-005**: A scan of all mock copy against the unslop rule list yields zero violations.
- **SC-006**: The committed diff touches only the spec, checklist, and mock deliverable files; zero files under `src/` change, and CI stays green.

## Assumptions

- The four scope decisions are final per the owner's item 50 answer (2026-12-20): full-app coverage, `docs/mocks/038/` location, standalone HTML format with PNG renders, one logo concept per direction. No further clarification is needed.
- The game is presented under the owner's framing "Infiniti Tower"; the running app shells itself as "Infinity Miner". Per-direction branding may carry its own name treatment as part of that direction's brand concept.
- Mocks are static presentations: no live game state, no engine connection, no interactivity beyond what light CSS motion provides.
- The production constraints of the real app (fixed 1280×720 landscape stage, Telegram Mini App environment, cloud save) are implementation concerns for a later feature if the owner picks a direction; mocks may present at desktop landscape sizes freely.
- Prestige appears in the owner's concept list but has no dedicated screen in the game today; the progression loop is represented through existing screens (research, shop, equipment). A new prestige screen is out of scope unless the owner asks.
- Tests run only in CI; this feature adds no test requirements for mock files, and the combat-regex gate and existing suite stay untouched.

## Out of Scope

- Any change to game logic, engine, content data, save schema, or `src/` (mocks only).
- Implementing a chosen direction into the real application; that is a separate feature after the owner picks.
- The full logo kit (favicon/icon exports, presentation boards, brand guidelines).
- Live data binding, responsive mobile layouts, or accessibility conformance work beyond the quality floor of the mock build.