import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";
import { PRODUCER_OFFLINE_CAP_MS } from "../../../src/engine/power";

const coalId = content.generators[0].fuelOreId;
const teaserLine = content.eraEndPreview.teaserLine;
const previewLine = content.eraEndPreview.previewLines[0];
const COMBAT_FORBIDDEN = /\b(HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone)\b/i;

function seedCoal(amount: number): void {
  act(() => {
    const env = JSON.parse(decodeURIComponent(escape(atob(store.exportSave())))) as {
      state: { mine: { inventory: Record<string, string> } };
    };
    env.state.mine.inventory[coalId] = String(amount);
    store.importSave(btoa(unescape(encodeURIComponent(JSON.stringify(env)))));
  });
}

function seedScience(science: number): void {
  act(() => {
    seedCoal(science + 1000);
    if (store.getState().mine.power.labCount === 0) store.dispatch({ type: "buyLab" });
    store.dispatch({ type: "setLabSharePercent", percent: 100 });
    let remaining = science * 1000;
    while (remaining > 0) {
      const step = Math.min(remaining, PRODUCER_OFFLINE_CAP_MS);
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + step });
      remaining -= step;
    }
  });
}

function villageOf(container: HTMLElement): HTMLElement {
  return container.querySelector(".village-status") as HTMLElement;
}

function litHouses(container: HTMLElement): number {
  return container.querySelectorAll(".village-grid__cell--lit").length;
}

function grantCoal(amount: number): void {
  seedCoal(amount);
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
    expect(container.querySelectorAll(".village-grid__cell--unlit")).toHaveLength(3);
    expect(litHouses(container)).toBe(0);
    expect(village.textContent).toContain("2 / 25");
    expect(village.textContent).toContain("Village");
    expect(container.querySelector(".research-sequence .village-status")).toBeNull();
    expect(container.querySelector(".control-room__col--left .village-status")).toBeNull();
  });

  it("seeded purchases light the first house at count 13 and the read stays monotone", () => {
    const { container } = render(<App />);
    grantCoal(500);
    buyGenerators(11);
    expect(store.getState().mine.power.generatorCount).toBe(12);
    expect(litHouses(container)).toBe(0);
    expect(villageOf(container).textContent).toContain("24 / 25");
    buyGenerators(1);
    expect(store.getState().mine.power.generatorCount).toBe(13);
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
    const strip = container as unknown as HTMLElement;
    expect(container.querySelector(".starved-banner")?.textContent).toContain("Starved");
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

describe("VillagePanel — the era goal is visible from the first frame (066 US3)", () => {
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

  it("fresh render at science 0: Steelworks named with its 40K cost, zero progress and the teaser — never gated on research state", () => {
    const { container } = render(<App />);
    const village = villageOf(container);
    expect(store.getState().mine.power.researchedIds ?? []).toEqual([]);
    expect(store.getState().mine.power.science.toString()).toBe("0");
    expect(village.textContent).toContain("Steelworks");
    expect(village.textContent).toContain("40K science");
    expect(village.textContent).toContain("0 / 40K");
    expect(village.textContent).toContain(teaserLine);
    expect(village.querySelectorAll("button")).toHaveLength(0);
  });

  it("seeded science moves the goal progress against the 40K cost", () => {
    const { container } = render(<App />);
    seedScience(350);
    expect(store.getState().mine.power.science.toString()).toBe("350");
    expect(villageOf(container).textContent).toContain("350 / 40K");
  });

  it("the goal line adds no accessible names — no buttons, no collisions", () => {
    const { container } = render(<App />);
    expect(villageOf(container).querySelectorAll("button")).toHaveLength(0);
  });
});

describe("VillagePanel — Steelworks ends the coal era with a clear Industry preview (066 US2)", () => {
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

  function researchTheTrio(): void {
    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "better-engine" });
      store.dispatch({ type: "buyCoalResearch", itemId: "better-drill-bit" });
      store.dispatch({ type: "buyCoalResearch", itemId: "steelworks" });
    });
  }

  it("buying Steelworks flips the goal line to achieved and shows the Industry preview, surviving the save round-trip", () => {
    const { container } = render(<App />);
    const village = villageOf(container);
    expect(village.textContent).not.toContain("Era goal achieved");
    expect(village.querySelector(".village-status__preview")).toBeNull();

    seedScience(42200);
    researchTheTrio();
    expect(store.getState().mine.power.science.toString()).toBe("0");
    expect(villageOf(container).textContent).toContain("Era goal achieved");
    expect(villageOf(container).textContent).not.toContain(teaserLine);
    expect(villageOf(container).querySelector(".village-status__era-name")?.textContent).toBe("Industry");
    expect(villageOf(container).textContent).toContain(previewLine);

    act(() => {
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 5_000 });
    });
    expect(store.getState().mine.power.science.toString()).toBe("5");

    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "steelworks" });
    });
    expect(store.getState().mine.power.researchedIds).toHaveLength(3);
    expect(store.getState().mine.power.science.toString()).toBe("5");
    expect(villageOf(container).textContent).toContain("Era goal achieved");

    const blob = store.exportSave();
    act(() => {
      store.dispatch({ type: "reset" });
    });
    expect(villageOf(container).textContent).not.toContain("Era goal achieved");
    expect(villageOf(container).querySelector(".village-status__preview")).toBeNull();
    act(() => {
      store.importSave(blob);
    });
    expect(villageOf(container).textContent).toContain("Era goal achieved");
    expect(villageOf(container).querySelector(".village-status__era-name")?.textContent).toBe("Industry");
    expect(villageOf(container).textContent).toContain(previewLine);
  });

  it("the rendered copy carries no combat token and no accessible-name collision", () => {
    const { container } = render(<App />);
    expect(villageOf(container).textContent ?? "").not.toMatch(COMBAT_FORBIDDEN);
    expect(screen.getAllByRole("button", { name: /Buy a generator/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Buy a drill/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Buy a lab/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Research Better engine/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Research Better drill bit/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Research Steelworks/i })).toHaveLength(1);

    seedScience(42200);
    researchTheTrio();
    expect(villageOf(container).textContent ?? "").not.toMatch(COMBAT_FORBIDDEN);
    expect(villageOf(container).querySelectorAll("button")).toHaveLength(0);
    expect(screen.getAllByRole("button", { name: /Buy a generator/i })).toHaveLength(1);
  });
});
