import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MineScreen } from "../../../src/ui/screens/MineScreen";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";
import { PRODUCER_OFFLINE_CAP_MS } from "../../../src/engine/power";

const drill = content.drills[0];
const coalId = drill.priceOreId;

function panelOf(container: HTMLElement): HTMLElement {
  return container.querySelector(".research-sequence") as HTMLElement;
}

function statValue(root: Element, label: string): string {
  const stat = Array.from(root.querySelectorAll(".machine-card__kpi")).find(
    (s) => s.querySelector(".eyebrow")?.textContent === label,
  );
  return stat?.querySelector("b")?.textContent ?? "";
}

function seedCoal(amount: number): void {
  act(() => {
    const env = JSON.parse(decodeURIComponent(escape(atob(store.exportSave())))) as {
      state: { mine: { inventory: Record<string, string> } };
    };
    env.state.mine.inventory[coalId] = String(amount);
    store.importSave(btoa(unescape(encodeURIComponent(JSON.stringify(env)))));
  });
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

function seedScience(science: number): void {
  act(() => {
    seedCoal(science + 1000);
    if (store.getState().mine.power.labCount === 0) store.dispatch({ type: "buyLab" });
    seedStaff(3, 1, 0, 1);
    store.dispatch({ type: "setLabSharePercent", percent: 100 });
    let remaining = science * 1000;
    while (remaining > 0) {
      const step = Math.min(remaining, PRODUCER_OFFLINE_CAP_MS);
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + step });
      remaining -= step;
    }
  });
}

describe("CoalResearchPanel — previews, gating and the buy controls (065 US1)", () => {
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

  it("fresh render: all three previews are readable at science 0 and every buy control is disabled", () => {
    const { container } = render(<MineScreen />);
    const panel = panelOf(container);
    expect(panel.textContent).toContain("Better engine");
    expect(panel.textContent).toContain("Each generator makes 3 power.");
    expect(panel.textContent).toContain("currently 2");
    expect(panel.textContent).toContain("Better drill bit");
    expect(panel.textContent).toContain("Each drill digs 5 coal per second.");
    expect(panel.textContent).toContain("currently 3");
    expect(panel.textContent).toContain("Steelworks");
    expect(panel.textContent).toContain("Ends the coal era.");
    expect(panel.textContent).toContain("Requires Better engine + Better drill bit");
    expect(panel.textContent).toContain("Research — 200 science");
    expect(panel.textContent).toContain("Research — 2K science");
    expect(panel.textContent).toContain("Research — 40K science");
    expect(store.getState().mine.power.science.toString()).toBe("0");
    const buys = panel.querySelectorAll(".research-sequence__buy");
    expect(buys).toHaveLength(3);
    for (const btn of buys) expect(btn).toBeDisabled();
  });

  it("buying Better engine flips the row to researched, deducts exactly 200 and lifts Made/s", () => {
    const { container } = render(<MineScreen />);
    seedStaff(3, 1, 0, 1);
    const strip = container as unknown as HTMLElement;
    expect(statValue(strip, "Made/s")).toBe("2");
    seedScience(200);
    expect(store.getState().mine.power.science.toString()).toBe("200");
    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "better-engine" });
    });
    const panel = panelOf(container);
    expect(store.getState().mine.power.science.toString()).toBe("0");
    expect(store.getState().mine.power.researchedIds).toEqual(["better-engine"]);
    expect(panel.textContent).toContain("Researched");
    expect(panel.textContent).not.toContain("currently 2");
    expect(panel.querySelectorAll(".research-sequence__buy")).toHaveLength(2);
    expect(statValue(strip, "Made/s")).toBe("3");
  });

  it("the bit row reads its preview while gated by cost and flips to researched at exactly 2 000", () => {
    const { container } = render(<MineScreen />);
    const panel = panelOf(container);
    seedScience(1999);
    expect(store.getState().mine.power.science.toString()).toBe("1999");
    expect(screen.getByRole("button", { name: "Research Better drill bit for 2K science" })).toBeDisabled();
    expect(panel.textContent).toContain("Each drill digs 5 coal per second.");
    expect(panel.textContent).toContain("currently 3");

    seedScience(1);
    expect(store.getState().mine.power.science.toString()).toBe("2000");
    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "better-drill-bit" });
    });
    expect(store.getState().mine.power.science.toString()).toBe("0");
    expect(panel.textContent).toContain("Researched");
    expect(panel.textContent).not.toContain("currently 3");
    expect(panel.querySelectorAll(".research-sequence__buy")).toHaveLength(2);
  });

  it("the era goal names its missing prereqs while gated, flips to the achieved marker at 40 000 and rides the save", () => {
    const { container } = render(<MineScreen />);
    const panel = panelOf(container);
    expect(panel.textContent).toContain("Requires Better engine + Better drill bit");
    expect(panel.querySelector(".research-sequence__card--era")?.textContent).not.toContain("Coal era complete");

    seedScience(42200);
    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "better-engine" });
    });
    expect(panel.textContent).toContain("Requires Better drill bit");
    expect(panel.textContent).not.toContain("Requires Better engine");

    act(() => {
      store.dispatch({ type: "buyCoalResearch", itemId: "better-drill-bit" });
      store.dispatch({ type: "buyCoalResearch", itemId: "steelworks" });
    });
    expect(store.getState().mine.power.science.toString()).toBe("0");
    const eraRow = panel.querySelector(".research-sequence__card--era");
    expect(eraRow?.textContent).toContain("Coal era complete");
    expect(panel.textContent).not.toContain("Requires");
    expect(panel.textContent).not.toMatch(/village/i);
    expect(panel.textContent).not.toMatch(/next era/i);

    const blob = store.exportSave();
    act(() => {
      store.dispatch({ type: "reset" });
    });
    expect(panel.querySelector(".research-sequence__card--era")?.textContent).not.toContain("Coal era complete");
    act(() => {
      store.importSave(blob);
    });
    expect(panel.querySelector(".research-sequence__card--era")?.textContent).toContain(
      "Coal era complete",
    );
  });

  it("the research buy names collide with neither the strip buy labels nor the nav pill", () => {
    render(<MineScreen />);
    expect(
      screen.getByRole("button", { name: "Research Better engine for 200 science" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Research Better drill bit for 2K science" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Research Steelworks for 40K science" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Buy a generator/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Buy (Coal|Iron|Copper|Gold) drill/i })).toHaveLength(4);
    expect(screen.getAllByRole("button", { name: /Buy a lab/i })).toHaveLength(1);
    expect(screen.queryAllByRole("button", { name: "Research" })).toHaveLength(0);
  });
});
