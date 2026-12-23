import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";

const coalId = content.generators[0].fuelOreId;

function villageOf(container: HTMLElement): HTMLElement {
  return container.querySelector(".village-panel") as HTMLElement;
}

function litHouses(container: HTMLElement): number {
  return container.querySelectorAll(".village-panel__house--lit").length;
}

function grantCoal(amount: number): void {
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId: coalId, amount } });
  });
}

function buyGenerators(count: number): void {
  act(() => {
    for (let i = 0; i < count; i++) {
      store.dispatch({ type: "buyGenerator" });
    }
  });
}

describe("VillagePanel — the village lights up with the power loop (066 US1)", () => {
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

  it("fresh render: the skyline is dark, the progress reads toward 25, and the surface sits outside the strip and research markup", () => {
    const { container } = render(<App />);
    const village = villageOf(container);
    expect(village).not.toBeNull();
    expect(village.querySelectorAll(".village-panel__house")).toHaveLength(3);
    expect(litHouses(container)).toBe(0);
    expect(village.textContent).toContain("2 / 25");
    expect(village.textContent).toContain("Village");
    expect(container.querySelector(".coal-research .village-panel")).toBeNull();
    expect(container.querySelector(".power-strip .village-panel")).toBeNull();
  });

  it("seeded purchases light the first house at count 13 and the read stays monotone", () => {
    const { container } = render(<App />);
    grantCoal(500);
    buyGenerators(11);
    expect(store.getState().mine.power?.generatorCount).toBe(12);
    expect(litHouses(container)).toBe(0);
    expect(villageOf(container).textContent).toContain("24 / 25");
    buyGenerators(1);
    expect(store.getState().mine.power?.generatorCount).toBe(13);
    expect(litHouses(container)).toBe(1);
    expect(villageOf(container).textContent).toContain("26 / 50");
  });

  it("monotonicity through the UI: a fuel run-out and slider moves never darken a lit house", () => {
    const { container } = render(<App />);
    grantCoal(500);
    buyGenerators(12);
    expect(litHouses(container)).toBe(1);

    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 60_000 });
    });
    const strip = container.querySelector(".power-strip") as HTMLElement;
    expect(strip.textContent).toContain("Starved");
    expect(store.getState().mine.inventory[coalId]?.toString()).toBe("0");
    expect(litHouses(container)).toBe(1);

    act(() => {
      store.dispatch({ type: "setLabSharePercent", percent: 100 });
    });
    expect(litHouses(container)).toBe(1);
    act(() => {
      store.dispatch({ type: "setLabSharePercent", percent: 0 });
    });
    expect(litHouses(container)).toBe(1);
  });
});