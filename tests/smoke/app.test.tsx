import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { store } from "../../src/state/store";
import { content } from "../../src/content";
import { ZERO } from "../../src/lib/decimal";

const COMBAT_FORBIDDEN = /\b(HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone)\b/i;

function totalInventoryFromStore(): number {
  const inv = store.getState().mine.inventory;
  let n = 0;
  for (const ore of content.oreTypes) {
    n += Number((inv[ore.id] ?? ZERO).toString());
  }
  return n;
}

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

describe("App smoke — coal/power shell", () => {
  it("mounts the single Mine screen with the power strip, research and village panels", () => {
    const { container } = render(<App />);
    expect(screen.getByLabelText("Generators")).toBeInTheDocument();
    expect(container.querySelector(".research-sequence")).not.toBeNull();
    expect(container.querySelector(".village-view")).not.toBeNull();
    const screenArea = container.querySelector(".screen-area") as HTMLElement;
    expect(within(screenArea).getByRole("button", { name: "Mine" })).toBeInTheDocument();
  });

  it("renders the app inside the fixed 1280×720 stage wrapper", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".viewport-backdrop")).not.toBeNull();
    expect(container.querySelector(".stage")).not.toBeNull();
    expect(container.querySelector(".stage .app-shell")).not.toBeNull();
  });

  it("starts a fresh game with the starter coal grant and one generator", () => {
    render(<App />);
    expect(totalInventoryFromStore()).toBe(Number(content.tuning.starterCoalGrant.qty.toString()));
    expect(store.getState().mine.power.generatorCount).toBe(content.tuning.starterGenerators);
    expect(store.getState().mine.power.drillCounts[content.drills[0].digsOreId]).toBe(content.tuning.starterDrills);
    expect(store.getState().mine.power.labCount).toBe(content.tuning.starterLabs);
    expect(store.getState().mine.power.science.toString()).toBe("0");
  });

  it("shows the game title and coal/science chips in the header", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".brand-title")?.textContent).toBe("Infinity Miner");
    const chips = container.querySelector(".wallet-chips") as HTMLElement;
    expect(within(chips).getByText("Coal")).toBeInTheDocument();
    expect(within(chips).getByText("Science")).toBeInTheDocument();
  });
});

describe("App smoke — flat-tap loop", () => {
  it("coal rises by exactly tapYield.qty per tap", () => {
    const { container } = render(<App />);
    const startCoal = totalInventoryFromStore();
    expect(startCoal).toBe(Number(content.tuning.starterCoalGrant.qty.toString()));

    const screenArea = container.querySelector(".screen-area")!;
    const mineBtn = within(screenArea as HTMLElement).getByRole("button", { name: "Mine" });
    const taps = 6;
    for (let i = 0; i < taps; i++) fireEvent.click(mineBtn);

    const tapQty = Number(content.tuning.tapYield.qty.toString());
    expect(totalInventoryFromStore()).toBe(startCoal + taps * tapQty);
  });

  it("renders a per-tap receipt matching /^\\+\\d+\\s+[A-Z][A-Z\\s-]+$/ after a tap", () => {
    const { container } = render(<App />);
    const screenArea = container.querySelector(".screen-area")!;
    const mineBtn = within(screenArea as HTMLElement).getByRole("button", { name: "Mine" });
    fireEvent.click(mineBtn);
    const popText = container.querySelector(".float-pop")?.textContent?.trim() ?? "";
    expect(popText).toMatch(/^\+\d+\s+[A-Z][A-Z\s-]+$/);
  });
});

describe("App smoke — hard-reset combat regex gate", () => {
  it("renders nothing matching any legacy combat word", () => {
    const { container } = render(<App />);
    const text = container.textContent ?? "";
    const match = text.match(COMBAT_FORBIDDEN);
    if (match) {
      throw new Error(
        `Combat word "${match[0]}" leaked into the mining UI. ` +
          `Phase 2 hard-reset must remove every combat trace.`,
      );
    }
    expect(match).toBeNull();
  });
});

describe("App smoke — coal-era loop", () => {
  it("tap → coal rises → generators burn it → starvation visible → buy a generator at the authored price", () => {
    const { container } = render(<App />);
    const mineArea = () => container.querySelector(".screen-area") as HTMLElement;
    const mineBtn = () => within(mineArea()).getByRole("button", { name: "Mine" });
    const buyBtn = () => within(mineArea()).getByRole("button", { name: /Buy a generator/i });
    const startCoal = Number(content.tuning.starterCoalGrant.qty.toString());
    const tapQty = Number(content.tuning.tapYield.qty.toString());

    for (let i = 0; i < 5; i++) fireEvent.click(mineBtn());
    expect(totalInventoryFromStore()).toBe(startCoal + 5 * tapQty);

    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
      store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 25_000 });
    });
    expect(totalInventoryFromStore()).toBe(0);

    const strip = container.querySelector(".starved-banner") as HTMLElement;
    expect(strip.textContent).toContain("Starved");
    expect(strip.textContent).toContain("tap Mine");

    expect(buyBtn()).toBeDisabled();
    act(() => {
      for (let i = 0; i < 20; i++) store.dispatch({ type: "swing" });
    });
    expect(buyBtn()).not.toBeDisabled();
    fireEvent.click(buyBtn());
    expect(store.getState().mine.power.generatorCount).toBe(2);
    expect(totalInventoryFromStore()).toBe(startCoal + 5 * tapQty - 25 + 20 - 15);
  });
});
