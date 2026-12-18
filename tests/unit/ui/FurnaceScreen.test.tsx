/**
 * FurnaceScreen UI (029-smelting T025) per the quickstart table:
 *  - the nav entry renders the screen;
 *  - queue rows show progress + remaining time;
 *  - recipe affordability disables Queue (FR-012);
 *  - the copper row is the pure-A icon flow (033 FR-001–FR-003) while other
 *    rows keep the classic icon + name + detail layout (033 FR-007);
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
import { act, fireEvent, render, screen, within } from "@testing-library/react";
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

  it("recipe affordability disables Queue with a held-vs-needed reason (FR-012)", () => {
    renderFurnace();
    // Fresh save has 0 copper — the smelt-copper Queue button is disabled.
    const copperRow = screen.getByLabelText(/Copper/).closest(".furn-recipe-row")!;
    const queueBtn = within(copperRow as HTMLElement).getByRole("button", { name: /Need .* more/ });
    expect(queueBtn).toBeDisabled();

    // Granting stock re-enables it.
    grantOre("copper", 10);
    const enabled = screen.getByRole("button", { name: "Queue Copper" });
    expect(enabled).toBeEnabled();
  });

  it("copper row is the pure-A icon flow — ore → arrow → ingot, demoted conversion, no title (033 FR-001–FR-003)", () => {
    renderFurnace();
    const copperRow = screen.getByLabelText(/Copper/).closest(".furn-recipe-row")!;
    const flow = copperRow.querySelector(".furn-flow")!;
    expect(flow.querySelector(".ore-icon")).not.toBeNull();
    expect(flow.querySelector(".furn-flow__arrow")).not.toBeNull();
    expect(flow.querySelector(".ingot-icon")).not.toBeNull();
    // FR-002 — the flow row carries no recipe title.
    expect(copperRow.querySelector(".furn-recipe-row__name")).toBeNull();
    // FR-003 — the written conversion is demoted under the flow.
    expect(copperRow.querySelector(".furn-flow__sub")?.textContent).toBe("10 Copper → 1 Copper Bar");
  });

  it("non-copper rows keep the classic icon + name + detail layout (033 FR-007)", () => {
    renderFurnace();
    const ironRow = screen.getByLabelText(/Iron/).closest(".furn-recipe-row")!;
    expect(ironRow.querySelector(".furn-recipe-row__name")?.textContent).toBe("Iron");
    expect(ironRow.querySelector(".furn-recipe-row__detail")).not.toBeNull();
    expect(ironRow.querySelector(".furn-flow, .furn-flow__arrow, .furn-flow__sub")).toBeNull();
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