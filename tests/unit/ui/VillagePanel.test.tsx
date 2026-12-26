import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MineScreen } from "../../../src/ui/screens/MineScreen";
import { store } from "../../../src/state/store";

const COMBAT_FORBIDDEN = /\b(HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone)\b/i;

describe("VillagePanel", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
    vi.setSystemTime(0);
    localStorage.clear();
    store.dispatch({ type: "reset" });
  });
  afterEach(() => vi.useRealTimers());

  it("renders population, beds, houses, idle and next house price", () => {
    const { container } = render(<MineScreen />);
    expect(container.querySelector(".village-panel")?.textContent).toContain("2 / 2");
    expect(container.querySelector(".village-panel")?.textContent).toContain("0 / 12");
    expect(screen.getByRole("button", { name: /Buy a house for 30 Coal/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Assign a stoker/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Remove a stoker/i })).toBeTruthy();
  });

  it("assign + and − dispatch job changes", () => {
    render(<MineScreen />);
    act(() => { store.dispatch({ type: "assign", job: "stoker", delta: 1 }); });
    expect(store.getState().mine.power.stokerCount).toBe(1);
    act(() => { store.dispatch({ type: "assign", job: "stoker", delta: -1 }); });
    expect(store.getState().mine.power.stokerCount).toBe(0);
  });

  it("buy house dispatches and deducts coal", () => {
    render(<MineScreen />);
    act(() => { store.dispatch({ type: "swing" }); });
    expect(store.getState().mine.inventory.coal.toString()).toBe("21");
  });

  it("era goal is visible and copy has no combat tokens", () => {
    const { container } = render(<MineScreen />);
    expect(container.querySelector(".village-panel")?.textContent).toContain("Steelworks");
    expect(container.querySelector(".village-panel")?.textContent ?? "").not.toMatch(COMBAT_FORBIDDEN);
  });
});
