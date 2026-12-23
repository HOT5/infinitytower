import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";

const drill = content.drills[0];
const coalId = drill.priceOreId;
const drillBtn = { name: /Buy a drill/i } as const;

function statValue(strip: Element, rowIndex: number, label: string): string {
  const row = strip.querySelectorAll(".power-strip__row")[rowIndex];
  const stat = Array.from(row.querySelectorAll(".power-strip__stat")).find(
    (s) => s.querySelector(".eyebrow")?.textContent === label,
  );
  return stat?.querySelector("b")?.textContent ?? "";
}

function fundAndBuyDrills(count: number): void {
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: coalId, amount: 100 } });
    for (let i = 0; i < count; i++) store.dispatch({ type: "buyDrill" });
  });
}

describe("PowerPanel — drill readouts + stopped reasons (063 FR-005a)", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    vi.setSystemTime(0);
    localStorage.clear();
    store.dispatch({ type: "reset" });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("3 drills + 1 fueled generator: the stopped indication states the supply reason, readouts show the split", () => {
    const { container } = render(<App />);
    fundAndBuyDrills(3);
    const strip = container.querySelector(".power-strip")!;
    expect(strip.textContent).toContain("Drills ×3 · 2 running");
    const stopped = strip.querySelector(".power-strip__stopped")!;
    expect(stopped.className).toContain("power-strip__stopped--supply");
    expect(stopped.textContent).toContain("1 stopped");
    expect(stopped.textContent).toContain("power supply exhausted");
    expect(stopped.textContent).not.toContain("starved");
    expect(statValue(strip, 1, "Dug/s")).toBe("6");
    expect(statValue(strip, 0, "Used/s")).toBe("2");
    expect(strip.textContent).not.toContain("Starved");
  });

  it("starved generators: every drill stops with the starved reason, nothing runs", () => {
    const { container } = render(<App />);
    fundAndBuyDrills(3);
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 86_000 });
    });
    const strip = container.querySelector(".power-strip")!;
    expect(strip.className).toContain("power-strip--starved");
    expect(strip.textContent).toContain("Starved");
    expect(strip.textContent).toContain("tap Mine");
    expect(strip.textContent).toContain("Drills ×3 · 0 running");
    const stopped = strip.querySelector(".power-strip__stopped")!;
    expect(stopped.className).toContain("power-strip__stopped--starved");
    expect(stopped.textContent).toContain("3 stopped");
    expect(stopped.textContent).toContain("generators starved");
    expect(stopped.textContent).toContain("no power made");
    expect(statValue(strip, 1, "Dug/s")).toBe("0");
    expect(statValue(strip, 0, "Used/s")).toBe("0");
  });

  it("0 drills: no stopped copy anywhere; the drill buy control is enabled AT the price and disabled below it", () => {
    const { container } = render(<App />);
    const strip = container.querySelector(".power-strip")!;
    expect(strip.querySelector(".power-strip__stopped")).toBeNull();
    expect(strip.textContent).not.toContain("stopped");
    expect(strip.textContent).not.toContain("power supply exhausted");
    expect(strip.textContent).not.toContain("generators starved");
    expect(screen.getByRole("button", drillBtn)).toBeEnabled();
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 10_000 });
    });
    expect(screen.getByRole("button", drillBtn)).toBeEnabled();
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 5_000 });
    });
    expect(screen.getByRole("button", drillBtn)).toBeDisabled();
  });
});

describe("PowerPanel — labs + the power-split slider (064 FR-003/FR-004/FR-006a-b)", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    vi.setSystemTime(0);
    localStorage.clear();
    store.dispatch({ type: "reset" });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const slider = () => screen.getByRole("slider", { name: "Lab power share" });

  it("fresh strip: the slider sits at the default 0% and Unused/s renders the honest remainder", () => {
    const { container } = render(<App />);
    const strip = container.querySelector(".power-strip")!;
    expect(slider()).toHaveValue("0");
    expect(strip.textContent).toContain("0%");
    expect(statValue(strip, 0, "Made/s")).toBe("2");
    expect(statValue(strip, 0, "Used/s")).toBe("0");
    expect(statValue(strip, 0, "Unused/s")).toBe("2");
    expect(strip.textContent).not.toContain("stopped");
  });

  it("moving the slider flips whole machines: counts, reasons and rates change immediately", () => {
    const { container } = render(<App />);
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: coalId, amount: 100 } });
      store.dispatch({ type: "buyDrill" });
      store.dispatch({ type: "buyLab" });
    });
    const strip = container.querySelector(".power-strip")!;
    expect(strip.textContent).toContain("Drills ×1 · 1 running");
    expect(strip.textContent).toContain("Labs ×1 · 0 running");
    expect(strip.textContent).toContain("no power allocated to labs");
    expect(statValue(strip, 1, "Dug/s")).toBe("3");
    expect(statValue(strip, 0, "Used/s")).toBe("1");
    expect(statValue(strip, 0, "Unused/s")).toBe("1");

    act(() => {
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
    });
    expect(slider()).toHaveValue("100");
    expect(strip.textContent).toContain("100%");
    expect(strip.textContent).toContain("Labs ×1 · 1 running");
    const diverted = strip.querySelector(".power-strip__stopped")!;
    expect(diverted.className).toContain("power-strip__stopped--diverted");
    expect(diverted.textContent).toContain("1 stopped");
    expect(diverted.textContent).toContain("power diverted to labs");
    expect(statValue(strip, 2, "Science/s")).toBe("1");
    expect(statValue(strip, 1, "Dug/s")).toBe("0");
    expect(statValue(strip, 0, "Used/s")).toBe("2");
    expect(statValue(strip, 0, "Unused/s")).toBe("0");
  });

  it("science accumulates into its own cell while the lab runs; coal keeps funding the generator", () => {
    const { container } = render(<App />);
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: coalId, amount: 100 } });
      store.dispatch({ type: "buyDrill" });
      store.dispatch({ type: "buyLab" });
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
    });
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 5_000 });
    });
    const strip = container.querySelector(".power-strip")!;
    expect(statValue(strip, 2, "Science/s")).toBe("1");
    expect(statValue(strip, 2, "Science")).toBe("5");
    expect(store.getState().mine.inventory[coalId].toString()).toBe("55");
    expect(Object.keys(store.getState().mine.inventory)).not.toContain("science");
  });

  it("the lab buy control is disabled below price, enabled AT it, and its name collides with neither buy label", () => {
    render(<App />);
    const labEl = screen.getByRole("button", { name: /Buy a lab/i });
    expect(labEl).not.toBe(screen.getByRole("button", { name: /Buy a generator/i }));
    expect(labEl).not.toBe(screen.getByRole("button", { name: /Buy a drill/i }));
    expect(labEl).toBeDisabled();
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: coalId, amount: 30 } });
    });
    expect(screen.getByRole("button", { name: /Buy a lab/i })).toBeEnabled();
    act(() => {
      store.dispatch({ type: "buyLab" });
    });
    expect(screen.getByRole("button", { name: /Buy a lab/i })).toBeDisabled();
  });
});