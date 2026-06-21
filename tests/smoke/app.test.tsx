/**
 * App smoke (012-mining-pivot US1+).
 *
 * Covers the binding smoke contract from design-notes.md §8:
 *  - the four ARIA-labelled surfaces (Vein, Swing, Inventory, Pickaxes) mount
 *  - a fresh game starts with 0 ore + 0 credits + full vein
 *  - clicking Swing yields ore AND decrements the vein
 *  - the viewport scaffolding (.viewport-backdrop / .stage / .app-shell) is intact
 *  - the "combat regex gate" — NONE of the legacy combat words leak through;
 *    this locks in the Phase 2 hard reset and would fail loudly if any
 *    deleted module accidentally got re-introduced.
 *
 * IMPORTANT: localStorage is cleared in beforeEach so the store always boots
 * a fresh `createInitialMiningState(content, nowMs)` rather than rehydrating
 * a previous test's autosave. Without this, a "ore=0" assertion after one
 * swing would race against an autosaved post-swing state from the prior test.
 *
 * The store is a module-level singleton (`src/state/store.ts`), so a
 * `localStorage.clear()` alone is not enough to re-seed it. We force a
 * `reset` dispatch in beforeEach to re-seed the in-memory state from a
 * deterministic seed (`mine-${Date.now()}`). Tests then mount `<App />`
 * fresh per case.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { store } from "../../src/state/store";

const COMBAT_FORBIDDEN = /HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i;

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" }); // re-seed the singleton store
});

describe("App smoke — mining shell", () => {
  it("mounts the four ARIA-labelled surfaces of the MineScreen", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: "Swing" })).toBeInTheDocument();
    expect(screen.getByLabelText("Vein")).toBeInTheDocument();
    expect(screen.getByLabelText("Inventory")).toBeInTheDocument();
    expect(screen.getByLabelText("Pickaxes")).toBeInTheDocument();
  });

  it("renders the app inside the fixed 1280×720 stage wrapper (feature 008 preserved)", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".viewport-backdrop")).not.toBeNull();
    expect(container.querySelector(".stage")).not.toBeNull();
    expect(container.querySelector(".stage .app-shell")).not.toBeNull();
  });

  it("starts a fresh game with 0 ore + 0 credits + full vein (150/150)", () => {
    const { container } = render(<App />);
    expect(container.querySelector(".mine-inventory__ore")?.textContent).toBe("0");
    expect(container.querySelector(".mine-inventory__credits")?.textContent).toBe("0");
    expect(screen.getByLabelText("Vein").textContent).toMatch(/150\s*\/\s*150/);
  });

  it("shows the active mine's displayName as the header title", () => {
    render(<App />);
    expect(screen.getByText("Abandoned Mine")).toBeInTheDocument();
  });
});

describe("App smoke — swing loop", () => {
  it("increments ore AND decrements the vein when Swing is clicked", () => {
    const { container } = render(<App />);
    const oreEl = container.querySelector(".mine-inventory__ore") as HTMLElement;
    const remainingEl = container.querySelector(".mine-vein__remaining") as HTMLElement;
    expect(oreEl.textContent).toBe("0");
    const startRemaining = Number(remainingEl.textContent);
    expect(startRemaining).toBe(150);

    fireEvent.click(screen.getByRole("button", { name: "Swing" }));

    const oreAfter = Number(oreEl.textContent);
    const remainingAfter = Number(remainingEl.textContent);
    // Rusty pickaxe yields 1–2 per swing.
    expect(oreAfter).toBeGreaterThanOrEqual(1);
    expect(oreAfter).toBeLessThanOrEqual(2);
    // Decrement matches the yield exactly (FR-004).
    expect(startRemaining - remainingAfter).toBe(oreAfter);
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

describe("App smoke — US2 sell + buy round-trip", () => {
  it("swing N → Sell All → Buy Iron → next swing lands in iron's 3–5 range (FR-008..FR-013)", () => {
    const { container } = render(<App />);
    const oreEl = container.querySelector(".mine-inventory__ore") as HTMLElement;
    const creditsEl = container.querySelector(".mine-inventory__credits") as HTMLElement;
    const swing = screen.getByRole("button", { name: "Swing" });

    // 30 swings of rusty (1–2 ore @ 1 cr) yields 30–60 ore → more than the 10cr
    // Iron upgradeCost no matter the seed. Keeps the test seed-independent.
    for (let i = 0; i < 30; i++) fireEvent.click(swing);

    const oreBeforeSell = Number(oreEl.textContent);
    expect(oreBeforeSell).toBeGreaterThanOrEqual(30);

    // Sell All — ore → 0, credits → oreBeforeSell × sellPrice(=1).
    fireEvent.click(screen.getByRole("button", { name: "Sell all ore" }));
    expect(oreEl.textContent).toBe("0");
    expect(Number(creditsEl.textContent)).toBe(oreBeforeSell);

    // Iron is "next-up" from Rusty → its Buy button should be enabled.
    const buyIron = screen.getByRole("button", { name: "Buy Iron Pickaxe" });
    expect(buyIron).not.toBeDisabled();
    const creditsBeforeBuy = Number(creditsEl.textContent);
    fireEvent.click(buyIron);

    // Iron now equipped → its row gets the "Equipped" tag instead of a Buy button.
    expect(screen.queryByRole("button", { name: "Buy Iron Pickaxe" })).toBeNull();
    expect(screen.getAllByText("Equipped").length).toBe(1);
    expect(Number(creditsEl.textContent)).toBe(creditsBeforeBuy - 10);

    // Next swing yield must land in Iron's [3, 5] band — proves the equipped
    // tier feeds into resolve(). A rusty-still-equipped bug would show 1 or 2.
    fireEvent.click(swing);
    const yieldThisSwing = Number(oreEl.textContent);
    expect(yieldThisSwing).toBeGreaterThanOrEqual(3);
    expect(yieldThisSwing).toBeLessThanOrEqual(5);
  });

  it("Sell All is disabled when ore is 0 and Buy Iron is disabled when credits < cost", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: "Sell all ore" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Buy Iron Pickaxe" })).toBeDisabled();
  });
});
