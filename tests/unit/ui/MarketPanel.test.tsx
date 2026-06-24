/**
 * MarketPanel — rAF cross-zero dispatch (T041, FR-014.c).
 *
 * Asserts the live countdown loop fires `onSettle` exactly once per
 * cross-zero crossing, with a `nowMs` ≥ the deadline. The render itself is
 * covered by the smoke; this isolates the timing contract.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, render } from "@testing-library/react";
import { ZERO, d } from "../../../src/lib/decimal";
import { MarketPanel, formatCountdown } from "../../../src/ui/components/MarketPanel";
import type { OreType } from "../../../src/content/mining";
import type { MarketState } from "../../../src/engine/model";

const oreTypes: OreType[] = [
  {
    id: "copper",
    displayName: "Copper",
    sellPriceMin: d(1),
    sellPriceMax: d(2),
    hardnessTier: 1,
    densityTier: 1,
    earliestPickaxeTier: 1,
  },
];

const TICK = 1000; // 1s tick for fast tests

function freshMarket(lastTickMs: number): MarketState {
  return { prices: { copper: d(1) }, lastTickMs, tickCount: 0 };
}

describe("formatCountdown", () => {
  it("clamps negatives to 00:00", () => {
    expect(formatCountdown(-1)).toBe("00:00");
    expect(formatCountdown(-99999)).toBe("00:00");
  });
  it("formats MM:SS with zero padding", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(5_000)).toBe("00:05");
    expect(formatCountdown(65_000)).toBe("01:05");
    expect(formatCountdown(30 * 60 * 1000)).toBe("30:00");
  });
});

describe("MarketPanel rAF cross-zero", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    vi.setSystemTime(0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("dispatches onSettle exactly once after the countdown crosses zero", () => {
    const onSettle = vi.fn();
    const market = freshMarket(0);
    render(
      <MarketPanel
        oreTypes={oreTypes}
        market={market}
        tickIntervalMs={TICK}
        inventory={{}}
        payoutTotal={ZERO}
        canSell={false}
        onSellAll={() => {}}
        onSellOre={() => {}}
        onSettle={onSettle}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(TICK / 2);
    });
    expect(onSettle).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(TICK);
    });
    expect(onSettle).toHaveBeenCalledTimes(1);
    expect(onSettle.mock.calls[0][0]).toBeGreaterThanOrEqual(TICK);

    // Same `market.lastTickMs` prop → no further fires no matter how far we advance.
    act(() => {
      vi.advanceTimersByTime(TICK * 5);
    });
    expect(onSettle).toHaveBeenCalledTimes(1);
  });

  it("countdown text updates as time advances", () => {
    const market = freshMarket(0);
    const { container } = render(
      <MarketPanel
        oreTypes={oreTypes}
        market={market}
        tickIntervalMs={10_000}
        inventory={{}}
        payoutTotal={ZERO}
        canSell={false}
        onSellAll={() => {}}
        onSellOre={() => {}}
        onSettle={() => {}}
      />,
    );
    const read = () =>
      container.querySelector(".mine-market__countdown-time")?.textContent ?? "";
    expect(read()).toBe("00:10");
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(read()).toBe("00:07");
  });
});
