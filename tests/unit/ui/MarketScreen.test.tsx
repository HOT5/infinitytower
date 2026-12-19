/**
 * MarketScreen — BARS tab bar icons (035).
 *
 * Encodes contracts/ui-contract.md (SC-001/SC-003 mechanical floor): every
 * BARS row carries exactly one .ingot-icon in its .mkt-row__who slot, the row
 * count tracks content.bars, and the per-row Sell buttons stay disabled at
 * zero held. Red-first — fails against the pre-035 icon-less markup. Vitest
 * runs in CI only per owner policy (never run locally).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";

describe("MarketScreen — BARS tab bar icons", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    vi.setSystemTime(0);
    localStorage.clear();
    store.dispatch({ type: "reset" }); // re-seed the singleton store
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders one ingot icon per BARS row; Sell stays disabled at zero held", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Market" }));
    fireEvent.click(screen.getByRole("button", { name: "Bars" }));

    // FR-005: one row per content.bars entry — never hardcoded.
    const rows = container.querySelectorAll(".mkt-screen--bars .mkt-row");
    expect(rows.length).toBe(content.bars.length);

    // FR-001/FR-002: exactly one .ingot-icon in each row's who-slot.
    rows.forEach((row) => {
      const who = row.querySelector(".mkt-row__who")!;
      expect(who.querySelectorAll(".ingot-icon").length).toBe(1);
    });

    // SC-003: fresh save holds nothing → every per-row Sell is disabled.
    rows.forEach((row) => {
      const sell = row.querySelector(".mkt-row__sell") as HTMLButtonElement;
      expect(sell.disabled).toBe(true);
      expect(sell.className).toContain("mkt-row__sell--no");
    });
  });
});