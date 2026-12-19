/**
 * FurnaceScreen UI (029-smelting T025) per the quickstart table:
 *  - the nav entry renders the screen;
 *  - queue rows show progress + remaining time;
 *  - recipe affordability dims the smelt pill + desaturates the ore icon
 *    (FR-012, V2 round 4);
 *  - EVERY smelting row is the pure-A icon flow (033 FR-001–FR-003, round 4)
 *    — V2 "pipeline strip": single line, cost chip, no sub-line, no progress
 *    underline; the title sits attached next to the ingot inside the fixed
 *    pair track (round 6), the ore icon stays fully colored (round 6 — no
 *    shortage desaturation; the cue is the dimmed pill), and the button
 *    carries the text label "Smelt" (round 5) with "Smelt <recipe>"
 *    accessible naming; every row shares identical element geometry (FR-011);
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
    fireEvent.click(screen.getByRole("button", { name: "Smelt Copper" }));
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

  it("recipe affordability dims the smelt pill and flags the row --short; the accessible name carries the smelt wording + reason (FR-012, round 4)", () => {
    renderFurnace();
    // Fresh save has 0 copper — the smelt pill is disabled; round 5: the
    // visible label is the bare word "Smelt" (the glyph was rejected), the
    // wording + reason live in the accessible name and tooltip.
    const disabled = screen.getByRole("button", { name: /^Smelt Copper: Need/ });
    expect(disabled).toBeDisabled();
    expect(disabled.textContent).toBe("Smelt");
    const copperRow = disabled.closest(".furn-recipe-row") as HTMLElement;
    // Shortage signal: --short row class (state hook) — round 6: the ore
    // icon stays fully colored; the visible cue is the dimmed pill only.
    expect(copperRow.className).toContain("furn-recipe-row--short");

    // Granting stock re-enables it and clears the shortage flag.
    grantOre("copper", 10);
    const enabled = screen.getByRole("button", { name: "Smelt Copper" });
    expect(enabled).toBeEnabled();
    expect(enabled.textContent).toBe("Smelt");
    expect((enabled.closest(".furn-recipe-row") as HTMLElement).className).not.toContain("furn-recipe-row--short");
  });

  it("row element geometry is identical across recipes — fixed tracks, same element sequence (round 5, item 41 e563)", () => {
    const container = renderFurnace();
    const rows = Array.from(container.querySelectorAll(".furn-recipe-row"));
    expect(rows).toHaveLength(7);
    // Structural signature (tags + classes, no text): every row must expose
    // the same element sequence — the fixed-track CSS then pins them to the
    // same x regardless of recipe name length, so nothing jumps between rows.
    // Round 6: the sequence runs through the icon+name pair track.
    // SVG internals are per-ore artwork (FR-006 motifs differ by design), so
    // the walk stops at the icon boundary — only the layout skeleton counts.
    const signature = (el: Element): string => {
      const tag = el.tagName.toLowerCase();
      return (
        tag +
        (el.classList.length ? "." + Array.from(el.classList).join(".") : "") +
        (tag === "svg" ? "" : Array.from(el.children).map(signature).join(","))
      );
    };
    const first = signature(rows[0]);
    for (const row of rows) {
      expect(signature(row)).toBe(first);
      // The visible action label is the bare word — constant width on every row.
      expect(row.querySelector(".furn-recipe-row__queue")?.textContent).toBe("Smelt");
    }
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
    // Round 6 (FR-002/FR-011): the title is attached to the ingot — inside
    // the fixed pair track as a direct sibling of the icon flow, no
    // separated column or gap.
    const pair = copperRow.querySelector(".furn-recipe-row__pair")!;
    expect(pair.querySelector(".furn-flow")).not.toBeNull();
    expect(pair.querySelector(".furn-recipe-row__name")).not.toBeNull();
    // FR-003 (V2) — the cost chip carries input qty + ore name.
    expect(copperRow.querySelector(".furn-recipe-row__cost")?.textContent).toBe("10 Copper");
    // FR-004 (V2) — no held/needed counter and no track strip anywhere.
    expect(copperRow.querySelector(".furn-recipe-row__held, .furn-recipe-row__track")).toBeNull();
  });

  it("every smelting row is the icon-flow pipeline strip — round 4: no classic rows remain (033 FR-001–FR-003)", () => {
    const container = renderFurnace();
    const rows = Array.from(container.querySelectorAll(".furn-recipe-row"));
    // Fresh save: 7 ungated recipes (gold/redstone stay research-locked).
    expect(rows).toHaveLength(7);
    for (const row of rows) {
      const flow = row.querySelector(".furn-flow")!;
      expect(flow.querySelector(".ore-icon")).not.toBeNull();
      expect(flow.querySelector(".furn-flow__arrow")).not.toBeNull();
      expect(flow.querySelector(".ingot-icon")).not.toBeNull();
      // Single line: title + cost chip; no detail sub-line, counters or strip.
      expect(row.querySelector(".furn-recipe-row__detail")).toBeNull();
      expect(row.querySelector(".furn-recipe-row__cost")).not.toBeNull();
      expect(
        row.querySelector(".furn-recipe-row__held, .furn-recipe-row__track, .furn-flow__sub"),
      ).toBeNull();
    }
    // Round 4 tints: the iron ingot draws from the 027 iron palette (rust
    // family — body #b45309, the top face polygon).
    const ironRow = screen.getByLabelText(/Iron/).closest(".furn-recipe-row") as HTMLElement;
    expect(ironRow.querySelector(".furn-recipe-row__name")?.textContent).toBe("Iron Bar");
    expect(ironRow.querySelector(".furn-recipe-row__cost")?.textContent).toBe("12 Iron");
    const ironTopFace = ironRow.querySelectorAll(".ingot-icon polygon")[0];
    expect(ironTopFace.getAttribute("fill")).toBe("#b45309");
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