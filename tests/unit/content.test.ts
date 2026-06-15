import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { ZERO } from "../../src/lib/decimal";
import type { UnlockCondition } from "../../src/engine/economy";

describe("content integrity (SC-007 guardrail)", () => {
  it("has unique generator ids", () => {
    const ids = content.generators.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has unique skill ids", () => {
    const ids = content.skills.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses positive costs/growth and non-negative production", () => {
    for (const g of content.generators) {
      expect(g.baseCost.gt(ZERO)).toBe(true);
      expect(g.costGrowth).toBeGreaterThan(1);
      expect(g.baseProduction.gte(ZERO)).toBe(true);
    }
    for (const s of content.skills) {
      expect(s.cost.gt(ZERO)).toBe(true);
      expect(s.modifiers.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("has valid modifier values and appliesTo references", () => {
    const generatorIds = new Set(content.generators.map((g) => g.id));
    for (const s of content.skills) {
      for (const m of s.modifiers) {
        expect(Number.isFinite(m.value.mantissa)).toBe(true);
        expect(Number.isFinite(m.value.exponent)).toBe(true);
        if (m.appliesTo !== undefined) {
          expect(generatorIds.has(m.appliesTo)).toBe(true);
        }
      }
    }
  });

  it("has valid unlock refs", () => {
    const allIds = new Set<string>([
      ...content.generators.map((g) => g.id),
      ...content.skills.map((s) => s.id),
    ]);
    const checkUnlock = (unlock?: UnlockCondition) => {
      if (unlock?.ref !== undefined) {
        expect(allIds.has(unlock.ref)).toBe(true);
      }
    };
    content.generators.forEach((g) => checkUnlock(g.unlock));
    content.skills.forEach((s) => checkUnlock(s.unlock));
  });
});
