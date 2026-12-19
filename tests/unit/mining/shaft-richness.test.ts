/**
 * Shaft richness (036 pooled shafts): each deeper tier's vein pool must be at
 * least 25% richer than the starter pool, measured on the deterministic
 * expected-deposit basis (weight share × presence × band midpoint per
 * material, × sellPriceMax — the stock-quote/robot-fill basis, veins.ts §3).
 * The pre-036 swing simulation inverted under the pooled model: tier-1
 * auto-regens (free-unlimited) while tier-2/tier-5 deplete permanently
 * (percent-of-value), so simulated totals compared a renewable pool against
 * a finite one. Richness is a pool property — measure the authored vein
 * sets directly. CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { expectedDeposit } from "../../../src/engine/mining/veins";
import { ZERO } from "../../../src/lib/decimal";

/** Expected sell-value of one fresh vein draw from the shaft's pool. */
function poolValue(mineId: string): number {
  const mine = content.mines.find((m) => m.id === mineId)!;
  const siteDef = mine.sites[0];
  const nodeType = content.nodeTypes.find((n) => n.id === siteDef.nodeTypeId)!;
  const expected = expectedDeposit(nodeType.veins);
  let total = ZERO;
  for (const ore of content.oreTypes) {
    const amount = expected[ore.id];
    if (amount !== undefined) total = total.add(amount.mul(ore.sellPriceMax));
  }
  return Number(total.toString());
}

describe("shaft richness", () => {
  it("a deeper shaft is at least 25% richer than starter (expected deposit value)", () => {
    // Surface pool ~175 vs Gold pool ~3231 expected value per draw — the
    // richnessTier ladder (Surface < Rich < Deep Rich) tracks the price bands.
    const starter = poolValue("tier-1");
    const deeper = poolValue("tier-5");
    expect(deeper).toBeGreaterThanOrEqual(starter * 1.25);
  });
});