import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { tuning } from "../../src/content/tuning";
import type { GameContent, PlayerState } from "../../src/engine/model";
import { allocatePoint, applyXp, autoAllocate } from "../../src/engine/leveling";
import { deriveStats } from "../../src/engine/stats";

const content: GameContent = { tuning, archetypes: [], tower: { floors: [] } };

const player = (over: Partial<PlayerState> = {}): PlayerState => ({
  level: d(1),
  xp: d(0),
  attributes: { str: d(10), agi: d(10), int: d(10) },
  unspentPoints: d(0),
  currentHp: d(100),
  currentMp: d(10),
  ...over,
});

describe("applyXp (formulas.md §2)", () => {
  it("banks partial XP without leveling", () => {
    const p = applyXp(player(), d(50), content);
    expect(p.level.toNumber()).toBe(1);
    expect(p.xp.toNumber()).toBe(50);
    expect(p.unspentPoints.toNumber()).toBe(0);
  });

  it("levels up exactly at the threshold and awards +5 points", () => {
    const p = applyXp(player(), d(100), content); // XPreq(1) = 100
    expect(p.level.toNumber()).toBe(2);
    expect(p.xp.toNumber()).toBe(0);
    expect(p.unspentPoints.toNumber()).toBe(5);
  });

  it("crosses multiple levels in one award and carries the remainder", () => {
    // XPreq(1)=100, XPreq(2)=283 ⇒ 383 reaches level 3 exactly.
    const p = applyXp(player(), d(383), content);
    expect(p.level.toNumber()).toBe(3);
    expect(p.xp.toNumber()).toBe(0);
    expect(p.unspentPoints.toNumber()).toBe(10);

    const p2 = applyXp(player(), d(400), content);
    expect(p2.level.toNumber()).toBe(3);
    expect(p2.xp.toNumber()).toBe(17); // 400 - 100 - 283
    expect(p2.unspentPoints.toNumber()).toBe(10);
  });

  it("is a no-op for non-positive XP", () => {
    const base = player();
    expect(applyXp(base, d(0), content)).toBe(base);
  });
});

describe("allocatePoint (US2 scenarios 3–4)", () => {
  it("+1 STR raises Max HP by 10 and Attack by 2", () => {
    const before = deriveStats(player().attributes, content);
    const p = allocatePoint(player({ unspentPoints: d(5) }), "str");
    const after = deriveStats(p.attributes, content);
    expect(p.unspentPoints.toNumber()).toBe(4);
    expect(after.maxHp.sub(before.maxHp).toNumber()).toBe(10);
    expect(after.attack.sub(before.attack).toNumber()).toBe(2);
    expect(after.maxMp.toNumber()).toBe(before.maxMp.toNumber());
    expect(after.defence.toNumber()).toBe(before.defence.toNumber());
  });

  it("+1 AGI raises Defence by 1; +1 INT raises Max MP by 1", () => {
    const agi = allocatePoint(player({ unspentPoints: d(2) }), "agi");
    expect(deriveStats(agi.attributes, content).defence.toNumber()).toBe(11);
    const int = allocatePoint(player({ unspentPoints: d(2) }), "int");
    expect(deriveStats(int.attributes, content).maxMp.toNumber()).toBe(11);
  });

  it("is a no-op with no unspent points", () => {
    const base = player({ unspentPoints: d(0) });
    expect(allocatePoint(base, "str")).toBe(base);
  });
});

describe("autoAllocate (even split, remainder favors STR then AGI)", () => {
  it("splits 5 points as +2 STR / +2 AGI / +1 INT", () => {
    const p = autoAllocate(player({ unspentPoints: d(5) }));
    expect(p.attributes.str.toNumber()).toBe(12);
    expect(p.attributes.agi.toNumber()).toBe(12);
    expect(p.attributes.int.toNumber()).toBe(11);
    expect(p.unspentPoints.toNumber()).toBe(0);
  });

  it("splits 6 points evenly (+2 each)", () => {
    const p = autoAllocate(player({ unspentPoints: d(6) }));
    expect(p.attributes.str.toNumber()).toBe(12);
    expect(p.attributes.agi.toNumber()).toBe(12);
    expect(p.attributes.int.toNumber()).toBe(12);
  });

  it("is a no-op with no points", () => {
    const base = player({ unspentPoints: d(0) });
    expect(autoAllocate(base)).toBe(base);
  });
});
