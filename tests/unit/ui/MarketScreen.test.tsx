/**
 * MarketScreen — BARS tab bar icons (035) + the 062 fuel-bound exclusion
 * (SC-008d).
 *
 * Encodes contracts/ui-contract.md (SC-001/SC-003 mechanical floor): every
 * BARS row carries exactly one .ingot-icon in its .mkt-row__who slot, the row
 * count tracks content.bars, and the per-row Sell buttons stay disabled at
 * zero held. Red-first — fails against the pre-035 icon-less markup.
 *
 * 062 (contracts/fuel-bound-sell.md §6/§7): the Ores tab hides the
 * fuel-bound row (T002 gate decision 5), shows the "generator fuel — never
 * sold" note while coal is held, and the payout preview sums SELLABLE
 * channels only. Vitest runs in CI only per owner policy (never run locally).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";
import { ZERO } from "../../../src/lib/decimal";
import { formatInt } from "../../../src/lib/format";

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

describe("MarketScreen — fuel-bound exclusion (062 SC-008d)", () => {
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

  it("hides the coal row, shows the fuel note, and the payout preview excludes fuel-bound channels", () => {
    const fuelOre = content.oreTypes.find((o) => o.fuelBound)!;
    const sellable = content.oreTypes.filter((o) => !o.fuelBound);

    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Market" }));
    // Seed a non-zero SELLABLE channel (act-wrapped, house idiom) so the
    // preview total is observable and the exclusion is falsifiable.
    act(() => {
      store.dispatch({
        type: "adminGrant",
        grant: { kind: "ore", oreId: sellable[0].id, amount: 5 },
      });
    });

    // One row per SELLABLE channel — the fuel-bound row is hidden (gate 5).
    const rows = container.querySelectorAll(".mkt-rows:not(.mkt-rows--bars) .mkt-row");
    expect(rows.length).toBe(sellable.length);
    rows.forEach((row) => {
      expect(row.textContent).not.toContain(fuelOre.displayName);
    });

    // A fresh save holds the starter coal → the note explains the absence.
    expect(screen.getByText(/generator fuel — never sold/)).toBeTruthy();

    // The payout preview sums SELLABLE channels only — coal adds nothing.
    const st = store.getState();
    let sellableTotal = ZERO;
    let withFuelTotal = ZERO;
    for (const o of content.oreTypes) {
      const bal = st.mine.inventory[o.id] ?? ZERO;
      const value = bal.mul(st.market.prices[o.id] ?? ZERO);
      withFuelTotal = withFuelTotal.add(value);
      if (!o.fuelBound) sellableTotal = sellableTotal.add(value);
    }
    expect(st.mine.inventory[fuelOre.id].gt(0)).toBe(true); // sanity: coal held
    expect(withFuelTotal.gt(sellableTotal)).toBe(true); // the exclusion is observable
    const haul = container.querySelector(".mkt-head-value b") as HTMLElement;
    expect(haul.textContent).toBe(`${formatInt(sellableTotal)} cr`);
    expect(haul.textContent).not.toBe(`${formatInt(withFuelTotal)} cr`);
  });
});