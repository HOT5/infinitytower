# Feature Specification: Environmental hazards — cave-ins and gas pockets

**Feature Branch**: `032-environmental-hazards`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "M-015 Environmental hazards (cave-ins, gas pockets) — Hazard = modifier stage in the resolver; mitigated by gear/research, **never by fighting**." (Feature Ledger row `.specify/memory/roadmap.md`; the research tree's deferred "hazard mitigations" content, parked by the 030 owner decision, lands here.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Hazards strike during mining and cost ore (Priority: P1)

Deeper shafts are dangerous. While the player swings in a hazard-bearing shaft, environmental hazards (cave-ins, gas pockets) can strike: when one strikes, the ore gained from that swing is reduced by the hazard's authored severity, and the player immediately sees what happened — which hazard struck and how much ore it cost. Mining is never hard-blocked: a struck swing still lands, it just yields less. The starter shaft is safe — hazards only threaten the deeper shafts the player unlocks later.

**Why this priority**: A hazard system with no observable consequences is not a feature; the strike-and-feedback loop is the viable MVP. Without it nothing else in this spec has anything to modify.

**Independent Test**: Mine in a hazard-bearing shaft until a hazard strikes; the swing's ore yield is visibly reduced by the authored severity and the event is shown with the hazard's name. Repeating the identical mining sequence from the same saved state and seed reproduces the identical strike.

**Acceptance Scenarios**:

1. **Given** the player swings in a shaft that hosts hazards, **When** a hazard strikes, **Then** that swing's ore yield is reduced by the hazard's authored severity factor and the event is visible to the player.
2. **Given** a hazard-bearing swing, **When** the strike is applied, **Then** the swing still lands — ore is still produced (reduced), never zeroed by a block.
3. **Given** the player swings in the starter shaft (no authored hazards), **When** any number of swings are made, **Then** no hazard ever strikes.
4. **Given** a hazard-bearing shaft with more than one authored hazard, **When** several strike on the same swing, **Then** their severity factors combine (multiply) on that swing's yield.
5. **Given** a swing that would produce no ore at all (depleted vein), **When** the swing resolves, **Then** no hazard strike is evaluated and no randomness is consumed for hazards.
6. **Given** the same save state and seed, **When** the same mining sequence is replayed, **Then** the same hazards strike in the same swings with the same yield impact (fully deterministic).

---

### User Story 2 - Mitigate hazards with gear and research (Priority: P1)

The player reduces hazard risk through engineering, never fighting. Every pickaxe tier carries an authored hazard-protection rating — better gear means less risk. The research tree gains hazard-mitigation nodes (the content the 030 research tree deliberately deferred to this feature) that further cut hazard risk while researched. With enough protection the effective strike chance drops, but the game never promises immunity: authored content keeps residual risk above zero.

**Why this priority**: The ledger row defines hazards as "mitigated by gear/research" — without mitigation the feature is pure punishment. Mitigation is what turns the hazard into a progression axis (gear and research matter more in dangerous shafts).

**Independent Test**: Record the effective strike chance shown for a hazard; equip a higher-protection pickaxe and research a mitigation node; the displayed effective chance drops each time, and strikes become correspondingly rarer in replayed sequences.

**Acceptance Scenarios**:

1. **Given** a hazard-bearing shaft, **When** the player equips a pickaxe tier with a higher hazard-protection rating, **Then** the effective strike chance of that shaft's hazards is lower than with the lesser tier.
2. **Given** the player researches a hazard-mitigation node, **When** they next view a hazard's effective chance, **Then** it is reduced by the researched mitigation; when the node is the only mitigation source it applies on top of gear protection.
3. **Given** maximum authored gear and research protection, **When** the player views effective chances, **Then** they remain above zero — mitigation never fully removes hazard risk.
4. **Given** any mitigation state, **When** the player looks for a way to fight or attack hazards, **Then** none exists — the only levers are gear and research.
5. **Given** hazard-mitigation nodes exist in the research tree, **When** the player views the tree, **Then** they appear as ordinary nodes (cost, prerequisites, effect description) and no existing researched node changes behavior.

---

### User Story 3 - Know the danger before you swing (Priority: P2)

The player can see what they are walking into. For each shaft, the game shows which hazards it hosts and the player's effective strike chance for each after mitigation — so the gear/research investment of Story 2 reads as visible progress, and the player chooses when to enter dangerous ground.

**Why this priority**: The feature is playable without it (strikes simply happen), but honest numbers are required for player-respecting design and for mitigation to feel meaningful.

**Independent Test**: Open a hazard-bearing shaft's view; each hosted hazard is listed with its effective strike chance; changing gear or research updates the numbers without reload.

**Acceptance Scenarios**:

1. **Given** a shaft that hosts hazards, **When** the player views the shaft, **Then** each hosted hazard is listed by name with the player's current effective strike chance.
2. **Given** a shaft with no hazards, **When** the player views it, **Then** no hazard section appears (nothing misleading is shown).
3. **Given** the player changes equipped pickaxe or researches a mitigation node, **When** they view a hazard-bearing shaft again, **Then** the displayed effective chances reflect the new mitigation immediately.

---

### Edge Cases

- Multiple hazards authored on one shaft strike on the same swing → severity factors multiply; yields stay non-negative (clamped at zero by the existing yield pipeline).
- A swing whose vein is depleted (no ore would be produced) → hazard evaluation is skipped entirely; hazard randomness is not consumed.
- Player with zero protection (starter pickaxe, no research) in a hazard shaft → base authored chances apply unmodified; mining is still never blocked.
- Effective chance driven very low by stacked mitigation → stays > 0 per authored content validation; a 0% displayed chance is invalid content and fails loudly at load.
- Auto-miners / offline income → hazards never touch them (robots do not face environmental risk in this feature); automation output is unchanged by any hazard content.
- Save from before this feature → loads unchanged; hazards, gear protection, and research mitigation all derive from existing content and persisted research state — no migration, no lost progress.
- Content referencing a shaft id that does not exist, negative/≥1 chances or severity factors outside (0,1], or protection stacking to a non-positive effective chance → rejected at content load with a clear error; invalid content never loads silently.
- Very large severities or chance stacks → arbitrary-precision numbers throughout; no overflow to infinity/NaN in normal play.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hazards MUST be declarative content entries (id, display name, description, base strike chance, severity factor, the shafts they threaten) interpreted by a generic engine — adding a new hazard type MUST NOT require core engine changes (the M-023 vacuum/radiation hazards ride this same seam).
- **FR-002**: Every player swing in a hazard-bearing shaft MUST evaluate the shaft's hazards using the seeded random stream threaded through game state; a struck hazard MUST reduce that swing's ore yield by its authored severity factor. A swing MUST never be hard-blocked by a hazard.
- **FR-003**: Hazard resolution MUST be deterministic: identical state and seed produce identical strike events and yields, and the random stream advances by exactly the draws the hazard evaluation performed (no hidden randomness, no wall-clock reads).
- **FR-004**: Every pickaxe tier MUST carry an authored hazard-protection rating; a higher rating MUST lower the effective strike chance of hazards (multiplicatively with research mitigation, never below the authored floor of > 0).
- **FR-005**: The research tree MUST gain a hazard-mitigation effect kind; researched mitigation MUST lower effective strike chance while active. This is the deferred hazard-mitigation content the 030 feature parked for M-015; it is additive — no existing research node, tool, recipe, or shaft changes.
- **FR-006**: Hazards MUST be mitigated only by gear and research. No combat, fighting, or attack-style interaction with hazards exists anywhere — hazards are environmental modifiers of the extraction pipeline only.
- **FR-007**: A hazard strike MUST be visible to the player: which hazard struck and its yield impact are shown as feedback on the swing. The interface never computes the outcome — it renders what the simulation produced.
- **FR-008**: For each shaft, the player MUST be able to see which hazards it hosts and their current effective strike chance after mitigation; a shaft without hazards shows no hazard information.
- **FR-009**: The starter shaft MUST host no hazards. Hazard exposure is authored per deeper shaft.
- **FR-010**: Automation (auto-miners, offline income) MUST be unaffected by hazards in this feature: robots do not strike hazards, and hazard content changes no automation output.
- **FR-011**: This feature MUST NOT add persistent hazard state and MUST NOT alter existing persisted progress: saves from before this feature load unchanged, with no migration and no lost progress. (If implementation finds it truly needs persisted hazard state, that is a spec violation to resolve, not a silent schema bump.)
- **FR-012**: Content loading MUST validate hazard content: every referenced shaft id resolves, strike chances lie in [0,1) with the stacked effective chance staying > 0, severity factors lie in (0,1]; invalid content fails loudly at load.
- **FR-013**: All player-facing hazard text (names, descriptions, event feedback) MUST pass the existing combat-vocabulary gate — no forbidden combat terms leak into the rendered interface.

### Key Entities

- **Hazard**: declarative content entry — id, display name, description, base strike chance per swing, severity factor (yield multiplier when struck), and the set of shafts it threatens. Cave-in and gas pocket are the first two authored entries; the shape is open-ended for future hazard types (M-023).
- **Hazard protection**: an authored rating on each pickaxe tier (gear) that lowers effective strike chance.
- **Hazard mitigation (research)**: a research effect kind that lowers effective strike chance while its node is researched.
- **Effective strike chance**: the player-specific chance a hazard strikes — base chance shaped by equipped gear protection and researched mitigation; always > 0 under valid content.
- **Hazard event**: the transient per-swing outcome (hazard id + applied severity) produced by the simulation and rendered as feedback; not persisted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player swinging in a hazard-bearing shaft at the authored base chance sees their first hazard strike within a typical play session (authored chances make strikes observable within ≤ 100 swings at 95% confidence), with visible feedback naming the hazard and its yield impact.
- **SC-002**: Replaying an identical mining sequence from the same state and seed produces identical strike events and yields — 100% reproducibility across runs and machines.
- **SC-003**: Adding a third hazard type (beyond cave-in and gas pocket) is a content-data-only change: zero edits to the simulation core for a well-formed entry.
- **SC-004**: With maximum authored gear protection plus all hazard-mitigation research, the displayed effective strike chances are strictly lower than with none, yet still above zero — the mitigation gradient is visible in the numbers.
- **SC-005**: The combat-vocabulary gate stays green: 0 forbidden terms in the rendered interface after this feature.
- **SC-006**: 100% of saves from versions predating this feature load without errors and without losing any progress; no new persisted fields are introduced.
- **SC-007**: Auto-miner output over an identical period is byte-identical with and without hazard content authored — hazards never touch automation.
- **SC-008**: A hazard-struck swing still yields ore (severity < 1 reduces it; it never zeroes or blocks the swing) across all authored severities.

## Assumptions

- **Instant modifier model**: per the ledger row ("Hazard = modifier stage in the resolver"), hazards are instant per-swing yield modifiers, not lingering environmental states — no active-hazard persistence, no duration, no clearing mechanic, therefore no save migration (FR-011). A lingering-hazard model would be a scope change requiring a new spec.
- Strike chances, severity factors, protection ratings, and the initial mitigation node set are tuning decided in the plan; the spec fixes mechanics only.
- Starter-shaft safety (FR-009) is an onboarding default: deeper shafts carry the authored risk.
- Automation exclusion (FR-010) follows the established precedent that auto-miners bypass the extraction pipeline (the 030 research bonus likewise does not apply to robots).
- Multiple same-swing strikes multiply (Edge Cases); authored chances are tuned so multi-strike swings stay rare.
- Mitigation lowers effective strike chance (not severity) — the single-formula reading keeps the feature testable; severity stays authored per hazard.
- The interface follows existing screen idioms; the visual design decision is made under the frontend-design gate during implementation (Constitution Principle XII).
- Tests run in CI per project policy; no local test execution.
- M-023 (vacuum/radiation hazards + shielding research) is out of scope here; this feature builds the seam it reuses.