/**
 * FurnaceScreen UI (029-smelting T025) per the quickstart table:
 *  - the nav entry renders the screen;
 *  - queue rows show progress + remaining time;
 *  - recipe affordability dims Queue + desaturates the ore icon (FR-012, V2);
 *  - the copper row is the pure-A icon flow (033 FR-001–FR-003) — V2
 *    "pipeline strip": single line, title + cost chip, no sub-line — while
 *    other rows keep the classic icon + name + detail layout (033 FR-007);
 *  - zero bar-selling controls AND no passive held-bars display even when
 *    bars are held (031 FR-008 + 031 follow-up FR-001 — the passive display
 *    was removed; selling and the bars balance live on the Market Bars tab);
 *  - Upgrade is disabled when unaffordable (US3 sc.2).
 *
 * Seeding uses the established smoke idioms: singleton store + adminGrant
 * dispatches, fake timers for the render clock and the store's Date.now().
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../../src/ui/App";
import { store } from "../../../src/state/store";

const ANCHOR = 1_700_000_000_000;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
  });
  vi.setSystemTime(ANCHOR);
  localStorage.clear();
  store.dispatch({ type: "reset" });
});

afterEach(() => {
  vi.useRealTimers();
});

/** Render App and switch to the Furnace tab. */
function renderFurnace() {
  const { container } = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Furnace" }));
  return container;
}

// Dispatches must run inside act() — the screen reads the store through
// useSyncExternalStore, and a bare dispatch outside act never flushes the
// re-render (same idiom as MarketPanel.test.tsx).
function grantOre(oreId: string, amount: number) {
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "ore", oreId, amount } });
  });
}

function grantCredits(amount: number) {
  act(() => {
    store.dispatch({ type: "adminGrant", grant: { kind: "credits", amount } });
  });
}

describe("FurnaceScreen", () => {
  it("the nav entry renders the furnace screen with its ARIA-labelled surface", () => {
    renderFurnace();
    expect(screen.getByLabelText("Furnace")).toBeInTheDocument();
    // Fresh save: empty queue.
    expect(screen.getByText(/Nothing smelting/)).toBeInTheDocument();
  });

  it("queue rows show progress + remaining time as batches run", () => {
    const container = renderFurnace();
    grantOre("copper", 25);

    // Queue one copper batch → pending until the next tick settles it.
    fireEvent.click(screen.getByRole("button", { name: "Queue Copper" }));
    expect(store.getState().mine.furnace!.queue).toHaveLength(1);

    // One frame: App's ticker dispatches tick → settleFurnace starts the head.
    act(() => {
      vi.advanceTimersByTime(32);
    });
    const batch = store.getState().mine.furnace!.queue[0];
    expect(batch.startMs).toBeGreaterThan(0);

    // Half a second in: bar-fill width > 0, remaining ≈ 00:59.
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const fill = container.querySelector(".furn-queue-row__progress .bar-fill") as HTMLElement;
    expect(fill).not.toBeNull();
    expect(fill.style.width).not.toBe("0%");
    const remaining = container.querySelector(".furn-queue-row__time")?.textContent ?? "";
    expect(remaining).toMatch(/^00:5\d$/);
  });

  it("recipe affordability dims the Queue button and flags the row --short, label stays \"Queue\" (FR-012, V2)", () => {
    renderFurnace();
    // Fresh save has 0 copper — the smelt-copper Queue button is disabled;
    // V2: the label stays "Queue", the reason lives in tooltip + aria-label.
    const disabled = screen.getByRole("button", { name: /^Copper: Need/ });
    expect(disabled).toBeDisabled();
    expect(disabled.textContent).toBe("Queue");
    const copperRow = disabled.closest(".furn-recipe-row") as HTMLElement;
    // Shortage signal: --short row class (desaturates the ore icon via CSS).
    expect(copperRow.className).toContain("furn-recipe-row--short");

    // Granting stock re-enables it and clears the shortage flag.
    grantOre("copper", 10);
    const enabled = screen.getByRole("button", { name: "Queue Copper" });
    expect(enabled).toBeEnabled();
    expect((enabled.closest(".furn-recipe-row") as HTMLElement).className).not.toContain("furn-recipe-row--short");
  });

  it("copper row is the V2 pipeline strip — one line: ore → arrow → ingot, title, cost chip, no sub-line (033 FR-001–FR-003)", () => {
    renderFurnace();
    const copperRow = screen.getByLabelText(/Copper/).closest(".furn-recipe-row")!;
    const flow = copperRow.querySelector(".furn-flow")!;
    expect(flow.querySelector(".ore-icon")).not.toBeNull();
    expect(flow.querySelector(".furn-flow__arrow")).not.toBeNull();
    expect(flow.querySelector(".ingot-icon")).not.toBeNull();
    // FR-002 (V2) — the product title rides the single line; no stacked
    // block and no conversion sub-line under the flow.
    expect(copperRow.querySelector(".furn-recipe-row__name")?.textContent).toBe("Copper Bar");
    expect(copperRow.querySelector(".furn-flow__sub")).toBeNull();
    // FR-003 (V2) — the cost chip carries input qty + ore name.
    expect(copperRow.querySelector(".furn-recipe-row__cost")?.textContent).toBe("10 Copper");
    // FR-004 (V2) — no held/needed counter and no track strip anywhere.
    expect(copperRow.querySelector(".furn-recipe-row__held, .furn-recipe-row__track")).toBeNull();
  });

  it("a running batch marks its recipe row --run; idle rows carry no strip (033 FR-004 V2)", () => {
    const container = renderFurnace();
    grantOre("copper", 10);
    fireEvent.click(screen.getByRole("button", { name: "Queue Copper" }));
    // Queued but not started yet: no row is running.
    expect(container.querySelector(".furn-recipe-row--run")).toBeNull();

    // One frame: the ticker starts the head batch → copper row runs.
    act(() => {
      vi.advanceTimersByTime(32);
    });
    const runRow = container.querySelector(".furn-recipe-row--run");
    expect(runRow).not.toBeNull();
    expect(runRow!.querySelector(".furn-flow__name")?.textContent).toBe("Copper Bar");
    // The underline is pure CSS (::after on --run) — no strip element exists.
    expect(container.querySelector(".furn-recipe-row__track")).toBeNull();
  });

  it("non-copper rows keep the classic icon + name + detail layout (033 FR-007)", () => {
    renderFurnace();
    const ironRow = screen.getByLabelText(/Iron/).closest(".furn-recipe-row")!;
    expect(ironRow.querySelector(".furn-recipe-row__name")?.textContent).toBe("Iron");
    expect(ironRow.querySelector(".furn-recipe-row__detail")).not.toBeNull();
    expect(ironRow.querySelector(".furn-flow, .furn-flow__arrow, .furn-flow__sub")).toBeNull();
    // V2 row-wide: classic rows get no cost chip (the detail line carries
    // their cost) and no held/needed counter.
    expect(ironRow.querySelector(".furn-recipe-row__cost, .furn-recipe-row__held")).toBeNull();
  });

  it("offers zero bar-selling controls and no passive bars display even when bars are held (031 follow-up FR-001)", () => {
    const container = renderFurnace();
    // 031: the sell-all footer is gone — selling lives only on the Market.
    expect(screen.queryByRole("button", { name: /Sell all bars/ })).toBeNull();

    // 031 follow-up: the passive held-bars section was removed — held bars
    // stay visible only in the Inventory strip and the Market Bars tab.
    act(() => {
      store.dispatch({ type: "adminGrant", grant: { kind: "bars", barId: "copper-bars", amount: 2 } });
    });
    expect(container.querySelector(".furn-bars-row")).toBeNull();
    expect(screen.queryByText("Bars")).toBeNull();
  });

  it("Upgrade is disabled when unaffordable and applies when affordable (US3 sc.2)", () => {
    const container = renderFurnace();
    expect(container.querySelector(".furnace-header__level")?.textContent).toBe("Basic Furnace");

    // Fresh save: 0 credits — Upgrade disabled with the shortfall reason.
    const upgrade = screen.getByRole("button", { name: "Upgrade to Improved Furnace" });
    expect(upgrade).toBeDisabled();
    expect(upgrade.textContent).toContain("need 500 more cr");

    grantCredits(500);
    expect(upgrade).toBeEnabled();
    fireEvent.click(upgrade);
    expect(store.getState().mine.furnace!.level).toBe(1);
    expect(container.querySelector(".furnace-header__level")?.textContent).toBe("Improved Furnace");
  });
});