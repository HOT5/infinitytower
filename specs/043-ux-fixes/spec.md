# Feature Specification: UX Fixes Batch 2 — Feedback & Copy Accuracy

**Feature Branch**: `HOT5/043-ux-fixes`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "043 UX fixes batch 2 — fix the feedback & copy-accuracy findings from the 042 UX audit: F-05 (Shop labels affordable rigs "Locked" instead of their real buy condition), F-06 (wallet chip hides small earnings at M-scale), F-07 (miner Sell button promises "+0 cr"), F-08 (Resurvey disabled with no reason). Real src/ code fixes, minimal contained diffs; the owner likes the current design — no restyle beyond each finding. Master grouping in fix-plan.md; batch 1 (accessibility hard gates) is implemented at commit a8dd41d and must not regress; batches 3–4 get their own SDD cycles."

## Problem Statement

Batch 1 of the 043 UX-fix cycle cleared the audit's hard-gate Fail (accessibility). Batch 2 fixes the "UI promises something it doesn't deliver" group — four Medium findings from `docs/ux-audit/report.md`, all contained small diffs:

1. **Misleading lock labels (F-05)**: on a fresh save (0 credits) every Shop row reads "Locked" — including Crawler Drone, which has no prerequisite and costs 50 cr. The label implies "you must own something else" when the truth is "you need 50 cr", indistinguishable from a genuinely prereq-locked row (Mining Bot).
2. **Invisible earnings (F-06)**: the Credits chip uses zero-decimal integer formatting, so at the ~1M scale any gain below ~50K is invisible — the audit sold a ~5K cr backpack and the chip read "1M" before and after. The player's primary reward-feedback channel silently drops small gains.
3. **Zero-payout promise (F-07)**: an assigned auto-miner accumulates fractional ore value continuously; below 1 cr the Sell button renders an enabled "Sell · +0 cr" — a CTA that promises nothing. The tooltip/hint shares the same rounding and also reads "0 cr".
4. **Silent disable reason (F-08)**: on a fresh save the Resurvey button is disabled and reads "Free" with no reason. The disable reason ("vein not depleted") is already computed by the existing pure quote selector but never surfaced — users can't tell whether it's broken, unavailable, or free-but-useless.

The owner likes the current design: every keep-as-is element listed in the audit report MUST NOT be touched; fixes are minimal diffs in the same visual language. The Furnace/Research disabled-state copy ("need N more cr", named missing prereqs) is the **approved pattern to copy** for F-05/F-08 — it is itself keep-as-is.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The Shop never lies about locks (Priority: P1)

As a player with 0 credits browsing the Shop, I want a rig I can actually buy (prereqs met, credits short) to say "Buy" with its real condition — not "Locked" — so I can tell "need 50 cr" from "own another rig first".

**Why this priority**: every new player's first Shop visit hits this — the first rig they actually want is mislabeled. It is commission (a false lock signal), not omission, and it directly misleads the first purchase decision. The fix is one expression: the availability state is already computed.

**Independent Test**: fresh save → Shop → inspect the Crawler Drone row's button at 0 credits; delivering just this story already removes the misleading lock signal while genuine locks keep theirs.

**Acceptance Scenarios**:

1. **Given** a fresh save (0 credits), **When** the Shop renders, **Then** the Crawler Drone row (no prereq, 50 cr) shows a disabled button whose visible label is "Buy" — never "Locked" (audit baseline `shop.rows[0]`: `buyText: "Locked"`, `buyDisabled: true`; baseline had all 4 rows reading "Locked").
2. **Given** the same 0-credit fresh save, **When** the disabled Crawler Drone button is inspected, **Then** its tooltip/accessible name conveys the real condition — the shortfall ("Need 50 cr", Furnace idiom) — so it is distinguishable from a genuine prereq lock (audit pattern reference: Furnace `aria-label` carries the reason).
3. **Given** 0 credits, **When** the Shop renders, **Then** rows whose prereq is not owned (Mining Bot → Crawler Drone, Industrial Rig, Quantum Array) still show "Locked" — the genuine lock signal is preserved.
4. **Given** credits ≥ 50, **When** the Shop renders, **Then** Crawler Drone shows an enabled "Buy" (gold affordable style) and clicking it purchases the rig — the affordable path is unchanged.
5. **Given** an owned rig, **When** the Shop renders, **Then** its "Owned" state is unchanged.

---

### User Story 2 - Earnings visibly land in the wallet (Priority: P2)

As a player selling ore, I want the Credits chip to visibly change when I earn — even small gains at the million scale — so my primary reward-feedback channel never silently drops an earn.

**Why this priority**: the wallet chip is the player's main reward signal; the failure only manifests at M-scale (mid-game), so it ranks below the first-purchase fix but above nothing else in kind — it is the audit's headline "invisible reward feedback" finding.

**Independent Test**: admin-grant ~1M credits → sell a ~5K cr backpack → compare the chip text before/after; delivering just this story already makes the audit's exact reproduction case visibly change.

**Acceptance Scenarios**:

1. **Given** credits ≈ 1M (e.g. admin +1M grant on top of earnings), **When** the player sells a ~5K cr backpack, **Then** the Credits chip text changes — it differs from the pre-sale text (audit baseline `sellAll: {before: "1M", after: "1M"}` — no visible change).
2. **Given** small-scale balances whose value is an exact integer at the display scale (e.g. 250, 5,000), **When** the chip renders, **Then** it shows the same compact string as today ("250", "5K") — no formatting regression, no trailing-zero noise (e.g. never "5.00K").
3. **Given** any magnitude including astronomically large values, **When** the chip renders, **Then** it never shows "NaN" or "Infinity" (the formatter's existing guarantee is preserved).
4. **Given** the fix applied, **When** the top bar renders, **Then** chip layout, labels, icons, and styling are unchanged — only the number string's precision differs (no restyle).

---

### User Story 3 - The Sell button never promises zero (Priority: P2)

As a player watching a freshly assigned auto-miner, I want its Sell button to be honest while the backpack value is still accumulating — no "+0 cr" promise — so I'm never invited to click a CTA that pays nothing meaningful.

**Why this priority**: any player who owns a miner hits the sub-credit window within seconds of shaft assignment; the promise is a small lie in the primary interaction of the automation loop. Ranks below US1/US2 by exposure (mid-game feature) but same class of harm.

**Independent Test**: admin-grant a robot → assign a shaft → observe the button while accumulated value is in (0, 1) cr; delivering just this story already removes the zero promise.

**Acceptance Scenarios**:

1. **Given** a fresh miner (empty backpack), **When** the Equipment screen renders the miner card, **Then** the Sell button is a disabled "Sell" — unchanged (audit baseline `minerSellProbe`: `freshText: "Sell"`, `freshDisabled: true`).
2. **Given** an assigned miner whose accumulated ore value is above 0 but below 1 cr (audit: ~300ms after assignment), **When** the Sell button renders, **Then** its text contains no zero payout promise — never "+0" (audit baseline: enabled `"Sell · +0 cr"`); it shows a plain "Sell", and its tooltip/accessible label must likewise not promise "0 cr" (the hint shares the same rounding root cause).
3. **Given** accumulated value ≥ 1 cr, **When** the Sell button renders, **Then** it shows "Sell · +N cr" with N ≥ 1 — the positive payout path is unchanged.
4. **Given** a full backpack (robot paused pending sale), **When** the Sell control is inspected, **Then** selling is not blocked — the fix must never create a state where the robot is paused and the player cannot sell to resume it.

---

### User Story 4 - Resurvey explains why it is disabled (Priority: P3)

As a new player on the Mine screen, I want the disabled Resurvey button to tell me why — "the vein is still healthy" — instead of a bare "Free", so I can tell it's not-yet-useful rather than broken or free-but-pointless.

**Why this priority**: omission rather than commission — the button is honestly disabled, just unexplained. Every fresh player sees it, but nothing is blocked or mislabeled about a purchase; the reason already exists in the pure quote selector, so the fix is surfacing existing data.

**Independent Test**: fresh save → Mine → read the Resurvey sub-label; delivering just this story already replaces the bare "Free" with the real reason.

**Acceptance Scenarios**:

1. **Given** a fresh save (vein not depleted; starter-shaft refresh is free), **When** the Mine screen renders, **Then** the disabled Resurvey button's sub-label conveys the reason — pinned default copy "Vein healthy" — instead of the bare cost (audit baseline `mine_initial`: `resurveyLabel: "ResurveyFree"`, `resurveyDisabled: true`).
2. **Given** a depleted vein on a shaft whose refresh costs credits, with credits below that cost, **When** the Mine screen renders, **Then** the disabled button's sub-label conveys the shortfall — "Need N cr" with N = cost − credits (Furnace "need N more cr" pattern) — instead of the bare cost.
3. **Given** a depleted vein with sufficient credits, **When** the Mine screen renders, **Then** the button is enabled and its sub-label shows the cost ("Free" when 0, else "N cr") — the ready state and its gold styling are unchanged.

---

### Edge Cases

- **F-05 layered conditions**: a row that is both prereq-locked and unaffordable shows "Locked" — the prereq is the binding condition. "Owned" wins over everything. Button width is fixed with ellipsis — "Buy"/"Locked" both fit; the shortfall reason lives in tooltip/accessible name, not the button face (no layout risk).
- **F-06 rounding boundary**: the audit's suggested 2-decimal compact format can round a gain down at exact boundaries (e.g. 1.005M at 2 decimals under binary float representation) — the probe (chip text must change for a ~5K sale at ~1M scale) is the acceptance truth for the precision parameter, not the suggested decimal count.
- **F-06 sub-1K side effect**: fractional credits below 1000 may gain a visible decimal ("456.7" vs today's "456") — an acceptable feedback improvement in the spirit of the finding; chip styling is unchanged either way.
- **F-07 timing**: accumulated value grows continuously between renders — label and tooltip must agree at every instant (shared root cause: integer rounding of a sub-1 Decimal). Probes poll within a bounded window rather than asserting a single instant.
- **F-07 gating alternative**: if the plan gates selling on value ≥ 1 cr instead of suppressing the label suffix, the full-backpack recovery path must stay sellable (see scenario 4).
- **F-08 paid-shaft reachability**: the starter shaft is `free-unlimited` (cost 0), so the insufficient-funds case only arises on paid deep shafts — probe setup is harder; see Assumptions for the verification fallback.
- **F-08 defensive reason**: the `unknown-mine` quote reason is unreachable in normal UI — its current behavior is unchanged.
- **Batch-1 no-regression**: batch 2 touches the same shell file batch 1 changed (wallet chips vs overlay keyboard behavior) — batch 1's probes (axe-core, keyboard walk, Escape/focus trap, contrast) must be re-run and stay green.
- **Keep-as-is**: Furnace/Research disabled-state copy is the pattern to copy, not to change; visual identity, pill nav, tooltip system, backpack-full state, hit-based mining feedback all untouched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Shop's rig-row buy control MUST label every state truthfully: owned → "Owned"; prereq not owned → "Locked"; prereq met but credits short → "Buy" (disabled) with the shortfall condition conveyed via the control's tooltip/accessible name ("Need N cr", Furnace idiom); prereq met and affordable → enabled "Buy". The label "Locked" MUST NOT appear on any row whose prereq is satisfied (audit baseline: all 4 rows "Locked" at 0 credits).
- **FR-002**: The top-bar Credits chip MUST visibly change when the player earns an amount meaningful at the current display scale — audit baseline failure: a ~5K cr sale at ~1M credits leaves the chip text unchanged. Compact notation is preserved (suffixes, zero-trimmed), exact integers at the display scale render identically to today, and "NaN"/"Infinity" MUST NEVER render at any magnitude. Chip layout and styling are unchanged.
- **FR-003**: The miner Sell control MUST NEVER promise a zero payout: when accumulated backpack value rounds to zero credits, the button shows a plain "Sell" (no "+0 cr" suffix) and its tooltip/accessible label MUST NOT promise "0 cr" either; at value ≥ 1 cr the "Sell · +N cr" form (N ≥ 1) is unchanged; empty-backpack disabled "Sell" is unchanged; selling MUST NOT be blocked when the backpack is full (robot-pause recovery path).
- **FR-004**: The Resurvey control's sub-label MUST convey the disable reason when disabled: vein not depleted → healthy-vein copy (pinned default "Vein healthy"); insufficient credits on a paid refresh → shortfall copy ("Need N cr", N = cost − credits, Furnace pattern); when enabled → the cost as today ("Free"/"N cr"). The reason data already exists in the pure quote selector — no engine change.
- **FR-005**: Batch 1 fixes MUST NOT regress: closed-overlay tab order, modal keyboard contract (Escape/focus trap), muted-token contrast ≥ 4.5:1, undiscovered-tile accessible names — re-verified with the batch-1 probe suite.
- **FR-006**: Keep-as-is elements MUST NOT be touched (audit report §Keep-as-is): visual identity/palette, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled-state copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, reduced-motion support, admin panel, performance profile.
- **FR-007**: The changes are display/copy/feedback-only: no engine, economy, save-schema, resolver, RNG, or gameplay-value changes; no new screens, dialogs, dependencies, or content entries; the save schema version is untouched.
- **FR-008**: The implementation MUST pass the `/frontend-design` skill gate (Constitution Principle XII — the surface changes) and follow the ponytail minimalism ladder (Principle X): each finding has a documented smallest patch in the audit report.

### Verification Approach *(owner-mandated: programmatic, no screenshots)*

Each acceptance scenario is verified against the live dev server serving THIS branch's worktree (WMI-detached `npm run dev`; a batch-1 instance on :5174 may be reused if it serves this branch — :5173 belongs to a different worktree serving stale code and MUST NOT be used) with Playwright DOM/text probes mirroring the audit's own evidence (`docs/ux-audit/evidence/audit-a.json`, `audit-b.json`):

- **Shop probe** (mirrors `audit-a` `shop.rows`): fresh save → 0 credits → Shop → Crawler row button text/disabled state/accessible reason; prereq rows still "Locked"; admin-grant ≥ cost → enabled "Buy" + purchase click.
- **Wallet probe** (mirrors `audit-a` `sellAll`): admin +1M credits → sell backpack → Credits chip text before ≠ after; exact-integer no-regression spot checks (e.g. 5,000 → "5K").
- **Miner-sell probe** (mirrors `audit-b` `minerSellProbe`): fresh → assigned → poll the accumulation window: no "+0" promise in button text or tooltip; value ≥ 1 cr → "Sell · +N cr".
- **Resurvey probe** (mirrors `audit-a` `mine_initial`): fresh save → disabled sub-label reason text; ready-state regression check via the plan-chosen depletion/affordability setup (or CI component-level check — see Assumptions).
- **Batch-1 rerun**: axe-core (CDN v4.10.2, as audited) on all 7 screens → 0 Serious; 25-stop keyboard walk → 0 hidden-overlay stops; Escape/focus-trap probes; `--mut2` contrast spot-check ≥ 4.5:1.
- Screenshots are last resort only: max two, via sub-agent, text verdict (owner rule). No local test runs (CI only); these probes are the verification.

### Key Entities

- **Shop rig-row state**: derived per row from the miner ladder (ownership chain via prereqs) + credits — owned / prereq-locked / available / affordable; the buy-control label is a projection of that state (F-05).
- **Wallet chip**: the top-bar resource readout (Credits, Research) — the player's primary reward-feedback channel; its number formatting is the single point of change for F-06.
- **Miner accumulated value**: the continuously accruing market-priced credit value of a robot's carried ore — displayed through integer rounding today; the shared root cause of F-07's label and tooltip.
- **Resurvey quote**: the pure selector output (canRefresh, cost, reason) — the reason is already computed and consumed for styling hooks, currently unused in copy (F-08).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Shop probe at 0 credits: the Crawler Drone row shows a disabled "Buy" with an accessible shortfall reason ("Need 50 cr"); prereq-locked rows still show "Locked"; after granting ≥ cost the row shows an enabled "Buy" and the purchase succeeds (baseline: all 4 rows "Locked").
- **SC-002**: Wallet probe: selling a ~5K cr backpack at ~1M credits visibly changes the Credits chip text (baseline: unchanged "1M" → "1M"); exact-integer renders match today's compact strings.
- **SC-003**: Miner-sell probe: across the polled window, no state ever shows a "+0 cr" promise (baseline: enabled "Sell · +0 cr"); fresh = disabled "Sell"; ≥ 1 cr = "Sell · +N cr" with N ≥ 1; a full backpack remains sellable.
- **SC-004**: Resurvey probe on a fresh save: the disabled sub-label contains the pinned healthy-vein reason (baseline: bare "Free"); the ready state stays enabled with cost shown; the paid-shaft shortfall copy is verified by the plan-chosen probe or CI check.
- **SC-005**: Batch-1 no-regression rerun passes in full: axe-core 0 Serious on all 7 screens, 0 hidden-overlay tab stops in the 25-stop walk, Escape/focus-trap probes green, muted-token contrast ≥ 4.5:1.
- **SC-006**: No console errors or NEW warnings introduced (the known export→import parse warning is F-11/batch-3 scope and is not counted against this batch); performance thresholds stay green (LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms — audit baseline 0.30s / 0.0005 / 32ms).
- **SC-007**: Quality gates green: typecheck, lint, and the CI test suite pass; the Feature Ledger (`.specify/memory/roadmap.md`) is updated after implement; no PR without owner approval.

## Assumptions

- **Smallest-patch guidance is authoritative**: the audit documents a smallest patch per finding (F-05: keep "Buy" disabled + optional Furnace-style reason — `isAvailable` already computed; F-06: richer-decimal compact format on the chips; F-07: suppress the suffix below 1 cr or gate `canSell`; F-08: render the existing reason under the label). The plan step may refine mechanics, but FR-001…FR-004 outcomes are fixed.
- **F-06 precision parameter**: the audit suggests 2 decimals; the 1.005M boundary can round down under binary float representation — the plan picks the precision that passes the wallet probe (possibly 3 decimals). Sub-1K fractional credits gaining a visible decimal is acceptable (see Edge Cases).
- **F-06 chip scope**: the Credits chip is the flagged channel. RP gains are discrete +25 bundle conversions (integers) and were not flagged; extending the same formatting to the RP chip is a plan-step call if trivially consistent, otherwise out of scope.
- **F-07 mechanism choice**: label suppression (button stays enabled, plain "Sell") or gating the sell on value ≥ 1 cr — either satisfies FR-003; if gating, the full-backpack recovery constraint applies. Button label and tooltip must agree (shared rounding root cause).
- **F-08 copy pinning**: the audit's suggested strings ("Vein healthy" / "Need N cr") are the pinned defaults; the frontend-design gate may refine wording, and the probes pin the final strings. The starter shaft is free-unlimited, so the insufficient-funds case needs a paid deep shaft — if a live probe setup is impractical, verify via a CI component-level check (owner policy: no local test runs, CI only); the plan decides the route.
- **Timing sensitivity**: F-07 accumulation and F-06 sell flows are time-dependent — probes poll within bounded windows and assert invariants, not single instants.
- **Environment**: npm only (no pnpm); dev server detached via WMI; screenshots last resort (max two, sub-agent, text verdict); commit trailer per owner rule; no PR without owner approval; claude-mem RETIRED.
- **Scope boundary**: F-09…F-11 (batch 3) and F-13…F-15 (batch 4) are NOT in this batch; F-12 remains ruled out per `fix-plan.md`.
- **Artifact layout**: batch 1 artifacts live under `specs/043-ux-fixes/batch1/` (relocated in commit `eb3895d`); this batch 2 spec lives at the feature root, with `fix-plan.md` remaining at the root as the master grouping.