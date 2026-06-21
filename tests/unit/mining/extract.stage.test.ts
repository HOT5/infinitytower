/**
 * extract stage — direct unit tests (Constitution IV purity + clamp behavior).
 *
 * Covers:
 *  - depleted no-op preserves the entire context (incl. RNG counter — FR-015)
 *  - the roll is content-driven from the equipped pickaxe's [yieldMin, yieldMax]
 *  - clamp on remaining: if the roll exceeds remaining, yield = remaining
 *  - the stage is pure: same input → same output, no shared state
 *
 * Stage-level tests deliberately bypass the resolver so we exercise the seam
 * point that future Tier 1 stages will also plug into.
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { extract } from "../../../src/engine/mining/stages/extract";
import { createRng } from "../../../src/engine/rng";
import type { ExtractionContext } from "../../../src/engine/mining/extractable";

const nodeType = miningContent.nodeTypes[0]; // "ore-vein"
const rusty = miningContent.pickaxes.find((p) => p.id === "rusty")!;

function ctxWith(remaining: Decimal, seed = "stage-test"): ExtractionContext {
  return {
    extractable: {
      site: { remaining },
      nodeType,
      pickaxe: rusty,
    },
    yields: { ore: ZERO },
    rng: createRng(seed),
  };
}

describe("extract stage", () => {
  it("is a no-op on a depleted site AND preserves RNG (FR-015)", () => {
    const ctx = ctxWith(ZERO);
    const next = extract(ctx, miningContent);
    expect(next).toBe(ctx); // exact reference: depleted branch returns ctx unchanged
    expect(next.rng.counter).toBe(ctx.rng.counter);
    expect(next.yields.ore.eq(0)).toBe(true);
  });

  it("treats negative remaining as depleted (defensive clamp)", () => {
    const ctx = ctxWith(d(-5));
    const next = extract(ctx, miningContent);
    expect(next).toBe(ctx);
  });

  it("yields a value inside [yieldMin, yieldMax] of the equipped pickaxe", () => {
    let ctx = ctxWith(d(1000)); // plenty of ore so no clamp
    for (let i = 0; i < 20; i++) {
      const next = extract(ctx, miningContent);
      const delta = next.yields.ore.sub(ctx.yields.ore);
      expect(delta.gte(rusty.yieldMin)).toBe(true);
      expect(delta.lte(rusty.yieldMax)).toBe(true);
      ctx = next;
    }
  });

  it("clamps yield to remaining when remaining is the binding constraint (FR-004)", () => {
    const ctx = ctxWith(d(1));
    const next = extract(ctx, miningContent);
    expect(next.yields.ore.eq(1)).toBe(true);
    expect(next.extractable.site.remaining.eq(0)).toBe(true);
  });

  it("advances the RNG counter by exactly 1 per non-depleted call", () => {
    const ctx = ctxWith(d(100));
    const next = extract(ctx, miningContent);
    expect(next.rng.counter).toBe(ctx.rng.counter + 1);
  });

  it("is pure — same input, same output", () => {
    const ctx1 = ctxWith(d(100), "purity");
    const ctx2 = ctxWith(d(100), "purity");
    const next1 = extract(ctx1, miningContent);
    const next2 = extract(ctx2, miningContent);
    expect(next1.yields.ore.toString()).toBe(next2.yields.ore.toString());
    expect(next1.extractable.site.remaining.toString()).toBe(
      next2.extractable.site.remaining.toString(),
    );
    expect(next1.rng.counter).toBe(next2.rng.counter);
  });

  it("decrements remaining by exactly the yielded amount (no leak)", () => {
    const startRemaining = d(50);
    const ctx = ctxWith(startRemaining);
    const next = extract(ctx, miningContent);
    const yielded = next.yields.ore;
    const expected = startRemaining.sub(yielded);
    expect(next.extractable.site.remaining.toString()).toBe(expected.toString());
  });
});
