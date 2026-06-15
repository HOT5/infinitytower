# Contract: Content Schema

**Feature**: `001-core-clicker-mvp` · **Phase**: 1 · **Layer**: `src/content/`

Game content is **declarative data** consumed by the generic engine (Constitution II).
Adding a Floor or Skill = adding one typed entry here (+ optional pure helper), with **no
changes** to `engine/`, `state/`, or `ui/`. This is the primary "room to grow" mechanism
and is verified by SC-007.

## Authoring rules

1. Every entry has a **stable, unique `id`** (kebab-case). Ids are persisted in saves —
   never rename or reuse an id; to "remove" content, retire the id and migrate.
2. All numeric gameplay fields are `Decimal` (build via the `d()` helper from
   `src/lib/decimal.ts`), except `costGrowth` which is a plain `number > 1`.
3. Content is **pure data** — no functions with side effects, no engine imports beyond types.
4. New content must not require engine edits. If it does, the engine isn't generic enough —
   extend the engine generically (new modifier target, new unlock type) and add a test.

## Generator authoring (Tower Floor)

```ts
// src/content/generators.ts
import { d } from "../lib/decimal";
import type { GeneratorDef } from "../engine/economy";

export const generators: GeneratorDef[] = [
  {
    id: "spark-floor",
    name: "Spark Floor",
    description: "A faint flicker of Essence rises from the base of the tower.",
    baseCost: d(10),
    costGrowth: 1.15,
    baseProduction: d("0.1"),
  },
  {
    id: "ember-floor",
    name: "Ember Floor",
    description: "Glowing embers steadily channel Essence upward.",
    baseCost: d(150),
    costGrowth: 1.15,
    baseProduction: d(1),
  },
  {
    id: "pulse-floor",
    name: "Pulse Floor",
    description: "Rhythmic pulses amplify the tower's Essence output.",
    baseCost: d(2000),
    costGrowth: 1.16,
    baseProduction: d(8),
    // example future gate (optional, omitted for MVP-unlocked content):
    // unlock: { type: "generatorOwned", value: 10, ref: "ember-floor" },
  },
];
```

## Skill authoring

```ts
// src/content/skills.ts
import { d } from "../lib/decimal";
import type { SkillDef } from "../engine/economy";

export const skills: SkillDef[] = [
  {
    id: "focused-mind",
    name: "Focused Mind",
    description: "Doubles the Essence gained from each manual channel.",
    cost: d(100),
    modifiers: [{ target: "click", op: "multiply", value: d(2) }],
  },
  {
    id: "resonance",
    name: "Resonance",
    description: "All Tower Floors produce 50% more Essence.",
    cost: d(500),
    modifiers: [{ target: "floor-production", op: "multiply", value: d("1.5") }],
  },
  {
    id: "overcharge",
    name: "Overcharge",
    description: "Doubles ALL Essence generation, clicks and floors alike.",
    cost: d(5000),
    modifiers: [{ target: "global", op: "multiply", value: d(2) }],
  },
];
```

## Aggregate

```ts
// src/content/index.ts
import { d } from "../lib/decimal";
import type { GameContent } from "../engine/economy";
import { generators } from "./generators";
import { skills } from "./skills";

export const content: GameContent = {
  baseClick: d(1),
  generators,
  skills,
};
```

## Validation (dev-time)

A content self-check (run in a unit test, `tests/unit/content.test.ts`) MUST assert:

- All `id`s are unique across generators and across skills.
- `costGrowth > 1`, `baseCost > 0`, `cost > 0`, `baseProduction ≥ 0`.
- Every `modifier.value` is a valid `Decimal`; `appliesTo` (if set) references a real
  generator id.
- Every `unlock.ref` (if set) references a real id.

## Extension points (how content grows later — no engine rewrite)

| Want to add | How (data-only or small generic change) |
|-------------|------------------------------------------|
| New Floor / Skill | add an entry to `generators`/`skills` |
| Upgrades (F-010) | a new content array of `{id, cost, modifiers, unlock}` reusing `Modifier` |
| Unlock gating | set the optional `unlock` field |
| New modifier kind | add a `ModifierTarget` value + handle in `multiplierFor` (one generic spot) + test |
| Prestige layer (F-012) | new currency + reset action + prestige-gain formula; floors/skills stay data |
