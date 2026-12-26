import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MineScreen } from "../../../src/ui/screens/MineScreen";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";

const drill = content.drills[0];
const coalId = drill.priceOreId;
const coalDrillBtn = { name: /Buy Coal drill/i } as const;

function statValue(root: Element, label: string): string {
  const stat = Array.from(root.querySelectorAll(".machine-card__kpi")).find(
    (s) => s.querySelector(".eyebrow")?.textContent === label,
  );
  return stat?.querySelector("b")?.textContent ?? "";
}

function swingCoal(count: number): void {
  for (let i = 0; i < count; i++) store.dispatch({ type: "swing" });
}

function seedStaff(population: number, stoker: number, miner: number, researcher: number): void {
  act(() => {
    const env = JSON.parse(decodeURIComponent(escape(atob(store.exportSave())))) as {
      state: { mine: { power: Record<string, number> } };
    };
    env.state.mine.power.population = population;
    env.state.mine.power.stokerCount = stoker;
    env.state.mine.power.minerCount = miner;
    env.state.mine.power.researcherCount = researcher;
    store.importSave(btoa(unescape(encodeURIComponent(JSON.stringify(env)))));
  });
}

function fundAndBuyDrills(count: number): void {
  act(() => {
    swingCoal(100);
    for (let i = 0; i < count; i++) store.dispatch({ type: "buyDrill", oreId: drill.digsOreId });
  });
  seedStaff(4, 1, 3, 0);
}

describe("Production overview — fleet readouts + stopped reasons (084 FR-004/FR-007)", () => {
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

  it("every ore channel renders from frame one with stock and rate, empty channels read 0", () => {
    const { container } = render(<MineScreen />);
    const names = Array.from(container.querySelectorAll(".ore-row__name")).map((n) => n.textContent);
    expect(names).toEqual(content.oreTypes.map((o) => o.displayName));
    const stocks = Array.from(container.querySelectorAll(".ore-row .machine-card__kpi b")).map((b) => b.textContent);
    const grant = content.tuning.starterCoalGrant;
    expect(stocks.filter((_, i) => i % 2 === 0)).toEqual(
      content.oreTypes.map((o) => (o.id === grant.oreId ? grant.qty.toString() : "0")),
    );
    for (const ore of content.oreTypes) {
      expect(screen.getByRole("button", { name: new RegExp(`Buy ${ore.displayName} drill`, "i") })).toBeInTheDocument();
    }
  });

  it("3 coal drills + 1 fueled generator: the coal row states the power-short reason, readouts show the split", () => {
    const { container } = render(<MineScreen />);
    fundAndBuyDrills(3);
    const strip = container as unknown as HTMLElement;
    expect(strip.textContent).toContain("×3 · 2 running");
    const stopped = strip.querySelector(".machine-card__status")!;
    expect(stopped.className).toContain("machine-card__status--power-short");
    expect(stopped.textContent).toContain("1 stopped");
    expect(stopped.textContent).toContain("power short");
    expect(stopped.textContent).not.toContain("starved");
    expect(statValue(strip, "Rate/s")).toBe("6");
    expect(statValue(strip, "Used/s")).toBe("2");
    expect(strip.textContent).not.toContain("Starved");
  });

  it("starved generators: the coal fleet stops with the starved reason in its own row, nothing runs", () => {
    const { container } = render(<MineScreen />);
    fundAndBuyDrills(3);
    act(() => {
      store.dispatch({ type: "buyLab" });
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 86_000 });
    });
    const strip = container as unknown as HTMLElement;
    expect(container.querySelector(".starved-banner")).not.toBeNull();
    expect(strip.textContent).toContain("Starved");
    expect(strip.textContent).toContain("tap Mine");
    expect(strip.textContent).toContain("×3 · 0 running");
    const stopped = container.querySelector('section[aria-label="Ore channels"] .machine-card__status')!;
    expect(stopped.className).toContain("machine-card__status--starved");
    expect(stopped.textContent).toContain("3 stopped");
    expect(stopped.textContent).toContain("generators starved");
    expect(stopped.textContent).toContain("no power made");
    expect(statValue(strip, "Rate/s")).toBe("0");
    expect(statValue(strip, "Used/s")).toBe("0");
  });

  it("0 drills: no stopped copy anywhere; each fleet's buy control is enabled AT its price and disabled below it", () => {
    const { container } = render(<MineScreen />);
    seedStaff(2, 1, 0, 0);
    const strip = container as unknown as HTMLElement;
    expect(strip.querySelector(".machine-card__status")).toBeNull();
    expect(strip.textContent).not.toContain("stopped");
    expect(strip.textContent).not.toContain("power short");
    expect(strip.textContent).not.toContain("generators starved");
    expect(screen.getByRole("button", coalDrillBtn)).toBeEnabled();
    expect(screen.getByRole("button", { name: /Buy Iron drill/i })).toBeDisabled();
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 10_000 });
    });
    expect(screen.getByRole("button", coalDrillBtn)).toBeEnabled();
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 5_000 });
    });
    expect(screen.getByRole("button", coalDrillBtn)).toBeDisabled();
  });

  it("no selling control, market surface, or price-trend display exists anywhere (SC-003)", () => {
    const { container } = render(<MineScreen />);
    fundAndBuyDrills(1);
    const text = (container as unknown as HTMLElement).textContent ?? "";
    expect(text).not.toMatch(/sell/i);
    expect(text).not.toMatch(/market/i);
    expect(text).not.toMatch(/trade/i);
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
    const { container } = render(<MineScreen />);
    seedStaff(2, 1, 0, 0);
    const strip = container as unknown as HTMLElement;
    expect(slider()).toHaveValue("0");
    expect(strip.textContent).toContain("0%");
    expect(statValue(strip, "Made/s")).toBe("2");
    expect(statValue(strip, "Used/s")).toBe("0");
    expect(statValue(strip, "Unused/s")).toBe("2");
    expect(strip.textContent).not.toContain("stopped");
  });

  it("moving the slider flips whole machines: counts, reasons and rates change immediately", () => {
    const { container } = render(<MineScreen />);
    act(() => {
      swingCoal(100);
      store.dispatch({ type: "buyDrill", oreId: drill.digsOreId });
      store.dispatch({ type: "buyLab" });
    });
    seedStaff(3, 1, 1, 1);
    const strip = container as unknown as HTMLElement;
    expect(strip.textContent).toContain("×1 · 1 running");
    expect(strip.textContent).toContain("Labs ×1 · 0 running");
    expect(strip.textContent).toContain("no power allocated to labs");
    expect(statValue(strip, "Rate/s")).toBe("3");
    expect(statValue(strip, "Used/s")).toBe("1");
    expect(statValue(strip, "Unused/s")).toBe("1");

    act(() => {
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
    });
    expect(slider()).toHaveValue("100");
    expect(strip.textContent).toContain("100%");
    expect(strip.textContent).toContain("Labs ×1 · 1 running");
    const diverted = strip.querySelector(".machine-card__status")!;
    expect(diverted.className).toContain("machine-card__status--diverted");
    expect(diverted.textContent).toContain("1 stopped");
    expect(diverted.textContent).toContain("power diverted to labs");
    expect(statValue(strip, "Science/s")).toBe("1");
    expect(statValue(strip, "Rate/s")).toBe("0");
    expect(statValue(strip, "Used/s")).toBe("2");
    expect(statValue(strip, "Unused/s")).toBe("0");
  });

  it("science accumulates into its own cell while the lab runs; coal keeps funding the generator", () => {
    const { container } = render(<MineScreen />);
    act(() => {
      swingCoal(100);
      store.dispatch({ type: "buyDrill", oreId: drill.digsOreId });
      store.dispatch({ type: "buyLab" });
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
    });
    seedStaff(3, 1, 1, 1);
    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 5_000 });
    });
    const strip = container as unknown as HTMLElement;
    expect(statValue(strip, "Science/s")).toBe("1");
    expect(statValue(strip, "Science")).toBe("5");
    expect(store.getState().mine.inventory[coalId].toString()).toBe("55");
    expect(Object.keys(store.getState().mine.inventory)).not.toContain("science");
  });

  it("the lab buy control is disabled below price, enabled AT it, and its name collides with neither buy label", () => {
    render(<MineScreen />);
    const labEl = screen.getByRole("button", { name: /Buy a lab/i });
    expect(labEl).not.toBe(screen.getByRole("button", { name: /Buy a generator/i }));
    expect(labEl).not.toBe(screen.getByRole("button", { name: /Buy Coal drill/i }));
    expect(labEl).toBeDisabled();
    act(() => {
      swingCoal(30);
    });
    expect(screen.getByRole("button", { name: /Buy a lab/i })).toBeEnabled();
    act(() => {
      store.dispatch({ type: "buyLab" });
    });
    expect(screen.getByRole("button", { name: /Buy a lab/i })).toBeDisabled();
  });
});
